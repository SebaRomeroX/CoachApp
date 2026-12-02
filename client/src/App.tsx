import { ExerciseForm } from './components/ExerciseForm';
import { ExerciseList } from './components/ExerciseList';
import { TraineeForm } from './components/TraineeForm';
import { TraineeList } from './components/TraineeList';
import { normalizeName } from './lib/normalize';
import { KEYS } from './lib/storage';
import { usePersistentList } from './lib/usePersistentList';
import type { Exercise, ExerciseDraft, Trainee, TraineeDraft } from './types';

function createId(): string {
  return crypto.randomUUID();
}

export default function App() {
  const [trainees, setTrainees] = usePersistentList<Trainee>(KEYS.trainees);
  const [exercises, setExercises] = usePersistentList<Exercise>(KEYS.exercises);

  function addTrainee(draft: TraineeDraft) {
    const trainee: Trainee = { ...draft, id: createId(), createdAt: new Date().toISOString() };
    setTrainees((prev) => [trainee, ...prev]);
  }

  function removeTrainee(id: string) {
    setTrainees((prev) => prev.filter((trainee) => trainee.id !== id));
  }

  function addExercise(draft: ExerciseDraft) {
    const name = normalizeName(draft.name);
    if (exercises.some((exercise) => normalizeName(exercise.name) === name)) return;

    const exercise: Exercise = { ...draft, id: createId(), createdAt: new Date().toISOString() };
    setExercises((prev) => [exercise, ...prev]);
  }

  function removeExercise(id: string) {
    setExercises((prev) => prev.filter((exercise) => exercise.id !== id));
  }

  return (
    <>
      <header>
        <h1>CoachApp</h1>
        <p>Trainees and exercises live in this browser.</p>
      </header>

      <main className="layout">
        <section className="panel" aria-labelledby="trainees-heading">
          <h2 id="trainees-heading">Trainees</h2>
          <TraineeForm onAdd={addTrainee} />
          <TraineeList items={trainees} onRemove={removeTrainee} />
        </section>

        <section className="panel" aria-labelledby="exercises-heading">
          <h2 id="exercises-heading">Exercises</h2>
          <ExerciseForm onAdd={addExercise} takenNames={exercises.map((exercise) => exercise.name)} />
          <ExerciseList items={exercises} onRemove={removeExercise} />
        </section>
      </main>
    </>
  );
}
