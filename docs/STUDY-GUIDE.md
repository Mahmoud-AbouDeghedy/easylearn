# 🎓 EasyLearn — The Big Interview Study Guide

> **For:** Mahmoud AbouDeghedy — Full-Stack Developer interview @ **Easygenerator**
> (mid-level, ~1.5h technical). **Covers:** React, TypeScript, Node.js, NestJS,
> MongoDB, microservices, RabbitMQ, security principles, AI-assisted workflows,
> plus company/role-specific questions.

### How to use this guide
- Each section has **questions** with a clear answer underneath.
- ⭐ marks the questions most likely to come up for this role.
- 🔗 means "you built this — point at the file" (concrete > memorized).
- Read the **"Say it in one line"** summaries the night before.
- Don't memorize word-for-word. Understand the idea, then say it in your words.

### Quick navigation
1. [The interview itself: format & strategy](#part-0--interview-format--strategy)
2. [React](#part-1--react)
3. [TypeScript & JavaScript (ES6+, OOP)](#part-2--typescript--javascript)
4. [Node.js](#part-3--nodejs)
5. [NestJS](#part-4--nestjs)
6. [MongoDB](#part-5--mongodb)
7. [Microservices & API design](#part-6--microservices--api-design)
8. [RabbitMQ & messaging](#part-7--rabbitmq--messaging)
9. [Security](#part-8--security)
10. [Testing](#part-9--testing)
11. [AI-assisted workflows](#part-10--ai-assisted-workflows)
12. [CSS / SCSS & front-end architecture](#part-11--css--scss--frontend-architecture)
13. [The company & role (Easygenerator)](#part-12--the-company--role)
14. [Behavioral & "tell me about a time"](#part-13--behavioral)
15. [Questions YOU should ask them](#part-14--questions-you-should-ask)
16. [The EasyLearn project — talking points & likely questions](#part-15--your-project-talking-points)

---

## Part 0 — Interview format & strategy

**What a 1.5h mid-level full-stack technical usually contains:**
- ~10 min: intro + walk through your background / a project.
- ~30–40 min: **technical Q&A** across the stack (this guide).
- ~20–30 min: a **practical exercise** — live coding, debugging, or a system-design
  / "how would you build X" discussion.
- ~10 min: **your questions** + wrap-up.

**Strategy that works:**
1. **Lead with your project.** You literally built the exact stack — EasyLearn.
   Steer answers to "I implemented this in my project, here's how." That's far
   stronger than textbook recall.
2. **Think out loud.** They're assessing *how* you reason, not just the final
   answer. Narrate trade-offs.
3. **"It depends" + a default.** Senior-ish answers name the trade-off, then pick
   a sensible default. ("Embed vs. reference in Mongo depends on access patterns;
   I'd default to embedding here because…")
4. **Admit unknowns gracefully.** "I haven't used X in depth, but it's like Y
   which I have — I'd approach it by…" Honesty + reasoning beats bluffing.
5. **Tie back to *their* product.** It's e-learning; your project is e-learning.
   Use that.

**Say it in one line (your pitch):**
> "I'm a full-stack dev comfortable across React/TypeScript and NestJS/Node with
> MongoDB and RabbitMQ. To prep for this role I built EasyLearn — a microservices
> e-learning platform — so most of what we discuss I can show running in code."

---

## Part 1 — React

### ⭐ Q1. What actually is React, and what problem does it solve?
A JavaScript library for building UIs from **components**. You describe what the
UI should look like for a given **state**, and React efficiently updates the DOM
when state changes. The big idea: **declarative** UI (you describe the *what*,
React handles the *how*) instead of manually poking the DOM (**imperative**).

### ⭐ Q2. Function components & hooks — the essentials
Modern React = **function components** + **hooks**. The ones you must know:
- **`useState`** — local component state.
- **`useEffect`** — run side effects (data fetching, subscriptions, timers) after
  render; return a cleanup function; control re-runs with the dependency array.
- **`useContext`** — read a shared value without prop-drilling. 🔗 `web/src/auth/AuthContext.tsx`.
- **`useMemo` / `useCallback`** — cache an expensive computed value / a function
  identity, to avoid needless recomputation or re-renders.
- **`useRef`** — a mutable box that persists across renders without causing
  re-renders (e.g. referencing a DOM node). 🔗 the click-outside logic in
  `web/src/components/NotificationBell.tsx`.

### ⭐ Q3. What are the rules of hooks?
1. Only call hooks at the **top level** (not inside loops/conditions/nested
   functions) — React relies on call order.
2. Only call hooks from **React functions** (components or custom hooks).

### Q4. What's the Virtual DOM and "reconciliation"?
The Virtual DOM is a lightweight in-memory representation of the UI. On a state
change, React builds a new tree, **diffs** it against the previous one
(reconciliation), and applies the **minimal** set of real DOM updates. That's why
declarative React can still be fast.

### ⭐ Q5. Why do lists need a `key`?
`key` gives each list item a stable identity so React can tell which items were
added/removed/reordered, and reuse DOM nodes correctly. Use a stable id (not the
array index, which breaks when the list reorders). 🔗 we use `course.id` etc.

### ⭐ Q6. Controlled vs. uncontrolled components
- **Controlled**: the value lives in React state; the input reflects state and
  `onChange` updates it. Predictable, easy to validate.
- **Uncontrolled**: the DOM holds the value; you read it via a ref.
- In EasyLearn, react-hook-form uses refs under the hood (closer to uncontrolled)
  for performance, but our quiz editor uses controlled inputs. 🔗 `AuthorCourseEditPage.tsx`.

### ⭐ Q7. How do you manage server data vs. UI state?
A key modern distinction:
- **Server state** (data from an API) — use a tool like **React Query**: it
  handles caching, loading/error, refetching, and invalidation. 🔗 `web/src/hooks/*`.
- **Client/UI state** (is this dropdown open?) — `useState`/`useContext`.
- **Global app state** — Context, or a store like Redux/Zustand for bigger apps.
Mixing these up (e.g. dumping server data into Redux by hand) is a common mistake.

### Q8. What causes unnecessary re-renders and how do you fix them?
A component re-renders when its state/props change or its parent re-renders.
Fixes: `React.memo` (skip re-render if props are equal), `useMemo`/`useCallback`
(stabilize values/functions), splitting components, and lifting state only as
high as needed. **Don't optimize prematurely** — measure first.

### Q9. `useEffect` pitfalls
- **Missing dependencies** → stale values. Include everything you use, or
  restructure.
- **Infinite loops** → an effect that sets state which is also a dependency.
- **Forgetting cleanup** → leaks (e.g. not removing an event listener). 🔗 the
  `NotificationBell` removes its `mousedown` listener on unmount.
- **Fetching in effects** is fine, but a library (React Query) handles races,
  caching and cancellation for you.

### Q10. How do you handle forms?
For anything non-trivial: **react-hook-form** (state + submission) + a schema
validator like **zod** (rules). It minimizes re-renders and centralizes
validation. 🔗 `web/src/pages/LoginPage.tsx`, `RegisterPage.tsx`. The same rules
also exist on the server — client validation is UX, not security.

### Q11. React Router — how does client-side routing work?
The router maps URLs to components **without a full page reload**, updating the
view and the address bar. We use nested routes + a layout route + guarded routes.
🔗 `web/src/App.tsx`, `web/src/components/ProtectedRoute.tsx`.

### Q12. What's a custom hook? Give an example.
A function starting with `use` that bundles reusable stateful logic. 🔗 every file
in `web/src/hooks/` (e.g. `useCourses`, `useEnroll`) wraps React Query so screens
stay clean.

### Q13. Error boundaries & loading states
Production UIs always handle **loading**, **empty**, and **error** states — not
just the happy path. 🔗 our pages show a `<Spinner/>` while loading, an
`<EmptyState/>` when there's no data, and an `<Alert/>` on error. (Error
*boundaries* — class components with `componentDidCatch` — catch render-time
crashes; a nice thing to mention.)

**Say it in one line (React):**
> "I build declarative function components with hooks, separate server state
> (React Query) from UI state, always handle loading/empty/error, and keep a
> reusable component + design-token system so the UI stays consistent."

---

## Part 2 — TypeScript & JavaScript

### ⭐ Q1. Why TypeScript over plain JavaScript?
TS adds **static types** checked at compile time. Benefits: catch a whole class of
bugs before running, self-documenting code, safer refactors, and great editor
autocomplete. It compiles ("transpiles") to plain JS — types are erased at
runtime. Crucial for **large codebases** and teams (exactly Easygenerator's case).

### ⭐ Q2. `interface` vs. `type`
Both describe shapes. `interface` is great for object shapes and can be
*extended*/merged; `type` is more flexible (unions, intersections, mapped types,
primitives). Rule of thumb: `interface` for object/public API shapes, `type` for
unions and computed types. 🔗 `web/src/types.ts`.

### ⭐ Q3. What are generics? Why use them?
Generics let you write reusable, type-safe code that works over *any* type while
preserving it. e.g. `Array<T>`, `Promise<T>`, or our `Model<UserDocument>` in
Mongoose. Without generics you'd fall back to `any` and lose safety.

### Q4. `any` vs. `unknown` vs. `never`
- **`any`** — opts out of type checking (avoid; it's a hole in the type system).
- **`unknown`** — "I don't know the type yet"; safe, but you must narrow it before
  use. We use it for API errors (`errorMessage(err: unknown)`).
- **`never`** — a value that can't exist (e.g. exhaustive switch checks).

### ⭐ Q5. Union & intersection types, narrowing
- **Union** (`A | B`) — one of several types; **narrow** it with `typeof`,
  `in`, or discriminated unions. 🔗 our `View` type in `CoursePlayerPage.tsx`
  (`{ kind: 'lesson' } | { kind: 'quiz' }`) is a **discriminated union**.
- **Intersection** (`A & B`) — combines types.

### ⭐ Q6. Key ES6+ features you use daily
`let`/`const` (block scope), arrow functions, template literals, destructuring,
spread/rest (`...`), default params, modules (`import`/`export`), `Promise` +
`async`/`await`, optional chaining (`?.`), nullish coalescing (`??`), `Map`/`Set`.

### ⭐ Q7. `var` vs `let` vs `const`; what is hoisting?
- `var` is function-scoped and hoisted (initialized as `undefined`) — avoid.
- `let`/`const` are block-scoped and in a "temporal dead zone" until declared.
- **Hoisting**: declarations are moved to the top of their scope at compile time.
- Prefer `const`, use `let` only when reassigning.

### ⭐ Q8. Explain the event loop (async JavaScript)
JS is **single-threaded** but non-blocking. Long-running work (I/O, timers) is
offloaded; when done, callbacks are queued. The **event loop** takes work from the
queues when the call stack is empty. **Microtasks** (promise callbacks) run before
**macrotasks** (`setTimeout`). This is why `await` doesn't block the thread — it
yields and resumes later. (Big one for Node roles.)

### Q9. Promises vs. async/await; error handling
`async/await` is syntax sugar over promises that reads like synchronous code.
Handle errors with `try/catch` (or `.catch()`). Use `Promise.all` for parallel
independent work. 🔗 `enrollment.service.ts` awaits the Courses call then grades.

### Q10. `==` vs `===`
`===` is strict equality (no type coercion); `==` coerces and has surprising
rules. **Always use `===`.**

### ⭐ Q11. OOP in JavaScript/TypeScript (the JD asks for this)
- **Classes**, `constructor`, instance fields, methods.
- **Encapsulation** — `private`/`protected`/`public` (TS) and `#privateFields`
  (JS). 🔗 NestJS services are classes with `private readonly` injected deps.
- **Inheritance** (`extends`) and **polymorphism** (override methods); **interfaces**
  for contracts (`implements`). 🔗 our guards `implements CanActivate`.
- **Composition over inheritance** — prefer injecting collaborators (what NestJS
  DI does) over deep class hierarchies.
- **`this`** — refers to the call context; arrow functions capture the
  surrounding `this` (why they're handy in callbacks).

### Q12. `null` vs `undefined`
`undefined` = not assigned; `null` = intentional "no value". `?.` and `??` help
handle both safely.

### Q13. Shallow vs. deep copy
Spread/`Object.assign` copy one level (**shallow**); nested objects are shared.
Deep copy with `structuredClone()` (modern) when you need full independence. (A
classic bug source.)

**Say it in one line (TS/JS):**
> "I lean on TypeScript's type system — interfaces, generics, unions, `unknown`
> over `any` — to make code self-documenting and refactor-safe, and I'm
> comfortable with the async model: single-threaded event loop, microtasks vs
> macrotasks, and async/await over raw promises."

---

## Part 3 — Node.js

### ⭐ Q1. What is Node.js? Why is it good for web back-ends?
Node is a runtime that runs JavaScript outside the browser (on Google's V8
engine). It's **event-driven** and **non-blocking I/O**, so a single thread can
handle many concurrent connections efficiently — great for I/O-heavy apps (APIs,
real-time). You also get **one language** across front and back end.

### ⭐ Q2. Is Node single-threaded? How does it handle concurrency?
Your JS runs on a single main thread, but Node uses an internal thread pool
(**libuv**) for some I/O, and the **event loop** schedules callbacks. CPU-bound
work can still block the thread — for that you'd use **worker threads** or offload
to another service (or, in our design, a queue + worker). This is why pushing
heavy work onto **RabbitMQ** is a natural fit.

### Q3. `process`, environment variables, and config
`process.env` exposes environment variables — how we inject secrets/config
(`JWT_SECRET`, DB URLs) without hard-coding them. 🔗 every service reads the shared
`.env` via Nest's `ConfigModule`.

### Q4. CommonJS vs. ES Modules
- **CommonJS**: `require()` / `module.exports` (Node's classic system; our NestJS
  services compile to this).
- **ES Modules**: `import` / `export` (the standard; our Vite web app uses it).
Know that they differ in syntax and loading semantics.

### Q5. What is npm? package.json, dependencies vs devDependencies, lockfile
- `package.json` declares your project + scripts + dependencies.
- **dependencies** ship to production; **devDependencies** are build/test only.
- `package-lock.json` pins exact versions for reproducible installs.
- **Semver** `^1.2.3` allows minor/patch updates; `~` only patch.
- 🔗 we use **npm workspaces** to manage all services + web from one root install.

### Q6. Streams and buffers (briefly)
Streams process data in chunks instead of loading it all into memory (e.g.
piping a file). 🔗 our gateway leaves the request body as a stream and *pipes* it
to services (`bodyParser: false`), which is efficient and avoids a proxy bug.

### Q7. How do you handle errors in async Node code?
`try/catch` around `await`, `.catch()` on promises, and a global handler for
uncaught cases. In NestJS, thrown `HttpException`s become proper HTTP responses
automatically. Never swallow errors silently.

**Say it in one line (Node):**
> "Node is a non-blocking, event-loop runtime that shines for I/O-heavy APIs;
> I keep CPU-heavy or slow work off the request path by pushing it to a queue,
> and I manage config/secrets through environment variables."

---

## Part 4 — NestJS

### ⭐ Q1. What is NestJS and why use it over plain Express?
A progressive Node framework for building **structured, scalable** server apps in
TypeScript. It gives you an opinionated architecture (modules/controllers/
services), **dependency injection**, decorators, guards/pipes/interceptors, and
first-class testing — so large teams build consistently. Under the hood it uses
Express (or Fastify). Express alone is unopinionated; Nest adds the structure the
JD's "scalable, microservices" world needs.

### ⭐ Q2. Explain the core building blocks
- **Module** — a box grouping related code; the app is a tree of modules. 🔗 `app.module.ts`.
- **Controller** — handles incoming **HTTP requests**, maps routes to methods. 🔗 `*.controller.ts`.
- **Provider/Service** — holds business logic + data access; injected into
  controllers. 🔗 `*.service.ts`.
- **DTO** — defines+validates the shape of incoming data. 🔗 `dto/*.ts`.
- **Guard** — decides if a request may proceed (auth/roles). 🔗 `common/guards/*`.
- **Pipe** — transforms/validates input (we use a global `ValidationPipe`).
- **Interceptor** — wraps requests (logging, transforming responses).
- **Decorator** — metadata/shortcuts (`@Get()`, `@Body()`, our `@CurrentUser()`).

### ⭐ Q3. What is Dependency Injection and why does it matter?
Instead of a class creating its own dependencies, they're **provided** to it
(usually via the constructor). Nest has an IoC container that wires this up. 🔗
`constructor(private readonly usersService: UsersService) {}`. Benefits: loose
coupling, easy **testing** (inject a mock), and single shared instances. This is
the **"D" in SOLID** (dependency inversion) and a likely talking point.

### ⭐ Q4. How does request validation work in your project?
A global `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })` plus
`class-validator` decorators on DTOs. Invalid requests are rejected with a 400
before the controller runs. `whitelist` also strips unknown fields (anti
mass-assignment). 🔗 `services/auth/src/auth/dto/register.dto.ts`.

### ⭐ Q5. How do guards implement auth & roles?
A guard implements `canActivate()` returning true/false. 🔗
- `GatewayAuthGuard` — requires the gateway-set `x-user-id` (authenticated).
- `RolesGuard` + `@Roles('author')` — reads required roles via `Reflector` and
  checks the user's role.
- `InternalGuard` — requires the shared internal key for service-only routes.

### Q6. What's a custom decorator? Show one.
🔗 `@CurrentUser()` (`createParamDecorator`) reads the user identity from the
request headers so controllers can write `getProfile(@CurrentUser() user) {}`.
`@Roles()` (`SetMetadata`) attaches required-roles metadata for the guard.

### Q7. Lifecycle hooks
`OnModuleInit` / `OnModuleDestroy` etc. 🔗 our `RabbitMQService` connects in
`onModuleInit` and closes in `onModuleDestroy`; the notifications consumer
subscribes in `onModuleInit`.

### Q8. How does NestJS handle errors?
Throw built-in exceptions (`NotFoundException`, `ForbiddenException`,
`UnauthorizedException`, `BadRequestException`) and Nest maps them to the right
HTTP status + JSON. You can add a global **exception filter** to standardize error
shapes. 🔗 we throw these throughout the services.

### Q9. How does Nest do microservices / messaging?
Nest has a microservices package with transporters (incl. RabbitMQ) and a
`@MessagePattern`/`@EventPattern` model. In EasyLearn I used the **amqplib**
driver directly in a small `RabbitMQService` so the mechanics (exchange, queue,
ack, DLQ) are **visible and explicit** for learning — a deliberate choice I can
explain. In a bigger app I'd likely use Nest's built-in transport.

### Q10. Config & modules across services
`ConfigModule.forRoot({ isGlobal: true })` loads env once; `MongooseModule.forRootAsync`
wires the DB using config; `forFeature` registers models. A `@Global()` module
(our RabbitMQ module) is available everywhere without re-importing.

**Say it in one line (NestJS):**
> "Nest gives me a clean modular architecture with DI, so controllers stay thin,
> services hold logic, DTOs+pipes validate input, and guards centralize
> auth/roles — which is exactly what you want for maintainable microservices."

---

## Part 5 — MongoDB

### ⭐ Q1. What is MongoDB? Document vs. relational?
MongoDB is a **NoSQL document database**: data is stored as flexible **JSON-like
documents** (BSON) in **collections**, instead of rows in tables. No rigid schema
is enforced by the DB (your app/ODM enforces structure). Great when data is
hierarchical, evolving, or read as a unit.

### ⭐ Q2. When would you choose MongoDB over a relational DB (Postgres)?
- **MongoDB**: flexible/evolving schema, hierarchical data read together, rapid
  iteration, horizontal scaling (sharding). e.g. a course with its lessons.
- **Relational**: strong relationships, multi-row transactions, complex joins,
  strict integrity (e.g. payments, accounting).
"It depends on the data and access patterns" is the right framing. (The JD lists
both — they value knowing the trade-off.)

### ⭐ Q3. Embedding vs. referencing (THE Mongo modelling question)
- **Embed** sub-documents when they belong to one parent and are read together;
  one fast read, no joins. 🔗 we embed `lessons[]` and `questions[]` inside a
  course.
- **Reference** (store an id, look up separately) when data is large, shared
  across parents, or grows unbounded. 🔗 enrollments reference a `courseId`
  rather than embedding the whole course.
Trade-off: embedding = fast reads but duplication; referencing = normalized but
needs extra lookups.

### Q4. What is Mongoose?
An **ODM** (Object-Data Modeling) library: you define **schemas**/models in code,
get validation, middleware/hooks, typing, and query helpers. 🔗 every
`*.schema.ts`. The `@nestjs/mongoose` integration provides `@InjectModel`.

### ⭐ Q5. Indexes — what and why?
An index speeds up reads on a field at the cost of slightly slower writes + more
storage. Without one, Mongo does a **collection scan**. 🔗 we index `authorId`,
`status`, `userId`, etc. A **unique compound index** on
`{ courseId, learnerId }` enforces "one enrollment per learner per course" at the
DB level — the strongest place to enforce a rule. Mention `explain()` to inspect
query plans.

### Q6. Denormalization in document DBs
Deliberately duplicating data to avoid lookups. 🔗 an enrollment stores a copy of
`courseTitle`/`authorId` so listing "my courses" needs no call to the Courses
service. Trade-off: faster reads vs. having to update copies if the source
changes (often fine for things like a title snapshot).

### Q7. The aggregation pipeline (know it exists)
A multi-stage pipeline (`$match`, `$group`, `$sort`, `$lookup`, …) for analytics/
reshaping — e.g. "average score per course". `$lookup` is Mongo's join.

### Q8. Transactions in MongoDB?
Multi-document ACID transactions exist (on replica sets), but a good document
model often avoids needing them by keeping related data in one document. Use them
when you truly need atomic multi-doc writes.

### ⭐ Q9. How do you prevent NoSQL injection?
Validate/type input so an attacker can't pass a query operator object where a
string is expected; never build query operators from raw user input. 🔗 DTOs
(`@IsEmail`, `@IsMongoId`) + Mongoose type casting. See `SECURITY.md §7`.

### Q10. Replication & sharding (scaling, one-liners)
- **Replication** (replica set) = copies for high availability + failover.
- **Sharding** = horizontal partitioning across machines for scale.

**Say it in one line (MongoDB):**
> "Mongo stores flexible JSON-like documents; the core skill is data modelling —
> embed data that's read together (a course with its lessons), reference data
> that's shared or unbounded — plus indexes for performance and unique indexes to
> enforce invariants at the database level."

---

## Part 6 — Microservices & API design

### ⭐ Q1. What is a microservices architecture? Pros & cons?
An app built as a set of **small, independent services**, each owning one business
capability and its own data, communicating over the network (HTTP/messaging).
- **Pros:** independent deploy/scale, tech flexibility, fault isolation, clear
  ownership, smaller codebases.
- **Cons:** distributed-system complexity — network failures, eventual
  consistency, harder debugging/tracing, ops overhead.
- **Honest take:** for a small app a **monolith** is often better; microservices
  pay off at team/scale. (Saying this shows judgement.) 🔗 EasyLearn is split to
  *practise the pattern*, with boundaries around auth/courses/enrollment/notify.

### ⭐ Q2. How do your services communicate? Sync vs. async?
- **Synchronous** (HTTP request/response) when you need an answer now: Enrollment
  → Courses to fetch the answer key for grading. 🔗 `enrollment/courses.client.ts`.
- **Asynchronous** (events via RabbitMQ) when you're announcing something:
  `learner.enrolled` → Notifications. 🔗 `rabbitmq.service.ts` + `notifications.consumer.ts`.
Rule of thumb: prefer async/events for cross-service workflows to reduce coupling;
use sync calls sparingly (they create runtime dependencies).

### ⭐ Q3. Why "database per service"?
Each service owns its data and others never touch it directly. This keeps services
**decoupled** and independently deployable/scalable. The cost: you can't do a
cross-service SQL join — you compose data via API calls or events + denormalization.
🔗 `easylearn_auth`, `_courses`, `_enroll`, `_notify`.

### ⭐ Q4. What is an API gateway and why use one?
A single entry point in front of the services. It centralizes cross-cutting
concerns: **TLS, CORS, auth, rate limiting, routing, logging**. Clients talk to
one place; services stay internal and simpler. 🔗 `services/gateway/src/main.ts`.

### Q5. How do you keep data consistent across services?
You trade strict consistency for **eventual consistency**. Patterns: publish
domain **events** (what we do), the **Saga** pattern for multi-step workflows
(each step emits an event; compensating actions undo on failure), and the
**Outbox** pattern (write the event to the DB in the same transaction as the data,
then relay it) to avoid losing events. Know these names.

### ⭐ Q6. REST API design best practices
- **Resources as nouns**, plural: `/courses`, `/courses/:id/lessons`.
- **HTTP verbs**: GET (read), POST (create), PATCH/PUT (update), DELETE.
- **Status codes**: 200/201, 204; 400/401/403/404/409; 429; 500/502.
- **Statelessness**: each request carries its own auth (JWT) — no server session.
- **Versioning** (`/v1`), **pagination/filtering** for big lists, consistent
  error shapes, **idempotency** for safe retries.
🔗 see the route tables in each controller + the gateway.

### Q7. What status codes did you use and why?
🔗 examples from the project: `201` create course, `200` login, `400` validation,
`401` not authenticated, `403` wrong role / not owner, `404` not found (also used
to hide existence of drafts), `409` duplicate email/enrollment, `429` rate
limited, `502` a downstream service is down.

### Q8. How do you handle a downstream service being down?
Fail gracefully: timeouts, a clean error to the client (our gateway returns `502`
via its proxy `onError`; `CoursesClient` throws `ServiceUnavailableException`),
and for resilience patterns name **retries with backoff**, **circuit breakers**,
and **bulkheads**. Async events also help: the message waits in the queue.

### Q9. Idempotency — what and where?
An operation you can safely repeat with the same result. Important because
networks retry. 🔗 our enroll endpoint is idempotent (re-enrolling returns the
existing enrollment; a unique index blocks duplicates). For event consumers,
making handlers idempotent prevents duplicates from at-least-once delivery.

### Q10. Observability in microservices
**Logs** (structured), **metrics** (latency, error rates), and **distributed
tracing** (a correlation/trace id following a request across services). 🔗 we use
NestJS `Logger`; I'd add OpenTelemetry + a correlation id for production.

**Say it in one line (microservices):**
> "Each service owns one capability and its own database; they talk via REST when
> they need an immediate answer and via RabbitMQ events when they're just
> announcing something, all behind one API gateway that handles auth and
> cross-cutting concerns — and I accept eventual consistency, designing consumers
> to be idempotent."

---

## Part 7 — RabbitMQ & messaging

### ⭐ Q1. What is RabbitMQ and why use a message broker?
RabbitMQ is a **message broker**: services send messages to it instead of calling
each other directly. Benefits: **decoupling** (publisher doesn't know consumers),
**buffering/load-leveling** (queue absorbs spikes), **resilience** (messages wait
if a consumer is down), and **async processing** (offload slow work). It speaks
the **AMQP** protocol.

### ⭐ Q2. Core concepts: producer, exchange, queue, binding, consumer
- **Producer** publishes a message — but to an **exchange**, not a queue directly.
- **Exchange** routes the message to queues based on rules.
- **Binding** links a queue to an exchange (with a pattern/key).
- **Queue** buffers messages until consumed.
- **Consumer** reads messages from a queue.
🔗 all in `services/*/src/rabbitmq/rabbitmq.service.ts`.

### ⭐ Q3. Exchange types — and which did you use?
- **Direct**: routes by exact routing-key match.
- **Topic**: routes by pattern (`course.*`, `#`) — flexible. **We use topic**
  (`easylearn.events`) so one exchange handles `course.published`,
  `learner.enrolled`, `quiz.completed`.
- **Fanout**: broadcasts to all bound queues (ignores key).
- **Headers**: routes by header values.

### ⭐ Q4. Acknowledgements — what are ack/nack and why do they matter?
After processing, a consumer **acks** so RabbitMQ deletes the message. If the
consumer crashes before acking, RabbitMQ **redelivers** it (so nothing is lost).
A **nack** rejects a message (optionally requeue or dead-letter). 🔗 our consumer
acks on success, nacks (no requeue) on failure → dead-letter queue.

### ⭐ Q5. What is a Dead-Letter Queue (DLQ) and why have one?
A separate queue where messages go after they **fail** (are nacked / expire). It
stops a single "poison message" from being retried forever and blocking the
queue, and lets you inspect/replay failures. 🔗 we declare a DLX + `<queue>.dead`
for every consumer.

### ⭐ Q6. Delivery guarantees: at-most-once vs at-least-once vs exactly-once
- **At-most-once**: may lose messages (no ack).
- **At-least-once**: never lost, but may be **duplicated** (redelivery) — what we
  have. So **consumers must be idempotent**.
- **Exactly-once**: very hard in distributed systems; usually emulated with
  idempotency + deduplication. Be ready to say "true exactly-once is a myth in
  practice; I design for at-least-once + idempotent consumers."

### Q7. Durability & persistence — surviving a restart
- **Durable queue/exchange** survives a broker restart.
- **Persistent message** is written to disk.
Both together = messages survive a RabbitMQ restart. 🔗 we set `durable: true`
and publish with `persistent: true`.

### Q8. Prefetch / QoS — what problem does it solve?
`prefetch(n)` limits how many unacked messages a consumer holds at once →
**backpressure**, so a slow consumer isn't overwhelmed and work spreads evenly
across consumers. 🔗 `channel.prefetch(10)`.

### ⭐ Q9. RabbitMQ vs. Kafka (you may be asked)
- **RabbitMQ**: a *broker* with smart routing, per-message ack, good for task
  queues / RPC / complex routing. Messages typically removed after consumption.
- **Kafka**: a distributed *log*; high-throughput streaming, messages retained
  and replayable, consumers track offsets. Better for event streaming/analytics.
Pick RabbitMQ for work distribution & routing (our case); Kafka for high-volume
event streams.

### Q10. How do you handle a message that keeps failing?
Limit retries, then dead-letter it (we nack without requeue → DLQ). Add alerting
on DLQ depth. Optionally a delayed-retry queue with backoff before dead-lettering.

### Q11. How would you scale consumers?
Run **multiple instances** of the consumer on the same queue — RabbitMQ
round-robins messages (the **competing consumers** pattern); `prefetch` controls
fairness. This is a key reason queues help you scale slow work horizontally.

**Say it in one line (RabbitMQ):**
> "I use a topic exchange so producers just announce domain events and consumers
> subscribe to what they care about; I rely on durable queues, persistent
> messages and manual acks for reliability, a dead-letter queue for poison
> messages, and idempotent consumers because delivery is at-least-once."

---

## Part 8 — Security

> Full detail (with the attack each one prevents and the exact file) is in
> [`SECURITY.md`](SECURITY.md). This is the interview-Q version.

### ⭐ Q1. Authentication vs. Authorization?
**AuthN = who are you** (login, verifying a JWT). **AuthZ = what may you do**
(roles + ownership checks). 🔗 AuthN at the gateway; AuthZ via guards in services.

### ⭐ Q2. How do you store passwords securely?
Never in plain text. Hash with **bcrypt** (slow + salted, one-way). Even if the DB
leaks, passwords aren't recoverable, and the per-password salt defeats rainbow
tables. 🔗 `auth.service.ts`, cost factor 12.

### ⭐ Q3. How do JWTs work and what are the gotchas?
A JWT is **signed, not encrypted** — readable by anyone, forgeable only with the
secret. Verify the signature every request, keep it **short-lived**, store no
secrets in it. Gotchas: where to store it client-side (localStorage = XSS risk;
httpOnly cookie = needs CSRF protection), and revocation (use short expiry +
refresh tokens). 🔗 sign in auth service, verify in gateway middleware.

### ⭐ Q4. Name the OWASP Top 10 risks you can speak to.
Broken access control, cryptographic failures, **injection**, insecure design,
security misconfiguration, vulnerable components, auth failures, data-integrity
failures, logging/monitoring gaps, SSRF. 🔗 mapped to the project in `SECURITY.md §16`.

### ⭐ Q5. What is injection and how do you prevent it (SQL/NoSQL/XSS)?
Untrusted input changing the meaning of a query or page.
- **SQL/NoSQL**: validate/type input, use parametervalues not string-building; in
  Mongo, block operator objects via DTO typing. 🔗 DTOs + Mongoose casting.
- **XSS**: never inject untrusted input as HTML; React escapes by default and we
  avoid `dangerouslySetInnerHTML`.

### ⭐ Q6. What is CSRF and when do you need to worry?
Cross-Site Request Forgery: a malicious site makes the victim's browser send an
authenticated request using their cookies. It mainly affects **cookie-based**
auth. We send the JWT in the `Authorization` header (not a cookie), which isn't
auto-attached cross-site, so CSRF is largely moot here. If you used cookies you'd
add CSRF tokens / SameSite cookies.

### ⭐ Q7. What is IDOR / broken access control? How do you prevent it?
Accessing another user's object by changing an id. Prevent with **object-level
authorization**: check the logged-in user owns the resource. 🔗 `assertCanEdit()`
in courses; userId-scoped queries in notifications; enrollment always uses the
verified user id, never a body field.

### ⭐ Q8. What security does your gateway add?
CORS allow-list, **Helmet** security headers, **rate limiting** (strict on auth),
JWT verification, and **stripping client-sent identity headers** (anti-spoofing).
🔗 `gateway/src/main.ts` + `security/*.middleware.ts`.

### Q9. How do you prevent brute-force and user enumeration?
Rate-limit auth routes; return the **same** error for unknown email vs. wrong
password and run a bcrypt compare regardless (constant-ish timing). 🔗 `auth.service.ts`.

### Q10. How do you manage secrets?
Environment variables, never in code; `.env` git-ignored, only `.env.example`
committed; production uses a secrets manager. 🔗 `.gitignore`, `.env.example`.

### ⭐ Q11. What is "defense in depth" and "least privilege"?
- **Defense in depth**: multiple independent layers so one failing isn't fatal
  (gateway auth **and** service guards **and** DB-level constraints).
- **Least privilege**: give each component only the access it needs (internal-only
  endpoints, role checks, the gateway holds no DB).

### Q12. Input validation — why server-side always?
The client can be bypassed (curl, devtools). Client validation is UX; the
**server** is the security boundary. 🔗 global `ValidationPipe` in every service.

**Say it in one line (security):**
> "Authenticate once at the gateway, authorize everywhere with guards and
> ownership checks, hash passwords with bcrypt, validate all input server-side to
> stop injection and mass-assignment, strip sensitive fields at the source, and
> layer defenses — defense in depth with least privilege."

---

## Part 9 — Testing

### ⭐ Q1. Unit vs. integration vs. e2e (functional) — the JD asks for "unit + functional"
- **Unit**: one function/class in isolation, dependencies **mocked**. Fast, many.
- **Integration**: several pieces together (e.g. service + real DB).
- **E2E / functional**: the whole system from the outside (HTTP in, assert
  response), like a user. Fewest, slowest, highest confidence.
- The **testing pyramid**: lots of unit, fewer integration, few e2e.

### ⭐ Q2. How do you test a NestJS service?
Use the testing module to instantiate the service with **mocked** dependencies,
then assert behaviour. DI makes this easy (swap real deps for fakes). 🔗 see the
example specs in `services/*/src/**/*.spec.ts`.

### Q3. What makes a good test?
Tests **behaviour**, not implementation; clear **Arrange-Act-Assert**;
deterministic; one reason to fail; readable name. Avoid over-mocking.

### Q4. What would you prioritize testing in EasyLearn?
The **security-critical** + **business-critical** logic: password hashing/login
(anti-enumeration), authorization checks (`assertCanEdit`), quiz **grading**
(correctness), and progress calculation. 🔗 those are exactly the example tests.

### Q5. How do you test React components?
React Testing Library: render, interact like a user (click/type), assert on what
the user sees — not internal state. Mock the network. For hooks, render a test
component. e2e with Playwright/Cypress.

### Q6. What is mocking/stubbing?
Replacing a real dependency with a controllable fake so a test is isolated and
fast (e.g. a fake `UsersService` that returns a known user). Jest's `jest.fn()` /
`jest.mock()`.

### Q7. Test coverage — is 100% the goal?
No. Coverage shows what's **un**tested, but high coverage ≠ good tests. Aim to
cover important paths and edge cases; don't chase a number.

**Say it in one line (testing):**
> "I follow the testing pyramid — mostly fast unit tests with mocked deps, some
> integration, a few e2e — and I prioritize the security- and business-critical
> paths like auth, authorization, and quiz grading."

---

## Part 10 — AI-assisted workflows

> The JD explicitly calls Easygenerator **"AI-first"** and asks for *"experience
> maintaining and owning AI-generated code"* and *"AI-assisted planning, coding &
> testing."* This section will almost certainly come up. Be specific and balanced.

### ⭐ Q1. How do you use AI in your development workflow?
Give a concrete pipeline across the SDLC:
- **Planning**: brainstorm approaches, draft an architecture, list edge cases,
  turn a vague task into a checklist.
- **Coding**: scaffold boilerplate (DTOs, CRUD, config), explain unfamiliar APIs,
  convert between patterns, write first-draft functions.
- **Testing**: generate unit-test cases incl. edge cases, suggest fixtures.
- **Reviewing/refactoring**: "what could break here?", spot security issues,
  improve naming, write docs/commit messages.
- **Debugging**: paste an error + context, get hypotheses.
Tools to name: **GitHub Copilot, Cursor, ChatGPT/Claude**, and CLI agents.

### ⭐ Q2. (Likely) "How do you *own* and maintain AI-generated code?"
This is the heart of "AI-first" maturity. Answer:
> "I treat AI output like a junior teammate's PR: I never merge code I don't
> understand. I read every line, check it against the requirements, run it, and
> test it. AI accelerates the first draft; **I'm accountable for correctness,
> security, and fit**. I refactor it to match our conventions and add tests so it
> stays maintainable."

### ⭐ Q3. What are the risks of AI-generated code and how do you mitigate them?
- **Hallucinated APIs / subtly wrong logic** → run it, test it, read the docs.
- **Security holes** (e.g. missing validation, injection) → review against OWASP,
  keep a human security gate.
- **Outdated patterns / licensing** → verify versions; be mindful of provenance.
- **Over-reliance / skill atrophy** → use it to learn (ask *why*), not just to
  copy. **Leaking secrets** into prompts → never paste credentials/customer data.

### Q4. Give a concrete example of AI helping you.
🔗 **Be honest and use THIS project:** "I used an AI agent to help scaffold
EasyLearn — the microservice boilerplate, the RabbitMQ wrapper, the React design
system. But I directed the architecture, reviewed and understood every file,
chose the security approach, and can explain any line. It let me build a broad,
production-style system fast while I focused on understanding the concepts." This
directly demonstrates "owning AI-generated code."

### Q5. How do you write a good prompt?
Give **context** (stack, constraints), be **specific** about the goal and output
format, provide examples, and **iterate**. Ask it to explain trade-offs, not just
produce code. Break big asks into steps.

### Q6. Where should AI *not* be trusted blindly?
Security-critical logic, anything touching secrets/PII, novel algorithms,
architecture decisions with long-term cost — AI assists, the engineer decides.

**Say it in one line (AI):**
> "I use AI across planning, coding, testing and review to move faster, but I own
> the result — I read and understand every line, test it, and stay accountable
> for correctness and security. AI is a force multiplier, not a substitute for
> judgement."

---

## Part 11 — CSS / SCSS & front-end architecture

### ⭐ Q1. What does SCSS add over plain CSS? (JD lists SCSS)
Sass/SCSS is a CSS **preprocessor**: variables, **nesting**, **mixins**,
functions, partials/`@use`, and math — compiled to CSS. It keeps large stylesheets
**DRY** and organized. 🔗 our `styles/_tokens.scss` + `*.module.scss` files.

### ⭐ Q2. How do you structure CSS in a big app to avoid a mess?
- **Design tokens** (variables for color/spacing/typography) as the single source
  of truth. 🔗 `_tokens.scss` as CSS custom properties.
- **Scoped styles** so components don't leak — we use **CSS Modules**
  (`*.module.scss`), which locally scope class names. (Alternatives: BEM naming,
  CSS-in-JS, Tailwind.)
- A small set of **reusable primitives** (Button, Card, Badge…) instead of
  restyling everything. 🔗 `components/ui.tsx`.

### Q3. Explain the box model, flexbox, and grid.
- **Box model**: content + padding + border + margin (use `box-sizing:border-box`).
- **Flexbox**: 1-D layout (a row or column) — alignment/spacing. We use it
  everywhere for rows/stacks.
- **Grid**: 2-D layout (rows *and* columns) — page/layout structure. 🔗 the app
  shell and card grids use grid.

### Q4. How do you make it responsive?
Fluid layouts + **media queries** for breakpoints; `minmax`/`auto-fill` grids;
relative units (`rem`). 🔗 the sidebar collapses and grids reflow under 820px.

### ⭐ Q5. Specificity & the cascade — common gotchas
Specificity decides which rule wins (inline > id > class > element). Avoid `!important`
and deep selectors; CSS Modules sidestep most conflicts by scoping. Keep
selectors flat.

### Q6. Accessibility basics you applied
Semantic HTML, labels tied to inputs, `:focus-visible` focus rings, `aria-*` on
the progress bar and notification button, sufficient color contrast. 🔗 `ui.tsx`,
`global.scss`.

### Q7. Webpack / Vite / Gulp — build tools (JD mentions Webpack/Gulp)
Build tools bundle/transpile/minify your source for the browser. **Webpack** is
the classic bundler (loaders + plugins); **Gulp** is a task runner; **Vite**
(what we use) is a fast modern dev server + bundler (uses native ESM in dev,
Rollup for prod). Know what bundling, transpiling (Babel/TS), tree-shaking, and
code-splitting mean.

**Say it in one line (CSS):**
> "I keep styling maintainable with design tokens, scoped CSS-Module SCSS, and a
> small reusable component library, lay out with flexbox/grid, and make it
> responsive and accessible by default."

---

## Part 12 — The company & role

> Researched from Easygenerator's site + Glassdoor (May 2026). Showing you've
> researched them is a big plus, and it's clearly an e-learning company — which is
> exactly what EasyLearn mirrors.

### What Easygenerator does (be able to say this)
A Dutch (Rotterdam-founded) **EdTech scale-up**. Their product is a cloud-based
**e-learning authoring tool** ("LMS-lite") that lets **non-technical** employees
in big enterprises create training courses with a **drag-and-drop** editor — no
coding/design needed. Key features: **AI tools** (summarize, rewrite, adjust tone,
generate visuals), **real-time co-authoring** (like Google Docs), **EasyTranslate**
(75+ languages), publishing to any LMS via **SCORM/xAPI**, analytics, and
GDPR-compliant EU hosting. They're **"AI-first"** in both product and workflows.
~$24M revenue, ~1.3K customers (2024). Offices incl. Rotterdam, **Alexandria
(Egypt)**, Dubai, Ukraine, Cape Town.

**Why this matters for you:** Your project, EasyLearn, is a course-authoring +
learning platform — the *same domain*. You can say: *"I built a small version of
the kind of system you make — authors create courses with lessons and quizzes,
learners take them, with progress tracking and notifications."* That's a strong,
genuine hook.

### Their stated culture/values
> **"We move fast, challenge openly, and put customer value first."** They value
> learning, curiosity, experimentation, and ownership in a flat, fast structure.
Rated ~4.1/5 for culture on Glassdoor. The JD stresses **ownership end-to-end**,
working directly with the CTO/senior engineers, and an **AI-first** approach.

**Map your answers to these:** emphasize **ownership** (you built EasyLearn
end-to-end), **moving fast** (AI-assisted but reviewed), **customer value**
(handling loading/empty/error states, real UX), and **curiosity/learning** (you
taught yourself this stack to prepare).

### What the interview is likely to be (from Glassdoor)
- Often a **~1-hour video call with ~2 software engineers**.
- Reported as **high-level/theoretical**, conceptual rather than heavy live
  coding (one report: "no live coding"). **But prepare for both** — yours is 1.5h
  and may include a practical/system-design chat. Difficulty ~3/5.
- Likely areas: your experience, the stack (this guide), microservices reasoning,
  **how you use AI**, security awareness, and collaboration/ownership stories.
- Process across the company averages ~3 weeks; expect a recruiter screen +
  technical + possibly a manager/culture round.

### ⭐ Likely company-specific questions & how to answer
- **"What do you know about Easygenerator?"** → the paragraph above (product +
  AI-first + e-learning + values).
- **"Why do you want to join / relocate to Alexandria?"** → genuine interest in
  EdTech + their AI-first engineering culture + growth working with the CTO;
  you're enthusiastic about the Alexandria office and a USD-fixed role.
- **"How would you design a feature for a course authoring tool?"** → you've
  literally done it; walk through EasyLearn's course/lesson/quiz model, the
  publish flow, and the event that notifies learners.
- **"How do you work with Product/Design?"** → iterate on clear requirements,
  clarify edge cases early, ship vertically (thin end-to-end slices), demo often.
- **"They use real-time co-authoring — how might you build that?"** → great chance
  to mention WebSockets / CRDTs / operational transforms at a high level, and the
  event-driven mindset you practised with RabbitMQ.

---

## Part 13 — Behavioral

Use the **STAR** method: **S**ituation, **T**ask, **A**ction, **R**esult. Prepare
2–3 real stories you can flex to many questions.

### ⭐ Common questions
- **"Tell me about yourself."** → 60–90s: who you are, your stack, a highlight,
  and why this role. End on EasyLearn.
- **"Tell me about a challenging bug/problem."** → pick a real one; explain how
  you isolated it (logs, reproduction, hypothesis), and what you learned.
- **"A time you owned something end-to-end."** → EasyLearn is perfect: you took it
  from architecture → services → UI → docs.
- **"A time you disagreed with someone / received tough feedback."** → show you
  "challenge openly" (their value) but stay collaborative and data-driven.
- **"How do you handle not knowing something?"** → exactly your situation: you
  systematically learned this stack by building. Curiosity + persistence.
- **"A time you had to move fast under pressure / with incomplete info."** → maps
  to their "move fast" value; talk about shipping a thin slice then iterating.
- **"How do you prioritize?"** → customer/business value first, then effort vs.
  impact; ship vertically.

### Your honesty framing (turn the gap into a strength)
You're transparent that some of this stack is newer to you. The winning story:
> "When I saw this role, I went deep on the exact stack by **building** a
> production-style microservices e-learning app — EasyLearn — end-to-end. I used
> AI to move fast, but I reviewed and understood every line and can walk you
> through any of it. That's how I learn: by shipping something real."
This demonstrates ownership, AI-first maturity, curiosity, and initiative at once.

---

## Part 14 — Questions YOU should ask

Asking good questions signals seniority and genuine interest. Pick 3–4:

**About the work**
- "What does owning a feature 'end-to-end' look like day-to-day here?"
- "How is the system split into microservices, and where are the boundaries?"
- "What does the AI-first workflow look like in practice on the team — which
  tools, and where does AI help most vs. least?"
- "How do you balance moving fast with code quality, testing and security?"

**About growth & team**
- "What does the growth framework look like for a mid-level engineer here?"
- "How do engineers collaborate with Product and Design?"
- "What's the biggest technical challenge the team is tackling right now?"

**About culture**
- "You describe the culture as 'challenge openly' — can you give an example of
  that in an engineering decision?"
- "What does success in the first 6 months look like for this role?"

**Smart closer**
- "Based on our conversation, do you have any hesitations about my fit that I
  could address?" (Bold but shows confidence + lets you respond to concerns.)

---

## Part 15 — Your project: talking points

Be ready to **demo and defend** EasyLearn. Likely questions and your answers:

### "Walk me through the architecture."
→ Use `docs/ARCHITECTURE.md`. React SPA → API gateway → 4 NestJS microservices,
each with its own MongoDB database; RabbitMQ for events. Gateway centralizes
security; services own their data; Notifications is a pure event consumer.

### "Why microservices for such a small app?"
→ **Honest, senior answer:** "For this size a monolith would be simpler — I split
it deliberately to practise the pattern this role uses: independent services,
database-per-service, and event-driven messaging. I drew boundaries around real
business capabilities."

### "Show me where RabbitMQ is used."
→ Enroll/quiz publish events; Notifications consumes them. Open the RabbitMQ UI
(`localhost:15672`) and show a message flowing. Mention DLQ, acks, durability,
prefetch, reconnect.

### "How is it secured?"
→ Walk `docs/SECURITY.md`: gateway-only JWT verify, header-spoof scrubbing,
guards + ownership checks, bcrypt, validation/anti-mass-assignment, rate limiting,
secrets in env. Demo the curl spoofing attempt failing.

### "What was AI's role, and do you understand the code?"
→ "AI helped me scaffold fast, but I directed the architecture, reviewed every
file, chose the security model, and can explain any line — exactly the 'own your
AI-generated code' mindset." (This is a *plus* for an AI-first company, said this
way.)

### "What would you improve / do for real production?"
→ Refresh tokens, idempotent consumers, Dockerize + Kubernetes, OpenTelemetry
tracing, CI (lint/test/audit), OpenAPI docs, Redis caching. (See
`ARCHITECTURE.md §8`.) Naming the gaps shows maturity.

### "What was the hardest part / what did you learn?"
→ Pick a real one: e.g. understanding RabbitMQ acks + dead-lettering, or keeping
quiz answers off the client while still grading server-side, or the gateway
header-trust model. Explain the insight.

---

## 🎯 Final-night checklist

- [ ] Re-read every **"Say it in one line"** summary.
- [ ] Run the project once; click through as author, learner, admin.
- [ ] Open the **RabbitMQ UI** and trigger one event to watch it flow.
- [ ] Skim `SECURITY.md` and be able to name **5 attacks** you prevent.
- [ ] Prepare your **"tell me about yourself"** (ending on EasyLearn).
- [ ] Prepare **3 STAR stories** (ownership, learning fast, a hard bug).
- [ ] Prepare **2 honest examples** of using AI and owning the output.
- [ ] Pick **4 questions** to ask them.
- [ ] Re-read the **company paragraph** so you can speak to their product/values.
- [ ] Breathe. You built the whole stack — you've got concrete things to point to.

Good luck, Mahmoud! 🚀

---

### Sources for company/role research
- [Easygenerator interview reviews — Glassdoor](https://www.glassdoor.com/Interview/Easygenerator-Interview-Questions-E793088.htm)
- [Working at Easygenerator — Glassdoor](https://www.glassdoor.com/Overview/Working-at-Easygenerator-EI_IE793088.11,24.htm)
- [About Easygenerator](https://www.easygenerator.com/en/about-easygenerator/)
- [Easygenerator features](https://www.easygenerator.com/en/features/)
- [Easygenerator careers](https://www.easygenerator.com/en/careers/)
