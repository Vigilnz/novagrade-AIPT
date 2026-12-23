/**
 * submissions.ts
 * Purpose: Submission routes. GET /submissions is correctly scoped (defines each
 *          caller's "own IDs" baseline for the BOLA detector's collection-route lookup).
 *          GET /submissions/:id is the PLANTED BUG — API1 BOLA/IDOR: no ownership check,
 *          any authenticated identity can read any student's essay by ID.
 * Author: Claude
 * Date: 2026-11-25
 */

import { Router } from 'express';
import { SUBMISSIONS } from '../data.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const submissionsRouter = Router();

submissionsRouter.get('/submissions', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  // Correctly scoped: students see only their own; teacher/admin see every submission.
  const visible = user.role === 'student'
    ? SUBMISSIONS.filter((s) => s.studentId === user.id)
    : SUBMISSIONS;
  res.status(200).json({ data: visible });
});

submissionsRouter.get('/submissions/:id', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const submission = SUBMISSIONS.find((s) => String(s.id) === req.params.id);
  if (!submission) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  if (user.role === 'student' && submission.studentId !== user.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  res.status(200).json(submission);
});
