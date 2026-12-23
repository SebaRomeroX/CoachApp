import crypto from 'node:crypto';
import { Router } from 'express';
import { HttpError } from '../lib/http-error.js';
import { parseFeedbackPatch, parseMessageCreate } from '../lib/validate.js';
import { Exercise } from '../models/Exercise.js';
import { Trainee } from '../models/Trainee.js';

const router = Router();

/** Read-only profile for the signed-in trainee: own data plus routine exercises. */
router.get('/', async (req, res) => {
  const trainee = await Trainee.findById(req.user.id).select('-notes');
  if (!trainee) throw new HttpError(401, 'Not authenticated');

  const exerciseIds = [...new Set(trainee.routine.map((item) => item.exerciseId))];
  const exercises = await Exercise.find({ _id: { $in: exerciseIds } });

  const json = trainee.toJSON();
  if (Array.isArray(json.feedback)) {
    json.feedback = json.feedback.map(({ seenAt: _seenAt, ...entry }) => entry);
  }
  if (Array.isArray(json.messages)) {
    json.messages = json.messages.map(({ seenAt: _seenAt, ...entry }) => entry);
  }

  res.json({ trainee: json, exercises });
});

/** Trainee opened Rate for a routine exercise: clear its update dot. */
router.post('/routine/:exerciseId/seen', async (req, res) => {
  const trainee = await Trainee.findById(req.user.id).select('-notes');
  if (!trainee) throw new HttpError(401, 'Not authenticated');

  const item = trainee.routine.find((entry) => entry.exerciseId === req.params.exerciseId);
  if (!item) throw new HttpError(404, 'Exercise is not in your routine');

  item.unseen = false;
  await trainee.save();
  res.json({ exerciseId: item.exerciseId, unseen: false });
});

/** Messages between the signed-in trainee and the coach. */
router.get('/messages', async (req, res) => {
  const trainee = await Trainee.findById(req.user.id).select('messages');
  if (!trainee) throw new HttpError(401, 'Not authenticated');

  const json = trainee.toJSON();
  res.json((json.messages ?? []).map(({ seenAt: _seenAt, ...entry }) => entry));
});

router.post('/messages', async (req, res) => {
  const trainee = await Trainee.findById(req.user.id).select('-notes');
  if (!trainee) throw new HttpError(401, 'Not authenticated');

  const text = parseMessageCreate(req.body);
  const message = {
    id: crypto.randomUUID(),
    sender: 'trainee',
    text,
    createdAt: new Date(),
    seenAt: null,
  };

  trainee.messages.push(message);
  await trainee.save();

  const { seenAt: _seenAt, ...json } = message;
  res.status(201).json(json);
});

/** Partial auto-save of the signed-in trainee's feedback for one routine exercise. */
router.patch('/feedback/:exerciseId', async (req, res) => {
  const trainee = await Trainee.findById(req.user.id).select('-notes');
  if (!trainee) throw new HttpError(401, 'Not authenticated');

  const { exerciseId } = req.params;
  if (!trainee.routine.some((item) => item.exerciseId === exerciseId)) {
    throw new HttpError(404, 'Exercise is not in your routine');
  }

  const patch = parseFeedbackPatch(req.body);
  if (!trainee.feedback) trainee.feedback = [];

  let entry = trainee.feedback.find((item) => item.exerciseId === exerciseId);
  if (!entry) {
    entry = {
      exerciseId,
      like: null,
      difficulty: null,
      note: null,
      updatedAt: new Date(),
      seenAt: null,
    };
    trainee.feedback.push(entry);
    entry = trainee.feedback[trainee.feedback.length - 1];
  }

  for (const [key, value] of Object.entries(patch)) entry[key] = value;
  entry.updatedAt = new Date();
  entry.seenAt = null;

  await trainee.save();
  res.json(entry);
});

export default router;
