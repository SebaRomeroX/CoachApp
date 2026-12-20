import { User } from '../models/User.js';
import { DEFAULT_GROUPS } from './groups.js';
import { HttpError } from './http-error.js';

/** The single coach document; fills default groups for accounts seeded before groups existed. */
export async function loadCoach() {
  const raw = await User.collection.findOne({}, { projection: { groups: 1 } });
  if (!raw) throw new HttpError(500, 'Coach account is not seeded');

  if (!Array.isArray(raw.groups)) {
    await User.updateOne({ _id: raw._id }, { $set: { groups: [...DEFAULT_GROUPS] } });
  }

  const user = await User.findById(raw._id);
  if (!user) throw new HttpError(500, 'Coach account is not seeded');

  return user;
}
