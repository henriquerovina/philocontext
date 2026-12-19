# Graph Report - philocontext  (2026-12-18)

## Corpus Check
- 88 files · ~48,924 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 653 nodes · 1006 edges · 80 communities (49 shown, 31 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 76 edges (avg confidence: 0.59)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `275400c1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/api.ts
- orchestrator.py
- devDependencies
- devDependencies
- What You Must Do When Invoked
- compilerOptions
- Improve Historical Context & Study Guide Plan
- UnderstandingCheck.tsx
- accounts.py
- TopicView.tsx
- Philocontext Backend
- dev.sh
- UW-LAX Logo Mark
- Philocontext Favicon
- plugin
- Bluesky Icon
- UW-La Crosse Brand Color Palette
- graphify.js
- Philocontext Favicon
- UWLAX Gold Accent Color
- Documentation Icon
- Documentation Icon
- Philocontext HTML Entry
- Bluesky Icon
- Discord Icon
- GitHub Icon
- X (Twitter) Icon
- philo-frontend HTML Entry
- Vite Template (philo-frontend)
- groq
- Pillow
- pydantic
- pypdf
- pytesseract
- python-dotenv
- python-multipart
- uvicorn
- graphify reference: extra exports and benchmark
- BaseAgent
- graphify reference: query, path, explain
- graphify reference: add a URL and watch a folder
- graphify reference: commit hook and native CLAUDE.md integration
- graphify reference: incremental update and cluster-only
- Results.tsx
- graphify reference: GitHub clone and cross-repo merge
- graphify reference: transcribe video and audio
- HistoryTab.tsx
- extraction-spec.md
- studies.ts
- vercel.json
- What You Must Do When Invoked
- api.py
- graphify reference: extra exports and benchmark
- StudyGuideTab.tsx
- Agent skills
- Issue tracker: GitHub
- graphify reference: query, path, explain
- Domain Docs
- ArgumentTab.tsx
- ChapterPicker.tsx
- CandidatePicker.tsx
- graphify reference: add a URL and watch a folder
- graphify reference: commit hook and native CLAUDE.md integration
- graphify reference: incremental update and cluster-only
- Upload.tsx
- graphify reference: GitHub clone and cross-repo merge
- graphify reference: transcribe video and audio
- graphify
- .claude/skills/graphify/references/extraction-spec.md
- triage-labels.md

## God Nodes (most connected - your core abstractions)
1. `PhilosophyAnalyzer` - 31 edges
2. `BaseAgent` - 23 edges
3. `compilerOptions` - 15 edges
4. `StudyRow` - 15 edges
5. `CompilationRow` - 15 edges
6. `_KeyProbe` - 14 edges
7. `import_library()` - 13 edges
8. `What You Must Do When Invoked` - 12 edges
9. `What You Must Do When Invoked` - 12 edges
10. `CamelModel` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Philocontext` --conceptually_related_to--> `Improve Historical Context & Study Guide Plan`  [INFERRED]
  README.md → .opencode/plans/improve-history-study-guide.md
- `Philocontext` --references--> `Graphify Usage Rules`  [INFERRED]
  README.md → AGENTS.md
- `Results()` --calls--> `saveStudy()`  [EXTRACTED]
  client/src/components/Results.tsx → client/src/lib/studies.ts
- `_KeyProbe` --uses--> `LLMKeyError`  [INFERRED]
  server/api.py → server/access.py
- `PhilosophyAnalyzer` --uses--> `LLMKeyError`  [INFERRED]
  server/orchestrator.py → server/access.py

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Improve History Study Guide Workstream** — _opencode_plans_improve_history_study_guide_plan, _opencode_plans_improve_history_study_guide_historical_context, _opencode_plans_improve_history_study_guide_study_guide, _opencode_plans_improve_history_study_guide_history_agent, _opencode_plans_improve_history_study_guide_exam_agent [EXTRACTED 1.00]
- **Philocontext Analysis Pipeline** — server_readme_philoparser, server_readme_metadata_agent, server_readme_history_agent, server_readme_exam_agent, server_readme_philosophy_analyzer [EXTRACTED 1.00]
- **Social Platform Link Icons** — client_public_icons_bluesky_icon, client_public_icons_discord_icon, client_public_icons_github_icon, client_public_icons_x_icon [EXTRACTED 1.00]
- **Philocontext UI Icon Sprite** — client_public_icons_bluesky_icon, client_public_icons_discord_icon, client_public_icons_github_icon, client_public_icons_x_icon, client_public_icons_documentation_icon, client_public_icons_social_icon [EXTRACTED 1.00]
- **Social Media Brand Icons** — server_philo_frontend_public_icons_bluesky_icon, server_philo_frontend_public_icons_discord_icon, server_philo_frontend_public_icons_github_icon, server_philo_frontend_public_icons_x_icon [EXTRACTED 1.00]
- **UWLAX Brand Color Element** — uwlax_pallete_p_decorative_p, uwlax_pallete_p_gold_accent, uwlax_pallete_p_brand_palette [INFERRED 0.95]

## Communities (80 total, 31 thin omitted)

### Community 0 - "types/api.ts"
Cohesion: 0.17
Nodes (11): ArgumentReconstruction, ArgumentThesis, ChapterDetectionResult, Conclusion, Fallacy, HistoricalSection, IdentifyCandidatesResponse, PhilosopherQuote (+3 more)

### Community 1 - "orchestrator.py"
Cohesion: 0.08
Nodes (45): ArgumentAnalysis, ChapterDetectionResult, _KeyProbe, ImageParser, _build_chapter_list(), PhiloParser, Walks every page's first few lines looking for conservative chapter-heading, 1-indexed, inclusive. Span is capped at MAX_PDF_PAGES as a safety ceiling. (+37 more)

### Community 2 - "devDependencies"
Cohesion: 0.05
Nodes (43): dependencies, framer-motion, react, react-dom, devDependencies, autoprefixer, eslint, @eslint/js (+35 more)

### Community 3 - "devDependencies"
Cohesion: 0.05
Nodes (41): dependencies, react, react-dom, @tailwindcss/postcss, devDependencies, autoprefixer, eslint, @eslint/js (+33 more)

### Community 4 - "What You Must Do When Invoked"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 5 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowSyntheticDefaultImports, esModuleInterop, isolatedModules, jsx, lib, module, moduleResolution (+13 more)

### Community 6 - "Improve Historical Context & Study Guide Plan"
Cohesion: 0.28
Nodes (9): ExamAgent, HistoricalContext Model, HistoryAgent, Improve Historical Context & Study Guide Plan, StudyGuide Model, Graphify Usage Rules, Client/Server Architecture, Philocontext (+1 more)

### Community 7 - "UnderstandingCheck.tsx"
Cohesion: 0.28
Nodes (8): ResultsProps, getSpeechRecognition(), Stage, UnderstandingCheck(), UnderstandingCheckProps, AnalysisResult, AnswerEvaluation, DebateQuestion

### Community 8 - "accounts.py"
Cohesion: 0.11
Nodes (42): DeclarativeBase, delete, CamelModel, _compilation_out(), CompilationIn, CompilationOut, ConceptIn, _count() (+34 more)

### Community 9 - "TopicView.tsx"
Cohesion: 0.50
Nodes (3): TopicViewProps, Objection, TopicView

### Community 10 - "Philocontext Backend"
Cohesion: 0.17
Nodes (15): API Proxy, Philocontext Client, Vite, BaseAgent, Backend Config (config.py), ExamAgent, FastAPI API (api.py), HistoryAgent (+7 more)

### Community 12 - "UW-LAX Logo Mark"
Cohesion: 0.47
Nodes (6): UW-LAX Brand Identifier Text, UW-LAX Eagle Crest Emblem, UW-LAX Primary Maroon (#73253D), UW-LAX Secondary Gray (#A6AAAD), Traditional Collegiate Seal Design Style, UW-LAX Logo Mark

### Community 13 - "Philocontext Favicon"
Cohesion: 0.40
Nodes (5): Brand Purple Color (#863bff), Display P3 Wide Gamut Color, Glow and Lighting Effect, Philocontext Favicon, Stylized Geometric Logo Mark

### Community 14 - "plugin"
Cohesion: 0.40
Nodes (4): plugin, $schema, @dietrichgebert/ponytail, .opencode/plugins/graphify.js

### Community 15 - "Bluesky Icon"
Cohesion: 1.00
Nodes (4): Bluesky Icon, Discord Icon, GitHub Icon, X (Twitter) Icon

### Community 16 - "UW-La Crosse Brand Color Palette"
Cohesion: 0.50
Nodes (4): UW-La Crosse Brand Color Palette Variant, Gray Secondary Color, Maroon Primary Color (#83151d), UW-La Crosse Brand Color Palette

### Community 18 - "Philocontext Favicon"
Cohesion: 0.67
Nodes (3): Philocontext Favicon, Philocontext Brand Mark, Brand Purple (#863bff)

### Community 19 - "UWLAX Gold Accent Color"
Cohesion: 0.67
Nodes (3): UW-La Crosse Brand Palette, Gold Decorative Letter P, UWLAX Gold Accent Color

### Community 47 - "graphify reference: extra exports and benchmark"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 48 - "BaseAgent"
Cohesion: 0.08
Nodes (14): ABC, Groq, LLMKeyError, Exception, The user-supplied Groq key was rejected., ArgumentAgent, BaseAgent, The requester's own client when they brought a key, else the shared one. (+6 more)

### Community 49 - "graphify reference: query, path, explain"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 50 - "graphify reference: add a URL and watch a folder"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 51 - "graphify reference: commit hook and native CLAUDE.md integration"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 52 - "graphify reference: incremental update and cluster-only"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

### Community 53 - "Results.tsx"
Cohesion: 0.24
Nodes (7): AuthorPhoto, getInitials(), MetadataTab(), Results(), useAuthorPhoto(), Tab, TabsProps

### Community 58 - "studies.ts"
Cohesion: 0.11
Nodes (41): App(), AccountMenu(), CLIENT_ID, GoogleIdentity, loadGoogleIdentity(), Window, ApiKeySettings(), StudyManager() (+33 more)

### Community 60 - "What You Must Do When Invoked"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 61 - "api.py"
Cohesion: 0.09
Nodes (34): exception_handler, JSONResponse, bind_user_key(), _Budget, client_id(), llm_access(), Request, Who is calling, whose Groq key pays for it, and how much the shared key allows. (+26 more)

### Community 62 - "graphify reference: extra exports and benchmark"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 63 - "StudyGuideTab.tsx"
Cohesion: 0.33
Nodes (3): StudyGuideTabProps, OpenGuide, StudyGuide

### Community 64 - "Agent skills"
Cohesion: 0.29
Nodes (5): Agent skills, Domain docs, graphify, Issue tracker, Triage labels

### Community 65 - "Issue tracker: GitHub"
Cohesion: 0.29
Nodes (6): Conventions, Issue tracker: GitHub, Pull requests as a triage surface, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 66 - "graphify reference: query, path, explain"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 67 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 68 - "ArgumentTab.tsx"
Cohesion: 0.50
Nodes (3): ArgumentTabProps, SectionId, ArgumentAnalysis

### Community 69 - "ChapterPicker.tsx"
Cohesion: 0.47
Nodes (5): ChapterPicker(), ChapterPickerProps, ChapterRange, customRangeError(), ChapterInfo

### Community 71 - "graphify reference: add a URL and watch a folder"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 72 - "graphify reference: commit hook and native CLAUDE.md integration"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 73 - "graphify reference: incremental update and cluster-only"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

## Knowledge Gaps
- **230 isolated node(s):** `$schema`, `.opencode/plugins/graphify.js`, `@dietrichgebert/ponytail`, `name`, `private` (+225 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **31 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `PhilosophyAnalyzer` connect `orchestrator.py` to `BaseAgent`, `api.py`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Why does `BaseAgent` connect `BaseAgent` to `orchestrator.py`, `api.py`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Are the 21 inferred relationships involving `PhilosophyAnalyzer` (e.g. with `_KeyProbe` and `LLMKeyError`) actually correct?**
  _`PhilosophyAnalyzer` has 21 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `BaseAgent` (e.g. with `ArgumentAgent` and `LLMKeyError`) actually correct?**
  _`BaseAgent` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `StudyRow` (e.g. with `CamelModel` and `CompilationIn`) actually correct?**
  _`StudyRow` has 9 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `.opencode/plugins/graphify.js`, `@dietrichgebert/ponytail` to the rest of the system?**
  _230 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `orchestrator.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07629288274449565 - nodes in this community are weakly interconnected._