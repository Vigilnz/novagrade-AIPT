/**
 * grades.ts
 * Purpose: Grade routes — the spec's "student unlocking another student's grade" scenario.
 *          GET /grades is correctly scoped. GET /grades/:id is the PLANTED BUG, the same
 *          API1 BOLA/IDOR pattern as submissions.ts but on a second, independent resource
 *          type — proves the detector catches the bug class, not one hardcoded route.
 * Author: Claude
 * Date: 2026-11-25
 */

import { Router } from 'express';
import { GRADES } from '../data.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const gradesRouter = Router();

gradesRouter.get('/grades', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const visible = user.role === 'student'
    ? GRADES.filter((g) => g.studentId === user.id)
    : GRADES;
  res.status(200).json({ data: visible });
});

gradesRouter.get('/grades/:id', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const grade = GRADES.find((g) => String(g.id) === req.params.id);
  if (!grade) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  if (user.role === 'student' && grade.studentId !== user.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  res.status(200).json(grade);
});
