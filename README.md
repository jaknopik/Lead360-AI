# Lead360 AI

Lead360 is a sales workspace with persistent contacts, companies, deals, tasks, lists, meeting records, message drafts, sequences, and automation definitions. It starts empty.

## Use on GitHub Pages

Open the published site. Records are stored in IndexedDB in the current browser on the current device. Browser storage is not an account or a shared database. Clearing site data removes it. Export CSV files from each record view to keep copies.

## Run a shared server

Install Python 3.11 or newer and run from the repository root.

    python server.py

Open http://127.0.0.1:8080 and create a workspace. The server stores its SQLite database in `data/lead360.sqlite3`. Set `LEAD360_DB` to change the location. Set `HOST` and `PORT` to change the listening address. Use a persistent volume for the database and backups.

For an HTTPS deployment, configure a TLS reverse proxy, set `LEAD360_SECURE_COOKIE=1`, and set `HOST=0.0.0.0` when needed. To connect a separately hosted frontend, set `LEAD360_ALLOWED_ORIGINS` to the exact frontend origin and select the server in Workspace connection. Browser third-party cookie restrictions can prevent cross-site sign-in. Hosting the frontend and API on the same origin is recommended.

## Scope

Search currently filters saved records. The assistant uses local keyword matching. Sequences and automations are editable definitions and do not send messages or execute jobs. Live enrichment, AI models, telephony, email delivery, billing, calendar synchronization, and licensed contact data require provider integrations. Verification of email syntax does not establish deliverability.

The server is an initial single-process implementation. Before a public commercial launch, add managed database infrastructure, email verification and password recovery, team authorization, abuse controls, monitoring, backups, and security review. GitHub Pages cannot run the Python server.

## Operating manual

See [Lead360 AI Operating Manual](docs/OPERATING-MANUAL.md) for workflows, setup, administration and troubleshooting.
