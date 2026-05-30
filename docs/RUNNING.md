# ▶️ Running EasyLearn locally — the quick reference

The short, practical guide for day-to-day local development, plus fixes for the
errors you're most likely to hit. (For the full overview see the
[README](../README.md); for the two run modes see
[ARCHITECTURE.md §2b](ARCHITECTURE.md).)

---

## The one thing to understand first

**"Run locally" does NOT mean "no Docker."** Local-dev mode splits in two:

| Part | Where it runs |
| --- | --- |
| The 5 Node services + the React web app | **On your machine** (`npm run dev`) |
| MongoDB + RabbitMQ | **In Docker containers** (`npm run infra:up`) |

So **Docker Desktop must be open**, with the two infra containers running, before
you start the services. If you close Docker, the services have no database or
message broker to connect to and will fail.

> Prefer to avoid Docker entirely? You'd install MongoDB + RabbitMQ natively on
> Windows — more setup, but then no Docker is needed. The Docker approach below is
> the simpler default.

---

## ✅ The daily start-up (do this every time)

```bash
# 1. Make sure Docker Desktop is open and running (green whale icon).

# 2. Start MongoDB + RabbitMQ (skip if they're already up).
npm run infra:up

# 3. Start all services + the web app.
npm run dev

# 4. (first time / after a data reset only) seed demo data, in a SECOND terminal:
npm run seed
```

Then open **http://localhost:5173**.

**Order matters:** infra (step 2) must be healthy *before* the services (step 3),
or the services start with nothing to connect to.

### How to know it worked
- The terminal shows colored logs for `GATEWAY`, `AUTH`, `COURSES`, `ENROLL`,
  `NOTIFY`, `WEB` and stays running (doesn't exit back to the prompt).
- `GATEWAY` prints `API Gateway ready on http://localhost:4000`.
- `WEB` prints a Vite URL on `http://localhost:5173`.

---

## 🛑 Shutting down

```bash
# Stop the services + web app:
Ctrl + C        # in the terminal running `npm run dev`

# Stop the infra containers (optional — fine to leave them running):
npm run infra:down
```

Your data survives `infra:down` (it's in a Docker volume). To wipe it:
`npm run infra:reset`, then re-seed.

---

## ⚠️ Only run ONE mode at a time

Local dev and the full-container mode use the **same ports** (4000, 5173, 27017,
5672…). Never run both at once.

- Quick check: run `docker ps`.
  - Only `easylearn-mongo` + `easylearn-rabbitmq` → good for `npm run dev`.
  - Eight `easylearn-*` containers (incl. `easylearn-gateway`, `easylearn-web`) →
    the full stack is up; run `npm run docker:down` before doing local dev.

---

## 🔧 Troubleshooting (the errors you'll actually see)

### "Network Error" in the UI / `net::ERR_CONNECTION_REFUSED` on `:4000`
The web app loads but API calls fail. **Meaning:** the gateway/services aren't
running (the browser on `:5173` is up, but nothing is on `:4000`).
**Fix:**
1. Is Docker running and is infra up? → `docker ps` should show `easylearn-mongo`
   and `easylearn-rabbitmq`. If not: open Docker Desktop, then `npm run infra:up`.
2. Is `npm run dev` actually running (not crashed back to a prompt)? Start it.
3. Wait ~10–15s for the gateway to compile, then retry.

### `EADDRINUSE: address already in use :::4000` (or any port)
Something is already on that port. Usually **another stack is still running**, or
a previous run left a process behind.
**Fix:**
- If the full-container stack is up: `npm run docker:down`.
- Otherwise kill the leftover process on that port (see "Free stuck ports" below).

### `Error: Port 5173 is already in use` (Vite exits, which kills everything)
A leftover Vite/web process is still holding `5173`. Because `npm run dev` stops
all processes if one fails, this one crash takes the whole thing down.
**Fix:** free the port (below), then `npm run dev` again. (Or use
`npm run dev:resilient` so one crash doesn't kill the others.)

### A service log shows it can't reach Mongo / RabbitMQ
Infra isn't up (or Docker is closed). **Fix:** open Docker Desktop →
`npm run infra:up` → wait until healthy → restart `npm run dev`.

### "An account with this email already exists" on register
That's **correct behavior**, not a bug — the email is already registered (e.g.
from the seed or an earlier attempt). Use **Sign in** instead, or a different
email. Demo logins (password `Password123!`): `learner@demo.io`,
`author@demo.io`, `admin@demo.io`.

---

## 🧹 Free stuck ports (Windows / PowerShell)

When a previous run left processes behind and ports are "in use":

```powershell
# See what's holding a port (e.g. 5173):
Get-NetTCPConnection -LocalPort 5173 -State Listen |
  Select-Object LocalPort, OwningProcess

# Kill whatever is on the app's dev ports in one go:
4000,4001,4002,4003,4004,5173 | ForEach-Object {
  Get-NetTCPConnection -LocalPort $_ -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}
```

Then start fresh: `npm run infra:up` (if needed) → `npm run dev`.

> Tip: closing the VS Code terminal with `Ctrl+C` *before* closing the window
> usually prevents these orphaned processes in the first place.

---

## 📋 Command cheat-sheet

| Command | What it does |
| --- | --- |
| `npm run infra:up` | Start MongoDB + RabbitMQ (Docker) |
| `npm run infra:down` | Stop them (data kept) |
| `npm run infra:reset` | Stop them **and delete all data** |
| `npm run dev` | Run all services + web (stops all if one crashes) |
| `npm run dev:resilient` | Same, but one crash doesn't kill the others |
| `npm run dev:auth` | Run just the auth service (also `dev:gateway`, `dev:courses`, …) |
| `npm run dev:backend` | Run the back-end services only (no web) |
| `npm run seed` | Fill the app with demo data |
| `npm run reset:data` | Wipe all app databases (then re-seed) |
| `npm test` | Run the unit tests |

(Full-container mode uses the `docker:*` scripts instead — see the README.)
