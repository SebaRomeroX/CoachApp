import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDb } from './db.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { requireAuth, requireCoach, requireTrainee } from './middleware/requireAuth.js';
import { Exercise } from './models/Exercise.js';
import { Trainee } from './models/Trainee.js';
import { User } from './models/User.js';
import authRouter from './routes/auth.js';
import exercisesRouter from './routes/exercises.js';
import groupsRouter from './routes/groups.js';
import importRouter from './routes/import.js';
import meRouter from './routes/me.js';
import traineesRouter from './routes/trainees.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);
app.use('/api/me', requireAuth, requireTrainee, meRouter);
app.use('/api/groups', requireAuth, requireCoach, groupsRouter);
app.use('/api/exercises', requireAuth, requireCoach, exercisesRouter);
app.use('/api/trainees', requireAuth, requireCoach, traineesRouter);
app.use('/api/import', requireAuth, requireCoach, importRouter);

if (process.env.NODE_ENV === 'production') {
  const dirname = path.dirname(fileURLToPath(import.meta.url));
  const clientDist = path.resolve(dirname, '../../client/dist');

  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT ?? 3001);
const uri = process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/coachapp';

await connectDb(uri);
await Promise.all([User.init(), Exercise.init(), Trainee.init()]);

app.listen(port, () => {
  console.log(`CoachApp API listening on http://localhost:${port}`);
});
