# 🧭 Code Tour — understand EasyLearn step by step

A guided path through the codebase in the order that makes it *click* fastest.
Instead of reading files alphabetically, you'll **follow real requests
end-to-end** — starting with the simplest complete feature (login) and building
up to the event-driven RabbitMQ flow.

### How to use this
- Do it with the app **running** (`npm run dev`) and open in the browser, so you
  can match code to what you see. Keep these two open side by side.
- Each **stop** is a focused 10–20 min session. Tick the box when done.
- "👀 Look for" = the few things that matter in that file (ignore the rest first
  time). "💡 Why" = the concept it teaches. "▶️ See it live" = do this in the app.
- Every file has comments explaining the *what* and *why* — read those.

### The mental model (hold this in your head the whole time)
```
Browser (React)  →  API Gateway  →  one microservice  →  MongoDB
                       (verifies JWT,                       │
                        routes the call)                 RabbitMQ ⇄ other services
```
The gateway is the only door. It checks who you are once, then forwards your
identity to the service that does the work. Services talk to each other either
by a direct call (need an answer now) or by a RabbitMQ event (just announcing
something happened).

---

## Phase 0 — Orientation (≈20 min)

> Get the lay of the land before reading any logic.

- [ ] **Stop 0.1 — Read the map.** Open [`README.md`](../README.md) then
  [`docs/ARCHITECTURE.md`](ARCHITECTURE.md).
  💡 *Why:* the architecture doc explains the services, the two communication
  styles (sync vs. event), and the data model. Everything below is a zoom-in on
  this.

- [ ] **Stop 0.2 — See the whole project boot.** Open the root
  [`package.json`](../package.json) and read the `scripts` section.
  👀 *Look for:* `dev` (runs all 5 services + web together), `infra:up` (Docker),
  `seed`. 💡 *Why:* this is how the pieces are started; the `concurrently` line
  shows the five backend processes that make up "the backend."

- [ ] **Stop 0.3 — See the infrastructure.** Open
  [`docker-compose.yml`](../docker-compose.yml) and [`.env.example`](../.env.example).
  👀 *Look for:* the two containers (mongo, rabbitmq) and, in the env file, the
  per-service ports and URLs. 💡 *Why:* every config value the app uses lives in
  one `.env`; this is your reference when something can't connect.

- [ ] **▶️ See it live:** open the app at **http://localhost:5173**, log in as
  `learner@demo.io` / `Password123!`, and click around for 5 minutes. Also open
  the RabbitMQ dashboard at **http://localhost:15672** (`guest`/`guest`).

---

## Phase 1 — Follow LOGIN end-to-end (≈30 min) ⭐

> The single most important phase. Login is the simplest *complete* vertical
> slice: browser → gateway → auth service → MongoDB → back. Trace it once and the
> whole architecture clicks.

### Frontend side
- [ ] **Stop 1.1 — The login screen.**
  [`web/src/pages/LoginPage.tsx`](../web/src/pages/LoginPage.tsx)
  👀 *Look for:* the `useForm` + `zod` schema (client-side validation) and the
  `onSubmit` that calls `login(...)`. 💡 *Why:* how a React form is built and
  submitted; note the validation is for UX only.

- [ ] **Stop 1.2 — Where "who am I" lives.**
  [`web/src/auth/AuthContext.tsx`](../web/src/auth/AuthContext.tsx)
  👀 *Look for:* `login()` posts to `/auth/login`, stores the token, sets the
  user; `useEffect` restores the session on refresh by calling `/auth/me`.
  💡 *Why:* React Context as app-wide state; how a JWT session persists.

- [ ] **Stop 1.3 — The one HTTP client.**
  [`web/src/lib/api.ts`](../web/src/lib/api.ts)
  👀 *Look for:* the **request interceptor** that attaches the token to every
  call, and the **response interceptor** that logs you out on a 401. 💡 *Why:*
  one place handles auth for all API calls — you'll never set the header by hand.

### Gateway side (the front door)
- [ ] **Stop 1.4 — The request pipeline.** ⭐ The most important file in the repo.
  [`services/gateway/src/main.ts`](../services/gateway/src/main.ts)
  👀 *Look for:* read it top to bottom — each `app.use(...)` is one numbered STEP
  (helmet → CORS → compression → **scrub identity** → rate limit → **verify JWT**
  → proxy). Find the route table at the bottom: `/api/auth` is public, everything
  else requires the JWT. 💡 *Why:* this is the whole security + routing story in
  one screen.

- [ ] **Stop 1.5 — Verifying the token.**
  [`services/gateway/src/security/jwt-auth.middleware.ts`](../services/gateway/src/security/jwt-auth.middleware.ts)
  👀 *Look for:* `jwt.verify(token, secret)`, then it sets `x-user-id` /
  `x-user-role` headers from the token. 💡 *Why:* the token is checked **once**,
  here; services downstream just trust these headers.

- [ ] **Stop 1.6 — Why those headers are safe.**
  [`services/gateway/src/security/scrub-identity.middleware.ts`](../services/gateway/src/security/scrub-identity.middleware.ts)
  👀 *Look for:* it **deletes** any `x-user-*` header the client sent, *before*
  anything else. 💡 *Why:* without this, anyone could fake `x-user-role: admin`.
  This is the header-spoofing defense.
  ▶️ *See it live (terminal):*
  `curl -H "x-user-role: admin" http://localhost:4000/api/courses` → **401**.

### Auth service side (the work)
- [ ] **Stop 1.7 — The endpoints.**
  [`services/auth/src/auth/auth.controller.ts`](../services/auth/src/auth/auth.controller.ts)
  👀 *Look for:* `@Post('login')`, `@Post('register')`, `@Get('me')`. 💡 *Why:* a
  NestJS controller maps URLs to methods; thin — it just delegates to the service.

- [ ] **Stop 1.8 — The brains.** ⭐
  [`services/auth/src/auth/auth.service.ts`](../services/auth/src/auth/auth.service.ts)
  👀 *Look for:* `bcrypt.hash` on register, `bcrypt.compare` on login, the
  **vague** "Invalid email or password" message, the `DUMMY_HASH` trick, and
  `signAsync(payload)` building the JWT. 💡 *Why:* password hashing, anti-user-
  enumeration, and how a token is minted — your top security talking points.

- [ ] **Stop 1.9 — The data shape.**
  [`services/auth/src/users/schemas/user.schema.ts`](../services/auth/src/users/schemas/user.schema.ts)
  👀 *Look for:* the `@Prop` fields and the `toJSON` transform that **deletes
  `passwordHash`**. 💡 *Why:* how MongoDB documents are defined with Mongoose,
  and how a sensitive field is stripped at the source so it never leaks.

- [ ] **Stop 1.10 — How the service reads identity.**
  [`services/auth/src/common/decorators/current-user.decorator.ts`](../services/auth/src/common/decorators/current-user.decorator.ts)
  + [`services/auth/src/common/guards/gateway-auth.guard.ts`](../services/auth/src/common/guards/gateway-auth.guard.ts)
  👀 *Look for:* the decorator reads `x-user-id` (the header the gateway set); the
  guard rejects the request if it's missing. 💡 *Why:* the other half of the
  gateway handshake — this is how a service knows who's calling.

> 🎯 **Checkpoint:** you can now trace a login from button click → token in the
> browser → every future request carrying it → gateway verifying it → a service
> trusting it. That pattern repeats for *everything* else.

---

## Phase 2 — Follow a READ: browsing courses (≈20 min)

> Now that auth makes sense, see a normal data read and the most important
> MongoDB + authorization ideas.

- [ ] **Stop 2.1 — The data hook.**
  [`web/src/hooks/courses.ts`](../web/src/hooks/courses.ts)
  👀 *Look for:* `useCourses` / `useCourse` (reads) and the mutation hooks
  (writes) that `invalidateQueries` on success. 💡 *Why:* how React Query caches
  server data and keeps the UI in sync — the modern way to handle API data.

- [ ] **Stop 2.2 — The screens.**
  [`web/src/pages/CatalogPage.tsx`](../web/src/pages/CatalogPage.tsx) then
  [`web/src/pages/CourseDetailPage.tsx`](../web/src/pages/CourseDetailPage.tsx)
  👀 *Look for:* how the hook's `data` / `isLoading` drive the UI (loading,
  empty, content states). 💡 *Why:* real screens always handle all three states.

- [ ] **Stop 2.3 — The course model.** ⭐
  [`services/courses/src/courses/schemas/course.schema.ts`](../services/courses/src/courses/schemas/course.schema.ts)
  👀 *Look for:* `lessons[]` and `questions[]` are **embedded** sub-documents,
  and `authorId` / `authorName` are stored on the course. 💡 *Why:* the classic
  MongoDB "embed vs reference" decision, plus denormalization — common interview
  topics, here in practice.

- [ ] **Stop 2.4 — Authorization + hiding answers.** ⭐
  [`services/courses/src/courses/courses.service.ts`](../services/courses/src/courses/courses.service.ts)
  👀 *Look for:* `assertCanEdit()` (only the owner/admin can edit — prevents
  IDOR), and `toLearnerView()` (strips `correctIndex` so learners can't see quiz
  answers). 💡 *Why:* object-level authorization and server-side data shaping.
  ▶️ *See it live:* as a learner, the course JSON has no `correctIndex`; as the
  author it does. (You verified this earlier with curl.)

- [ ] **Stop 2.5 — The controller + role guard.**
  [`services/courses/src/courses/courses.controller.ts`](../services/courses/src/courses/courses.controller.ts)
  👀 *Look for:* `@Roles('author', 'admin')` on the write routes, enforced by the
  `RolesGuard`. 💡 *Why:* role-based access control (RBAC), declared per route.

---

## Phase 3 — Follow a WRITE that fires an EVENT: enrollment (≈35 min) ⭐⭐

> The payoff. This is where RabbitMQ and the event-driven, multi-service design
> come alive. Take your time here.

- [ ] **Stop 3.1 — The trigger (frontend).**
  [`web/src/hooks/enrollments.ts`](../web/src/hooks/enrollments.ts) (`useEnroll`)
  and the "Enroll" button in
  [`web/src/pages/CourseDetailPage.tsx`](../web/src/pages/CourseDetailPage.tsx).
  💡 *Why:* a normal POST — the magic happens on the server.

- [ ] **Stop 3.2 — The enrollment logic.** ⭐
  [`services/enrollment/src/enrollment/enrollment.service.ts`](../services/enrollment/src/enrollment/enrollment.service.ts)
  👀 *Look for:* in `enroll()` — it's **idempotent** (re-enrolling returns the
  existing one), handles the duplicate-key race, then calls
  `this.rabbit.publish(EventName.LearnerEnrolled, event)`. 💡 *Why:* it
  **publishes an event and moves on** — it does *not* call the notifications
  service. That decoupling is the whole point.

- [ ] **Stop 3.3 — The event contract.**
  [`services/enrollment/src/rabbitmq/events.ts`](../services/enrollment/src/rabbitmq/events.ts)
  👀 *Look for:* the exchange name, the event names (`learner.enrolled`, …), and
  the payload shapes. 💡 *Why:* the shared "language" services agree on. (The same
  file is copied into each service so they stay in sync.)

- [ ] **Stop 3.4 — The RabbitMQ wrapper.** ⭐ Read the big comment at the top.
  [`services/courses/src/rabbitmq/rabbitmq.service.ts`](../services/courses/src/rabbitmq/rabbitmq.service.ts)
  👀 *Look for:* `publish()` (sends to the exchange, `persistent: true`),
  `subscribe()` / `bindConsumer()` (queue, bindings, **dead-letter queue**,
  `prefetch`, ack on success, nack on failure), and `connectWithRetry()`.
  💡 *Why:* every RabbitMQ concept you'd be asked about — exchange, queue,
  binding, ack/nack, DLQ, durability, prefetch, reconnect — in one readable file.

- [ ] **Stop 3.5 — The consumer (the other side).** ⭐
  [`services/notifications/src/notifications/notifications.consumer.ts`](../services/notifications/src/notifications/notifications.consumer.ts)
  👀 *Look for:* `onModuleInit` subscribes to the three events; `handleEvent`
  routes each to a handler that creates notification(s). 💡 *Why:* this service
  *reacts* to events with zero knowledge of who published them. This is
  event-driven architecture in ~100 lines.

- [ ] **Stop 3.6 — The bell updates by itself.**
  [`web/src/components/NotificationBell.tsx`](../web/src/components/NotificationBell.tsx)
  + [`web/src/hooks/notifications.ts`](../web/src/hooks/notifications.ts)
  👀 *Look for:* `useUnreadCount` with `refetchInterval: 8000` (polling).
  💡 *Why:* how the UI feels "live" without WebSockets.

- [ ] **▶️ See the whole chain live:** open the RabbitMQ dashboard
  (**http://localhost:15672** → Queues → `notifications.queue`). In the app, log
  in as a *different* learner (e.g. `learner2@demo.io`) and enroll in a course.
  Watch the message count blip on the queue, then a notification appears for the
  author within ~8s. **That single action exercises 3 services + RabbitMQ +
  MongoDB.** This is the demo to show in an interview.

> 🎯 **Checkpoint:** you now understand the difference between a direct call and
> an event, and can point at exactly where a message is published, queued,
> consumed, and turned into a notification.

---

## Phase 4 — Service-to-service call + quiz grading (≈20 min)

> The *other* communication style: a direct call when you need an answer now.

- [ ] **Stop 4.1 — Grading needs the answer key.**
  [`services/enrollment/src/enrollment/enrollment.service.ts`](../services/enrollment/src/enrollment/enrollment.service.ts)
  (`submitQuiz`)
  👀 *Look for:* it calls `this.coursesClient.getCourse(courseId)` to get the
  correct answers, grades server-side, saves the attempt, then publishes
  `quiz.completed`. 💡 *Why:* grading must happen on the server — the browser
  never receives the answers.

- [ ] **Stop 4.2 — The internal HTTP call.**
  [`services/enrollment/src/enrollment/courses.client.ts`](../services/enrollment/src/enrollment/courses.client.ts)
  👀 *Look for:* it `fetch`es the Courses service's `/internal/...` endpoint and
  sends the shared `x-internal-key`. 💡 *Why:* **synchronous** service-to-service
  communication (vs. the async events in Phase 3), and how to fail gracefully if
  the other service is down.

- [ ] **Stop 4.3 — The internal-only endpoint.**
  [`services/courses/src/courses/internal-courses.controller.ts`](../services/courses/src/courses/internal-courses.controller.ts)
  + [`services/courses/src/common/guards/internal.guard.ts`](../services/courses/src/common/guards/internal.guard.ts)
  👀 *Look for:* the `InternalGuard` requires the shared key, so a learner can't
  call this to get the answers. 💡 *Why:* zero-trust between services / defense in
  depth.

---

## Phase 5 — The author flow (≈20 min)

> Now look at the richest UI: creating and publishing a course.

- [ ] **Stop 5.1 — Course list + create.**
  [`web/src/pages/AuthorCoursesPage.tsx`](../web/src/pages/AuthorCoursesPage.tsx)
  👀 *Look for:* drafts vs. published split; the inline create form.

- [ ] **Stop 5.2 — The course editor.**
  [`web/src/pages/AuthorCourseEditPage.tsx`](../web/src/pages/AuthorCourseEditPage.tsx)
  👀 *Look for:* the three tabs (Lessons / Quiz / Settings) and the Publish
  action. 💡 *Why:* a meaty, stateful React screen; publishing is what fires the
  `course.published` event you saw consumed in Phase 3.

- [ ] **Stop 5.3 — Validation on the way in.**
  [`services/courses/src/courses/dto/set-quiz.dto.ts`](../services/courses/src/courses/dto/set-quiz.dto.ts)
  👀 *Look for:* nested validation with `@ValidateNested` + `@Type`. 💡 *Why:* how
  DTOs + `class-validator` reject bad input before it reaches your logic.

---

## Phase 6 — Security, seen in code (≈20 min)

- [ ] **Stop 6.1 — Read [`docs/SECURITY.md`](SECURITY.md)** with the code open.
  Each principle links to the exact file you've now already seen. 💡 *Why:* it
  ties Phases 1–5 together under named attacks (IDOR, injection, spoofing, …).

- [ ] **▶️ Run the live security checks** from the SECURITY doc (the curl
  examples for header spoofing, direct-service access, and rate limiting). Seeing
  them return 401 / 403 / 429 makes the concepts concrete.

---

## Phase 7 — Tests (≈15 min)

> The security-critical logic is covered by tests — read them as executable specs.

- [ ] **Stop 7.1 —**
  [`services/auth/src/auth/auth.service.spec.ts`](../services/auth/src/auth/auth.service.spec.ts)
  (hashing, anti-enumeration, no self-made admin).
- [ ] **Stop 7.2 —**
  [`services/courses/src/courses/courses.authorization.spec.ts`](../services/courses/src/courses/courses.authorization.spec.ts)
  (ownership checks, hiding answers).
- [ ] **Stop 7.3 —**
  [`services/enrollment/src/enrollment/enrollment.service.spec.ts`](../services/enrollment/src/enrollment/enrollment.service.spec.ts)
  (quiz grading).
  👀 *Look for:* how dependencies are **mocked** so each unit is tested in
  isolation. ▶️ Run them: `npm test`.

---

## Phase 8 — Frontend architecture (≈15 min, optional)

- [ ] **Stop 8.1 — Design tokens.**
  [`web/src/styles/_tokens.scss`](../web/src/styles/_tokens.scss) — the single
  source of color/spacing/typography.
- [ ] **Stop 8.2 — The component library.**
  [`web/src/components/ui.tsx`](../web/src/components/ui.tsx) — Button, Card,
  Badge, etc. 💡 *Why:* a consistent design system instead of ad-hoc styles.
- [ ] **Stop 8.3 — The app shell + routing.**
  [`web/src/components/AppLayout.tsx`](../web/src/components/AppLayout.tsx) and
  [`web/src/App.tsx`](../web/src/App.tsx) (role-aware nav + protected routes).

---

## 🗺️ One-glance file map (where things live)

| You want to understand… | Open this |
| --- | --- |
| The request pipeline & security | `services/gateway/src/main.ts` |
| JWT verify / header scrubbing | `services/gateway/src/security/*` |
| Login, hashing, JWT minting | `services/auth/src/auth/auth.service.ts` |
| A MongoDB document (embedding) | `services/courses/src/courses/schemas/course.schema.ts` |
| Authorization + hiding answers | `services/courses/src/courses/courses.service.ts` |
| Publishing a RabbitMQ event | `services/enrollment/src/enrollment/enrollment.service.ts` |
| The RabbitMQ wrapper (all concepts) | `services/courses/src/rabbitmq/rabbitmq.service.ts` |
| Consuming events → notifications | `services/notifications/src/notifications/notifications.consumer.ts` |
| Service-to-service HTTP call | `services/enrollment/src/enrollment/courses.client.ts` |
| React data fetching/caching | `web/src/hooks/*` |
| The richest React screen | `web/src/pages/CoursePlayerPage.tsx` |
| Seed/demo data | `scripts/seed.ts` |

---

### Suggested schedule
- **Session 1:** Phases 0 + 1 (orientation + login end-to-end). This is 70% of
  the "aha."
- **Session 2:** Phases 2 + 3 (a read, then the event flow — the highlight).
- **Session 3:** Phases 4–8 (the rest), at your own pace.

Take it one phase at a time. Because you're following requests rather than
reading files at random, each stop builds on the last — by Phase 3 the
event-driven design will feel obvious.
