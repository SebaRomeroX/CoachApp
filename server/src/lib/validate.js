import { HttpError } from './http-error.js';
import { DEFAULT_GROUPS } from './groups.js';

export const METRICS = ['time', 'reps'];
export const MESSAGE_SENDERS = ['coach', 'trainee'];
export const FEEDBACK_LIKES = ['like', 'dislike'];
export const FEEDBACK_DIFFICULTIES = ['easy', 'fine', 'hard'];

export function assertObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Expected a JSON object');
  }
}

export function rejectUnknown(body, allowed) {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) throw new HttpError(400, `Unknown field: ${key}`);
  }
}

function requiredString(value, field) {
  if (typeof value !== 'string') throw new HttpError(400, `${field} is required`);
  const trimmed = value.trim();
  if (!trimmed) throw new HttpError(400, `${field} is required`);
  return trimmed;
}

export function parseName(value, field = 'name') {
  const name = requiredString(value, field);
  if (name.length > 80) throw new HttpError(400, `${field} must be 1-80 characters`);
  return name;
}

const DNI_PATTERN = /^\d{8}$/;

export function parseDni(value) {
  const dni = requiredString(value, 'dni');
  if (!DNI_PATTERN.test(dni)) throw new HttpError(400, 'dni must be exactly 8 digits');
  return dni;
}

export function parseOptionalText(value, field, max = 500) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be a string`);

  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > max) {
    throw new HttpError(400, `${field} must be at most ${max} characters`);
  }
  return trimmed;
}

export function parseEmail(value) {
  const email = parseOptionalText(value, 'email', 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'email is not valid');
  }
  return email;
}

export function parseGroupName(value) {
  if (typeof value !== 'string') throw new HttpError(400, 'name is required');
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name) throw new HttpError(400, 'name is required');
  if (name.length > 30) throw new HttpError(400, 'name must be 1-30 characters');
  return name;
}

export function parseGroup(value, allowedGroups = DEFAULT_GROUPS) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (!allowedGroups.includes(value)) {
    throw new HttpError(
      400,
      allowedGroups.length
        ? `group must be one of: ${allowedGroups.join(', ')}`
        : 'No exercise groups are defined',
    );
  }
  return value;
}

export function parseMetric(value) {
  if (value === undefined) return undefined;
  if (!METRICS.includes(value)) throw new HttpError(400, 'metric must be time or reps');
  return value;
}

function parseNumber(value, field, { min, max, integer = false }) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new HttpError(400, `${field} must be a number`);
  }
  if (integer && !Number.isInteger(value)) {
    throw new HttpError(400, `${field} must be an integer`);
  }
  if (value < min || value > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max}`);
  }
  return value;
}

export function parseExerciseCreate(body, allowedGroups = DEFAULT_GROUPS) {
  assertObject(body);
  rejectUnknown(body, ['name', 'group', 'description', 'metric']);

  return {
    name: parseName(body.name),
    group: parseGroup(body.group, allowedGroups) ?? null,
    description: parseOptionalText(body.description, 'description') ?? null,
    metric: parseMetric(body.metric) ?? 'reps',
  };
}

export function parseExercisePatch(body, allowedGroups = DEFAULT_GROUPS) {
  assertObject(body);
  rejectUnknown(body, ['name', 'group', 'description', 'metric']);
  if (Object.keys(body).length === 0) throw new HttpError(400, 'No fields to update');

  const patch = {};
  if ('name' in body) patch.name = parseName(body.name);
  if ('group' in body) patch.group = parseGroup(body.group, allowedGroups);
  if ('description' in body) patch.description = parseOptionalText(body.description, 'description');
  if ('metric' in body) patch.metric = parseMetric(body.metric);
  return patch;
}

export function parseTraineeCreate(body) {
  assertObject(body);
  rejectUnknown(body, ['name', 'dni', 'email', 'notes']);

  return {
    name: parseName(body.name),
    dni: parseDni(body.dni),
    email: parseEmail(body.email) ?? null,
    notes: parseOptionalText(body.notes, 'notes') ?? null,
  };
}

export function parseTraineePatch(body) {
  assertObject(body);
  rejectUnknown(body, ['name', 'dni', 'email', 'notes']);
  if (Object.keys(body).length === 0) throw new HttpError(400, 'No fields to update');

  const patch = {};
  if ('name' in body) patch.name = parseName(body.name);
  if ('dni' in body) patch.dni = parseDni(body.dni);
  if ('email' in body) patch.email = parseEmail(body.email);
  if ('notes' in body) patch.notes = parseOptionalText(body.notes, 'notes');
  return patch;
}

export function parseMessageCreate(body) {
  assertObject(body);
  rejectUnknown(body, ['text']);
  const text = requiredString(body.text, 'text');
  if (text.length > 1000) throw new HttpError(400, 'text must be at most 1000 characters');
  return text;
}

export function parseFeedbackPatch(body) {
  assertObject(body);
  rejectUnknown(body, ['like', 'difficulty', 'note']);
  if (Object.keys(body).length === 0) throw new HttpError(400, 'No fields to update');

  const patch = {};
  if ('like' in body) {
    if (body.like === null || body.like === '') patch.like = null;
    else if (FEEDBACK_LIKES.includes(body.like)) patch.like = body.like;
    else throw new HttpError(400, 'like must be like, dislike or null');
  }
  if ('difficulty' in body) {
    if (body.difficulty === null || body.difficulty === '') patch.difficulty = null;
    else if (FEEDBACK_DIFFICULTIES.includes(body.difficulty)) patch.difficulty = body.difficulty;
    else throw new HttpError(400, 'difficulty must be easy, fine, hard or null');
  }
  if ('note' in body) patch.note = parseOptionalText(body.note, 'note');

  return patch;
}

export function parseRoutineParams(body) {
  assertObject(body);

  if (body.mode === 'time') {
    rejectUnknown(body, ['mode', 'minutes']);
    return {
      mode: 'time',
      minutes: parseNumber(body.minutes, 'minutes', { min: 1, max: 600, integer: true }),
    };
  }

  if (body.mode === 'reps') {
    rejectUnknown(body, ['mode', 'reps', 'sets', 'weightKg']);
    const params = {
      mode: 'reps',
      reps: parseNumber(body.reps, 'reps', { min: 1, max: 100, integer: true }),
      sets: parseNumber(body.sets, 'sets', { min: 1, max: 50, integer: true }),
    };
    if (body.weightKg !== undefined && body.weightKg !== null) {
      params.weightKg = parseNumber(body.weightKg, 'weightKg', { min: 0, max: 500 });
    }
    return params;
  }

  throw new HttpError(400, 'mode must be time or reps');
}

export function parseRoutineItem(body) {
  assertObject(body);
  rejectUnknown(body, ['exerciseId', 'mode', 'minutes', 'reps', 'sets', 'weightKg']);

  if (typeof body.exerciseId !== 'string' || !body.exerciseId.trim()) {
    throw new HttpError(400, 'exerciseId is required');
  }

  const { exerciseId, ...params } = body;
  return { exerciseId: exerciseId.trim(), ...parseRoutineParams(params) };
}
