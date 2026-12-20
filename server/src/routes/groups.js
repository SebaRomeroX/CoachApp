import { Router } from 'express';
import { loadCoach } from '../lib/coach.js';
import { HttpError } from '../lib/http-error.js';
import { normalizeName } from '../lib/normalize.js';
import { parseGroupName } from '../lib/validate.js';
import { Exercise } from '../models/Exercise.js';

const router = Router();

router.get('/', async (req, res) => {
  const coach = await loadCoach();
  res.json(coach.groups);
});

router.post('/', async (req, res) => {
  const coach = await loadCoach();
  const name = parseGroupName(req.body?.name);
  const key = normalizeName(name);

  if (coach.groups.some((group) => normalizeName(group) === key)) {
    throw new HttpError(409, 'That group already exists.');
  }

  coach.groups.push(name);
  await coach.save();
  res.status(201).json(coach.groups);
});

router.delete('/:name', async (req, res) => {
  const coach = await loadCoach();
  const key = normalizeName(req.params.name);
  const index = coach.groups.findIndex((group) => normalizeName(group) === key);

  if (index === -1) throw new HttpError(404, 'Group not found');

  const [removed] = coach.groups.splice(index, 1);
  await coach.save();
  await Exercise.updateMany({ group: removed }, { $set: { group: null } });

  res.json(coach.groups);
});

export default router;
