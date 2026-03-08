# Medical System

Backend webhook API, frontend dashboard for patient sessions, and demo EHR app to send events.

---

## Quick start

**1. Install** (from project root; use `;` instead of `&&` on Windows PowerShell):

```bash
npm install
cd backend; npm install; cd ..
cd frontend; npm install; cd ..
cd demo-ehr; npm install; cd ..
```

**2. Run**

```bash
npm run dev
```

- Backend: http://localhost:3001  
- Frontend: http://localhost:5173  
- Demo EHR: http://localhost:5174  

**3. Test**

```bash
npm run test
```

Or run `npm run test:backend`, `npm run test:frontend`, or `npm run test:demo-ehr` separately.

---

## Project layout

| Folder      | Purpose |
|------------|---------|
| `backend/` | Node.js + Express + TypeScript. Webhook for events; REST for snapshot/patients/sessions. In-memory store. |
| `frontend/`| React dashboard. Polls `/api/snapshot`; session table; toasts for events, duplicates, and conflicts. |
| `demo-ehr/`| Sends webhook events (manual or auto). Uses same 6 session types as frontend table. |

---

## Commands (project root)

| Command | Description |
|---------|-------------|
| `npm run dev` | Backend + frontend + demo-ehr |
| `npm run dev:backend` | Backend only |
| `npm run dev:frontend` | Frontend only |
| `npm run dev:demo-ehr` | Demo EHR only |
| `npm run build` | Build all three |
| `npm run test` | Run all tests |
| `npm run test:backend` | Backend Jest tests |
| `npm run test:frontend` | Frontend Vitest tests |
| `npm run test:demo-ehr` | Demo EHR Vitest tests |

---

## API

### Webhook: POST `/webhooks/events`

Body:

```json
{
  "event": "session.completed" | "session.no_show" | "patient.discharged",
  "idempotencyKey": "optional-string",
  "payload": { ... }
}
```

Responses:

| Status | Body | Meaning |
|--------|------|---------|
| 202 | `{ "received": true, "duplicate": false }` | Event accepted and applied |
| 200 | `{ "received": true, "duplicate": true }` | Duplicate (same `idempotencyKey`), not applied |
| 200 | `{ "received": true, "duplicate": false, "conflict": true, "conflictReason": "..." }` | Invalid request (e.g. session for discharged patient; completed→no_show) |
| 200 | `{ "received": true, "duplicate": false, "ignored": true, "ignoredReason": "..." }` | Ignored (e.g. session already completed duplicate) |
| 400 | `{ "error": "..." }` | Validation error (missing/invalid event or payload) |
| 500 | `{ "error": "..." }` | Server error |

### Event payloads

- **session.completed:** `{ "patientId", "sessionId", "completedAt", "summary?" }`
- **session.no_show:** `{ "patientId", "sessionId", "scheduledAt", "reason?" }`
- **patient.discharged:** `{ "patientId", "dischargedAt", "reason?" }`

### REST (frontend)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/snapshot` | `{ patients, sessions, lastDuplicateAt?, lastConflictAt?, lastConflictPatientId?, lastConflictSessionId?, lastConflictCode? }` |
| GET | `/api/patients` | List patients |
| GET | `/api/sessions` | List sessions |
| GET | `/health` | `{ "status": "ok" }` |

---

## Session and patient rules

- **Patient status:** active or discharged. Session events for a **discharged** patient are rejected (conflict).
- **Session status:** scheduled → completed, scheduled → no_show, no_show → completed are allowed. **completed → no_show** is not allowed (conflict).
- **Duplicate:** same `idempotencyKey` used twice returns duplicate; session already completed / already no_show / patient already discharged returns ignored.

---

## Troubleshooting

**Port 3001 in use**

```bash
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

Or run backend on another port: `set PORT=3005` then `npm run dev` (frontend/demo-ehr may need to target that port).

**Frontend or demo-ehr won’t load**

- Run `npm install` in `frontend` and `demo-ehr`.
- Start the backend first so the frontend can load data.
- If demo-ehr shows “Connection Refused,” ensure the backend is running and nothing else is using port 5174.
