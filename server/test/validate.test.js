import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeDni, normalizeName } from '../src/lib/normalize.js';
import {
  parseExerciseCreate,
  parseExercisePatch,
  parseFeedbackPatch,
  parseMessageCreate,
  parseGroup,
  parseGroupName,
  parseRoutineItem,
  parseRoutineParams,
  parseTraineeCreate,
  parseTraineePatch,
} from '../src/lib/validate.js';

function rejects(fn, status = 400) {
  assert.throws(fn, (error) => error.status === status);
}

test('normalizeName trims, collapses spaces and lowercases', () => {
  assert.equal(normalizeName('  Push   Up '), 'push up');
});

test('normalizeDni trims', () => {
  assert.equal(normalizeDni(' 12345678 '), '12345678');
});

test('exercise create fills defaults', () => {
  assert.deepEqual(parseExerciseCreate({ name: '  Squats ' }), {
    name: 'Squats',
    group: null,
    description: null,
    metric: 'reps',
  });
});

test('exercise create accepts group, description and metric', () => {
  assert.deepEqual(
    parseExerciseCreate({
      name: 'Plank',
      group: 'core',
      description: 'Hold',
      metric: 'time',
    }),
    { name: 'Plank', group: 'core', description: 'Hold', metric: 'time' },
  );
});

test('exercise create rejects bad input', () => {
  rejects(() => parseExerciseCreate({ name: '   ' }));
  rejects(() => parseExerciseCreate({ name: 'x'.repeat(81) }));
  rejects(() => parseExerciseCreate({ name: 'Squat', group: 'arms' }));
  rejects(() => parseExerciseCreate({ name: 'Squat', metric: 'distance' }));
  rejects(() => parseExerciseCreate({ name: 'Squat', extra: true }));
  rejects(() => parseExerciseCreate(null));
});

test('exercise patch keeps only provided fields and null clears', () => {
  assert.deepEqual(parseExercisePatch({ group: null }), { group: null });
  assert.deepEqual(parseExercisePatch({ name: ' Dip ' }), { name: 'Dip' });
  rejects(() => parseExercisePatch({}));
});

test('group names are trimmed, collapsed and bounded', () => {
  assert.equal(parseGroupName('  Upper   Body '), 'Upper Body');
  rejects(() => parseGroupName('   '));
  rejects(() => parseGroupName('x'.repeat(31)));
  rejects(() => parseGroupName(5));
});

test('group validation uses the coach list when provided', () => {
  assert.equal(parseGroup('glutes', ['glutes']), 'glutes');
  rejects(() => parseGroup('push', ['glutes']));
  assert.deepEqual(parseExerciseCreate({ name: 'Bridge', group: 'glutes' }, ['glutes']).group, 'glutes');
  rejects(() => parseExerciseCreate({ name: 'Bridge', group: 'push' }, ['glutes']));
  assert.deepEqual(parseExercisePatch({ group: 'glutes' }, ['glutes']), { group: 'glutes' });
});

test('trainee create trims and defaults optionals', () => {
  assert.deepEqual(parseTraineeCreate({ name: 'Ada', dni: ' 12345678 ' }), {
    name: 'Ada',
    dni: '12345678',
    email: null,
    notes: null,
  });
});

test('dni must be exactly 8 digits', () => {
  for (const dni of ['1234567', '123456789', '1234567a', '1234 678', '', '  ', 'abcdefgh']) {
    rejects(() => parseTraineeCreate({ name: 'Ada', dni }));
  }
  rejects(() => parseTraineeCreate({ name: 'Ada', dni: 12345678 }));
  rejects(() => parseTraineePatch({ dni: '1234-567' }));
  assert.equal(parseTraineePatch({ dni: '01234567' }).dni, '01234567');
});

test('trainee create validates email and text limits', () => {
  rejects(() => parseTraineeCreate({ name: 'Ada', dni: '12345678', email: 'nope' }));
  rejects(() => parseTraineeCreate({ name: 'Ada', dni: '12345678', notes: 'x'.repeat(501) }));
  rejects(() => parseTraineeCreate({ name: 'Ada', dni: '12345678', routine: [] }));
});

test('trainee patch accepts null to clear optionals', () => {
  assert.deepEqual(parseTraineePatch({ email: null, notes: null }), {
    email: null,
    notes: null,
  });
  rejects(() => parseTraineePatch({}));
});

test('routine time params validate', () => {
  assert.deepEqual(parseRoutineParams({ mode: 'time', minutes: 40 }), {
    mode: 'time',
    minutes: 40,
  });
  rejects(() => parseRoutineParams({ mode: 'time', minutes: 0 }));
  rejects(() => parseRoutineParams({ mode: 'time', minutes: 601 }));
  rejects(() => parseRoutineParams({ mode: 'time', minutes: 10, reps: 5 }));
});

test('routine reps params validate and weight is optional', () => {
  assert.deepEqual(parseRoutineParams({ mode: 'reps', reps: 6, sets: 3 }), {
    mode: 'reps',
    reps: 6,
    sets: 3,
  });
  assert.deepEqual(parseRoutineParams({ mode: 'reps', reps: 6, sets: 3, weightKg: 60 }), {
    mode: 'reps',
    reps: 6,
    sets: 3,
    weightKg: 60,
  });
  rejects(() => parseRoutineParams({ mode: 'reps', reps: 6 }));
  rejects(() => parseRoutineParams({ mode: 'reps', reps: 6, sets: 3, weightKg: 501 }));
  rejects(() => parseRoutineParams({ mode: 'reps', reps: 6, sets: 3, minutes: 10 }));
});

test('message create validates text', () => {
  assert.equal(parseMessageCreate({ text: '  hello coach  ' }), 'hello coach');
  rejects(() => parseMessageCreate({ text: '   ' }));
  rejects(() => parseMessageCreate({ text: 'x'.repeat(1001) }));
  rejects(() => parseMessageCreate({ text: 'hi', extra: true }));
  rejects(() => parseMessageCreate({ text: 123 }));
});

test('feedback patch validates like, difficulty and note', () => {
  assert.deepEqual(parseFeedbackPatch({ like: 'like' }), { like: 'like' });
  assert.deepEqual(parseFeedbackPatch({ like: null, difficulty: 'hard' }), {
    like: null,
    difficulty: 'hard',
  });
  assert.deepEqual(parseFeedbackPatch({ note: '  tough on wrists  ' }), {
    note: 'tough on wrists',
  });
  assert.deepEqual(parseFeedbackPatch({ note: '   ' }), { note: null });
  rejects(() => parseFeedbackPatch({ like: 'love' }));
  rejects(() => parseFeedbackPatch({ difficulty: 'medium' }));
  rejects(() => parseFeedbackPatch({ note: 'x'.repeat(501) }));
  rejects(() => parseFeedbackPatch({ extra: true }));
  rejects(() => parseFeedbackPatch({}));
});

test('routine item requires exerciseId and delegates params', () => {
  assert.deepEqual(parseRoutineItem({ exerciseId: 'abc', mode: 'time', minutes: 40 }), {
    exerciseId: 'abc',
    mode: 'time',
    minutes: 40,
  });
  rejects(() => parseRoutineItem({ mode: 'time', minutes: 40 }));
  rejects(() => parseRoutineItem({ exerciseId: '  ', mode: 'time', minutes: 40 }));
});
