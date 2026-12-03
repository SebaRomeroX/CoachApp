import { useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Dialog } from './components/Dialog';
import { ExerciseList } from './components/ExerciseList';
import { ManageExercisesDialog } from './components/ManageExercisesDialog';
import { TraineeDetailDialog } from './components/TraineeDetailDialog';
import { TraineeForm } from './components/TraineeForm';
import { TraineeList } from './components/TraineeList';
import { normalizeName } from './lib/normalize';
import { migrateTrainee } from './lib/migrate';
import { KEYS } from './lib/storage';
import { usePersistentList } from './lib/usePersistentList';
import type { Exercise, ExerciseDraft, Trainee, TraineeDraft } from './types';

function createId(): string {
  return crypto.randomUUID();
}

type PendingDelete =
  | { kind: 'trainee'; id: string; name: string }
  | { kind: 'exercise'; id: string; name: string };

export default function App() {
  const [trainees, setTrainees] = usePersistentList<Trainee>(KEYS.trainees, migrateTrainee);
  const [exercises, setExercises] = usePersistentList<Exercise>(KEYS.exercises);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [selectedTraineeId, setSelectedTraineeId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState<'trainee' | null>(null);
  const [manageOpen, setManageOpen] = useState(false);

  const selectedTrainee = trainees.find((trainee) => trainee.id === selectedTraineeId) ?? null;

  function addTrainee(draft: TraineeDraft) {
    const trainee: Trainee = { ...draft, id: createId(), createdAt: new Date().toISOString() };
    setTrainees((prev) => [trainee, ...prev]);
  }

  function addExercise(draft: ExerciseDraft): boolean {
    const name = normalizeName(draft.name);
    if (exercises.some((exercise) => normalizeName(exercise.name) === name)) return false;

    const exercise: Exercise = { ...draft, id: createId(), createdAt: new Date().toISOString() };
    setExercises((prev) => [exercise, ...prev]);
    return true;
  }

  function requestRemoveExercise(id: string) {
    const exercise = exercises.find((item) => item.id === id);
    if (exercise) setPendingDelete({ kind: 'exercise', id, name: exercise.name });
  }

  function requestRemoveTrainee(trainee: Trainee) {
    setSelectedTraineeId(null);
    setPendingDelete({ kind: 'trainee', id: trainee.id, name: trainee.name });
  }

  function updateTrainee(updated: Trainee) {
    setTrainees((prev) => prev.map((trainee) => (trainee.id === updated.id ? updated : trainee)));
  }

  function handleAddTrainee(draft: TraineeDraft) {
    addTrainee(draft);
    setFormOpen(null);
  }

  function updateExercise(updated: Exercise) {
    setExercises((prev) => prev.map((exercise) => (exercise.id === updated.id ? updated : exercise)));
  }

  function confirmDelete() {
    if (!pendingDelete) return;

    if (pendingDelete.kind === 'trainee') {
      setTrainees((prev) => prev.filter((item) => item.id !== pendingDelete.id));
    } else {
      setExercises((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      setTrainees((prev) =>
        prev.map((trainee) =>
          trainee.routine?.some((item) => item.exerciseId === pendingDelete.id)
            ? {
                ...trainee,
                routine: trainee.routine.filter((item) => item.exerciseId !== pendingDelete.id),
              }
            : trainee,
        ),
      );
    }

    setPendingDelete(null);
  }

  return (
    <>
      <header>
        <h1>CoachApp</h1>
        <p>Trainees and exercises live in this browser.</p>
      </header>

      <main className="layout">
        <section className="panel" aria-labelledby="trainees-heading">
          <div className="panel-head">
            <h2 id="trainees-heading">Trainees</h2>
            <button type="button" className="ghost small" onClick={() => setFormOpen('trainee')}>
              New trainee
            </button>
          </div>
          <TraineeList items={trainees} onSelect={setSelectedTraineeId} />
        </section>

        <section className="panel" aria-labelledby="exercises-heading">
          <div className="panel-head">
            <h2 id="exercises-heading">Exercises</h2>
            <button type="button" className="ghost small" onClick={() => setManageOpen(true)}>
              Manage
            </button>
          </div>
          <ExerciseList items={exercises} />
        </section>
      </main>

      <Dialog
        open={formOpen === 'trainee'}
        title="New trainee"
        onClose={() => setFormOpen(null)}
      >
        <TraineeForm onAdd={handleAddTrainee} onCancel={() => setFormOpen(null)} />
      </Dialog>

      <ManageExercisesDialog
        open={manageOpen}
        exercises={exercises}
        onAdd={addExercise}
        onUpdate={updateExercise}
        onDelete={(exercise) => requestRemoveExercise(exercise.id)}
        onClose={() => setManageOpen(false)}
      />

      <TraineeDetailDialog
        key={selectedTrainee?.id ?? 'none'}
        trainee={selectedTrainee}
        exercises={exercises}
        onClose={() => setSelectedTraineeId(null)}
        onDelete={requestRemoveTrainee}
        onSave={updateTrainee}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Are you sure?"
        message={pendingDelete ? `Delete "${pendingDelete.name}"? This can't be undone.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
