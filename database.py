"""PostgreSQL adapter for the application's small SQLite-style query surface."""
import re
import sqlite3


class Row(dict):
    def __getitem__(self, key):
        return tuple(self.values())[key] if isinstance(key, int) else super().__getitem__(key)


def row_factory(cursor):
    names = [column.name for column in (cursor.description or [])]
    return lambda values: Row(zip(names, values))


class PostgresConnection:
    def __init__(self, url):
        import psycopg
        self.connection = psycopg.connect(url, sslmode='require', connect_timeout=15,
                                          row_factory=row_factory, prepare_threshold=None)
        self.connection.execute('SET search_path TO elvora')

    def execute(self, sql, params=()):
        import psycopg
        # Application SQL uses parameter markers only outside string literals.
        sql = re.sub(r"'(?:''|[^'])*'|\?", lambda m: '%s' if m[0] == '?' else m[0], sql)
        try:
            return self.connection.execute(sql, params or None)
        except psycopg.IntegrityError as exc:
            raise sqlite3.IntegrityError('The record conflicts with existing data.') from exc

    def executescript(self, script):
        # Production tables are installed by the version-controlled schema, not by
        # the restricted runtime login. Startup still runs idempotent seed checks.
        pass

    def commit(self):
        self.connection.commit()

    def rollback(self):
        self.connection.rollback()

    def close(self):
        self.connection.close()
