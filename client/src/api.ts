import type {
  ChatMessage,
  Exercise,
  ExerciseDraft,
  ExerciseFeedback,
  ExercisePatch,
  FeedbackPatch,
  RoutineItem,
  Trainee,
  TraineeDraft,
  TraineePatch,
} from './types';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`/api${path}`, {
    credentials: 'same-origin',
    ...init,
    headers,
  });

  if (response.status === 204) return undefined as T;

  const data = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok) {
    throw new ApiError(response.status, data?.error ?? `Request failed (${response.status})`);
  }

  return data as T;
}

function segment(value: string): string {
  return encodeURIComponent(value);
}

export type AuthSession =
  | { role: 'coach'; email: string }
  | { role: 'trainee'; id: string; name: string };

export interface MyProfile {
  trainee: Trainee;
  exercises: Exercise[];
}

export const api = {
  me: () => request<AuthSession>('/auth/me'),
  login: (email: string, password: string) =>
    request<AuthSession>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  traineeLogin: (dni: string) =>
    request<AuthSession>('/auth/trainee-login', {
      method: 'POST',
      body: JSON.stringify({ dni }),
    }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),

  myProfile: () => request<MyProfile>('/me'),
  updateFeedback: (exerciseId: string, patch: FeedbackPatch) =>
    request<ExerciseFeedback>(`/me/feedback/${segment(exerciseId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  markRoutineSeen: (exerciseId: string) =>
    request<{ exerciseId: string; unseen: boolean }>(
      `/me/routine/${segment(exerciseId)}/seen`,
      { method: 'POST' },
    ),
  listMyMessages: () => request<ChatMessage[]>('/me/messages'),
  sendMyMessage: (text: string) =>
    request<ChatMessage>('/me/messages', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  listGroups: () => request<string[]>('/groups'),
  createGroup: (name: string) =>
    request<string[]>('/groups', { method: 'POST', body: JSON.stringify({ name }) }),
  deleteGroup: (name: string) =>
    request<string[]>(`/groups/${segment(name)}`, { method: 'DELETE' }),

  listExercises: () => request<Exercise[]>('/exercises'),
  createExercise: (draft: ExerciseDraft) =>
    request<Exercise>('/exercises', { method: 'POST', body: JSON.stringify(draft) }),
  updateExercise: (id: string, patch: ExercisePatch) =>
    request<Exercise>(`/exercises/${segment(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteExercise: (id: string) =>
    request<void>(`/exercises/${segment(id)}`, { method: 'DELETE' }),

  listTrainees: () => request<Trainee[]>('/trainees'),
  createTrainee: (draft: TraineeDraft) =>
    request<Trainee>('/trainees', { method: 'POST', body: JSON.stringify(draft) }),
  updateTrainee: (id: string, patch: TraineePatch) =>
    request<Trainee>(`/trainees/${segment(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteTrainee: (id: string) =>
    request<void>(`/trainees/${segment(id)}`, { method: 'DELETE' }),
  markFeedbackSeen: (traineeId: string, exerciseId: string) =>
    request<Trainee>(
      `/trainees/${segment(traineeId)}/feedback/${segment(exerciseId)}/seen`,
      { method: 'POST' },
    ),
  listMessages: (traineeId: string) =>
    request<ChatMessage[]>(`/trainees/${segment(traineeId)}/messages`),
  sendMessage: (traineeId: string, text: string) =>
    request<ChatMessage>(`/trainees/${segment(traineeId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  markMessagesSeen: (traineeId: string) =>
    request<Trainee>(`/trainees/${segment(traineeId)}/messages/seen`, {
      method: 'POST',
    }),

  addRoutineItem: (traineeId: string, item: RoutineItem) =>
    request<Trainee>(`/trainees/${segment(traineeId)}/routine`, {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  updateRoutineItem: (traineeId: string, exerciseId: string, item: RoutineItem) => {
    const { exerciseId: _ignored, ...params } = item;
    return request<Trainee>(
      `/trainees/${segment(traineeId)}/routine/${segment(exerciseId)}`,
      { method: 'PATCH', body: JSON.stringify(params) },
    );
  },
  removeRoutineItem: (traineeId: string, exerciseId: string) =>
    request<Trainee>(`/trainees/${segment(traineeId)}/routine/${segment(exerciseId)}`, {
      method: 'DELETE',
    }),

  importData: (payload: { exercises: Exercise[]; trainees: Trainee[] }) =>
    request<{ exercises: number; trainees: number }>('/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
