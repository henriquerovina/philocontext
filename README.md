# Philocontext

Upload a philosophy PDF → get rich context (metadata, historical background, study guide).

## Architecture

```
philocontext/
├── client/          # React + Vite frontend (port 5173)
└── server/          # FastAPI backend (port 8000)
```

## Quick Start

**Terminal 1 — Server:**

```bash
cd server
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
# Create .env with your GROQ_API_KEY (see server/.env.example)
uvicorn api:app --reload
# → http://localhost:8000
```

**Terminal 2 — Client:**

```bash
cd client
npm install
npm run dev
# → http://localhost:5173
```

Open `http://localhost:5173` in your browser.

## Optional sign-in (saved studies)

Signing in with Google is optional and only syncs saved studies across devices; without
it, studies stay in the browser's `localStorage`. To enable it:

1. Create a Google Cloud OAuth client (type *Web application*) and add your front-end
   origins (e.g. `http://localhost:5173` and the production URL) under *Authorized JavaScript origins*.
2. Server: set `GOOGLE_CLIENT_ID` and `SESSION_SECRET` (a long random string; without it
   sessions reset on every restart). Set `DATABASE_URL` to Postgres in production; locally
   it defaults to a SQLite file (`server/philocontext.db`).
3. Client: set `VITE_GOOGLE_CLIENT_ID` to the same client id. The button stays hidden until it is set.

Only Google's account id is stored, next to the user's saved studies.

## API keys and free-use limits

Requests use the server's `GROQ_API_KEY` by default, with a per-client daily budget
(`FREE_DAILY_BUDGET`, default 30 points; a full analysis costs 5, a topic view 1).
Users can add their own Groq key in the UI (top right). It is kept in their browser,
sent as an `X-Groq-Key` header, used for that request only, and never stored or logged
by the server. Requests with a key skip the daily budget.

In production set `ALLOWED_ORIGINS` (comma-separated) to your front-end origin(s).
The budget is in-memory, so it resets on restart and is per server process.
