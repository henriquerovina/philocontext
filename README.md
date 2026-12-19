<div align="center">

# 📚 Philocontext

**Upload a philosophy text. Get the context you need to actually read it.**

Metadata, historical background, the argument laid out step by step, and a study guide, generated from a PDF or from just the title and author.

![React](https://img.shields.io/badge/React-Vite%20%2B%20TypeScript-61DAFB?logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![LLM](https://img.shields.io/badge/LLM-any%20OpenAI--compatible%20provider-8A2BE2?logo=openai&logoColor=white)
![Status](https://img.shields.io/badge/status-beta-yellow)

</div>

---

## 🎯 The problem

Primary philosophy texts are hard to start. Kant assumes you know Hume, Hegel assumes you know Kant, and a bare PDF tells you none of that. Students end up with a dozen tabs open before they reach page one.

Philocontext does that preparation for you. Give it a paper and it explains who wrote it, when and why, what the argument is, and how to check that you understood it.

## ✨ What it does

| Feature | What you get |
| --- | --- |
| **Upload or find by name** | Drop in a PDF, or type a title and author and pick the right paper from a list of candidates. |
| **Metadata** | Author, work, period, school of thought and key concepts. |
| **Argument** | The thesis and the premises-to-conclusion structure of the text. |
| **Historical context** | The intellectual and historical background the text responds to. |
| **Study guide** | Concept guide, reading questions and exam-style questions. |
| **Understanding check** | Write what you took from the text and get it evaluated. |
| **Topic view** | A short overview of a philosophical topic, with no upload needed. |
| **Debate practice** | Generated questions and feedback on your answers. |
| **Chapter picker** | For large PDFs, chapters are detected and you choose which range to analyze. |
| **Saved studies** | Kept in your browser, or synced across devices if you sign in with Google. |

## 🏗 Architecture

```mermaid
flowchart LR
    U[Browser<br/>React + Vite] -->|PDF or title + author| A[FastAPI<br/>api.py]
    A --> L[Access control<br/>keys, free limits]
    L --> O[PhilosophyAnalyzer<br/>orchestrator.py]
    O --> P[PDF / image<br/>extractors]
    O --> G[Agents<br/>metadata, history,<br/>argument, exam, topic, debate]
    G --> M[LLM provider<br/>Groq, Gemini, OpenRouter, ...]
    A --> D[(SQLite / Postgres<br/>usage, accounts,<br/>shared analyses)]
```

Each part of the result comes from its own agent in `server/agents/`, run by the orchestrator over the extracted text. Analyses found by name are cached and shared between users.

## 🧠 Technical decisions

| Decision | Reason |
| --- | --- |
| One agent per output section | Each prompt stays small and focused, and one failed section does not sink the whole analysis. |
| Per-agent text caps (2,000 to 8,000 characters) | Cost and latency stay predictable whatever the size of the upload. |
| Limits stored in the database | Free-use counters survive restarts and redeploys. |
| Failed requests are refunded | A bad file or a provider error never uses up someone's free try. |
| Bring-your-own key, kept in the browser | The key is sent per request in headers and is never stored or logged by the server. |
| Provider-agnostic LLM layer | Any OpenAI-compatible endpoint works, and the model is picked from the provider's live model list. |
| Sign-in is optional | Only Google's account id is stored. Without an account everything still works from `localStorage`. |

## ▶ Quick start

**Prerequisites:** Python 3.10+, Node 18+ and an API key from any supported LLM provider (Groq, Gemini and others have free plans).

**Server**

```bash
cd server
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn api:app --reload
# → http://localhost:8000
```

Optionally put a default key in `server/.env` (for example `GROQ_API_KEY=your_key_here`) so requests work without anyone entering one. Otherwise, add your own key in the app's UI (top right) from any supported provider.

**Client**

```bash
cd client
npm install
npm run dev
# → http://localhost:5173
```

Or start both with one command from the repo root:

```bash
./dev.sh
```

## ⚙️ Configuration

### API keys and free-use limits

Requests use the server's `GROQ_API_KEY` by default, with limits stored in the database:

| Who | Limit |
| --- | --- |
| **Visitors** (no account, no key) | `ANON_FREE_INPUTS` full inputs per 24h per IP (default 1: an analysis or a topic view), plus a small `ANON_LIGHT_BUDGET` (default 6 points) for lookups and debate practice. After that they're asked to sign in. |
| **Signed-in people** | A shared daily budget, `FREE_DAILY_BUDGET` (default 30 points). A full analysis costs 5 and a topic view 1. After that they're told Philocontext is a beta and the limit is reached. |
| **Anyone with their own key** | Not limited. |

Uploads are capped at `MAX_UPLOAD_MB` (default 10). Also set the matching constant in `client/src/components/Upload.tsx`.
Visitors are identified by IP (`X-Forwarded-For` behind a proxy), so people sharing one network share the free input.

### Bring your own key

Users can add their own key in the UI (top right) from Groq, Google Gemini, OpenRouter, Cerebras, Mistral or OpenAI (several have free plans), or any other OpenAI-compatible endpoint (HTTPS, public hosts only).

The settings stay in the browser and are sent as `X-LLM-Provider` / `X-LLM-Key` headers (plus optional `X-LLM-Model` / `X-LLM-Base-URL`), used for that request only. Providers live in `server/providers.py`. Unless the person names a model, the server picks one from the provider's live model list (cached for an hour) and falls back to the static default.

### Optional Google sign-in

Signing in only syncs saved studies across devices. To enable it:

1. Create a Google Cloud OAuth client (type *Web application*) and add your front-end origins (e.g. `http://localhost:5173` and the production URL) under *Authorized JavaScript origins*.
2. **Server:** set `GOOGLE_CLIENT_ID` and `SESSION_SECRET` (a long random string; without it sessions reset on every restart). Set `DATABASE_URL` to Postgres in production. Locally it defaults to a SQLite file (`server/philocontext.db`).
3. **Client:** set `VITE_GOOGLE_CLIENT_ID` to the same client id. The button stays hidden until it is set.

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | server | Optional shared default key. Without it, users supply their own in the UI. |
| `ALLOWED_ORIGINS` | server | Comma-separated front-end origins (required in production). |
| `DATABASE_URL` | server | Postgres in production, SQLite by default. |
| `GOOGLE_CLIENT_ID`, `SESSION_SECRET` | server | Optional sign-in. |
| `FREE_DAILY_BUDGET`, `ANON_FREE_INPUTS`, `ANON_LIGHT_BUDGET`, `MAX_UPLOAD_MB` | server | Free-use limits and upload cap. |
| `VITE_GOOGLE_CLIENT_ID` | client | Shows the Google sign-in button. |

## 🗄 Database

SQLAlchemy over **SQLite** by default (a local file, `server/philocontext.db`, so development needs no setup) or **Postgres** in production via `DATABASE_URL`. Tables are created on startup by `init_db()` in `server/db.py`; there are no migrations yet.

| Table | Stores |
| --- | --- |
| `studies` | Saved studies of signed-in users: title, author, work and concepts, keyed by Google account id. |
| `compilations` | Named groups of a user's saved studies. |
| `usage_events` | Each charge against the shared key (who, kind, cost, time), so free limits survive restarts and redeploys. |
| `analysis_cache` | Finished find-by-name analyses shared by everyone who asks for the same reading. Only complete results made with the shared key go in, never anything from an upload. |

## 🔌 API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/analyze` | Analyze an uploaded PDF. |
| `POST` | `/api/detect-chapters` | Find chapters in a large PDF. |
| `POST` | `/api/identify-paper` | Find candidate papers from a title and author. |
| `POST` | `/api/analyze-identified` | Analyze a candidate the user picked. |
| `POST` | `/api/topic-view` | Overview of a philosophical topic. |
| `POST` | `/api/debate/questions` | Generate debate practice questions. |
| `POST` | `/api/debate/evaluate` | Evaluate a debate answer. |
| `GET` | `/api/providers` | List supported LLM providers. |
| `POST` | `/api/validate-key` | Check a user-supplied key. |
| `GET` | `/api/health` | Health check. |

## 📂 Project structure

```
philocontext/
├── client/                  # React + Vite + Tailwind frontend (port 5173)
│   └── src/components/      # Upload, Results, tabs (Argument, History, Study guide), TopicView, ...
├── server/                  # FastAPI backend (port 8000)
│   ├── api.py               # Routes
│   ├── orchestrator.py      # PhilosophyAnalyzer: runs the agents over the text
│   ├── agents/              # One agent per output section
│   ├── extractors/          # PDF and image text extraction
│   ├── providers.py         # LLM provider registry
│   ├── access.py            # Keys and free-use limits
│   ├── db.py                # SQLAlchemy models (SQLite / Postgres)
│   ├── analysis_cache.py    # Shared find-by-name results
│   └── auth.py, accounts.py # Optional Google sign-in and saved studies
├── docs/                    # Agent docs and ADRs
├── render.yaml              # Backend deploy config (Render)
└── dev.sh                   # Run server and client together
```

## 🚀 Deployment

The backend deploys to Render using [`render.yaml`](render.yaml) and the frontend to Vercel (`client/vercel.json`). Set the environment variables above, and `ALLOWED_ORIGINS` to your front-end URL.

## 👤 Author

Built by [Henrique Oliveira](https://github.com/henriquerovina).
