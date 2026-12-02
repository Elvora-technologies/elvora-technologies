"""Verify deployed schema and transaction behavior without leaving test records."""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'data' / 'deploy-python'))
for line in (ROOT / '.env').read_text().splitlines():
    key, value = line.split('=', 1)
    os.environ[key] = value
from database import PostgresConnection

c = PostgresConnection(os.environ['DATABASE_URL'])
try:
    c.execute("INSERT INTO settings VALUES (?,?)", ('deployment-check', '{"value":1}'))
    c.execute("INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload", ('deployment-check', '{"value":2}'))
    row = c.execute('SELECT payload FROM settings WHERE key=?', ('deployment-check',)).fetchone()
    assert row[0] == row['payload'] == '{"value":2}'
    c.execute('INSERT INTO uploads VALUES (?,?,?,?,?)', ('deployment-check', 'test', 'test.bin', b'\x00\xff', 'test'))
    assert c.execute('SELECT content FROM uploads WHERE id=?', ('deployment-check',)).fetchone()[0] == b'\x00\xff'
    c.execute('SELECT * FROM staff ORDER BY rowid DESC').fetchall()
    c.execute('SELECT * FROM assessments ORDER BY rowid DESC').fetchall()
    assert not c.execute("SELECT has_schema_privilege('anon','elvora','USAGE') AS allowed").fetchone()[0]
    print('PostgreSQL checks passed; rolling back test data.')
finally:
    c.rollback()
    c.close()
