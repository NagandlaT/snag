# Snag — Internal Bug & Test Case Tracker

Snag is a small full-stack web app that replaces an Excel-based bug/test-case
workflow for a team of ~5–10 developers and testers. It supports projects,
issues with an enforced status workflow, test cases with run tracking and
one-click bug creation from a failed test, per-project document storage, and a
dashboard.

> The app name is configurable in one place on each side:
> - Backend: `App:Name` in [`backend/appsettings.json`](backend/appsettings.json)
> - Frontend: `APP_NAME` in [`frontend/src/config.ts`](frontend/src/config.ts)

---

## Tech stack

| Layer     | Tech |
|-----------|------|
| Backend   | ASP.NET Core 8 Web API, Entity Framework Core, SQLite |
| Frontend  | React 18 + TypeScript + Vite, Tailwind CSS, React Router, TanStack Query |
| Storage   | Uploaded files on disk under `backend/uploads/{ProjectKey}/`; metadata in the DB |

---

## Prerequisites

- **.NET SDK 8.0+** — `dotnet --version`
- **Node.js 18+** and npm — `node --version`
- (First run only) the EF Core CLI, if you want to add migrations yourself:
  `dotnet tool install --global dotnet-ef --version 8.0.11`

No database server is needed — SQLite is a single file created automatically.

---

## Running the app

Ports:
- API: **http://localhost:5180** (Swagger at `/swagger`)
- Web: **http://localhost:5173**

### Option A — one command (recommended)

From the repo root:

```bash
npm run install:all   # first time: installs root + frontend deps
npm run dev           # runs API and web together (via concurrently)
```

Then open http://localhost:5173.

### Option B — two terminals

```bash
# Terminal 1 — backend (applies migrations + seeds on first run)
cd backend
dotnet run --launch-profile http

# Terminal 2 — frontend
cd frontend
npm install      # first time only
npm run dev
```

On first backend start the SQLite database is created, the EF migration is
applied automatically, and sample data is seeded (2 projects, 5 users, issues,
test cases). To reset to a clean seeded state, stop the API and delete
`backend/snag.db` (and `-shm`/`-wal` if present), then start it again.

---

## Folder structure

```
Snagit/
├─ Snag.sln
├─ package.json              # root runner (npm run dev -> API + web)
├─ backend/                  # ASP.NET Core Web API (Snag.Api)
│  ├─ Program.cs             # DI, CORS, migrate + seed on startup
│  ├─ appsettings.json       # app name, connection string, CORS origins
│  ├─ Models/                # EF entities + enums
│  ├─ Data/                  # SnagDbContext, DbSeeder
│  ├─ Dtos/                  # request/response DTOs + mapping
│  ├─ Services/              # IssueWorkflow, DisplayIdService, FileStorageService
│  ├─ Middleware/            # global exception handler (clean JSON errors)
│  ├─ Controllers/           # Projects, Users, Issues, TestCases, Documents, Dashboard
│  ├─ Migrations/            # EF Core migrations
│  └─ uploads/               # uploaded files (gitignored)
└─ frontend/                 # Vite + React + TS
   └─ src/
      ├─ config.ts           # APP_NAME + API base URL
      ├─ lib/                # api client, types, badge styles, formatters
      ├─ context/            # AppContext (current project + user, localStorage)
      ├─ components/         # layout, header/switcher, modals, shared UI
      └─ pages/              # Dashboard, Issues, IssueDetail, TestCases, TestCaseDetail, Documents
```

---

## Key behaviours

- **Issue workflow** (enforced server-side in `Services/IssueWorkflow.cs`):
  `New → Assigned → InProgress → Resolved | Invalid`,
  `Resolved → Closed | Reopened`, `Reopened → InProgress`,
  `Closed/Invalid → Reopened`. Invalid transitions return a clear `400`.
  Moving to Resolved stamps `ResolvedAt`; Reopening clears it. Every status or
  assignee change is written to the issue history / audit trail.
- **Display IDs** are per-project sequences: `HAL-0001`, `HAL-TC-1`.
- **Features / areas**: each project has a list of features/components (e.g.
  "Login", "Checkout"). Both **issues and test cases** can be tagged with one
  feature — created on the fly from their forms — and both lists can be filtered
  by feature (the feature is also included in the CSV export).
- **Dashboard drill-down**: the summary cards, priority chips, and assignee bars
  are clickable — each opens the Issues list pre-filtered (via URL query params)
  to matching issues. Includes an "Open (active)" status group (New/Assigned/
  Reopened) and an "Unassigned" assignee filter.
- **"My issues"**: a card on the Dashboard shows how many issues are assigned to
  the current header user (open / total) and links to them; the Issues page also
  has a one-click "My issues" toggle for the same filter.
- **Export to CSV/Excel**: the Issues and Test Cases pages each have an "Export"
  button that downloads the current (filtered) list as a UTF-8 CSV that opens
  cleanly in Excel.
- **Failed test → bug**: recording a `Fail` run exposes "Create linked issue",
  which creates a Bug titled `Test failed: {title}` pre-filled with the test's
  steps and expected result, and links them.
- **Run history**: every test execution is stored (result, tester, timestamp,
  and optional environment / build / note), not just the latest — visible as a
  history table on the test case.
- **Retest loop (QA ↔ dev)**: when a bug is moved to **Resolved**, any test case
  linked to it is flagged **Needs retest**. The tester re-runs it; recording any
  run clears the flag, and a passing retest offers a one-click **Close** of the
  linked issue.
- **Documents**: multipart upload, 25 MB max, allow-list of
  pdf/doc(x)/xls(x)/ppt(x)/txt/md/png/jpg/zip; stored per project on disk.
- **Attachments / screenshots on test cases and issues**: files can be uploaded
  directly on a test case or an issue (drag-drop, file picker, or paste a
  screenshot with Ctrl+V, with an optional caption), and can be attached in the
  New Issue form (uploaded once the issue is created). They show in the detail
  sidebar as a compact numbered list of links (click to open the file; "+ Add",
  drag, or paste to attach) and also appear in the Documents tab with a
  "Linked to" reference —
  the same file in both places, so deleting it removes it everywhere. An issue
  created from a failed test also shows that test's screenshots read-only, so the
  developer sees the tester's evidence without leaving the issue.
- **Current user** is a header picker (no auth) persisted to `localStorage` and
  sent as the reporter/actor on writes. The selected **project** is likewise
  persisted and drives every page.

---

## Switching SQLite → SQL Server / PostgreSQL

The provider is isolated to two spots, so switching is a config + package change:

1. Swap the EF provider package in `backend/Snag.Api.csproj`, e.g.
   `Microsoft.EntityFrameworkCore.SqlServer` or `Npgsql.EntityFrameworkCore.PostgreSQL`.
2. In [`backend/Program.cs`](backend/Program.cs), change
   `options.UseSqlite(connectionString)` to `options.UseSqlServer(...)` /
   `options.UseNpgsql(...)`.
3. Update `ConnectionStrings:Default` in
   [`backend/appsettings.json`](backend/appsettings.json).
4. Regenerate migrations for the new provider:
   ```bash
   cd backend
   dotnet ef migrations remove          # optional: drop the SQLite migration
   dotnet ef migrations add InitialCreate
   ```
   (Enums are stored as strings and cascade rules are provider-agnostic, so the
   model carries over cleanly.)

---

## API summary

Base URL: `http://localhost:5180/api`

- `GET/POST/PUT /projects`, `GET /projects/{id}`
- `GET/POST /users`
- `GET/POST/PUT /issues`, `GET /issues/{id}`,
  `PATCH /issues/{id}/status`, `PATCH /issues/{id}/assignee`,
  `POST /issues/{id}/comments`
- `GET/POST/PUT /testcases`, `GET /testcases/{id}` (includes run history),
  `PATCH /testcases/{id}/run` (accepts optional `note`/`environment`/`build`),
  `POST /testcases/{id}/create-issue`
- `GET/POST /documents`, `GET /documents/{id}/download`, `DELETE /documents/{id}`
- `GET /dashboard?projectId=`

Explore interactively via Swagger at http://localhost:5180/swagger.
