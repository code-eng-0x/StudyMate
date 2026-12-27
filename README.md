# StudyMate

StudyMate is a student productivity workspace for subjects and syllabus, study
tasks, technical skills, DSA practice, and progress analytics.
The repository is structured as a React single-page application and a separate
Express REST API backed by MongoDB.

## Requirements

- Node.js 20 or newer and npm
- MongoDB locally, or a MongoDB Atlas connection string

## Local setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `MONGODB_URI` to your local MongoDB URL or Atlas connection string and
   set `JWT_SECRET` to a unique random value of at least 32 characters.
   The API logs a clear startup error and exits with a nonzero status if either
   value is missing or MongoDB cannot be reached. For Atlas, also check the
   database user's credentials and the deployment IP access list.
3. From the repository root, install dependencies with `npm install`.
4. Start the frontend and API together with `npm run dev`.
5. Open <http://localhost:5173>. The API health check is at
   <http://localhost:5000/api/health>.

The frontend talks to `/api` through the Vite development proxy. Authentication
uses an HTTP-only cookie; credentials and user data are not stored in
`localStorage`. Optional frontend configuration is documented in
`frontend/.env.example`.

### MongoDB

- For local development, run MongoDB Community Server and use the example
  `mongodb://127.0.0.1:27017/studymate` connection string.
- For Atlas, create a database user, configure the deployment IP access list,
  and set `MONGODB_URI` to the Atlas connection string in `backend/.env`.
- Keep `.env` files private. Never use an Atlas credential as a frontend
  environment variable.

## Features and API

- Cookie-based registration, login, logout, protected routes, profile updates,
  and password changes.
- User-scoped subject, unit, topic, task, skill, DSA problem, and
  notification records.
- Automatically calculated dashboard and analytics responses.
- Semester 1–8 official cohort schedules, administrator-approved teacher
  accounts, assigned-class permissions, and teacher cancellation, delay,
  reschedule, and room-change announcements delivered through self-hosted
  Socket.IO.
- In-app deadline, overdue-task, and task-completion notices.
  Class updates are persisted for offline students; no external realtime,
  email, or push service is configured.

### Official shared schedules and Teacher Mode

1. Students set their college, branch, semester, and optional section in
   **Profile settings**. The cohort identity is college + branch + semester +
   section.
2. Administrators publish official cohort classes and assign each class to an
   approved teacher. These shared schedule tools support Teacher/Admin
   workflows.
3. Teacher updates change the official cohort schedule.
4. To create the first administrator, register its account, configure
   `backend/.env`, and run:

   ```sh
   npm run admin:promote --workspace backend -- admin@example.com
   ```

   This command only promotes an existing account in the configured database.
   Sign in again after promotion; the role is loaded from the database.
5. Students request Teacher Mode from Profile settings. An administrator
   approves or declines each request, creates official shared classes, and
   assigns each class to an approved teacher. Teachers can update only classes
   assigned to their account, including moving a scheduled class to a different
   weekday/time in the official schedule.
6. The API hosts Socket.IO on the same port and uses the authenticated
   HTTP-only session cookie to join a student's authorized cohort room. Keep
   `CLIENT_ORIGIN` set to the exact frontend origin in deployment; no external
   realtime-service secret is required.

Existing accounts remain students by default.

The REST API is rooted at `/api`:

| Area | Routes |
| --- | --- |
| Authentication | `POST /auth/register`, `/auth/login`, `/auth/logout`; `GET /auth/me` |
| Account | `GET/PATCH /users/me`; `PATCH /users/me/password` |
| Subjects | `GET/POST /subjects`; `PATCH/DELETE /subjects/:id` |
| Units/topics | `POST /subjects/:subjectId/units`; `PATCH/DELETE /subjects/units/:id`; `POST /subjects/units/:unitId/topics`; `PATCH/DELETE /subjects/topics/:id` |
| Tasks | `GET/POST /tasks`; `PATCH/DELETE /tasks/:id` |
| Teacher Mode | `POST /auth/teacher-request`; `GET /teacher/classes`; `PATCH /teacher/classes/:id/update` |
| Administration | `GET /admin/teachers`; `PATCH /admin/teachers/:id/approval`; `GET/POST /admin/classes`; `PATCH/DELETE /admin/classes/:id` |
| Skills | `GET/POST /skills`; `PATCH/DELETE /skills/:id` |
| DSA | `GET/POST /dsa`; `DELETE /dsa/:id` |
| Progress | `GET /progress/dashboard`, `/progress/analytics` |
| Notifications | `GET /notifications`; `PATCH /notifications/:id` |

## Production deployment

- Deploy the repository as a Node service (for example Render) with build
  command `npm install` and start command
  `npm run start --workspace backend`. Set `MONGODB_URI`, `JWT_SECRET`,
  `CLIENT_ORIGIN`, `NODE_ENV=production`, and `PORT` in the service environment.
- Deploy `frontend/` as a static Vite site (for example Vercel) with build
  command `npm run build` and output directory `dist`. Set the public
  `VITE_API_URL` to the backend origin (for example
  `https://your-service.onrender.com`) for separately hosted frontend/API.
- Set backend `CLIENT_ORIGIN` to the exact deployed frontend origin. The
  backend enables credentialed CORS only for that origin and uses secure
  cross-site cookies in production. Use HTTPS for both deployments.

## Project layout

```text
frontend/    React, React Router, Recharts, Lucide icons, Socket.IO client, Vite
backend/     Express REST API + Socket.IO, Mongoose models, validation, authentication
```

MongoDB and JWT configuration are intentionally not committed. Never put
production secrets in frontend variables or source control.

## Verification

Run `npm test` for API middleware, syllabus progress, and schedule-overlap
tests, `npm run build` for the production frontend bundle, and `npm audit` to
check installed packages. End-to-end registration and persistence checks need
a reachable MongoDB instance and are not simulated with browser storage.
