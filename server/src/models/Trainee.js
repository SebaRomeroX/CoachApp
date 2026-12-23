import crypto from 'node:crypto';
import { Schema, model } from 'mongoose';
import { normalizeDni } from '../lib/normalize.js';
import { METRICS } from '../lib/validate.js';

const routineItemSchema = new Schema(
  {
    exerciseId: { type: String, required: true },
    mode: { type: String, enum: METRICS, required: true },
    minutes: { type: Number, min: 1, max: 600 },
    reps: { type: Number, min: 1, max: 100 },
    sets: { type: Number, min: 1, max: 50 },
    weightKg: { type: Number, min: 0, max: 500 },
    unseen: { type: Boolean, default: false },
  },
  { _id: false },
);

const messageSchema = new Schema(
  {
    id: { type: String, required: true, default: () => crypto.randomUUID() },
    sender: { type: String, enum: ['coach', 'trainee'], required: true },
    text: { type: String, required: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
    seenAt: { type: Date, default: null },
  },
  { _id: false },
);

const feedbackSchema = new Schema(
  {
    exerciseId: { type: String, required: true },
    like: { type: String, enum: ['like', 'dislike'], default: null },
    difficulty: { type: String, enum: ['easy', 'fine', 'hard'], default: null },
    note: { type: String, maxlength: 500, default: null },
    updatedAt: { type: Date, default: Date.now },
    seenAt: { type: Date, default: null },
  },
  { _id: false },
);

const traineeSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    dni: { type: String, required: true, trim: true, maxlength: 8, match: /^\d{8}$/ },
    dniKey: { type: String, required: true, unique: true },
    email: { type: String, default: null, trim: true, maxlength: 200 },
    notes: { type: String, default: null, maxlength: 500 },
    routine: { type: [routineItemSchema], default: [] },
    feedback: { type: [feedbackSchema], default: [] },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true },
);

traineeSchema.pre('validate', function () {
  if (this.dni) this.dniKey = normalizeDni(this.dni);

  const seen = new Set();
  for (const item of this.routine) {
    if (seen.has(item.exerciseId)) {
      this.invalidate('routine', 'Routine contains a duplicate exercise');
    }
    seen.add(item.exerciseId);

    if (item.mode === 'time') {
      if (item.minutes == null) this.invalidate('routine', 'Time items need minutes');
      if (item.reps != null || item.sets != null || item.weightKg != null) {
        this.invalidate('routine', 'Time items cannot have reps, sets or weight');
      }
    } else if (item.mode === 'reps') {
      if (item.reps == null || item.sets == null) {
        this.invalidate('routine', 'Rep items need reps and sets');
      }
      if (item.minutes != null) this.invalidate('routine', 'Rep items cannot have minutes');
    }
  }

  const seenFeedback = new Set();
  for (const entry of this.feedback ?? []) {
    if (seenFeedback.has(entry.exerciseId)) {
      this.invalidate('feedback', 'Feedback contains a duplicate exercise');
    }
    seenFeedback.add(entry.exerciseId);
  }
});

traineeSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.dniKey;
    return ret;
  },
});

export const Trainee = model('Trainee', traineeSchema);
