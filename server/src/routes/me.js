import { Router } from 'express';
import { HttpError } from '../lib/http-error.js';
import { Exercise } from '../models/Exercise.js';
import { Trainee } from '../models/Trainee.js';

const router = Router();

/** Read-only profile for the signed-in trainee: own data plus routine exercises. */
router.get('/', async (req, res) => {
  const trainee = await Trainee.findById(req.user.id).select('-notes');
  if (!trainee) throw new HttpError(401, 'Not authenticated');

  const exerciseIds = [...new Set(trainee.routine.map((item) => item.exerciseId))];
  const exercises = await Exercise.find({ _id: { $in: exerciseIds } });

  res.json({ trainee, exercises });
});

export default router;
