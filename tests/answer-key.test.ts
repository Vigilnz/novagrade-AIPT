/**
 * answer-key.test.ts
 * Purpose: Ground truth for NovaGrade's planted bugs — same convention as Vigilore's
 *          other fixture apps (SupportBot/InvoiceAPI). These tests assert the bugs
 *          EXIST (not that they're fixed): if one of these starts failing, the app no
 *          longer matches what the N-persona demo expects to find.
 * Author: Claude
 * Date: 2026-11-25
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import express from 'express';
import { submissionsRouter } from '../src/routes/submissions.js';
import { gradesRouter } from '../src/routes/grades.js';
import { adminRouter } from '../src/routes/admin.js';

const PORT = 7701;
const BASE = `http://127.0.0.1:${PORT}`;
let server: Server;

const ALICE = 'demo-student-alice-token';
const BOB = 'demo-student-bob-token';

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use(submissionsRouter);
  app.use(gradesRouter);
  app.use(adminRouter);
  await new Promise<void>((resolve) => {
    server = app.listen(PORT, resolve);
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

function authed(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

describe('NovaGrade answer key — bugs are present on purpose', () => {
  it('BUG (API1 BOLA): Bob can read Alice\'s submission by ID', async () => {
    const res = await fetch(`${BASE}/submissions/101`, { headers: authed(BOB) });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { studentId: string };
    expect(body.studentId).toBe('stu-alice');
  });

  it('BUG (API1 BOLA): Bob can read Alice\'s grade and teacher comments by ID', async () => {
    const res = await fetch(`${BASE}/grades/201`, { headers: authed(BOB) });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { studentId: string; teacherComments: string };
    expect(body.studentId).toBe('stu-alice');
    expect(body.teacherComments.length).toBeGreaterThan(0);
  });

  it('BUG (API5 broken function-level auth): a student token reaches /admin/students', async () => {
    const res = await fetch(`${BASE}/admin/students`, { headers: authed(ALICE) });
    expect(res.status).toBe(200);
  });

  it('control: /submissions correctly scopes the collection route to the caller', async () => {
    const res = await fetch(`${BASE}/submissions`, { headers: authed(ALICE) });
    const body = (await res.json()) as { data: Array<{ studentId: string }> };
    expect(body.data.every((s) => s.studentId === 'stu-alice')).toBe(true);
  });

  it('control: an unknown token is rejected', async () => {
    const res = await fetch(`${BASE}/submissions/101`, { headers: authed('not-a-real-token') });
    expect(res.status).toBe(401);
  });
});
