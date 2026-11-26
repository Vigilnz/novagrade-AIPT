/**
 * auth.ts
 * Purpose: Bearer-token auth middleware for NovaGrade. Resolves `Authorization: Bearer
 *          <token>` to a seeded demo user and attaches it to the request. Returns 401
 *          for a missing/unknown token — this check is intentionally correct; the
 *          planted bugs are the missing *ownership/role* checks downstream, not auth itself.
 * Author: Claude
 * Date: 2026-11-25
 */

import type { NextFunction, Request, Response } from 'express';
import { findUserByToken, type DemoUser } from '../users.js';

export interface AuthedRequest extends Request {
  user?: DemoUser;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  const user = findUserByToken(token);

  if (!user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  req.user = user;
  next();
}
