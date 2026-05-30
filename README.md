# EasyLearn — a mini e-learning platform (microservices)

> An event-driven e-learning platform built with **React + TypeScript** on the
> front end, **NestJS + Node.js** microservices on the back end, **MongoDB** for
> data, and **RabbitMQ** for messaging — all wired together behind an **API
> gateway** with real **security** baked in.

EasyLearn lets **authors** create courses (lessons + a quiz), **learners** enroll,
study, and take quizzes, and everyone gets **live notifications** as things
happen. It ships **fully seeded** with demo accounts and realistic content so you
can log in and explore every feature immediately.

<br/>

## ✨ What's inside

| Area | What you'll see in the code |
| --- | --- |
| **Microservices** | 4 independent NestJS services + 1 gateway, each with its own database |
| **RabbitMQ** | A topic exchange, durable queues, publish/subscribe, acks, **dead-letter queues**, auto-reconnect |
| **MongoDB** | Mongoose schemas, embedded sub-documents, indexes, unique constraints, denormalization |
| **NestJS** | Modules, controllers, services, DI, DTOs, validation pipes, **guards**, custom decorators |
| **React** | Vite SPA, React Query data layer, React Router, react-hook-form + zod, a real design system in SCSS |
| **Security** | JWT auth, bcrypt, RBAC, gateway-only auth, header-spoof defense, rate limiting, input validation, and more — see [`docs/SECURITY.md`](docs/SECURITY.md) |
| **Testing** | Unit tests for the most security-critical logic |

<br/>

## 🏗️ Architecture at a glance

```
                         ┌──────────────────┐
   Browser  ──────────►  │   React SPA      │   (Vite, port 5173)
                         └────────┬─────────┘
                                  │  HTTPS/JSON  (only talks to the gateway)
                         ┌────────▼─────────┐
                         │   API Gateway    │   (NestJS, port 4000)
                         │  CORS · Helmet   │
                         │  Rate limit      │
                         │  JWT verify      │   ← the ONLY place tokens are verified
                         │  Proxy/routing   │
                         └──┬───┬───┬───┬───┘
              ┌─────────────┘   │   │   └─────────────┐
              ▼                 ▼   ▼                 ▼
      ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────────┐
      │   Auth svc   │ │  Courses svc │ │ Enrollment   │ │ Notifications svc│
      │  (port 4001) │ │ (port 4002)  │ │  (port 4003) │ │  (port 4004)     │
      │ users, JWT   │ │ courses,     │ │ enroll,      │ │ consumes events  │
      │              │ │ lessons,quiz │ │ progress,    │ │ → notifications  │
      │              │ │              │ │ grading      │ │                  │
      └──────┬───────┘ └──────┬───────┘ └──────┬───────┘ └────────┬─────────┘
             │                │                │                  │
             ▼                ▼                ▼                  ▼
        ┌─────────┐     ┌─────────┐      ┌─────────┐        ┌─────────┐
        │ Mongo   │     │ Mongo   │      │ Mongo   │        │ Mongo   │   (one DB per service)
        │ _auth   │     │ _courses│      │ _enroll │        │ _notify │
        └─────────┘     └─────────┘      └─────────┘        └─────────┘

   Events flow over RabbitMQ (topic exchange "easylearn.events"):
     Courses    ── course.published ──►┐
     Enrollment ── learner.enrolled ──►├──►  Notifications service
     Enrollment ── quiz.completed   ──►┘     (creates in-app notifications)
```

**Two kinds of service-to-service communication — and when each is used:**

- **Synchronous (direct HTTP):** Enrollment → Courses to fetch the answer key for
  grading. Used when you need an answer *right now* to continue.
- **Asynchronous (RabbitMQ event):** "a learner enrolled" → Notifications. Used
  when you're just announcing that something happened and don't need a reply.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full walkthrough.

<br/>

## 🚀 Run it

**Prerequisites:** [Node.js 20+](https://nodejs.org), [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running), and Git.

There are **two ways to run EasyLearn**. Pick one:

### Option A — Local dev (fast hot-reload, best for reading/editing the code)

The Node services run on **your machine** with live reload; MongoDB + RabbitMQ
run in **Docker**. ⚠️ Even in this mode, **Docker Desktop must be running** — the
database and message broker live in containers. The services have nothing to
connect to without them.

```bash
# 0) From the project root. Copy the example env (one-time).
#    Windows PowerShell:  Copy-Item .env.example .env
#    macOS/Linux:         cp .env.example .env

# 1) Install dependencies for every service + the web app (one-time).
npm install

# 2) Start MongoDB + RabbitMQ (Docker). MUST be done before step 3.
#    (Docker Desktop has to be open/running for this to work.)
npm run infra:up

# 3) Start every service + the React app (hot reload).
npm run dev          # or `npm run dev:resilient` (see note below)
```

Then, in a **second terminal**, populate the demo data:

```bash
# 4) Seed realistic demo accounts, courses, enrollments and notifications.
npm run seed
```

Open **http://localhost:5173** and log in. 🎉

> 📄 **Day-to-day commands and a fix for common errors** (Network Error,
> `EADDRINUSE`, "Port 5173 in use") are in **[`docs/RUNNING.md`](docs/RUNNING.md)**.

> **`npm run dev` vs `npm run dev:resilient`:** `dev` stops *all* processes if
> any one crashes at startup (`--kill-others-on-fail`) — handy for catching a
> broken service immediately. `dev:resilient` drops that flag, so one service can
> crash and restart **without** taking the others down (closer to how
> microservices really behave). You can also run a single service alone, e.g.
> `npm run dev:auth`.

### Option B — Full stack in containers (production-style)

Every microservice runs in its **own container** alongside MongoDB and RabbitMQ —
nothing runs on your host. This is the deployable shape of the app.

```bash
# Build all images and start the whole stack (first build takes a few minutes).
npm run docker:up

# Populate demo data (one-shot seed container).
npm run docker:seed
```

Open **http://localhost:8080** and log in. 🎉

```bash
npm run docker:logs     # tail all container logs
npm run docker:down     # stop everything
npm run docker:reset    # stop + delete all data
```

Because each service is its own container, you can restart one **independently**
without touching the rest — true microservice behavior:

```bash
docker compose -f docker-compose.full.yml restart auth   # only auth restarts
```

> First time only: Docker downloads the MongoDB and RabbitMQ images (~600 MB) and
> builds the service images, which can take a few minutes.

### 👤 Demo accounts (password for all: `Password123!`)

| Email | Role | What you'll see |
| --- | --- | --- |
| `author@demo.io` | Author | 4 published courses you own + an editor to add lessons/quizzes |
| `author2@demo.io` | Author | 1 course |
| `learner@demo.io` | Learner | Enrolled in 3 courses at 25% / 60% / 100%, with quiz history |
| `admin@demo.io` | Admin | A list of all users + visibility into every course |
| `learner2…5@demo.io` | Learner | Extra learners (so authors have real enrollment activity) |

<br/>

## 🔭 Things to actually try (to *see* the stack working)

1. **RabbitMQ in action** — open the RabbitMQ dashboard at
   **http://localhost:15672** (login `guest` / `guest`). Watch the
   `notifications.queue`. Now log in as `learner2@demo.io`, enroll in a course,
   and watch a message flow through the queue → a notification appears for the
   author within a few seconds (the bell badge updates by polling).
2. **Microservice boundaries** — in your terminal you'll see 5 separate logs
   (GATEWAY, AUTH, COURSES, ENROLL, NOTIFY). Each is a separate process.
3. **MongoDB data** — connect with MongoDB Compass to `mongodb://localhost:27017`
   and browse the `easylearn_*` databases (one per service).
4. **Security** — try calling a service directly, bypassing the gateway:
   `curl http://localhost:4002/courses` → you get **401** because there's no
   verified identity. Then try forging it:
   `curl -H "x-user-id: hacker" http://localhost:4000/api/courses` → still
   **401**, because the gateway *strips* client-sent identity headers. See
   [`docs/SECURITY.md`](docs/SECURITY.md).

<br/>

## 🧰 Useful commands

| Command | What it does |
| --- | --- |
| `npm run infra:up` | Start MongoDB + RabbitMQ (Docker) |
| `npm run infra:down` | Stop them (keeps data) |
| `npm run infra:reset` | Stop them **and delete all data** |
| `npm run dev` | Run all services + web app together (stops all if one crashes) |
| `npm run dev:resilient` | Same, but a crash doesn't take the others down |
| `npm run dev:auth` (etc.) | Run a single service on its own |
| `npm run dev:backend` | Run just the back-end services |
| `npm run seed` | Fill the app with demo data |
| `npm run reset:data` | Wipe all app databases (then re-seed) |
| `npm run build` | Build every service + the web app |
| `npm test` | Run the test suites |
| **Full-container mode** | |
| `npm run docker:up` | Build + run the **whole** stack in containers |
| `npm run docker:seed` | Seed demo data (one-shot container) |
| `npm run docker:logs` | Tail all container logs |
| `npm run docker:down` | Stop all containers |
| `npm run docker:reset` | Stop all containers **and delete data** |

<br/>

## 📂 Project layout

```
easylearn/
├─ docker-compose.yml      # infra only: MongoDB + RabbitMQ (for local dev)
├─ docker-compose.full.yml # the WHOLE stack in containers (services + infra)
├─ .env.example            # all configuration (copy to .env)
├─ package.json            # npm workspaces + the run scripts above
│
├─ services/               # each has its own Dockerfile + .dockerignore
│  ├─ gateway/             # API gateway: security + routing (start here)
│  ├─ auth/                # users, registration, login, JWT
│  ├─ courses/             # courses, lessons, quizzes (publishes events)
│  ├─ enrollment/          # enroll, progress, quiz grading (publishes events)
│  └─ notifications/       # consumes events → in-app notifications
│
├─ web/                    # React + TypeScript + Vite single-page app
│  └─ src/
│     ├─ components/       # reusable UI + design system
│     ├─ pages/            # one file per screen
│     ├─ hooks/            # React Query data hooks
│     └─ auth/             # auth context
│
├─ scripts/                # seed.ts + reset.ts (demo data)
└─ docs/
   ├─ RUNNING.md           # 👈 how to run it day-to-day + fix common errors
   ├─ CODE-TOUR.md         # step-by-step guided walkthrough of the code
   ├─ SECURITY.md          # security principles, shown in the code
   └─ ARCHITECTURE.md      # how the pieces fit together
```

<br/>

## 🗺️ A suggested reading order (so you don't get lost)

👉 **New to the codebase? Follow [`docs/CODE-TOUR.md`](docs/CODE-TOUR.md)** — a
step-by-step, checklist-style walkthrough that traces real requests end-to-end
(login → reading data → the RabbitMQ event flow), telling you exactly which file
to open and what to look for at each stop.

For a quick orientation, the five files that matter most:

1. `services/gateway/src/main.ts` — the request pipeline, top to bottom.
2. `services/auth/src/auth/auth.service.ts` — how login/registration & JWTs work.
3. `services/courses/src/rabbitmq/rabbitmq.service.ts` — the RabbitMQ wrapper (read the big comment).
4. `services/notifications/src/notifications/notifications.consumer.ts` — the *consumer* side of events.
5. `web/src/pages/CoursePlayerPage.tsx` — a meaty React screen tying it together.

Every file has comments explaining **what** it does and **why**.

<br/>

---

Built by **Mahmoud AbouDeghedy** · [GitHub](https://github.com/Mahmoud-AbouDeghedy) · [LinkedIn](https://www.linkedin.com/in/mahmoud-aboudeghedy/)
