"""Local Elvora application server. Run with: python server.py"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import secrets
import smtplib
import sqlite3
import threading
import time
import uuid
import sys
import platform_core
import public_seo
from database import PostgresConnection
import html
import base64
from datetime import date
from contextlib import contextmanager
from email.message import EmailMessage
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
DB_PATH = DATA_DIR / "elvora.sqlite3"
HOST = os.environ.get("ELVORA_HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", os.environ.get("ELVORA_PORT", "8000")))
DATABASE_URL = os.environ.get("DATABASE_URL", "")
if os.environ.get('RENDER') and not DATABASE_URL:
    raise RuntimeError('DATABASE_URL is required on Render; refusing ephemeral SQLite storage')
SESSION_SECONDS = 8 * 60 * 60
LOCK = threading.RLock()
RATE: dict[str, list[float]] = {}


@contextmanager
def db():
    if DATABASE_URL:
        connection = PostgresConnection(DATABASE_URL)
    else:
        connection = sqlite3.connect(DB_PATH, timeout=20)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys=ON")
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return salt.hex() + ":" + digest.hex()


def password_matches(password: str, stored: str) -> bool:
    try:
        salt, expected = stored.split(":", 1)
        return hmac.compare_digest(hash_password(password, bytes.fromhex(salt)), stored)
    except (ValueError, TypeError):
        return False


def init_db():
    DATA_DIR.mkdir(exist_ok=True)
    with db() as connection:
        connection.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
                role TEXT NOT NULL, person_id TEXT, password_hash TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, csrf TEXT NOT NULL,
                expires INTEGER NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS staff (
                id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, payload TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS enquiries (
                id TEXT PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL
            );
        """)
        if not connection.execute("SELECT 1 FROM users WHERE role='admin'").fetchone():
            if DATABASE_URL and not os.environ.get("ELVORA_ADMIN_PASSWORD"):
                raise ValueError("Set ELVORA_ADMIN_PASSWORD before first production startup")
            password = os.environ.get("ELVORA_ADMIN_PASSWORD") or secrets.token_urlsafe(18)
            if len(password) < 14:
                raise ValueError("ELVORA_ADMIN_PASSWORD must contain at least 14 characters")
            connection.execute(
                "INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)",
                (str(uuid.uuid4()), "admin", "Administrator", "admin", None, hash_password(password)),
            )
            print("FIRST RUN ADMIN LOGIN: admin", flush=True)
            if not os.environ.get("ELVORA_ADMIN_PASSWORD"):
                print(f"FIRST RUN ADMIN PASSWORD: {password}", flush=True)
            print("Administrator initialized; password stored as a hash.", flush=True)
    platform_core.initialize(sys.modules[__name__])


class Handler(SimpleHTTPRequestHandler):
    server_version = "Elvora/1.0"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        if urlparse(self.path).path != '/assets/runner-frame.html':
            self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, status: int, payload: dict | list, cookie: str | None = None):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(data)

    def body(self) -> dict:
        size = int(self.headers.get("Content-Length", "0"))
        if size < 1 or size > 3_000_000:
            raise ValueError("Invalid request size")
        value = json.loads(self.rfile.read(size))
        if not isinstance(value, dict):
            raise ValueError("Expected a JSON object")
        return value

    def session(self):
        cookie = SimpleCookie()
        try:
            cookie.load(self.headers.get("Cookie", ""))
            token = cookie["elvora_session"].value
        except Exception:
            return None
        with db() as connection:
            row = connection.execute("""
                SELECT users.*, sessions.csrf FROM sessions JOIN users ON users.id=sessions.user_id
                WHERE sessions.token_hash=? AND sessions.expires>?
            """, (hashlib.sha256(token.encode()).hexdigest(), int(time.time()))).fetchone()
        if row:
            with db() as connection:
                if platform_core.allowed_account(connection, dict(row)):
                    return dict(row)
        return None

    def require(self, role: str | None = None, mutation: bool = False):
        user = self.session()
        if not user:
            self.send_json(401, {"error": "Sign in required"})
            return None
        if role and user["role"] != role:
            self.send_json(403, {"error": "Access denied"})
            return None
        if mutation and not hmac.compare_digest(self.headers.get("X-CSRF-Token", ""), user["csrf"]):
            self.send_json(403, {"error": "Invalid request token"})
            return None
        return user

    def serve_public_page(self, path, head=False):
        # Fixed public URL allowlist: marketing routes cannot expose arbitrary files.
        if path.endswith('/') and path.rstrip('/') in public_seo.PAGES:
            self.send_response(301)
            self.send_header('Location', path.rstrip('/'))
            self.send_header('Content-Length', '0')
            self.end_headers()
            return True
        if path not in (*public_seo.PUBLIC_PATHS, '/index.html', '/robots.txt', '/sitemap.xml'):
            return False
        with db() as connection:
            settings = platform_core.setting(connection, 'site', {})
        origin = public_seo.normalize_origin(settings.get('domain') or os.environ.get('ELVORA_PUBLIC_ORIGIN'))
        if path == '/robots.txt':
            content, mime = public_seo.robots(origin), 'text/plain'
        elif path == '/sitemap.xml':
            content, mime = public_seo.sitemap(origin), 'application/xml'
        elif path in public_seo.PAGES:
            content, mime = public_seo.render_page(path, origin), 'text/html'
        else:
            canonical = '/' if path in ('/', '/index.html') else path
            filename = 'index.html' if canonical == '/' else canonical.lstrip('/')
            content = public_seo.render_existing((ROOT / filename).read_text(encoding='utf-8'), canonical, origin)
            mime = 'text/html'
        raw = content.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        if not head:
            self.wfile.write(raw)
        return True

    def do_HEAD(self):
        path = urlparse(self.path).path
        if self.serve_public_page(path, head=True):
            return
        # Mirror the static allowlist used by GET for other public assets and shells.
        resolved = Path(self.translate_path(path)).resolve()
        allowed_pages = {'portal.html', 'intern-course.html', 'workspace.html', 'reset-password.html', 'certificate.html', 'personnel-document.html', 'offline.html', 'sw.js'}
        if not (resolved.parent == ROOT and resolved.name in allowed_pages or resolved.is_relative_to(ROOT / 'assets')):
            return self.send_error(404)
        return super().do_HEAD()

    def do_GET(self):
        path = urlparse(self.path).path
        if platform_core.handle(self, 'GET', path):
            return
        if self.serve_public_page(path):
            return
        if path == "/api/health":
            return self.send_json(200, {"ok": True})
        if path == "/api/session":
            user = self.require()
            if user:
                return self.send_json(200, {"id": user['id'], "person_id": user['person_id'], "role": user["role"], "name": user["name"], "csrf": user["csrf"]})
            return
        if path == "/api/staff":
            if not self.require("admin"):
                return
            with db() as connection:
                rows = connection.execute("SELECT payload FROM staff ORDER BY rowid DESC").fetchall()
            return self.send_json(200, [platform_core.safe_person(json.loads(row["payload"])) for row in rows if not json.loads(row["payload"]).get('archived')])
        if path == "/api/enquiries":
            if not self.require("admin"):
                return
            with db() as connection:
                rows = connection.execute("SELECT id,created_at,payload FROM enquiries ORDER BY created_at DESC").fetchall()
            return self.send_json(200, [{**json.loads(r["payload"]), "id": r["id"], "submittedAt": r["created_at"]} for r in rows])
        if path == "/api/course/me":
            user = self.require()
            if not user:
                return
            if user["role"] not in platform_core.PERSON_ROLES:
                return self.send_json(403, {"error":"Personnel account required"})
            with db() as connection:
                row = connection.execute("SELECT payload FROM staff WHERE id=?", (user["person_id"],)).fetchone()
            return self.send_json(200, json.loads(row["payload"]) if row else {"error": "Record unavailable"})
        if path.startswith("/api/"):
            return self.send_json(404, {"error": "Unknown endpoint"})
        resolved = Path(self.translate_path('/index.html' if path == '/' else path)).resolve()
        allowed_pages = {'index.html','portal.html','intern-course.html','privacy.html','terms.html','workspace.html','reset-password.html','certificate.html','personnel-document.html','offline.html','sw.js','robots.txt','sitemap.xml'}
        if not (resolved.parent == ROOT and resolved.name in allowed_pages or resolved.is_relative_to(ROOT / 'assets')):
            return self.send_error(404)
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if platform_core.handle(self, 'POST', path):
            return
        try:
            data = self.body()
            if path == "/api/auth/login":
                login = str(data.get("login", "")).strip().lower()
                password = str(data.get("password", ""))
                if not self.allowed_rate("login", 10, 300):
                    return self.send_json(429, {"error": "Too many attempts; try later"})
                with db() as connection:
                    user = connection.execute("SELECT * FROM users WHERE login=?", (login,)).fetchone()
                    if not user:
                        for staff_row in connection.execute("SELECT id,payload FROM staff"):
                            if json.loads(staff_row["payload"]).get("internId", "").lower() == login:
                                user = connection.execute("SELECT * FROM users WHERE person_id=?", (staff_row["id"],)).fetchone()
                                break
                    if not user or not password_matches(password, user["password_hash"]):
                        return self.send_json(401, {"error": "Invalid credentials"})
                    if not platform_core.allowed_account(connection, dict(user)):
                        return self.send_json(403, {"error": "Account is disabled, archived, or its internship has ended. Contact your administrator."})
                    token = secrets.token_urlsafe(32)
                    csrf = secrets.token_urlsafe(24)
                    connection.execute("INSERT INTO sessions VALUES (?,?,?,?)", (
                        hashlib.sha256(token.encode()).hexdigest(), user["id"], csrf, int(time.time()) + SESSION_SECONDS))
                secure = "; Secure" if self.headers.get("X-Forwarded-Proto") == "https" else ""
                cookie = f"elvora_session={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={SESSION_SECONDS}{secure}"
                return self.send_json(200, {"role": user["role"], "name": user["name"], "csrf": csrf}, cookie)
            if path == "/api/auth/logout":
                user = self.require(mutation=True)
                if not user:
                    return
                cookie = SimpleCookie(self.headers.get("Cookie", ""))
                token = cookie["elvora_session"].value
                with db() as connection:
                    connection.execute("DELETE FROM sessions WHERE token_hash=?", (hashlib.sha256(token.encode()).hexdigest(),))
                return self.send_json(200, {"ok": True}, "elvora_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0")
            if path == "/api/auth/password":
                user = self.require(mutation=True)
                if not user:
                    return
                old = str(data.get("currentPassword", ""))
                new = str(data.get("newPassword", ""))
                if not password_matches(old, user["password_hash"]):
                    return self.send_json(403, {"error": "Current password is incorrect"})
                if len(new) < 14 or len(new) > 200:
                    return self.send_json(400, {"error": "New password must be 14–200 characters"})
                with db() as connection:
                    connection.execute("UPDATE users SET password_hash=? WHERE id=?", (hash_password(new), user["id"]))
                return self.send_json(200, {"ok": True})
            if path == "/api/enquiries":
                if not self.allowed_rate("enquiry", 5, 3600):
                    return self.send_json(429, {"error": "Too many enquiries; try later"})
                name = clean(data.get("name"), 120)
                email = clean(data.get("email"), 254).lower()
                message = clean(data.get("message"), 5000)
                if not name or "@" not in email or "." not in email.split("@")[-1] or not message or data.get("consent") is not True:
                    return self.send_json(400, {"error": "Name, email, message, and consent are required"})
                payload = {"name": name, "email": email, "company": clean(data.get("company"), 120),
                           "message": message, "budget": clean(data.get("budget"), 80),
                           "timeline": clean(data.get("timeline"), 80),
                           "services": [clean(x, 80) for x in data.get("services", [])[:12] if isinstance(x, str)]}
                is_job = data.get('inquiryType') == 'job'
                if is_job:
                    role_interest = clean(data.get('roleInterest'), 120)
                    experience = clean(data.get('experience'), 80)
                    portfolio = clean(data.get('portfolio'), 500)
                    if not role_interest or experience not in ('Student / internship', 'Early career', 'Experienced professional'):
                        return self.send_json(400, {'error':'Choose an area of interest and experience level.'})
                    if portfolio and (urlparse(portfolio).scheme not in ('http', 'https') or not urlparse(portfolio).hostname):
                        return self.send_json(400, {'error':'Use a valid https:// portfolio link.'})
                    payload.update(inquiryType='job', roleInterest=role_interest, experience=experience, portfolio=portfolio)
                submitted = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
                with db() as connection:
                    enquiry_id=str(uuid.uuid4())
                    attachment=data.get('attachment')
                    if isinstance(attachment,dict):
                        file=base64.b64decode(attachment.get('content',''),validate=True)
                        if not 0<len(file)<=2*1024*1024:raise ValueError('Attachment must be no larger than 2 MB')
                        filename=Path(clean(attachment.get('name'),160)).name
                        if Path(filename).suffix.lower() not in ('.pdf','.txt','.docx','.png','.jpg'):raise ValueError('Use PDF, text, Word or an image attachment')
                        upload_id=str(uuid.uuid4());connection.execute('INSERT INTO uploads VALUES (?,?,?,?,?)',(upload_id,'enquiry:'+enquiry_id,filename,file,submitted));payload['attachmentId']=upload_id
                    connection.execute("INSERT INTO enquiries VALUES (?,?,?)", (enquiry_id, submitted, json.dumps(payload)))
                    if is_job:
                        platform_core.queue_mail(connection,email,'We received your job inquiry','Thank you, '+name+'. Your job inquiry has been received by Elvora Technologies. We will contact you if there is a suitable opportunity.')
                    else:
                        platform_core.queue_mail(connection,email,'We received your project enquiry','Thank you, '+name+'. Your project enquiry has been received by Elvora Technologies. Our team will review your requirements and follow up.')
                notify_enquiry(payload)
                return self.send_json(201, {"ok": True})
            if path == "/api/staff":
                if not self.require("admin", mutation=True):
                    return
                member = validate_member(data)
                password = secrets.token_urlsafe(18)
                if member["type"] == "intern":
                    member["internId"] = "INT-" + secrets.token_hex(4).upper()
                with db() as connection:
                    platform_core.set_mentor(connection,member,data.get('mentorId',''))
                    member['cohort']=clean(data.get('cohort'),254)
                    connection.execute("INSERT INTO staff (id,email,payload) VALUES (?,?,?)", (member["id"], member["email"], json.dumps(member)))
                    connection.execute("INSERT INTO users VALUES (?,?,?,?,?,?)", (
                        str(uuid.uuid4()), member["email"], member["name"], member["type"], member["id"], hash_password(password)))
                    task=member['task']
                    assigned=platform_core.create(connection,'task',member['id'],title=task['title'] or 'Onboarding',
                        detail=task['notes'],dueDate=task['deadline'],priority=task['priority'],status='open',comments=[])
                    task['recordId']=assigned['id']
                    platform_core.save_staff(connection,member)
                    platform_core.audit(connection,self.session(),'create-person',member['id'])
                return self.send_json(201, {"member": member, "initialPassword": password})
            return self.send_json(404, {"error": "Unknown endpoint"})
        except (ValueError, json.JSONDecodeError, sqlite3.IntegrityError) as error:
            return self.send_json(400, {"error": str(error)})

    def do_PATCH(self):
        path = urlparse(self.path).path
        if not path.startswith("/api/staff/"):
            return self.send_json(404, {"error": "Unknown endpoint"})
        if not self.require("admin", mutation=True):
            return
        try:
            data = self.body()
            person_id = path.rsplit("/", 1)[-1]
            with LOCK, db() as connection:
                row = connection.execute("SELECT payload FROM staff WHERE id=?", (person_id,)).fetchone()
                if not row:
                    return self.send_json(404, {"error": "Person not found"})
                member = json.loads(row["payload"])
                task = data.get("task")
                if not isinstance(task, dict):
                    raise ValueError("Task data required")
                entry = {k: clean(task.get(k), 1000 if k == "notes" else 160) for k in ("title", "priority", "deadline", "status", "notes")}
                entry["progress"] = max(0, min(100, int(task.get("progress", 0))))
                if entry["priority"] not in ("normal", "high", "urgent"):
                    raise ValueError("Invalid priority")
                if entry["status"] not in ("on-track", "in-review", "blocked", "completed"):
                    raise ValueError("Invalid status")
                if entry["deadline"] and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", entry["deadline"]):
                    raise ValueError("Invalid deadline")
                entry["at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
                if data.get("action") == "assign":
                    member.setdefault("taskHistory", []).append(entry)
                    member["task"] = entry.copy()
                elif data.get("action") == "progress":
                    if not member.get("task"):
                        raise ValueError("No active task")
                    member["task"].update({k: entry[k] for k in ("progress", "status", "notes")})
                    member.setdefault("taskHistory", []).append({**member["task"], "at": entry["at"]})
                else:
                    raise ValueError("Unknown update")
                current=member['task']
                values=dict(title=current.get('title') or 'Assignment',detail=current.get('notes',''),
                    dueDate=current.get('deadline',''),priority=current.get('priority','normal'),
                    status={'on-track':'in-progress','in-review':'submitted'}.get(current['status'],current['status']))
                if current.get('recordId'):
                    assigned=platform_core.record(connection,current['recordId'])
                    platform_core.require(assigned['owner']==person_id and assigned['kind']=='task')
                    assigned.update(values)
                    platform_core.put(connection,assigned)
                else:
                    assigned=platform_core.create(connection,'task',person_id,comments=[],**values)
                    current['recordId']=assigned['id']
                platform_core.save_staff(connection,member)
            return self.send_json(200, member)
        except (ValueError, TypeError) as error:
            return self.send_json(400, {"error": str(error)})

    def do_DELETE(self):
        path = urlparse(self.path).path
        if path.startswith("/api/enquiries/"):
            if not self.require("admin", mutation=True):
                return
            enquiry_id = path.rsplit("/", 1)[-1]
            with db() as connection:
                deleted = connection.execute("DELETE FROM enquiries WHERE id=?", (enquiry_id,)).rowcount
            return self.send_json(200 if deleted else 404, {"ok": bool(deleted)})
        if not path.startswith("/api/staff/"):
            return self.send_json(404, {"error": "Unknown endpoint"})
        if not self.require("admin", mutation=True):
            return
        person_id = path.rsplit("/", 1)[-1]
        with db() as connection:
            row = connection.execute('SELECT payload FROM staff WHERE id=?', (person_id,)).fetchone()
            deleted = bool(row)
            if row:
                member = json.loads(row['payload']); member['archived'] = True
                platform_core.save_staff(connection, member)
                connection.execute('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE person_id=?)', (person_id,))
                platform_core.audit(connection, self.session(), 'archive-staff', person_id)
        return self.send_json(200 if deleted else 404, {"ok": bool(deleted)})

    def allowed_rate(self, action: str, limit: int, window: int) -> bool:
        key = f"{action}:{self.client_address[0]}"
        now = time.time()
        with LOCK:
            RATE[key] = [x for x in RATE.get(key, []) if now - x < window]
            if len(RATE[key]) >= limit:
                return False
            RATE[key].append(now)
        return True


def clean(value, maximum: int) -> str:
    return str(value or "").strip()[:maximum]


def validate_member(data):
    kind = data.get("type")
    if kind not in ("employee", "intern"):
        raise ValueError("Invalid personnel type")
    email = clean(data.get("email"), 254).lower()
    if "@" not in email or not clean(data.get("name"), 120) or not clean(data.get("role"), 120):
        raise ValueError("Name, email, and role are required")
    start = clean(data.get("startDate"), 10)
    end = clean(data.get("endDate"), 10)
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", start):
        raise ValueError("A valid start date is required")
    date.fromisoformat(start)
    if kind == "intern" and (not end or end < start):
        raise ValueError("An intern end date after the start date is required")
    if kind == 'intern': date.fromisoformat(end)
    task = data.get("task") or {}
    priority = clean(task.get("priority"), 30)
    if priority not in ("normal", "high", "urgent"):
        priority = "normal"
    return {"id": str(uuid.uuid4()), "name": clean(data.get("name"), 120), "email": email,
            "type": kind, "role": clean(data.get("role"), 120),
            "discipline": clean(data.get("discipline"), 120), "mentor": clean(data.get("mentor"), 120),
            "startDate": start, "endDate": end if kind == "intern" else None,
            "task": {"title": clean(task.get("title"), 160), "priority": priority,
                     "progress": 0, "deadline": clean(task.get("deadline"), 10),
                     "status": "on-track", "notes": "Initial assignment created."},
            "taskHistory": [], "academyCourses": {}}


def notify_enquiry(payload):
    host = os.environ.get("ELVORA_SMTP_HOST")
    recipient = os.environ.get("ELVORA_NOTIFY_EMAIL")
    if not host or not recipient:
        return
    try:
        message = EmailMessage()
        message["From"] = os.environ.get("ELVORA_SMTP_FROM", recipient)
        message["To"] = recipient
        message["Subject"] = "New Elvora job inquiry" if payload.get('inquiryType') == 'job' else "New Elvora website enquiry"
        message.set_content(json.dumps(payload, indent=2))
        with smtplib.SMTP(host, int(os.environ.get("ELVORA_SMTP_PORT", "587")), timeout=10) as smtp:
            smtp.starttls()
            username = os.environ.get("ELVORA_SMTP_USER")
            if username:
                smtp.login(username, os.environ.get("ELVORA_SMTP_PASSWORD", ""))
            smtp.send_message(message)
    except Exception as error:
        print(f"Notification failed; enquiry remains in database: {error}", flush=True)


if __name__ == "__main__":
    init_db()
    platform_core.start_scheduler()
    print(f"Elvora is available at http://{HOST}:{PORT}/", flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
