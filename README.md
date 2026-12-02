# Focus — Study Timer & Pomodoro

A calm study workspace with Todoist-style tasks, a Pomodoro timer, and automatic study-hour tracking.

## Features
- Inbox, Today, Upcoming, Completed and project views
- Tasks with priority, due date, notes and planned focus sessions
- 25/5 Pomodoro timer with automatic session logging and long breaks
- Study hours: today, this week, 7-day chart and streak
- Everything saved locally in the browser

## Run
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Accounts and database
The app now has email/password accounts. Passwords are hashed with bcrypt and the small database is a JSON file (`DATA_DIR/db.json`) protected by JWT auth. Each user has private tasks and study hours.

## Deploy on Railway
1. Create a new Railway project from this GitHub repo.
2. Add a volume mounted at `/data`.
3. Add variables:
   - `JWT_SECRET` — a long random string
   - `DATA_DIR=/data`
4. Generate a public domain.
5. Open the domain, create an account, and start studying.
