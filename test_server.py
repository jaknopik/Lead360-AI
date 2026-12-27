"""Run with python -m unittest test_server."""
import http.cookiejar
import json
import os
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

import server


class WorkspaceTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        server.DB = str(Path(cls.tmp.name) / 'test.sqlite3')
        server.initialize()
        cls.http = ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
        cls.thread = threading.Thread(target=cls.http.serve_forever, daemon=True)
        cls.thread.start()
        cls.url = 'http://127.0.0.1:' + str(cls.http.server_port) + '/api/'

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()
        cls.tmp.cleanup()

    def client(self):
        return urllib.request.build_opener(urllib.request.ProxyHandler({}), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(self, client, path, method='GET', data=None):
        req = urllib.request.Request(self.url + path, method=method,
            data=None if data is None else json.dumps(data).encode(),
            headers={} if data is None else {'Content-Type': 'application/json'})
        with client.open(req) as response:
            return json.load(response)

    def test_workspace_isolation_and_persistence(self):
        a, b = self.client(), self.client()
        for client, email in [(a, 'a@example.com'), (b, 'b@example.com')]:
            self.call(client, 'auth/register', 'POST', {
                'name': 'Test', 'workspace': email, 'email': email, 'password': 'test-password-123'})
        record = self.call(a, 'contacts', 'POST', {'name': 'Test Contact', 'email': 'contact@example.com'})
        self.assertEqual(len(self.call(a, 'contacts')), 1)
        self.assertEqual(self.call(b, 'contacts'), [])
        with self.assertRaises(urllib.error.HTTPError) as denied:
            self.call(b, 'contacts/' + record['id'], 'DELETE')
        self.assertEqual(denied.exception.code, 404)
        self.call(a, 'auth/logout', 'POST', {})
        self.call(a, 'auth/login', 'POST', {'email': 'a@example.com', 'password': 'test-password-123'})
        self.assertEqual(self.call(a, 'contacts')[0]['id'], record['id'])


if __name__ == '__main__':
    unittest.main()
