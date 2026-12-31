# HireDesk Frontend

The web app for candidates and recruiters, built with React, TypeScript, Vite, Tailwind CSS and Redux Toolkit (RTK Query). It talks to the Python backend in `backend_python`.

- **Candidates** find jobs, apply with their CV, rate their skills, take an assessment, share interview times and do a voice interview.
- **HR and admins** manage jobs, review applicants and test reports, schedule interviews and see figures and audit logs.

## Run it locally

You need Node.js 18 or newer.

1. Copy `.env.example` to `.env`:
   ```env
   VITE_BACKEND_URL=http://localhost:8001
   VITE_PREMIUM_UPGRADE_ENABLED=false
   ```
   Keep `VITE_PREMIUM_UPGRADE_ENABLED` in step with the backend's `PREMIUM_SELF_UPGRADE_ENABLED`.
2. Install and start:
   ```bash
   npm install
   npm run dev
   ```
   The app opens at `http://localhost:5174/`.

| Command | What it does |
| --- | --- |
| `npm run build` | Checks types and builds into `dist/` |
| `npm run lint` | Checks the code style |
| `npm test` | Runs the tests |

If npm reports `Cannot find module` because the project path contains `&`, run `node scripts/fix-bins.js` once.

## Docker

The `Dockerfile` has a `dev` stage that updates the page when code changes and a `production` stage (the default) that serves the built app with Nginx.

```bash
docker build --build-arg VITE_BACKEND_URL=https://your-backend.example.com -t hiredesk-web .
docker run -p 5174:5174 hiredesk-web
```

The backend address is written into the app when it is built, so a new address needs a new build. `.env` is not used by the image.

To run the frontend and backend together with live updates, use this from the folder that holds both projects:

```bash
docker compose -f docker-compose.dev.yml up --watch
```

GitHub Actions (`.github/workflows/ci.yml`) runs lint and tests and builds the production image for every pull request and every change to `main`.

## Folder structure

```text
src/
  components/common/   Reusable building blocks: Button, Input, Alert, Badge, DataTable, ...
  components/layout/   Page frames: DashboardLayout, Sidebar, Header, AuthLayout, ...
  features/<feature>/  One folder each for auth, jobs, candidates, assessments, interviews and hr
    components/        Parts used by the feature's pages
    pages/             One file per route
    hooks/             State and actions
    services/          API calls
    types/ validations/ utils/
  hooks/               Hooks shared by several features
  routes/              Route table and access rules
  services/            API client, endpoint paths and session handling
  store/               Redux store
  styles/              Global styles and colours
  types/ utils/        Shared types, constants and helpers
```

Conventions:

- Every API path is in `services/endpoints.ts`.
- Status names and colours are in `utils/constants.ts` and shown with `StatusBadge`.
- Colours come from the variables in `styles/globals.css`. The app has a light theme only.
