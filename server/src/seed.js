import mongoose from 'mongoose';
import { hashPassword } from './auth.js';
import { connectDb } from './db.js';
import { DEFAULT_GROUPS } from './lib/groups.js';
import { User } from './models/User.js';

const uri = process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/coachapp';
const email = process.env.COACH_EMAIL;
const password = process.env.COACH_PASSWORD;

if (!email || !password) {
  console.error('Set COACH_EMAIL and COACH_PASSWORD first.');
  process.exit(1);
}

await connectDb(uri);

if ((await User.countDocuments()) > 0) {
  console.log('A coach already exists; nothing to do.');
} else {
  await User.create({
    email: email.trim().toLowerCase(),
    passwordHash: await hashPassword(password),
    groups: [...DEFAULT_GROUPS],
  });
  console.log(`Coach ${email} created.`);
}

await mongoose.disconnect();
