# CareerPilot — Your career. Your roadmap.

CareerPilot is an AI-powered career development and student guidance platform that connects student profiling, PDF resume parsing, career assessment, skill gap analysis, 90-day roadmapping, portfolio project recommendations, and contextual career coaching into one persistent workspace.

---

## Connected 8-Stage Workflow

1. **Discover & Onboard (`/`, `/onboarding`)**: First-visit overview, career categories, and a 5-step onboarding wizard (no password/account required for the MVP). Includes an optional **Sample CS Student → Product Manager** profile loader.
2. **Career Profile (`/profile`)**: Single source of truth for education, career preferences, skills (with proficiency levels), tools, experiences (internships, clubs, leadership, volunteering, hackathons, projects, entrepreneurship, achievements), and weekly learning hours. Tracks calculated profile completion.
3. **AI Resume Analysis (`/resume`)**: Server-side PDF text extraction (`pdfjs-dist` in memory; original PDFs are never stored permanently) + Gemini structured extraction with an editable review screen for selective import without silently overwriting existing profile data.
4. **AI Career Assessment (`/assessment`)**: Grounded suitability observations, strengths, relevant experience, existing/missing competencies, learning priorities, and honest uncertainty notes. Stores timestamped assessment history and flags outdated assessments when the profile changes.
5. **Skill Gap Analysis (`/skills`)**: Compares `Self-reported` and `Gemini-inferred` competencies against role-specific frameworks (`Not started` → `Advanced`). Inline proficiency updates sync back to the profile and flag downstream roadmaps.
6. **90-Day Career Roadmap (`/roadmap`)**: Three connected phases (`Days 1–30: Foundation`, `Days 31–60: Practical Skills`, `Days 61–90: Readiness`) calibrated to weekly study hours, with task completion persistence, phase/status filters, and safe regeneration that preserves completed tasks.
7. **Portfolio Projects (`/projects`)**: Gap-targeted project briefs with implementation steps, deliverables, status tracking (`Recommended`, `Interested`, `In Progress`, `Completed`), and a Student Portfolio showcase.
8. **AI Career Assistant (`/assistant`)**: Conversational coach grounded in the student's live profile, assessment, skill gaps, and roadmap tasks, with persisted chat history.
9. **Unified Dashboard (`/dashboard`)**: Database-calculated progress metrics, phase completion bars, stale-data alerts, and derived next recommended action.

---

## Tech Stack

- **Frontend**: React 19, Vite 6, TypeScript, React Router 7, Lucide React, CSS Design Tokens (see [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md))
- **Backend**: Node.js 24, Express 5, TypeScript, Zod, Multer, `pdfjs-dist`, `express-rate-limit`
- **Database**: SQLite via Node 24 built-in `node:sqlite` (`DatabaseSync`) with 11 relational tables and transactions
- **AI**: Official `@google/genai` SDK (`gemini-3.8-flash` by default, configurable via `GEMINI_MODEL`) with structured JSON schemas and Zod validation

---

## Environment Variables

Copy `.env.example` to `.env` in the project root and set your Gemini API key:

```bash
cp .env.example .env
```

Required / supported variables:

- `GEMINI_API_KEY` — Your Google Gemini API key (kept strictly on the backend)
- `GEMINI_MODEL` — Gemini model name (default: `gemini-3.8-flash`)
- `PORT` — Backend API port (default: `5001`)
- `DATABASE_PATH` — SQLite file path (default: `./data/careerpilot.db`)
- `CLIENT_ORIGIN` — Frontend origin for CORS in development (default: `http://localhost:5173`)

---

## Exact Commands to Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY inside .env

# 3. Start both backend API (port 5001) and frontend dev server (port 5173)
npm run dev
```

Open `http://localhost:5173` in your browser.

### Other Useful Commands

```bash
npm run typecheck   # Typecheck server and client
npm run build       # Build server and client for production
npm test            # Run all backend & frontend automated tests (Vitest)
```

---

## REST API Endpoints

- `GET /api/health` — Server, SQLite, and Gemini configuration status
- `GET /api/profile` / `PUT /api/profile` — Get or save student profile + stale status
- `POST /api/profile/sample` / `DELETE /api/profile` — Load sample profile or reset workspace
- `POST /api/resume/analyze` / `GET /api/resume/latest` — Analyze PDF resume in memory & get latest review
- `POST /api/assessment/generate` / `GET /api/assessment/latest` / `GET /api/assessment/history`
- `GET /api/skills/gaps` / `PUT /api/skills/:id` — List skill gaps & update proficiency
- `POST /api/roadmap/generate` / `GET /api/roadmap/current` / `PATCH /api/tasks/:id`
- `POST /api/projects/recommend` / `GET /api/projects` / `PATCH /api/projects/:id`
- `POST /api/assistant/chat` / `GET /api/assistant/history`
- `GET /api/dashboard` — Aggregated database-driven dashboard summary
