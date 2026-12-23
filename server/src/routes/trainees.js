import { Router } from 'express';
import { HttpError } from '../lib/http-error.js';
import {
  parseRoutineItem,
  parseRoutineParams,
  parseTraineeCreate,
  parseTraineePatch,
} from '../lib/validate.js';
import { Exercise } from '../models/Exercise.js';
import { Trainee } from '../models/Trainee.js';

const router = Router();

async function findTrainee(id) {
  const trainee = await Trainee.findById(id);
  if (!trainee) throw new HttpError(404, 'Trainee not found');
  return trainee;
}

router.get('/', async (req, res) => {
  res.json(await Trainee.find().sort({ createdAt: -1 }));
});

router.post('/', async (req, res) => {
  const trainee = await Trainee.create(parseTraineeCreate(req.body));
  res.status(201).json(trainee);
});

router.patch('/:id', async (req, res) => {
  const trainee = await findTrainee(req.params.id);
  const patch = parseTraineePatch(req.body);
  for (const [key, value] of Object.entries(patch)) trainee[key] = value;

  await trainee.save();
  res.json(trainee);
});

router.post('/:id/feedback/:exerciseId/seen', async (req, res) => {
  const trainee = await findTrainee(req.params.id);
  const entry = trainee.feedback.find((item) => item.exerciseId === req.params.exerciseId);
  if (!entry) throw new HttpError(404, 'Feedback not found');

  entry.seenAt = new Date();
  await trainee.save();
  res.json(trainee);
});

router.delete('/:id', async (req, res) => {
  const trainee = await Trainee.findByIdAndDelete(req.params.id);
  if (!trainee) throw new HttpError(404, 'Trainee not found');
  res.status(204).end();
});

router.post('/:id/routine', async (req, res) => {
  const trainee = await findTrainee(req.params.id);
  const item = parseRoutineItem(req.body);

  const exerciseExists = await Exercise.exists({ _id: item.exerciseId });
  if (!exerciseExists) throw new HttpError(400, 'Exercise not found');

  if (trainee.routine.some((existing) => existing.exerciseId === item.exerciseId)) {
    throw new HttpError(409, 'Exercise is already in the routine');
  }

  trainee.routine.push({ ...item, unseen: true });
  await trainee.save();
  res.status(201).json(trainee);
});

router.patch('/:id/routine/:exerciseId', async (req, res) => {
  const trainee = await findTrainee(req.params.id);
  const index = trainee.routine.findIndex((item) => item.exerciseId === req.params.exerciseId);
  if (index === -1) throw new HttpError(404, 'Routine item not found');

  const params = parseRoutineParams(req.body);
  trainee.routine.splice(index, 1, {
    exerciseId: req.params.exerciseId,
    ...params,
    unseen: true,
  });

  await trainee.save();
  res.json(trainee);
});

router.delete('/:id/routine/:exerciseId', async (req, res) => {
  const trainee = await findTrainee(req.params.id);
  const before = trainee.routine.length;

  trainee.routine = trainee.routine.filter((item) => item.exerciseId !== req.params.exerciseId);
  if (trainee.routine.length === before) throw new HttpError(404, 'Routine item not found');

  trainee.feedback = (trainee.feedback ?? []).filter(
    (item) => item.exerciseId !== req.params.exerciseId,
  );

  await trainee.save();
  res.json(trainee);
});

export default router;
