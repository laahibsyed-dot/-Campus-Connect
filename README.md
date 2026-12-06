# Campus Connect — College Event Management

A runnable MERN starter application for college event management.

## Features
- Student/coordinator/admin role-aware starter authentication
- Event listing, event creation, and event details
- Individual event registration with MongoDB transaction-based seat reservation
- Duplicate-registration protection
- QR ticket generation and ticket verification/check-in endpoints
- Coordinator dashboard with event and registration counts
- Basic schedule-conflict detection
- Responsive React UI

## Requirements
- Node.js 20+
- MongoDB running as a replica set (transactions require this; MongoDB Atlas works)
- npm

## Run locally

### 1. Backend
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Set `MONGODB_URI` and `JWT_SECRET` in `server/.env`.

### 2. Frontend
Open another terminal:
```bash
cd client
npm install
npm run dev
```
Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Demo setup
Register a user through the UI. To create events, set that user's role to `coordinator` in MongoDB:
```javascript
db.users.updateOne({ email: "your@email.com" }, { $set: { role: "coordinator" } })
```
Log out and back in. Admin role can be assigned similarly.

## Important implementation notes
- Registration uses a MongoDB transaction and an atomic capacity update. A standalone local MongoDB server does not support transactions unless configured as a replica set.
- Team registration, invitations, email notifications, payment processing, production-grade refresh-token rotation, and PDF report export are not implemented in this starter.
- QR payloads contain random bearer tokens. The database stores only SHA-256 hashes. Protect ticket verification endpoints with coordinator authorization in a production deployment.
- This is an educational starter, not a production-ready campus system. Add rate limits, audit logs, robust validation, CSRF protections where applicable, and deployment secrets before real use.

## API overview
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/events`
- `GET /api/events/:id`
- `POST /api/events` (coordinator/admin)
- `POST /api/registrations` (student)
- `GET /api/registrations/my`
- `POST /api/tickets/check-in` (coordinator/admin)
- `GET /api/dashboard/coordinator` (coordinator/admin)

All protected routes require `Authorization: Bearer <token>`.


## QR check-in scanner

Coordinator and admin users can scan a student's ticket from the dashboard using a laptop webcam or a phone camera. The scanner uses the browser camera API through `html5-qrcode`; camera permission is required. Camera access is supported on `localhost` during development and on HTTPS when deployed. On phones, choose the rear-facing camera from the camera selector.

A successful scan validates the QR token against the stored ticket, marks it as used, and updates the coordinator dashboard's checked-in count. Re-scanning a used ticket is rejected. Coordinators can only check in tickets for their own events; admins can check in any event.
