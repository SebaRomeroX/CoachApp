import crypto from 'node:crypto';
import { Schema, model } from 'mongoose';
import { normalizeName } from '../lib/normalize.js';
import { GROUPS, METRICS } from '../lib/validate.js';

const exerciseSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    nameKey: { type: String, required: true, unique: true },
    group: { type: String, enum: GROUPS, default: null },
    description: { type: String, maxlength: 500, default: null },
    metric: { type: String, enum: METRICS, default: 'reps' },
  },
  { timestamps: true },
);

exerciseSchema.pre('validate', function () {
  if (this.name) this.nameKey = normalizeName(this.name);
});

exerciseSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.nameKey;
    return ret;
  },
});

export const Exercise = model('Exercise', exerciseSchema);
