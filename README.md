# NovaGrade (demo fixture app)

A small, deliberately vulnerable EdTech API (Student/Teacher/Admin), matching the
"NovaLearn AI" scenario from the attached pentest-engine spec. Built to demo the
N-persona BOLA/function-level-auth capability on `feat/agentic-pentest-n-persona-bola`.
**Not for production use — the bugs below are intentional.**

## Run it

```bash
cd demo-apps/novagrade
npm install
npm run dev        # starts on :7700 (set PORT to override)
npm test           # runs the answer-key tests
```

## Seeded identities (static bearer tokens, no login flow needed)

| Role | Name | Token |
|---|---|---|
| Student | Alice | `demo-student-alice-token` |
| Student | Bob | `demo-student-bob-token` |
| Teacher | Jane | `demo-teacher-jane-token` |
| Admin | Sam | `demo-admin-sam-token` |

## Planted bugs (the "answer key" — see `tests/answer-key.test.ts`)

1. **API1 BOLA/IDOR** — `GET /submissions/:id` and `GET /grades/:id` have no
   ownership check. Any authenticated identity can read any student's essay or
   grade (including the teacher's private comments) by ID. The collection routes
   (`GET /submissions`, `GET /grades`) are correctly scoped — they're the ownership
   baseline the BOLA detector reads first.
2. **API5 Broken Function Level Authorization** — `GET /admin/students` has no
   role check. A student or teacher token gets the full roster.

## Wiring it into a scan

See `scan-config.example.json` — paste its `authConfig`/`bolaUserB`/`personas`/
`seedEndpoints` fields into the real `ScanConfig` for an `api-security` scan
against `http://127.0.0.1:7700`. With all 4 identities configured, `bola.ts`'s
`runAllPairs` and `functionLevelAuth.ts`'s per-identity loop should surface:
- BOLA findings for every ordered pair that doesn't share the resource (6+ on
  `/submissions/:id` and `/grades/:id` combined across Alice/Bob/Jane/Sam),
- 4 function-level-auth findings on `/admin/students`, one per identity.

## Known gap (not fixed, documented)

`npm audit` still flags `vitest`'s `tinypool` dependency (critical, RCE via a
poisoned worker-pool option) and `@vitest/mocker` (moderate). The only fix is
vitest 5.x, which needs Node 22's `@types/node` and conflicts with this repo's
Node 20/vitest 3.x baseline elsewhere — not worth a breaking major-version jump
for a devDependency that never runs inside the live demo server (test-runner
only, not reachable over HTTP, not shipped). Revisit if this app's test suite
grows enough to justify the Node version bump on its own.
