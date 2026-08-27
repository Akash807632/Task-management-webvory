# TaskBoard - Internal Task & Management Dashboard

A small internal tool for teams to create, assign and track tasks. Built with React + FastAPI.

## Features

- Dashboard with task counts (total, pending, in progress, completed, overdue, assigned to me)
- Full task management: create, edit, delete, assign, priorities, due dates, statuses
- Task list with search, filters (status/priority/assignee), sorting and pagination - all done on the backend
- Task details page with comments, file attachments and an activity timeline
- Kanban board with drag and drop between status columns
- Login/registration with JWT auth and role based access (admin/member)
- In-app notifications (assignment, comments, status changes, overdue reminders)
- Admin-only audit log of everything that happens in the workspace
- External API integration (contractor directory pulled from randomuser.me)
- Dark mode
- Background job that flags overdue tasks once an hour
- Automated tests for backend and frontend
- Swagger API docs at `/docs`
- Docker setup

## Tech stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router
- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic
- **Database:** PostgreSQL (SQLite fallback for quick local runs)
- **Tests:** pytest, vitest + testing-library

## Project structure

```
├── backend/
│   ├── main.py            # app entry, CORS, background job
│   ├── database.py        # engine + session
│   ├── config.py          # env based settings
│   ├── seed.py            # demo data
│   ├── models/            # SQLAlchemy models
│   ├── schemas/           # Pydantic request/response schemas
│   ├── repositories/      # db queries
│   ├── services/          # business logic
│   ├── routes/            # API endpoints
│   ├── utils/             # jwt, password hashing, auth dependencies
│   └── tests/             # pytest suite
├── frontend/
│   └── src/
│       ├── components/    # reusable UI (Button, Modal, Table, badges, ...)
│       ├── pages/         # route pages
│       ├── services/      # api client wrappers
│       ├── hooks/         # useAuth, useTheme, useDebounce
│       └── utils/         # constants, date helpers
└── docker-compose.yml
```

## Getting started

### Option A: Docker (easiest)

```bash
docker compose up --build
```

Then seed the demo data:

```bash
docker compose exec backend python seed.py
```

- App: http://localhost:3000
- API docs: http://localhost:8000/docs

### Option B: run locally

**Backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # windows (source venv/bin/activate on mac/linux)
pip install -r requirements.txt
python seed.py               # creates tables + demo data
uvicorn main:app --reload
```

Without any configuration this uses a local SQLite file (`taskapp.db`), so it just works.
To use PostgreSQL instead, copy `.env.example` to `.env` and set:

```
DATABASE_URL=postgresql+psycopg://taskapp:taskapp@localhost:5432/taskapp
```

(you can start just the database with `docker compose up -d db`)

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 - the dev server proxies `/api` to the backend on port 8000.

### Demo login

The seed script creates 5 users, all with password `password123`:

| Email | Role |
|---|---|
| akash@example.com | admin |
| priya@example.com | member |
| rohit@example.com | member |
| sneha@example.com | member |
| arjun@example.com | member |

## Environment variables

**Backend** (`backend/.env`, all optional)

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./taskapp.db` | any SQLAlchemy url, use `postgresql+psycopg://...` for Postgres |
| `SECRET_KEY` | dev key | JWT signing key, change in production |
| `TOKEN_EXPIRE_MINUTES` | `1440` | token lifetime |
| `UPLOAD_DIR` | `backend/uploads` | where attachments are stored |

**Frontend** (`frontend/.env`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | empty | backend base url; leave empty to use the dev proxy |

## Database

Tables are created automatically on startup. Main tables:

- **users** - id, name, email, password_hash, role, created_at
- **tasks** - id, title, description, status, priority, assigned_to (FK users), created_by (FK users), due_date, created_at, updated_at
- **comments** - id, task_id (FK), user_id (FK), comment, created_at
- **activity_logs** - id, user_id (FK), task_id (FK, nullable), action, details, created_at - doubles as the per-task timeline and the global audit log
- **attachments** - id, task_id (FK), user_id (FK), filename, stored_name, size, created_at
- **notifications** - id, user_id (FK), task_id (FK, nullable), message, is_read, created_at

A task belongs to at most one assignee; comments, attachments and activity entries cascade-delete with their task.

## API overview

Interactive docs at http://localhost:8000/docs. All endpoints except register/login need a `Authorization: Bearer <token>` header.

| Method | Endpoint | Notes |
|---|---|---|
| POST | `/api/auth/register` | create account, returns token |
| POST | `/api/auth/login` | returns token |
| GET | `/api/auth/me` | current user |
| GET | `/api/tasks` | supports `search`, `status`, `priority`, `assignee`, `sort_by`, `sort_order`, `page`, `limit` |
| POST | `/api/tasks` | create task |
| GET/PUT/DELETE | `/api/tasks/{id}` | delete is admin-or-creator only |
| PATCH | `/api/tasks/{id}/status` | used by the kanban board |
| GET/POST | `/api/tasks/{id}/comments` | |
| GET | `/api/tasks/{id}/activity` | task timeline |
| GET/POST | `/api/tasks/{id}/attachments` | upload is multipart, max 5 MB |
| GET | `/api/attachments/{id}/download` | |
| DELETE | `/api/attachments/{id}` | admin or uploader only |
| GET | `/api/users` | |
| POST | `/api/users` | admin only |
| GET | `/api/dashboard` | counts for the dashboard cards |
| GET | `/api/notifications` | + `PATCH .../{id}/read` and `PATCH .../read-all` |
| GET | `/api/audit-logs` | admin only, paginated |
| GET | `/api/external/users` | proxied from randomuser.me with a 5 minute cache |

Example:

```
GET /api/tasks?status=in_progress&priority=high&search=shopify&page=1&limit=20
```

## Running tests

```bash
# backend (16 tests)
cd backend
venv\Scripts\python -m pytest tests/

# frontend (component tests)
cd frontend
npm test
```

## Assumptions

- Public registration always creates a `member`; only admins can create other admins (via Team > Add User).
- Any logged-in user can create/edit tasks, but deleting a task is limited to admins and the task's creator.
- Attachments are stored on local disk (a volume in docker), which is fine for an internal tool of this size.
- Notifications are polled every 30s instead of websockets to keep things simple.
- The external API (randomuser.me) needs no key; responses are cached for 5 minutes to respect their rate limits.
