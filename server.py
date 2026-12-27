"""Lead360 workspace server. Run behind a TLS reverse proxy in production."""
import csv
from contextlib import contextmanager
import hashlib
import hmac
import io
import json
import os
import secrets
import sqlite3
import time
import uuid
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DB = os.environ.get('LEAD360_DB', str(ROOT / 'data' / 'lead360.sqlite3'))
SECURE = os.environ.get('LEAD360_SECURE_COOKIE', '0') == '1'
ORIGINS = set(filter(None, os.environ.get('LEAD360_ALLOWED_ORIGINS', '').split(',')))
SESSION_SECONDS = 86400 * 7
FIELDS = {
    'companies': ('name', 'website', 'industry', 'location', 'employees', 'revenue', 'source', 'notes'),
    'contacts': ('name', 'email', 'phone', 'title', 'department', 'seniority', 'location', 'company_id', 'score', 'status', 'suppressed', 'source', 'notes'),
    'deals': ('name', 'company_id', 'contact_id', 'stage', 'amount', 'notes'),
    'tasks': ('name', 'contact_id', 'due', 'status', 'notes'),
    'lists': ('name', 'contact_ids', 'notes'),
    'sequences': ('name', 'steps', 'status', 'notes'),
    'meetings': ('name', 'contact_id', 'starts', 'status', 'notes'),
    'messages': ('name', 'contact_id', 'body', 'status', 'notes'),
    'automations': ('name', 'steps', 'status', 'notes'),
    'searches': ('name', 'query', 'notes'),
}

@contextmanager
def connect():
    db = sqlite3.connect(DB, timeout=15)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA foreign_keys=ON')
    try:
        with db:
            yield db
    finally:
        db.close()

def initialize():
    Path(DB).parent.mkdir(parents=True, exist_ok=True)
    with connect() as db:
        db.executescript('''
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS workspaces(id TEXT PRIMARY KEY, name TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, workspace TEXT NOT NULL REFERENCES workspaces(id), email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, name TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, workspace TEXT NOT NULL REFERENCES workspaces(id), kind TEXT NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS records_scope ON records(workspace,kind);
        CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY, workspace TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS attempts(key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL);
        ''')

def uid(): return str(uuid.uuid4())
def digest(token): return hashlib.sha256(token.encode()).hexdigest()
def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    key = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()
    return salt + ':' + key
def verify_password(password, stored):
    try: return hmac.compare_digest(password_hash(password, stored.split(':')[0]), stored)
    except (ValueError, TypeError): return False
def audit(db, user, action, target):
    db.execute('INSERT INTO audit VALUES(?,?,?,?,?,?)', (uid(), user['workspace'], user['id'], action, target, int(time.time())))
def unpack(row):
    return dict(json.loads(row['data']), id=row['id'], created=row['created'], updated=row['updated'])
def valid_email(value):
    return isinstance(value, str) and len(value) <= 254 and value.count('@') == 1 and '.' in value.rsplit('@', 1)[-1] and not any(c.isspace() for c in value)

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs): super().__init__(*args, directory=str(ROOT / 'dist'), **kwargs)
    def log_message(self, fmt, *args):
        # Avoid logging query strings or credentials.
        print(self.client_address[0], self.command, urlparse(self.path).path, flush=True)
    def origin_ok(self):
        origin = self.headers.get('Origin')
        if not origin: return True
        return origin in ORIGINS or origin == ('https://' if SECURE else 'http://') + self.headers.get('Host', '')
    def reply(self, status, obj, cookie=None, content_type='application/json; charset=utf-8'):
        body = (json.dumps(obj, ensure_ascii=False) if content_type.startswith('application/json') else obj).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Vary', 'Origin')
        if self.headers.get('Origin') in ORIGINS:
            self.send_header('Access-Control-Allow-Origin', self.headers['Origin'])
            self.send_header('Access-Control-Allow-Credentials', 'true')
        if cookie: self.send_header('Set-Cookie', cookie)
        self.end_headers()
        self.wfile.write(body)
    def do_OPTIONS(self):
        if not self.origin_ok(): return self.reply(403, {'error': 'Origin denied'})
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', self.headers.get('Origin', ''))
        self.send_header('Access-Control-Allow-Credentials', 'true')
        self.send_header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    def body(self):
        n = int(self.headers.get('Content-Length', '0'))
        if n > 5_000_000 or n < 0: raise ValueError('Request too large')
        if not self.headers.get('Content-Type', '').startswith('application/json'): raise ValueError('JSON required')
        value = json.loads(self.rfile.read(n))
        if not isinstance(value, dict): raise ValueError('Object required')
        return value
    def user(self, db):
        try:
            c = SimpleCookie(self.headers.get('Cookie', ''))
            token = c['lead360_session'].value
        except (KeyError, ValueError): return None
        return db.execute('SELECT u.id,u.workspace,u.email,u.name,w.name workspace_name FROM sessions s JOIN users u ON u.id=s.user_id JOIN workspaces w ON w.id=u.workspace WHERE s.token=? AND s.expires>?', (digest(token), int(time.time()))).fetchone()
    def session_cookie(self, token, age=SESSION_SECONDS):
        same = 'None' if SECURE and ORIGINS else 'Lax'
        return f'lead360_session={token}; Path=/; HttpOnly; SameSite={same}; Max-Age={age}' + ('; Secure' if SECURE else '')
    def new_session(self, db, user_id):
        token = secrets.token_urlsafe(32)
        db.execute('INSERT INTO sessions VALUES(?,?,?)', (digest(token), user_id, int(time.time()) + SESSION_SECONDS))
        return self.session_cookie(token)
    def do_GET(self):
        if not urlparse(self.path).path.startswith('/api/'): return super().do_GET()
        self.api('GET')
    def do_POST(self): self.api('POST')
    def do_PUT(self): self.api('PUT')
    def do_DELETE(self): self.api('DELETE')
    def api(self, method):
        if not self.origin_ok(): return self.reply(403, {'error': 'Origin denied'})
        try:
            with connect() as db:
                parts = urlparse(self.path).path.strip('/').split('/')
                if parts[:2] == ['api', 'health'] and method == 'GET': return self.reply(200, {'ok': True})
                if parts[:2] == ['api', 'auth'] and len(parts) == 3 and parts[2] in ('register', 'login') and method == 'POST':
                    data = self.body()
                    action = parts[2]
                    if action in ('register', 'login'):
                        email = str(data.get('email', '')).strip().lower()
                        pw = str(data.get('password', ''))
                        if not valid_email(email) or not 12 <= len(pw) <= 256: raise ValueError('Enter a valid email and password of 12–256 characters')
                        key = digest(self.client_address[0] + ':' + email)
                        attempt = db.execute('SELECT * FROM attempts WHERE key=?', (key,)).fetchone()
                        now = int(time.time())
                        if attempt and attempt['until'] > now and attempt['count'] >= 10: return self.reply(429, {'error': 'Too many attempts. Try again later.'})
                        if action == 'register':
                            name = str(data.get('name', '')).strip()[:120]
                            workspace = str(data.get('workspace', '')).strip()[:120]
                            if not name or not workspace: raise ValueError('Name and workspace are required')
                            if db.execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone(): return self.reply(409, {'error': 'Account already exists'})
                            wid, user_id = uid(), uid()
                            db.execute('INSERT INTO workspaces VALUES(?,?)', (wid, workspace))
                            db.execute('INSERT INTO users VALUES(?,?,?,?,?)', (user_id, wid, email, password_hash(pw), name))
                        else:
                            row = db.execute('SELECT * FROM users WHERE email=?', (email,)).fetchone()
                            if not row or not verify_password(pw, row['password']):
                                count = attempt['count'] + 1 if attempt and attempt['until'] > now else 1
                                db.execute('INSERT OR REPLACE INTO attempts VALUES(?,?,?)', (key, count, now + 900))
                                db.commit()
                                return self.reply(401, {'error': 'Invalid credentials'})
                            user_id = row['id']
                        db.execute('DELETE FROM attempts WHERE key=?', (key,))
                        cookie = self.new_session(db, user_id)
                        db.commit()
                        return self.reply(200, {'ok': True}, cookie)
                user = self.user(db)
                if not user: return self.reply(401, {'error': 'Sign in to continue'})
                if parts == ['api', 'me'] and method == 'GET': return self.reply(200, dict(user))
                if parts == ['api', 'auth', 'logout'] and method == 'POST':
                    self.body()
                    token = SimpleCookie(self.headers.get('Cookie', ''))['lead360_session'].value
                    db.execute('DELETE FROM sessions WHERE token=?', (digest(token),))
                    db.commit()
                    return self.reply(200, {'ok': True}, self.session_cookie('', 0))
                if parts == ['api', 'audit'] and method == 'GET':
                    rows = db.execute('SELECT action,target,at FROM audit WHERE workspace=? ORDER BY at DESC LIMIT 200', (user['workspace'],)).fetchall()
                    return self.reply(200, [dict(r) for r in rows])
                if parts == ['api', 'import'] and method == 'POST':
                    data = self.body()
                    content = data.get('csv', '')
                    if not isinstance(content, str): raise ValueError('CSV required')
                    rows = list(csv.DictReader(io.StringIO(content.lstrip('\ufeff'))))
                    if len(rows) > 5000: raise ValueError('Import up to 5000 contacts at a time')
                    existing = {json.loads(r['data']).get('email', '').lower() for r in db.execute("SELECT data FROM records WHERE workspace=? AND kind='contacts'", (user['workspace'],))}
                    added = skipped = 0
                    for row in rows:
                        row = {str(k).strip().lower(): v for k, v in row.items() if k}
                        email = str(row.get('email') or '').strip().lower()
                        if not row.get('name') or not valid_email(email) or email in existing:
                            skipped += 1
                            continue
                        row['email'] = email
                        self.save(db, user, 'contacts', row)
                        existing.add(email)
                        added += 1
                    audit(db, user, 'import', f'{added} contacts; {skipped} skipped')
                    db.commit()
                    return self.reply(200, {'added': added, 'skipped': skipped})
                if len(parts) not in (2, 3) or parts[1] not in FIELDS: return self.reply(404, {'error': 'Not found'})
                kind = parts[1]
                rid = parts[2] if len(parts) == 3 else None
                if method == 'GET' and not rid:
                    rows = db.execute('SELECT * FROM records WHERE workspace=? AND kind=? ORDER BY updated DESC', (user['workspace'], kind)).fetchall()
                    return self.reply(200, [unpack(r) for r in rows])
                if method == 'POST' and not rid:
                    result = self.save(db, user, kind, self.body())
                    db.commit()
                    return self.reply(201, result)
                if rid and method in ('PUT', 'DELETE'):
                    row = db.execute('SELECT * FROM records WHERE id=? AND workspace=? AND kind=?', (rid, user['workspace'], kind)).fetchone()
                    if not row: return self.reply(404, {'error': 'Record not found'})
                    if method == 'PUT':
                        result = self.save(db, user, kind, self.body(), rid)
                        db.commit()
                        return self.reply(200, result)
                    db.execute('DELETE FROM records WHERE id=? AND workspace=?', (rid, user['workspace']))
                    audit(db, user, 'delete ' + kind, rid)
                    db.commit()
                    return self.reply(200, {'ok': True})
                return self.reply(405, {'error': 'Method not allowed'})
        except (ValueError, json.JSONDecodeError, csv.Error) as exc: return self.reply(400, {'error': str(exc)})
        except sqlite3.Error: return self.reply(500, {'error': 'Database operation failed'})
    def save(self, db, user, kind, data, rid=None):
        clean = {k: data[k] for k in FIELDS[kind] if k in data}
        if not isinstance(clean.get('name'), str) or not clean['name'].strip(): raise ValueError('Name is required')
        for key, value in clean.items():
            if isinstance(value, str) and len(value) > 20000: raise ValueError('Field too long')
        if kind == 'contacts':
            email = str(clean.get('email') or '').strip().lower()
            if email and not valid_email(email): raise ValueError('Invalid email')
            clean['email'] = email
            try: clean['score'] = int(clean.get('score') or 0)
            except (ValueError, TypeError): raise ValueError('Score must be a number')
            if not 0 <= clean['score'] <= 100: raise ValueError('Score must be 0–100')
            clean['suppressed'] = clean.get('suppressed') in (True, 'true', 'yes', '1')
            if email:
                for row in db.execute("SELECT id,data FROM records WHERE workspace=? AND kind='contacts'", (user['workspace'],)):
                    if row['id'] != rid and json.loads(row['data']).get('email', '').lower() == email: raise ValueError('Contact email already exists')
        for key, target in [('company_id', 'companies'), ('contact_id', 'contacts')]:
            if clean.get(key) and not db.execute('SELECT 1 FROM records WHERE id=? AND workspace=? AND kind=?', (clean[key], user['workspace'], target)).fetchone(): raise ValueError('Related record not found')
        if 'contact_ids' in clean:
            if not isinstance(clean['contact_ids'], list): raise ValueError('Contact IDs must be a list')
            for cid in clean['contact_ids']:
                if not db.execute("SELECT 1 FROM records WHERE id=? AND workspace=? AND kind='contacts'", (cid, user['workspace'])).fetchone(): raise ValueError('Related contact not found')
        if kind == 'deals':
            try: clean['amount'] = float(clean.get('amount') or 0)
            except (ValueError, TypeError): raise ValueError('Amount must be numeric')
            if not 0 <= clean['amount'] <= 1e15: raise ValueError('Invalid amount')
        now = int(time.time())
        if rid:
            db.execute('UPDATE records SET data=?,updated=? WHERE id=? AND workspace=? AND kind=?', (json.dumps(clean), now, rid, user['workspace'], kind))
        else:
            rid = uid()
            db.execute('INSERT INTO records VALUES(?,?,?,?,?,?)', (rid, user['workspace'], kind, json.dumps(clean), now, now))
        audit(db, user, 'save ' + kind, rid)
        return unpack(db.execute('SELECT * FROM records WHERE id=?', (rid,)).fetchone())

if __name__ == '__main__':
    initialize()
    server = ThreadingHTTPServer((os.environ.get('HOST', '127.0.0.1'), int(os.environ.get('PORT', '8080'))), Handler)
    print(f'Lead360 listening on port {server.server_port}', flush=True)
    server.serve_forever()
