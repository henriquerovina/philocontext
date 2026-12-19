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

Requests use the server's `GROQ_API_KEY` by default, with limits that are stored in the
database (so they survive restarts):

- **Visitors** (no account, no key) get `ANON_FREE_INPUTS` full inputs per 24h per IP
  (default 1: an analysis or a topic view), plus a small `ANON_LIGHT_BUDGET` (default 6 points)
  for lookups and debate practice. After that they're asked to sign in.
- **Signed-in people** share a daily budget (`FREE_DAILY_BUDGET`, default 30 points; a full analysis
  costs 5, a topic view 1). After that they're told Philocontext is a beta and the limit is reached.
- **Anyone with their own API key** is not limited.

Requests that fail on our side (or are rejected, e.g. a bad file) are refunded, so they don't use up a free try.
Uploads are capped at `MAX_UPLOAD_MB` (default 10; also set the matching constant in `client/src/components/Upload.tsx`).
The amount of text sent to the model is already capped per agent (2,000 to 8,000 characters), regardless of file size.

Users can add their own key in the UI (top right) from Groq, Google Gemini, OpenRouter,
Cerebras, Mistral or OpenAI (several have free plans), or any other OpenAI-compatible
endpoint (HTTPS, public hosts only). The settings are kept in their browser, sent as
`X-LLM-Provider` / `X-LLM-Key` (plus optional `X-LLM-Model` / `X-LLM-Base-URL`) headers, used
for that request only, and never stored or logged by the server. Requests with a key skip these limits. Providers live in `server/providers.py`. Unless the person names a model, the server picks one from the provider's live model list (cached for an hour), falling back to the static default there.

In production set `ALLOWED_ORIGINS` (comma-separated) to your front-end origin(s).
Visitors are identified by IP (`X-Forwarded-For` behind a proxy), so people sharing one network share the free input.
