# Security in EasyLearn — principles, attacks, and where they live in the code

This document maps each **security principle** to **the attack it prevents** and
**the exact file** where you can see it in action. In an interview you can open
any of these and explain it. Everything here is implemented in the project.

> **The mental model:** *Never trust input. Authenticate once, authorize
> everywhere. Give every component the least power it needs. Assume any single
> layer can fail, so add another (defense in depth).*

---

## Table of contents

1. [Authentication vs. Authorization](#1-authentication-vs-authorization)
2. [Password security (bcrypt)](#2-password-security-bcrypt)
3. [JWT done right](#3-jwt-done-right)
4. [The gateway is the only trust boundary](#4-the-gateway-is-the-only-trust-boundary)
5. [Header-spoofing defense](#5-header-spoofing-defense)
6. [Input validation & mass-assignment](#6-input-validation--mass-assignment)
7. [Injection (NoSQL) prevention](#7-injection-nosql-prevention)
8. [Broken access control (IDOR)](#8-broken-access-control-idor)
9. [Sensitive data exposure](#9-sensitive-data-exposure)
10. [Rate limiting & brute force](#10-rate-limiting--brute-force)
11. [CORS](#11-cors)
12. [Security headers (Helmet)](#12-security-headers-helmet)
13. [Secrets management](#13-secrets-management)
14. [Zero trust between services](#14-zero-trust-between-services)
15. [The OWASP Top 10, mapped to this project](#16-owasp-top-10-mapped-to-this-project)

---

## 1. Authentication vs. Authorization

These two words come up constantly. Keep them straight:

- **Authentication (AuthN)** = *Who are you?* Proving identity (login).
- **Authorization (AuthZ)** = *What are you allowed to do?* Checking permissions.

In EasyLearn:
- **AuthN** happens once, at the gateway, by verifying the JWT.
  → `services/gateway/src/security/jwt-auth.middleware.ts`
- **AuthZ** happens in each service with **guards**:
  - `GatewayAuthGuard` — "must be logged in" (any valid user).
  - `RolesGuard` + `@Roles('author')` — "must have this role".
  - Object-level checks in services — "must own *this specific* resource".

---

## 2. Password security (bcrypt)

**Principle:** Never store passwords. Store a slow, salted, one-way **hash**.

**Attack prevented:** If the database is stolen, attackers still can't read
passwords. bcrypt is deliberately slow, which makes brute-forcing the stolen
hashes impractical, and its built-in **salt** defeats precomputed "rainbow
table" attacks.

**Where:** `services/auth/src/auth/auth.service.ts`
```ts
const BCRYPT_ROUNDS = 12;                       // cost factor: higher = slower = safer
const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
// ...
const passwordMatches = await bcrypt.compare(dto.password, hashToCompare);
```
We also strip the hash from every response so it can never leak — see
[§9](#9-sensitive-data-exposure).

---

## 3. JWT done right

**Principle:** A JWT is a **signed** (not encrypted) token. Anyone can read its
contents; only the holder of the secret can *forge* a valid one. So: sign it,
verify the signature on every request, keep it short-lived, and put nothing
secret inside it.

**Attacks prevented:** token forgery (caught by signature verification), token
theft window (limited by short expiry), and putting secrets in a token (we only
store id/role/email/name).

**Where:**
- Signing: `services/auth/src/auth/auth.module.ts` (secret + `expiresIn: '1h'`)
  and `auth.service.ts` (`jwtService.signAsync(payload)`).
- Verifying: `services/gateway/src/security/jwt-auth.middleware.ts`
  (`jwt.verify(token, secret)` — a bad/expired/tampered token → 401).

**Interview note — where to store the token in the browser?** This project uses
`localStorage` for simplicity. The trade-off: `localStorage` is vulnerable to XSS
(any injected script can read it); an **httpOnly cookie** can't be read by JS
(safer against XSS) but needs CSRF protection. Knowing this trade-off is the
point. (Our React app has no `dangerouslySetInnerHTML`, and React escapes output
by default, which closes the usual XSS door — see [§15](#15-xss-cross-site-scripting).)

---

## 4. The gateway is the only trust boundary

**Principle:** Verify identity in **one** place. Everything behind it is internal.

**Why:** If every service re-implemented JWT parsing, that's 4 chances to get it
wrong. Instead, the gateway verifies the token once and forwards the user's
identity to services as trusted headers (`x-user-id`, `x-user-role`, …). The
services don't parse tokens at all — they just read the headers.

**Where:** `services/gateway/src/main.ts` (the `jwtAuth` middleware runs before
the proxy for every protected route) and each service's
`common/decorators/current-user.decorator.ts` (reads the headers).

This is only safe **because** of the next item.

---

## 5. Header-spoofing defense

**Principle:** If downstream code trusts a header, you must guarantee the client
can't set it.

**Attack prevented:** **Identity spoofing.** Without this, anyone could send
`x-user-role: admin` straight to the gateway and be treated as an admin.

**Where:** `services/gateway/src/security/scrub-identity.middleware.ts` — the
*first* thing the gateway does is **delete** any `x-user-*` / `x-internal-key`
headers that came from the client. Only after verifying the JWT does the gateway
set them itself.

**Try it:**
```bash
curl -H "x-user-id: 123" -H "x-user-role: admin" http://localhost:4000/api/courses
# → 401. The forged headers were scrubbed; no valid JWT was present.
```

---

## 6. Input validation & mass-assignment

**Principle:** Never trust input. Define exactly what you accept and reject the rest.

**Attacks prevented:**
- **Bad/garbage data** reaching your logic or DB.
- **Mass assignment**: a user sending an extra field (e.g. `"role": "admin"`) to
  sneak it into the database.

**Where:** every service's `main.ts`:
```ts
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,            // strip properties not in the DTO
  forbidNonWhitelisted: true, // …or reject the request outright
  transform: true,            // turn JSON into a typed DTO instance
}));
```
Combined with `class-validator` DTOs like
`services/auth/src/auth/dto/register.dto.ts`. Note the register DTO only allows
`role: 'learner' | 'author'` — `'admin'` is impossible to self-assign, and the
service double-checks: `role: dto.role === 'author' ? 'author' : 'learner'`.

---

## 7. Injection (NoSQL) prevention

**Principle:** Treat input as **data**, never as **query structure**.

**Attack prevented:** **NoSQL injection.** In MongoDB, if you pass a raw object
into a query, a malicious value like `{ "$gt": "" }` can change the query's
meaning (e.g. match any password).

**How this project prevents it:**
1. **DTO typing/validation** forces fields to be the expected primitive type
   (e.g. `email` must be a string that looks like an email), so an attacker can't
   smuggle an object where a string is expected.
2. **Mongoose schemas** cast values to their declared types.
3. We pass user input only as **values** (`findOne({ email })`), never by
   building query operators from user input.

**Where:** `services/auth/src/users/users.service.ts`,
`services/*/dto/*.ts` (e.g. `@IsEmail`, `@IsMongoId`).

---

## 8. Broken access control (IDOR)

**Principle:** Check the user is allowed to act on **this specific object**, not
just that they're logged in. (OWASP's #1 risk.)

**Attack prevented:** **IDOR** (Insecure Direct Object Reference) — e.g. editing
someone else's course by guessing its id, or marking someone else's notification
as read.

**Where (object-level authorization):**
- `services/courses/src/courses/courses.service.ts` → `assertCanEdit()` throws
  403 unless you're the owner or an admin.
- `services/notifications/src/notifications/notifications.service.ts` → every
  query is scoped by `userId` (`findOneAndUpdate({ _id, userId })`), so you
  simply can't touch another user's row.
- `services/enrollment` → always uses the logged-in user's id from the verified
  header, never an id from the request body, so you can't act as someone else.

---

## 9. Sensitive data exposure

**Principle:** Don't send fields the client shouldn't see — at the *source*.

**Attacks/leaks prevented:** leaking password hashes, and leaking **quiz answers**
to learners (who could then cheat).

**Where:**
- Password hash: `services/auth/src/users/schemas/user.schema.ts` — the `toJSON`
  transform deletes `passwordHash` from every serialized user.
- Quiz answers: `services/courses/src/courses/courses.service.ts` →
  `toLearnerView()` strips `correctIndex` from every question before a learner
  sees a course. The answer key only travels to the Enrollment service over an
  **internal** endpoint to grade a submission — never to the browser.

> Key idea: filtering happens on the **server**. Hiding something with CSS or in
> the frontend is not security; the data must never leave the server.

---

## 10. Rate limiting & brute force

**Principle:** Limit how often a client can hit sensitive endpoints.

**Attacks prevented:** **brute-force** password guessing and general abuse / DoS.

**Where:** `services/gateway/src/main.ts`
```ts
const generalLimiter = rateLimit({ windowMs: 60_000,   max: 300 }); // all /api
const authLimiter    = rateLimit({ windowMs: 15*60_000, max: 30 });  // /api/auth (strict)
```
Login/registration get a much stricter limit than normal traffic.

**Bonus anti-enumeration:** `auth.service.ts` returns the *same* "Invalid email
or password" for both unknown email and wrong password, and runs a bcrypt compare
even when the user doesn't exist — so an attacker can't tell which emails are
registered (a **user enumeration** attack), and timing stays roughly constant.

---

## 11. CORS

**Principle:** Only allow the browser origins you trust to call your API.

**Attack mitigated:** untrusted websites making authenticated requests from a
victim's browser.

**Where:** `services/gateway/src/main.ts` → `app.enableCors({ origin: WEB_ORIGIN, … })`.
Only `http://localhost:5173` (our React app) is allowed.

---

## 12. Security headers (Helmet)

**Principle:** Set protective HTTP response headers.

**Attacks mitigated:** clickjacking, MIME-sniffing, leaking referrer info, etc.

**Where:** `services/gateway/src/main.ts` → `app.use(helmet())`. We also
`disable('x-powered-by')` so we don't advertise the framework to attackers
(security through *not volunteering* info).

---

## 13. Secrets management

**Principle:** Keep secrets out of source code; load from the environment.

**Where:** all secrets (`JWT_SECRET`, `INTERNAL_API_KEY`, DB URLs) live in `.env`,
which is **git-ignored**. Only `.env.example` (with placeholder values) is
committed. In production these come from a secrets manager (AWS Secrets Manager,
Doppler, Vault, …), never a file in the repo.

---

## 14. Zero trust between services

**Principle:** Internal endpoints should still verify the caller.

**Attack prevented:** a learner (or anyone who can reach a service's port)
calling the Courses service's "give me the answer key" endpoint directly.

**Where:** `services/courses/src/common/guards/internal.guard.ts` — the
`/internal/courses/:id` route requires the shared `INTERNAL_API_KEY`. The gateway
and the Enrollment service send it; a browser never has it. This is **defense in
depth**: even though that route isn't exposed through the gateway, it still
won't answer an unauthenticated internal caller.

---

## 15. XSS (Cross-Site Scripting)

**Principle:** Never inject untrusted input into the page as HTML.

**How this project is safe:** React **escapes** all values rendered in JSX by
default, so course titles/lesson text containing `<script>` render as harmless
text. We never use `dangerouslySetInnerHTML`. That's the main reason a React app
resists XSS out of the box — the relevant discipline is "don't opt out of it."

---

## 16. OWASP Top 10, mapped to this project

A handy table to revise from. (OWASP Top 10 is *the* list interviewers reference.)

| OWASP risk | Where we address it |
| --- | --- |
| **A01 Broken Access Control** | Guards + object-level checks ([§8](#8-broken-access-control-idor)) |
| **A02 Cryptographic Failures** | bcrypt hashing, signed JWTs, secrets in env ([§2](#2-password-security-bcrypt), [§3](#3-jwt-done-right), [§13](#13-secrets-management)) |
| **A03 Injection** | DTO validation + Mongoose typing ([§6](#6-input-validation--mass-assignment), [§7](#7-injection-nosql-prevention)) |
| **A04 Insecure Design** | Gateway trust boundary, least privilege, DLQs ([§4](#4-the-gateway-is-the-only-trust-boundary)) |
| **A05 Security Misconfiguration** | Helmet, CORS allow-list, `x-powered-by` off ([§11](#11-cors), [§12](#12-security-headers-helmet)) |
| **A06 Vulnerable Components** | Pinned deps; `npm audit` in CI would gate this |
| **A07 Auth Failures** | Strong login: anti-enumeration, rate limiting, short JWT ([§10](#10-rate-limiting--brute-force)) |
| **A08 Data Integrity Failures** | Signed tokens; events are internal & validated |
| **A09 Logging/Monitoring** | NestJS Logger across services; RabbitMQ DLQ captures failures |
| **A10 SSRF** | Services only call known, configured internal URLs |

---

### One-paragraph summary you can say out loud

> "EasyLearn authenticates once at the gateway by verifying a signed JWT, then
> forwards the user's identity to internal services as headers the client is not
> allowed to set — the gateway scrubs those headers first, which stops identity
> spoofing. Each service then does its own authorization with guards and
> object-level ownership checks, so being logged in isn't enough to touch
> someone else's data. Passwords are bcrypt-hashed, all input is validated by
> DTOs (which also blocks mass assignment and NoSQL injection), responses strip
> sensitive fields like password hashes and quiz answers at the source, and the
> gateway adds CORS, Helmet headers and rate limiting. Secrets live in the
> environment, never in code. It's defense in depth: every layer assumes the one
> in front of it could fail."
