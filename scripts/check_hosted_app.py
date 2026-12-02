"""Smoke-test the real PostgreSQL-backed app without importing local data."""
import os
import sys
import threading
import json
from pathlib import Path
from urllib.request import Request, urlopen
from http.server import ThreadingHTTPServer

root = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(root), str(root / 'data' / 'deploy-python')]
for line in (root / '.env').read_text().splitlines():
    key, value = line.split('=', 1)
    os.environ[key] = value
import server

server.init_db()
http = ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
thread = threading.Thread(target=http.serve_forever, daemon=True)
thread.start()
base = f'http://127.0.0.1:{http.server_port}'
try:
    data = json.dumps({'login':'admin','password':os.environ['ELVORA_ADMIN_PASSWORD']}).encode()
    with urlopen(Request(base+'/api/auth/login', data=data, headers={'Content-Type':'application/json'})) as response:
        cookie = response.headers['Set-Cookie'].split(';')[0]
        assert json.load(response)['role'] == 'admin'
    for path in ['/', '/api/site', '/api/health', '/api/staff', '/api/platform/workspace', '/api/platform/catalog']:
        with urlopen(Request(base+path, headers={'Cookie':cookie})) as response:
            assert response.status == 200, path
    print('PostgreSQL-backed login, workspace, curriculum and public routes passed.')
finally:
    import hashlib
    token = cookie.split('=', 1)[1] if 'cookie' in locals() else ''
    if token:
        with server.db() as c:
            c.execute('DELETE FROM sessions WHERE token_hash=?', (hashlib.sha256(token.encode()).hexdigest(),))
    http.shutdown()
    http.server_close()
    thread.join()
