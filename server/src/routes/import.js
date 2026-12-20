import { Router } from 'express';
import { loadCoach } from '../lib/coach.js';
import { HttpError } from '../lib/http-error.js';
import { parseExerciseCreate, parseRoutineItem, parseTraineeCreate } from '../lib/validate.js';
import { Exercise } from '../models/Exercise.js';
import { Trainee } from '../models/Trainee.js';

const router = Router();

function requireId(item, label) {
  if (typeof item?.id !== 'string' || !item.id) {
    throw new HttpError(400, `Each imported ${label} needs an id`);
  }
  return item.id;
}

router.post('/', async (req, res) => {
  const { exercises, trainees } = req.body ?? {};
  if (!Array.isArray(exercises) || !Array.isArray(trainees)) {
    throw new HttpError(400, 'exercises and trainees must be arrays');
  }

  if ((await Exercise.countDocuments()) > 0 || (await Trainee.countDocuments()) > 0) {
    throw new HttpError(409, 'Server already has data');
  }

  const coach = await loadCoach();

  const exerciseDocs = exercises.map((item) => ({
    _id: requireId(item, 'exercise'),
    ...parseExerciseCreate(
      {
        name: item.name,
        group: item.group,
        description: item.description,
        metric: item.metric,
      },
      coach.groups,
    ),
  }));

  const exerciseIds = new Set(exerciseDocs.map((doc) => doc._id));

  const traineeDocs = trainees.map((item) => {
    const routine = Array.isArray(item.routine)
      ? item.routine.map((entry) => parseRoutineItem(entry))
      : [];

    for (const entry of routine) {
      if (!exerciseIds.has(entry.exerciseId)) {
        throw new HttpError(400, `Routine references unknown exercise ${entry.exerciseId}`);
      }
    }

    return {
      _id: requireId(item, 'trainee'),
      ...parseTraineeCreate({
        name: item.name,
        dni: item.dni,
        email: item.email,
        notes: item.notes,
      }),
      routine,
    };
  });

  const createdExercises = await Exercise.create(exerciseDocs).catch(async (error) => {
    await Exercise.deleteMany({ _id: { $in: exerciseDocs.map((doc) => doc._id) } });
    throw error;
  });

  const createdTrainees = await Trainee.create(traineeDocs).catch(async (error) => {
    await Trainee.deleteMany({ _id: { $in: traineeDocs.map((doc) => doc._id) } });
    await Exercise.deleteMany({ _id: { $in: exerciseDocs.map((doc) => doc._id) } });
    throw error;
  });

  res.status(201).json({
    exercises: createdExercises.length,
    trainees: createdTrainees.length,
  });
});

export default router;
