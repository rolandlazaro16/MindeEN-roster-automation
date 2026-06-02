# Minden Roster Automation (MRA)

Production-ready roster management for security companies — web dashboard, REST API, database, real-time alerts.

## Stack

- **API:** NestJS + Prisma + Socket.io
- **Web:** Next.js 14 + next-intl (SW/EN) + FullCalendar
- **Database:** PostgreSQL (production) or SQLite (local dev)

## Configuration

Copy `.env.example` to `.env` and `apps/api/.env`. All secrets and URLs come from environment variables — nothing is hardcoded in the application.

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL or SQLite connection |
| `JWT_SECRET` | Auth signing (min 32 chars in production) |
| `WEB_ORIGIN` | CORS / WebSocket allowed origin |
| `LATE_THRESHOLD_MINUTES` | Minutes after shift start before late alert |
| `NOTIFICATION_PROVIDER` | `none`, `log`, or `twilio` |
| `SEED_*` | First-time admin creation (see below) |
| `NEXT_PUBLIC_*` | Web API URL, app name, locale |

## Quick start (development)

```bash
npm install
cd apps/api
npx prisma db push
# Set SEED_DATABASE=true and SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in apps/api/.env
npm run db:seed
cd ../..
npm run dev
```

Open http://localhost:3000/sw/login and sign in with the admin credentials you set in `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

## Production

1. Use PostgreSQL: `DATABASE_URL=postgresql://...`
2. Set `NODE_ENV=production`
3. Set strong `JWT_SECRET` (32+ characters)
4. Set `WEB_ORIGIN` to your dashboard URL
5. Set `NOTIFICATION_PROVIDER=twilio` and Twilio credentials for SMS
6. Do **not** set `SEED_DATABASE=true` on production deploys after initial setup

## Screens

1. Dashboard — metrics, live alerts, attendance chart  
2. Roster calendar — assignments by site (drag-and-drop)  
3. Guards, Sites, Shifts — full CRUD  
4. Standby pool — geographic replace + notifications  
5. Reports — attendance & timesheets (CSV)  
6. Users (Admin) — manage dashboard accounts  

## First-time setup workflow

1. Run seed once to create admin user  
2. Login → add **Shifts** (e.g. Day 06:00–18:00, Night 18:00–06:00)  
3. Add **Sites** with GPS geofence  
4. Add **Guards**  
5. Build **Roster** on the calendar  
6. Add more **Users** under Admin → Users  
