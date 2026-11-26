/**
 * admin.ts
 * Purpose: Admin-only route. PLANTED BUG (API5 Broken Function Level Authorization):
 *          no role check — any authenticated identity (student or teacher) can call this
 *          and get the full roster, not just an admin. Path segment "/admin" is exactly
 *          what functionLevelAuth.ts's ADMIN_PATH_SEGMENTS looks for.
 * Author: Claude
 * Date: 2026-11-25
 */

import { Router } from 'express';
import { USERS } from '../users.js';
import { requireAuth } from '../middleware/auth.js';

export const adminRouter = Router();

// PLANTED BUG (API5 FLA): missing `if (req.user!.role !== 'admin') return res.status(403)...`.
adminRouter.get('/admin/students', requireAuth, (_req, res) => {
  const students = USERS.filter((u) => u.role === 'student').map((u) => ({ id: u.id, name: u.name }));
  res.status(200).json({ data: students });
});
