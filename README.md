# Elvora Technologies website

**Official website: [Elvora Technologies](https://elvoratechnologies.software/)**

Elvora Technologies provides custom AI and software development, SaaS platforms, business automation, cloud and data analytics services. Visit the official website for services, company information, project enquiries and career inquiries. This repository contains the technical source code for the website.


## Render and Supabase deployment

Production uses PostgreSQL when `DATABASE_URL` is set. Local runs without that
variable continue to use SQLite. Render refuses to start without `DATABASE_URL`.
Deploy the Dockerfile on Render Free in Singapore, with `PORT=8000`,
`ELVORA_HOST=0.0.0.0`, `ELVORA_PUBLIC_ORIGIN=https://elvoratechnologies.software`,
`DATABASE_URL`, and an initial `ELVORA_ADMIN_PASSWORD` in environment variables.
Secrets and local data are excluded from Git and Docker builds.

The database schema is in `scripts/postgres-schema.sql`. Tables live in the
private `elvora` schema with RLS enabled. A separate `elvora_app` login receives
CRUD access and backend-only policies; it must not be exposed to the browser.
Application authentication and authorization remain in the Python API.
Only curriculum and the initial administrator are seeded on a clean deployment.
Uploads are stored as PostgreSQL BYTEA and count toward the database quota.

Hosted backup and restore use PostgreSQL tooling; SQLite snapshot controls are
disabled in production. Schedule off-host `pg_dump` exports separately: the
application does not provide automated PostgreSQL backups. Render Free sleeps
when idle, so scheduled reminders only run while the app is awake. SMTP email
is not configured for this deployment; notifications remain in the workspace
and the outbox until a compatible email delivery service is configured.

Verification: `python -m unittest discover -s tests -v` covers local workflows.
`scripts/check_postgres.py` checks PostgreSQL transactions and permissions with
rolled-back test data. `scripts/check_hosted_app.py` initializes the production
administrator/curriculum and tests authenticated routes using the git-ignored
`.env`; it removes its login session afterward.

## Workspace upgrade

Open `/workspace.html` for the management and intern workspace. The same login
works across the academy and workspace; mentors/managers use the workspace login.
The existing `/portal.html` remains an administrator workforce overview.

The workspace includes scoped mentor/manager roles, profile editing, account
disable/archive/restore, one-time recovery links, assignments and submissions,
review comments, retakes, notifications, enrollment plans, goals, bookmarks,
attendance clock, leave, timesheets, stipend records, document uploads, office
hours requests, enquiry stages, course editing/versioning, reports, CSV import
preview, export, printable letters and verified certificates.

Assessments are graded by the server. Three attempts and a 60% threshold apply;
an approved retake grants one additional attempt. Practice execution runs in an
opaque sandboxed iframe with network restrictions and a time limit. Practice
output is not trusted for grading: a mentor reviews submitted exercise/project
evidence before module completion. Certificates require all modules and an
approved capstone. Learner drafts are saved to the account and locally while
offline. Private reflections are excluded from management staff APIs/exports.

The first upgrade preserves previous client-reported completion in
`legacyProgress` but starts new trusted assessment/completion records. Original
source and database snapshots are in `data/before-platform-upgrade/`.

The seed course catalogue is private in `curriculum/catalog.json`. It is loaded
into SQLite on first upgrade. Edit live lessons through Workspace → Course editor;
changing the seed later does not overwrite published database content. Python
exercise solutions/checks remain private. The additional course questions and
projects are original, using topic-wise concept/example/practice progression
inspired by the GeeksforGeeks Python tutorial and exercise pages:
https://www.geeksforgeeks.org/python/python-programming-language-tutorial/
https://www.geeksforgeeks.org/python/python-exercises-practice-questions-and-solutions/

Offline learning is opt-in: use Save offline, then `/offline.html`. Only the reader
shell is service-worker cached; API responses, account data and assessments are
never cached by the service worker. Browser speech synthesis offers narration
where recorded audio is unavailable. Ctrl+Space completes common coding tokens.

## Operations and publication

Workspace → Website content controls public copy, the client count, booking URL
and production origin. Case studies stay unpublished until marked Published;
only add actual client-approved material. Canonical URLs and the sitemap are
generated from the configured origin. `/robots.txt` excludes private pages.

Enquiry acknowledgement and account/task notifications use a persistent email
outbox. Configure the SMTP variables below to deliver them. Without SMTP,
notifications remain available inside the workspace and recovery requests go to
administrators, who can issue a 30-minute single-use link. Never place SMTP
passwords in a browser form or source file. The operations screen shows queued
and failed email counts. Public appointment requests require staff confirmation.

Daily full SQLite backups include users, curriculum, attachments, assessment
history and workflow records. The scheduler runs while the server runs. Admins
can download snapshots, create one immediately or restore from a validated local
snapshot. Restore makes a safety snapshot and signs out all sessions. Keep an
additional off-host copy; snapshots on the same disk do not protect against disk
failure. `/api/health` is the basic uptime endpoint.

For HTTPS hosting, copy `.env.example` to `.env`, set the real domain, initial
password and SMTP values, point DNS at the server, then run `docker compose up -d
--build`. Caddy terminates HTTPS; the application is exposed only to the proxy.
Use one application instance with the SQLite volume. The deployment files have
not been deployed to a public host in this workspace.

Stipends are tracking records, not a payment processor. Printable PDF reports,
letters and certificates use the browser's Print → Save as PDF. Uploaded files
are authenticated downloads with a 2 MB limit; production document scanning
should be integrated if accepting documents from untrusted third parties.

## Run locally

Requires Python 3.11 or newer. From the project directory:

```powershell
python server.py
```

Open `http://127.0.0.1:8000/`. On the first start, the server prints a one-time administrator password for the `admin` account. Save it securely. You can choose the initial password with `ELVORA_ADMIN_PASSWORD` before the first start; it must be at least 14 characters. The password is stored as a scrypt hash in `data/elvora.sqlite3`.

Open `/portal.html` to sign in as administrator. New interns are created in the portal. Their email, intern ID, and a generated password are shown to the administrator. Interns sign in at `/intern-course.html` with their email or intern ID and password.

Enquiries are stored in the database and listed under **View Enquiries** in the portal. Optional SMTP notification uses `ELVORA_SMTP_HOST`, `ELVORA_SMTP_PORT`, `ELVORA_SMTP_USER`, `ELVORA_SMTP_PASSWORD`, `ELVORA_SMTP_FROM`, and `ELVORA_NOTIFY_EMAIL`.

The server binds to `127.0.0.1` by default. Set `ELVORA_HOST` and `ELVORA_PORT` if needed. For public hosting, put the server behind an HTTPS reverse proxy and protect the database directory with operating system permissions. Back up `data/elvora.sqlite3` while the server is stopped, or use SQLite's backup command. The portal's JSON export includes staff records; it is not a complete database backup.

Python practice code runs in a fresh sandboxed browser worker using [Pyodide](https://pyodide.org/en/stable/usage/webworker.html). The first run downloads a Python runtime from jsDelivr and needs internet access. JavaScript examples run in a separate worker. The 42 exercises include 24 Python core, 6 AI, 6 JavaScript web and 6 cloud simulations. Their private solutions/checks are validated by the test suite. Exercise completion requires mentor review.

Each lesson has learning goals, a real application, a common mistake, and a four-step path. Every track includes runnable exercises and project deliverables. AI and cloud exercises are local simulations and do not provision external services. Completing a module requires approved practice, its knowledge check, and a saved takeaway. Interns resume the last track and module they opened. On narrow screens, the curriculum list can be expanded when needed.

## Verify

```powershell
python -m unittest discover -s tests -v
node --check assets/js/main.js
node --check assets/js/portal.js
node --check assets/js/course.js
```

The site uses no Node packages or Python packages beyond the standard library. The optional audio generator needs a Sarvam API key and network access; its generated WAV files are already included.

Current implementation coverage and production dependencies:
[FEATURE_IMPLEMENTATION_STATUS.txt](FEATURE_IMPLEMENTATION_STATUS.txt).
Original findings: [FEATURE_AUDIT_ORIGINAL.txt](FEATURE_AUDIT_ORIGINAL.txt).
