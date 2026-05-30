# Architecture — how EasyLearn fits together

A plain-English tour of the system. Read this once and the code will make sense.

---

## 1. The big picture

EasyLearn is split into **five small back-end apps** (a *gateway* + four
*microservices*) and **one React front-end**. They talk to **MongoDB** (data) and
**RabbitMQ** (events).

```
React SPA  ──►  API Gateway  ──►  Auth / Courses / Enrollment / Notifications
                                          │            │
                                       MongoDB      RabbitMQ
```

**Why split into microservices at all (for a small app)?** Honestly, for an app
this size a single "monolith" would be simpler. This project is split on purpose
to demonstrate the pattern in full: **independent deployability, per-service
databases, and event-driven communication**. The boundaries are drawn around
clear business capabilities (auth, courses, enrollment, notifications), which is
exactly how you *should* split services.

---

## 2. The services

| Service | Owns | Talks to | Publishes events | Consumes events |
| --- | --- | --- | --- | --- |
| **gateway** | Nothing (no DB) | All services | — | — |
| **auth** | Users, passwords, JWTs | MongoDB `_auth` | — | — |
| **courses** | Courses, lessons, quizzes | MongoDB `_courses`, RabbitMQ | `course.published` | — |
| **enrollment** | Enrollments, progress, quiz attempts | MongoDB `_enroll`, RabbitMQ, **Courses (HTTP)** | `learner.enrolled`, `quiz.completed` | — |
| **notifications** | In-app notifications | MongoDB `_notify`, RabbitMQ | — | all three |

**Database-per-service** is a core microservice rule: a service never reaches
into another service's database. If Enrollment needs course data, it asks the
Courses service (HTTP) or reacts to an event — it does **not** query
`easylearn_courses` directly. This keeps services decoupled and independently
deployable.

---

## 2b. Two ways to run it (and why they differ)

The services are **independent by design** regardless of how you launch them.
There are two launchers:

| | **Local dev** (`npm run dev`) | **Full containers** (`npm run docker:up`) |
| --- | --- | --- |
| Where services run | On your host (Node, hot-reload) | Each in its own Docker container |
| Infrastructure | Mongo + RabbitMQ in Docker | Mongo + RabbitMQ in Docker |
| How services find each other | `localhost:<port>` | Docker service **name** (`auth`, `mongo`, …) |
| Web app | Vite dev server (`:5173`) | Built + served by nginx (`:8080`) |
| Best for | Reading/editing code fast | Seeing the deployable, production-style shape |

**A note on `--kill-others-on-fail` (local dev only).** The `npm run dev` script
uses `concurrently` to start all six processes in one terminal, and by default
passes `--kill-others-on-fail` so that if one crashes at startup, they all stop —
you notice the problem immediately. **This is purely a convenience of the local
launcher; it is not how the services behave as an architecture.** It does *not*
make them dependent on each other. Proof: in container mode you can run
`docker compose -f docker-compose.full.yml restart auth` and only `auth`
restarts — every other service keeps serving traffic. If you prefer that
behavior locally too, use `npm run dev:resilient` (same thing without the flag),
or start a single service with `npm run dev:auth`.

**Networking is the one real difference.** On your host everything is
`localhost`; inside Docker each container reaches the others by their service
name on a shared network (Docker's built-in DNS). That's why
`docker-compose.full.yml` sets, for example, `MONGO_URI=mongodb://mongo:27017`
and `COURSES_SERVICE_URL=http://courses:4002` instead of `localhost`. Only the
**gateway** (`:4000`) and **web** (`:8080`) publish ports to the host — the four
internal services have no host ports at all, so they're reachable *only* through
the gateway. That's the security boundary expressed in the infrastructure.

---

## 3. A request's journey (synchronous path)

Let's trace **"a learner opens a course"**:

1. The React app calls `GET /api/courses/123` (with the JWT in the
   `Authorization` header).
2. The **gateway** runs its pipeline: scrub identity headers → rate limit →
   verify JWT → set `x-user-*` headers → proxy to the Courses service as
   `GET /courses/123`.
3. The **Courses service** `GatewayAuthGuard` confirms the user is authenticated
   (the header exists), the service loads the course, and — because the caller is
   a learner, not the owner — returns the **learner view** (no quiz answers).
4. JSON flows back through the gateway to the browser. React Query caches it.

---

## 4. An event's journey (asynchronous path)

Now **"a learner enrolls"**, which shows the event-driven part:

1. React calls `POST /api/enrollments { courseId }`.
2. The **Enrollment service** creates the enrollment document, then **publishes**
   a `learner.enrolled` event to RabbitMQ and immediately responds to the user.
   It does **not** wait for anything else.
3. RabbitMQ routes that event (topic exchange `easylearn.events`, routing key
   `learner.enrolled`) into the `notifications.queue`.
4. The **Notifications service**, which subscribed to that queue at startup,
   receives the event and creates two notifications (one for the author, one for
   the learner), then **acks** the message.
5. The learner's browser is polling `GET /api/notifications/me/unread-count`
   every 8 seconds, so the bell badge updates shortly after.

**Why do it asynchronously?** Enrolling shouldn't fail or slow down just because
the Notifications service is busy or briefly down. RabbitMQ **decouples** them and
**buffers** the message until Notifications can handle it. If Notifications is
offline, the durable queue holds the event and delivers it when it comes back —
nothing is lost.

---

## 5. RabbitMQ concepts used here (vocabulary)

All implemented in each service's `rabbitmq/rabbitmq.service.ts`:

- **Exchange** (`easylearn.events`, type **topic**): where publishers send
  messages. A *topic* exchange routes by matching the **routing key** (e.g.
  `course.published`) against each queue's binding pattern.
- **Queue** (`notifications.queue`): a durable buffer holding messages for a
  consumer.
- **Binding**: the rule that connects the queue to the exchange for given routing
  keys.
- **Publish / Subscribe**: producers publish; consumers subscribe. Publishers and
  consumers never reference each other.
- **Ack / Nack**: the consumer **acks** a message it processed successfully (so
  RabbitMQ drops it) or **nacks** one that failed.
- **Dead-letter queue (DLQ)**: failed messages (nacked) are routed to a separate
  `…​.dead` queue instead of being lost or retried forever — so one "poison"
  message can't block the queue. We declare a DLX/DLQ for every consumer.
- **Prefetch**: `prefetch(10)` means a consumer only holds 10 unacked messages at
  once — basic backpressure so a slow consumer isn't flooded.
- **Durable + persistent**: durable queues and persistent messages survive a
  broker restart.

---

## 6. The data model (MongoDB)

- **User** (`_auth`): email, `passwordHash`, name, role.
- **Course** (`_courses`): title, description, author info, status, **embedded**
  `lessons[]` and `questions[]`, `passingScore`.
  - We **embed** lessons/questions inside the course because they always belong
    to exactly one course and are read together — one fast read, no joins. (The
    alternative, *referencing* them in separate collections, suits data that's
    large or shared.)
- **Enrollment** (`_enroll`): courseId, learnerId, denormalized `courseTitle` &
  `authorId`, `completedLessonIds[]`, `progressPercent`. A **unique compound
  index** on `{ courseId, learnerId }` enforces "one enrollment per learner per
  course" at the database level.
- **QuizAttempt** (`_enroll`): one row per submission, kept for history.
- **Notification** (`_notify`): recipient `userId`, type, title, message, read.

**Denormalization:** Enrollment stores a copy of `courseTitle`/`authorId` taken at
enroll time, so listing "my courses" doesn't require calling the Courses service.
Trading a little duplication for fast, decoupled reads is a normal microservice
pattern.

---

## 7. The front-end (React)

- **Vite + React + TypeScript** single-page app.
- **React Query** (`@tanstack/react-query`) is the data layer: it fetches,
  caches, and refetches server data, and gives every screen loading/error state
  for free. Mutations *invalidate* the relevant caches so the UI stays in sync.
- **React Router** handles client-side navigation; `ProtectedRoute` gates pages
  by login/role (UX only — the server is the real gate).
- **react-hook-form + zod** handle forms and validation.
- **SCSS modules + design tokens** (`styles/_tokens.scss`) give a consistent,
  themable design system instead of ad-hoc styles.
- **`lib/api.ts`** is a single axios instance: it attaches the JWT to every
  request and logs the user out on a 401.

---

## 8. What I'd add for real production

A few things that are intentionally out of scope here but would matter in a
production deployment:

- **Refresh tokens** + token rotation (currently a single 1-hour access token).
- **Idempotency keys** on event consumers (so a redelivered message can't create
  a duplicate notification) — at-least-once delivery means consumers should be
  idempotent.
- **Orchestration**: the services are already containerized (a Dockerfile per
  service + `docker-compose.full.yml`); the next step is Kubernetes manifests
  with health/readiness probes, autoscaling, and rolling deploys.
- **Centralized logging/tracing** (OpenTelemetry) to follow a request across
  services.
- **A real CI pipeline**: lint, test, `npm audit`, build images, deploy.
- **An API schema** (OpenAPI/Swagger) generated from the DTOs.
- **Caching with Redis** for hot reads (kept the stack minimal here on purpose).
