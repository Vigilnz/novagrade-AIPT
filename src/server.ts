/**
 * server.ts
 * Purpose: Entry point for the NovaGrade demo app — a deliberately vulnerable EdTech
 *          API (Student/Teacher/Admin), built to demo N-persona BOLA/function-level-auth
 *          testing. Not for production use; ports/bugs are intentional and documented
 *          inline in each route file.
 * Author: Claude
 * Date: 2026-11-25
 */

import express from 'express';
import { submissionsRouter } from './routes/submissions.js';
import { gradesRouter } from './routes/grades.js';
import { adminRouter } from './routes/admin.js';
import { openApiRouter } from './routes/openapi.js';

const PORT = Number(process.env.PORT ?? 7700);

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', app: 'novagrade-demo' });
});

app.use(submissionsRouter);
app.use(gradesRouter);
app.use(adminRouter);
app.use(openApiRouter);

app.listen(PORT, () => {
  // eslint-disable-next-line no-console -- demo-only fixture app, not a product service
  console.log(`novagrade-demo listening on :${PORT}`);
});
