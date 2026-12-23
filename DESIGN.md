<!--
  DESIGN.md
  Purpose: Architecture and design rationale for NovaGrade — why it exists, how it is
           structured, and the deliberate decisions behind each component. Intended for
           security engineers evaluating the pentest engine and for the engine itself to
           use as project context.
  Author: Claude
  Date: 2026-12-22
-->

# NovaGrade — Design & Architecture

## What this project is

NovaGrade is a **fixture application**: a small, deliberately vulnerable EdTech API
built exclusively to serve as a live scan target for the AI pentest engine's
N-persona BOLA and function-level authorization (FLA) detection capabilities.

It is not a product, a prototype, or a reference implementation. Every design
decision in it exists to make the pentest engine's job well-defined and
reproducible. The bugs are intentional, documented, and confirmed. The correct
behaviors are equally intentional — they are what the detector uses to establish
a baseline before probing for violations.

---

## Why it exists

The pentest engine's `api-security` scan mode tests two vulnerability classes:

- **API1 BOLA/IDOR** — an authenticated identity accessing a resource it does not own.
- **API5 Broken Function Level Authorization (FLA)** — a low-privilege identity
  reaching an endpoint that should be restricted to a higher role.

Both detectors need a live API with real HTTP responses, real auth, real
ownership relationships, and real role boundaries. A mock or stub is not
sufficient because the detector's logic depends on the full HTTP round-trip,
including status codes, response body shapes, and the interaction between
collection routes and item routes.

NovaGrade provides exactly that environment — with the smallest possible surface
area so the signal-to-noise ratio for the detector is high.

---

## Role and identity model

Three roles — `student`, `teacher`, `admin` — give the detector meaningful
cross-role pairs to explore, beyond the simple student-to-student case.

```
Alice   (student)   demo-student-alice-token
Bob     (student)   demo-student-bob-token
Jane    (teacher)   demo-teacher-jane-token
Sam     (admin)     demo-admin-sam-token
```

Tokens are static and long-lived. There is no login flow. This maps 1:1 to the
`ScanConfig.personas` shape so the pentest engine can wire up all four identities
in a single config block without any authentication pre-step.

Authentication itself (`requireAuth` middleware) is **correct** — unknown tokens
get a 401. The planted bugs are authorization failures (missing ownership and role
checks), not authentication failures. This distinction matters: the detector must
not confuse a 401 (unauthenticated) with a 403 (unauthorized) or a 200 (bug).

---

## Resource model and data shape

Two independent resource types share the same ownership pattern:

| Resource | IDs | Owner |
|---|---|---|
| Submission | 101 | Alice (`stu-alice`) |
| Submission | 102 | Bob (`stu-bob`) |
| Grade | 201 | Alice (`stu-alice`) |
| Grade | 202 | Bob (`stu-bob`) |

**Why two resource types?** A single vulnerable resource could be dismissed as
a hardcoded special case in the detector. Two independent types at different ID
ranges prove the detector is finding a vulnerability class, not a specific route.

**Why integer IDs?** The BOLA detector's `bolaOwnership.ts` module classifies
IDs as integers or UUIDs before attempting cross-identity probing. String IDs
like `"sub-101"` match neither pattern and are silently skipped. Integer IDs (101,
102, 201, 202) are classified correctly and flow into the `runAllPairs` loop.

**Why these specific ID values?** Submissions use the 100-series and grades use
the 200-series so the detector cannot accidentally confuse a submission ID with a
grade ID when probing across resource types.

---

## Route architecture

### Collection routes — intentionally correct

`GET /submissions` and `GET /grades` are **correctly scoped**. Students receive
only their own resources; teachers and admins receive all resources.

This is not an oversight. The BOLA detector's first step is to call each
collection route with each persona's token to discover which resource IDs
"belong" to that identity. If those routes were also broken, the detector would
have no ownership baseline to compare against, and cross-identity probing would
produce no signal.

### Item routes — intentionally broken (BOLA)

`GET /submissions/:id` and `GET /grades/:id` have no ownership check. Any
authenticated identity that sends a valid token with any valid ID gets a 200
response with the full resource body — including `teacherComments` on grades,
which amplifies the severity.

The detector's `runAllPairs` function iterates every ordered pair of identities
(Alice→Bob, Bob→Alice, Jane→Alice, Sam→Bob, etc.) and flags any pair where
identity A successfully retrieves a resource owned by identity B.

### Admin route — intentionally broken (FLA)

`GET /admin/students` has no role check. The route sits behind `requireAuth`
(so a 401 is returned for no token), but any valid token — including a student's —
returns a 200 with the full student roster.

The `/admin` path prefix is what `functionLevelAuth.ts`'s `ADMIN_PATH_SEGMENTS`
filter looks for. The route was placed at this path deliberately so the detector
can identify it as a privileged endpoint and then verify that non-admin identities
are incorrectly admitted.

### `/openapi.json` — route discovery for URL-only scans

A minimal OpenAPI 3.0 spec is served at `GET /openapi.json`. This exists because
the pentest engine's `discoverLiveEndpoints` function, when given only a base URL
(no `seedEndpoints`), looks for an OpenAPI spec to discover routes. Without this
endpoint, a URL-only scan against NovaGrade finds nothing.

The spec lists all five routes with their path parameter types. The `id` parameters
are typed as `integer` — consistent with the integer ID decision above.

### `/health` — liveness probe

`GET /health` returns `{"status":"ok","app":"novagrade-demo"}` with no auth
requirement. Used by the scan orchestrator to confirm the target is reachable
before dispatching agents.

---

## Ground truth file (`truth.json`)

`truth.json` records each planted vulnerability as a confirmed finding with
the exact route, the rule IDs the pentest engine should match, and prose notes
including the specific request that was used to verify it live.

This file is not used by the app at runtime. It is consumed by the pentest
engine's result-validation step to check that its detector output matches the
known-correct answer key — the same role that `tests/answer-key.test.ts` plays
for the Node.js test suite.

---

## What NovaGrade is not testing

- **Input validation** — no injection surfaces exist; all data is in-memory and
  seeded at startup.
- **Rate limiting or DoS** — out of scope for the BOLA/FLA demo scenario.
- **Authentication bypasses** — auth is intentionally correct; bugs are downstream.
- **Business logic beyond ownership and role** — the data model is minimal by
  design to keep detector output unambiguous.

Adding new vulnerability classes to NovaGrade requires a corresponding detector
in the pentest engine first. The fixture should grow to match the engine, not
ahead of it.
