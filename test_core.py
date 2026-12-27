import tempfile
import unittest
from pathlib import Path

import server


class CoreTest(unittest.TestCase):
    def test_password_and_database(self):
        with tempfile.TemporaryDirectory() as directory:
            previous = server.DB
            try:
                server.DB = str(Path(directory) / 'workspace.sqlite3')
                server.initialize()
                hashed = server.password_hash('a-long-test-password')
                self.assertTrue(server.verify_password('a-long-test-password', hashed))
                self.assertFalse(server.verify_password('wrong-password', hashed))
                with server.connect() as db:
                    db.execute('INSERT INTO workspaces VALUES (?,?)', ('w1', 'Workspace'))
                with server.connect() as db:
                    self.assertEqual(db.execute('SELECT name FROM workspaces WHERE id=?', ('w1',)).fetchone()[0], 'Workspace')
            finally:
                server.DB = previous


if __name__ == '__main__':
    unittest.main()
