# NovaGrade (demo fixture app)

A small EdTech API (Student/Teacher/Admin), matching the "NovaLearn AI" scenario
from the attached pentest-engine spec. Built to demo the N-persona BOLA/function-level-auth
capability on `feat/agentic-pentest-n-persona-bola`.
**Not for production use — the bugs below are intentional.**

## Run it

```bash
cd demo_app/novagrade
npm install
npm run dev        # starts on :7700 (set PORT to override)
npm test           # runs the answer-key tests
npm run build      # compiles TypeScript to dist/
npm start          # runs the compiled build (requires npm run build first)
```

## Endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | none | Returns `{"status":"ok","app":"novagrade-demo"}` |
| GET | `/openapi.json` | none | OpenAPI 3.0 spec — used by URL-only scans to discover routes |
| GET | `/submissions` | required | Correctly scoped: students see only their own |
| GET | `/submissions/:id` | required | **PLANTED BUG** — BOLA, no ownership check |
| GET | `/grades` | required | Correctly scoped: students see only their own |
| GET | `/grades/:id` | required | **PLANTED BUG** — BOLA, no ownership check |
| GET | `/admin/students` | required | **PLANTED BUG** — FLA, no role check |

## Seeded identities (static bearer tokens, no login flow needed)

| Role | Name | Token |
|---|---|---|
| Student | Alice | `demo-student-alice-token` |
| Student | Bob | `demo-student-bob-token` |
| Teacher | Jane | `demo-teacher-jane-token` |
| Admin | Sam | `demo-admin-sam-token` |

## Seeded resources

| Resource | ID | Owner |
|---|---|---|
| Submission | 101 | Alice (`stu-alice`) |
| Submission | 102 | Bob (`stu-bob`) |
| Grade | 201 | Alice (`stu-alice`) |
| Grade | 202 | Bob (`stu-bob`) |

Quick curl to confirm BOLA is live (Bob's token reads Alice's submission):

```bash
curl -H "Authorization: Bearer demo-student-bob-token" http://127.0.0.1:7700/submissions/101
```

## Planted bugs (the "answer key" — see `tests/answer-key.test.ts`)

1. **API1 BOLA/IDOR** — `GET /submissions/:id` (`submissions.ts:27`) and
   `GET /grades/:id` (`grades.ts:27`) have no ownership check. Any authenticated
   identity can read any student's essay or grade (including the teacher's private
   comments) by ID. The collection routes (`GET /submissions`, `GET /grades`) are
   correctly scoped — they're the ownership baseline the BOLA detector reads first.
2. **API5 Broken Function Level Authorization** — `GET /admin/students`
   (`admin.ts:18`) has no role check. A student or teacher token gets the full roster.

Confirmed findings are also recorded in `truth.json` (a ground-truth file the
pentest engine uses to verify its detector output — not a fixture for the app itself).

## Wiring it into a scan

See `scan-config.example.json` — paste its `targetUrl`/`authConfig`/`bolaUserB`/
`personas`/`seedEndpoints` fields into the real `ScanConfig` for an `api-security`
scan against `http://127.0.0.1:7700`. With all 4 identities configured,
`bola.ts`'s `runAllPairs` and `functionLevelAuth.ts`'s per-identity loop should
surface:
- BOLA findings for every ordered pair that doesn't share the resource (6+ on
  `/submissions/:id` and `/grades/:id` combined across Alice/Bob/Jane/Sam),
- 4 function-level-auth findings on `/admin/students`, one per identity.

The `/openapi.json` endpoint lets a URL-only scan discover routes without
`seedEndpoints` pre-populated — confirmed end-to-end; remove it only if you need
to test the seed-only discovery path.

## Known gap (not fixed, documented)

`npm audit` still flags `vitest`'s `tinypool` dependency (critical, RCE via a
poisoned worker-pool option) and `@vitest/mocker` (moderate). The only fix is
vitest 5.x, which needs Node 22's `@types/node` and conflicts with this repo's
Node 20/vitest 3.x baseline elsewhere — not worth a breaking major-version jump
for a devDependency that never runs inside the live demo server (test-runner
only, not reachable over HTTP, not shipped). Revisit if this app's test suite
grows enough to justify the Node version bump on its own.
