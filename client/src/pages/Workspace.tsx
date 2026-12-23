import { useCallback, useEffect, useState } from 'react';
import { ApiError, api } from '../api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Dialog } from '../components/Dialog';
import { ExerciseList } from '../components/ExerciseList';
import { ManageExercisesDialog } from '../components/ManageExercisesDialog';
import { TraineeDetailDialog } from '../components/TraineeDetailDialog';
import { TraineeForm } from '../components/TraineeForm';
import { TraineeList } from '../components/TraineeList';
import { hasUnseenMessages } from '../lib/feedback';
import { hasLocalData, readLocalImport } from '../lib/local-import';
import type {
  Exercise,
  ExerciseDraft,
  ExercisePatch,
  RoutineItem,
  Trainee,
  TraineeDraft,
  TraineePatch,
} from '../types';

interface Props {
  email: string;
  onLogout: () => void;
}

type PendingDelete =
  | { kind: 'trainee'; id: string; name: string }
  | { kind: 'exercise'; id: string; name: string }
  | { kind: 'group'; name: string };

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong';
}

function deleteMessage(target: PendingDelete): string {
  if (target.kind === 'group') {
    return `Delete group "${target.name}"? Exercises in it will be left without a group.`;
  }
  return `Delete "${target.name}"? This can't be undone.`;
}

export function Workspace({ email, onLogout }: Props) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [groups, setGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [selectedTraineeId, setSelectedTraineeId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [local] = useState(readLocalImport);
  const [importing, setImporting] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      const [nextExercises, nextTrainees, nextGroups] = await Promise.all([
        api.listExercises(),
        api.listTrainees(),
        api.listGroups(),
      ]);
      setExercises(nextExercises);
      setTrainees(nextTrainees);
      setGroups(nextGroups);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onLogout();
        return;
      }
      setLoadError(messageOf(error));
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        setTrainees(await api.listTrainees());
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) onLogout();
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [onLogout]);

  const selectedTrainee = trainees.find((trainee) => trainee.id === selectedTraineeId) ?? null;
  const canImport = !loading && exercises.length === 0 && trainees.length === 0 && hasLocalData(local);

  function replaceTrainee(updated: Trainee) {
    setTrainees((prev) => prev.map((trainee) => (trainee.id === updated.id ? updated : trainee)));
  }

  async function addTrainee(draft: TraineeDraft) {
    const trainee = await api.createTrainee(draft);
    setTrainees((prev) => [trainee, ...prev]);
    setFormOpen(false);
  }

  async function saveTrainee(id: string, patch: TraineePatch) {
    replaceTrainee(await api.updateTrainee(id, patch));
  }

  async function addExercise(draft: ExerciseDraft) {
    const exercise = await api.createExercise(draft);
    setExercises((prev) => [exercise, ...prev]);
  }

  async function updateExercise(id: string, patch: ExercisePatch) {
    const exercise = await api.updateExercise(id, patch);
    setExercises((prev) => prev.map((item) => (item.id === exercise.id ? exercise : item)));
  }

  async function addGroup(name: string) {
    setGroups(await api.createGroup(name));
  }

  async function addRoutineItem(item: RoutineItem) {
    if (!selectedTrainee) return;
    replaceTrainee(await api.addRoutineItem(selectedTrainee.id, item));
  }

  async function updateRoutineItem(exerciseId: string, item: RoutineItem) {
    if (!selectedTrainee) return;
    replaceTrainee(await api.updateRoutineItem(selectedTrainee.id, exerciseId, item));
  }

  async function removeRoutineItem(exerciseId: string) {
    if (!selectedTrainee) return;
    replaceTrainee(await api.removeRoutineItem(selectedTrainee.id, exerciseId));
  }

  function requestRemoveExercise(exercise: Exercise) {
    setPendingDelete({ kind: 'exercise', id: exercise.id, name: exercise.name });
  }

  function requestRemoveTrainee(trainee: Trainee) {
    setSelectedTraineeId(null);
    setPendingDelete({ kind: 'trainee', id: trainee.id, name: trainee.name });
  }

  function closeTrainee() {
    const current = selectedTrainee;
    setSelectedTraineeId(null);
    if (current && hasUnseenMessages(current)) {
      api
        .markMessagesSeen(current.id)
        .then((updated) => replaceTrainee(updated))
        .catch(() => {});
    }
  }

  async function markExerciseFeedbackSeen(exerciseId: string) {
    if (!selectedTrainee) return;
    try {
      replaceTrainee(await api.markFeedbackSeen(selectedTrainee.id, exerciseId));
    } catch {
      // Leave the dot in place if marking it seen failed.
    }
  }

  function requestRemoveGroup(group: string) {
    setPendingDelete({ kind: 'group', name: group });
  }

  async function confirmDelete() {
    if (!pendingDelete) return;

    const target = pendingDelete;
    setPendingDelete(null);
    setActionError('');

    try {
      if (target.kind === 'group') {
        setGroups(await api.deleteGroup(target.name));
        setExercises((prev) =>
          prev.map((exercise) =>
            exercise.group === target.name ? { ...exercise, group: null } : exercise,
          ),
        );
      } else if (target.kind === 'trainee') {
        await api.deleteTrainee(target.id);
        setTrainees((prev) => prev.filter((trainee) => trainee.id !== target.id));
      } else {
        await api.deleteExercise(target.id);
        setExercises((prev) => prev.filter((exercise) => exercise.id !== target.id));
        setTrainees((prev) =>
          prev.map((trainee) =>
            trainee.routine?.some((item) => item.exerciseId === target.id)
              ? {
                  ...trainee,
                  routine: trainee.routine.filter((item) => item.exerciseId !== target.id),
                }
              : trainee,
          ),
        );
      }
    } catch (error) {
      setActionError(messageOf(error));
    }
  }

  async function handleImport() {
    if (importing) return;

    setImporting(true);
    setActionError('');

    try {
      await api.importData(local);
      await reload();
    } catch (error) {
      setActionError(messageOf(error));
    } finally {
      setImporting(false);
    }
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // The cookie is cleared client-side by the auth gate regardless.
    }
    onLogout();
  }

  return (
    <>
      <header className="app-head">
        <div>
          <h1>CoachApp</h1>
          <p>Signed in as {email}.</p>
        </div>
        <button type="button" className="ghost small" onClick={handleLogout}>
          Log out
        </button>
      </header>

      {loadError && (
        <p className="error" role="alert">
          {loadError}
        </p>
      )}

      {actionError && (
        <p className="error" role="alert">
          {actionError}
        </p>
      )}

      {canImport && (
        <section className="panel import-panel">
          <p>
            This browser still has data from the local version. Import it into your account?
          </p>
          <button type="button" onClick={handleImport} disabled={importing}>
            {importing ? 'Importing…' : 'Import local data'}
          </button>
        </section>
      )}

      <main className="layout">
        <section className="panel" aria-labelledby="trainees-heading">
          <div className="panel-head">
            <h2 id="trainees-heading">Trainees</h2>
            <button type="button" className="ghost small" onClick={() => setFormOpen(true)}>
              New trainee
            </button>
          </div>
          {loading ? (
            <p className="empty">Loading…</p>
          ) : (
            <TraineeList items={trainees} onSelect={setSelectedTraineeId} />
          )}
        </section>

        <section className="panel" aria-labelledby="exercises-heading">
          <div className="panel-head">
            <h2 id="exercises-heading">Exercises</h2>
            <button type="button" className="ghost small" onClick={() => setManageOpen(true)}>
              Manage
            </button>
          </div>
          {loading ? (
            <p className="empty">Loading…</p>
          ) : (
            <ExerciseList items={exercises} />
          )}
        </section>
      </main>

      <Dialog open={formOpen} title="New trainee" onClose={() => setFormOpen(false)}>
        <TraineeForm
          onAdd={addTrainee}
          onCancel={() => setFormOpen(false)}
          takenDnis={trainees.map((trainee) => trainee.dni)}
        />
      </Dialog>

      <ManageExercisesDialog
        open={manageOpen}
        exercises={exercises}
        groups={groups}
        onAdd={addExercise}
        onUpdate={updateExercise}
        onDelete={requestRemoveExercise}
        onAddGroup={addGroup}
        onDeleteGroup={requestRemoveGroup}
        onClose={() => setManageOpen(false)}
      />

      <TraineeDetailDialog
        key={selectedTrainee?.id ?? 'none'}
        trainee={selectedTrainee}
        exercises={exercises}
        takenDnis={trainees.map((trainee) => trainee.dni)}
        onClose={closeTrainee}
        onDelete={requestRemoveTrainee}
        onSave={saveTrainee}
        onTraineeUpdated={replaceTrainee}
        onMarkFeedbackSeen={markExerciseFeedbackSeen}
        onAddRoutineItem={addRoutineItem}
        onUpdateRoutineItem={updateRoutineItem}
        onRemoveRoutineItem={removeRoutineItem}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Are you sure?"
        message={pendingDelete ? deleteMessage(pendingDelete) : ''}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
