import contextlib
import io
import json
import os
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import server


class ServerFlowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        server.DATA_DIR = Path(cls.temp.name)
        server.DB_PATH = server.DATA_DIR / 'test.sqlite3'
        os.environ['ELVORA_ADMIN_PASSWORD'] = 'temporary-test-password-123'
        with contextlib.redirect_stdout(io.StringIO()):
            server.init_db()
        cls.http = ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
        cls.thread = threading.Thread(target=cls.http.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f'http://127.0.0.1:{cls.http.server_port}'

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()
        cls.thread.join()
        cls.temp.cleanup()
        del os.environ['ELVORA_ADMIN_PASSWORD']

    def request(self, path, method='GET', body=None, cookie='', csrf=''):
        headers = {'Content-Type': 'application/json'}
        if cookie:
            headers['Cookie'] = cookie
        if csrf:
            headers['X-CSRF-Token'] = csrf
        request = Request(self.base + path, data=json.dumps(body).encode() if body is not None else None,
                          headers=headers, method=method)
        try:
            response = urlopen(request)
        except HTTPError as error:
            response = error
        with response:
            raw = response.read()
            return response.status, json.loads(raw), response.headers.get('Set-Cookie', '').split(';')[0]

    def test_enquiry_auth_and_intern_flow(self):
        status, _, _ = self.request('/api/staff')
        self.assertEqual(status, 401)
        status, _, _ = self.request('/api/enquiries', 'POST', {
            'name': 'Prospect', 'email': 'prospect@example.com', 'message': 'A new project', 'consent': True,
            'services': ['Web & Software Development']})
        self.assertEqual(status, 201)
        status, admin, admin_cookie = self.request('/api/auth/login', 'POST', {
            'login': 'admin', 'password': 'temporary-test-password-123'})
        self.assertEqual(status, 200)
        self.assertEqual(admin['role'], 'admin')
        status, enquiries, _ = self.request('/api/enquiries', cookie=admin_cookie)
        self.assertEqual(status, 200)
        self.assertEqual(enquiries[0]['name'], 'Prospect')
        person = {'name': 'Test Intern', 'email': 'intern@example.com', 'role': 'Developer',
                  'type': 'intern', 'discipline': 'Python', 'startDate': '2026-11-01',
                  'endDate': '2027-01-01', 'task': {'title': 'Onboard', 'priority': 'normal'}}
        status, _, _ = self.request('/api/staff', 'POST', person, admin_cookie)
        self.assertEqual(status, 403)  # CSRF required
        status, created, _ = self.request('/api/staff', 'POST', person, admin_cookie, admin['csrf'])
        self.assertEqual(status, 201)
        self.assertEqual(created['member']['academyCourses'], {})
        status, intern_by_id, _ = self.request('/api/auth/login', 'POST', {
            'login': created['member']['internId'], 'password': created['initialPassword']})
        self.assertEqual(status, 200)
        self.assertEqual(intern_by_id['role'], 'intern')
        status, intern, intern_cookie = self.request('/api/auth/login', 'POST', {
            'login': person['email'], 'password': created['initialPassword']})
        self.assertEqual(status, 200)
        status, _, _ = self.request('/api/staff', cookie=intern_cookie)
        self.assertEqual(status, 403)
        status, own, _ = self.request('/api/course/me', cookie=intern_cookie)
        self.assertEqual(status, 200)
        self.assertEqual(own['id'], created['member']['id'])
        status, progress, _ = self.request('/api/course/progress', 'POST', {
            'courseId': 'python-core', 'progress': {'completedModules': [1], 'quizScores': {},
                                                  'passedChallenges': [], 'lastModule': 2,
                                                  'notes': {'1': 'A name can be rebound to another object.'}}
        }, intern_cookie, intern['csrf'])
        self.assertEqual(status, 200)
        self.assertEqual(progress['progress'], 0)  # Completion cannot be forged by the client
        self.assertEqual(progress['lastModule'], 2)
        self.assertIn('rebound', progress['notes']['1'])
        status, own, _ = self.request('/api/course/me', cookie=intern_cookie)
        self.assertEqual(own['academyCourses']['python-core']['lastModule'], 2)
        self.assertEqual(own['academyCourses']['python-core']['completedModules'], [])
        self.assertEqual(own['lastCourse'], 'python-core')
        status, _, _ = self.request('/api/auth/password', 'POST', {
            'currentPassword': created['initialPassword'], 'newPassword': 'changed-intern-password-123'
        }, intern_cookie, intern['csrf'])
        self.assertEqual(status, 200)
        status, _, _ = self.request('/api/auth/login', 'POST', {
            'login': person['email'], 'password': created['initialPassword']})
        self.assertEqual(status, 401)
        status, _, _ = self.request('/api/auth/login', 'POST', {
            'login': person['email'], 'password': 'changed-intern-password-123'})
        self.assertEqual(status, 200)
        status, _, _ = self.request('/api/enquiries/' + enquiries[0]['id'], 'DELETE', {}, admin_cookie, admin['csrf'])
        self.assertEqual(status, 200)


if __name__ == '__main__':
    unittest.main()
