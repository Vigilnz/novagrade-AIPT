/**
 * openapi.ts
 * Purpose: Serves a minimal OpenAPI 3.0 spec describing NovaGrade's real routes, so the
 *          "AI Pentest" URL-only flow (api-security's discoverLiveEndpoints) has something
 *          to discover. Without this, a URL-only scan against NovaGrade finds nothing —
 *          confirmed by an end-to-end run; this file closes that gap.
 * Author: Claude
 * Date: 2026-11-25
 */

import { Router } from 'express';

export const openApiRouter = Router();

const SPEC = {
  openapi: '3.0.0',
  info: { title: 'NovaGrade', version: '1.0.0' },
  paths: {
    '/submissions': {
      get: { tags: ['submissions'], parameters: [] },
    },
    '/submissions/{id}': {
      get: {
        tags: ['submissions'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      },
    },
    '/grades': {
      get: { tags: ['grades'], parameters: [] },
    },
    '/grades/{id}': {
      get: {
        tags: ['grades'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      },
    },
    '/admin/students': {
      get: { tags: ['admin'], parameters: [] },
    },
  },
};

openApiRouter.get('/openapi.json', (_req, res) => {
  res.status(200).json(SPEC);
});
