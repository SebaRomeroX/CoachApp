import { Router } from 'express';
import { loadCoach } from '../lib/coach.js';
import { HttpError } from '../lib/http-error.js';
import { parseExerciseCreate, parseExercisePatch } from '../lib/validate.js';
import { Exercise } from '../models/Exercise.js';
import { Trainee } from '../models/Trainee.js';

const router = Router();

router.get('/', async (req, res) => {
  res.json(await Exercise.find().sort({ createdAt: -1 }));
});

router.post('/', async (req, res) => {
  const coach = await loadCoach();
  const exercise = await Exercise.create(parseExerciseCreate(req.body, coach.groups));
  res.status(201).json(exercise);
});

router.patch('/:id', async (req, res) => {
  const exercise = await Exercise.findById(req.params.id);
  if (!exercise) throw new HttpError(404, 'Exercise not found');

  const coach = await loadCoach();
  const patch = parseExercisePatch(req.body, coach.groups);
  for (const [key, value] of Object.entries(patch)) exercise[key] = value;

  await exercise.save();
  res.json(exercise);
});

router.delete('/:id', async (req, res) => {
  const exercise = await Exercise.findByIdAndDelete(req.params.id);
  if (!exercise) throw new HttpError(404, 'Exercise not found');

  await Trainee.updateMany(
    { 'routine.exerciseId': exercise._id },
    { $pull: { routine: { exerciseId: exercise._id } } },
  );
  await Trainee.updateMany(
    { 'feedback.exerciseId': exercise._id },
    { $pull: { feedback: { exerciseId: exercise._id } } },
  );

  res.status(204).end();
});

export default router;
