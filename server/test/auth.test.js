import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hashPassword,
  readCookie,
  signToken,
  verifyPassword,
  verifyToken,
} from '../src/auth.js';

process.env.AUTH_SECRET = 'test-secret-that-is-long-enough';

test('password hashing round-trips', async () => {
  const stored = await hashPassword('correct horse');
  assert.equal(await verifyPassword('correct horse', stored), true);
  assert.equal(await verifyPassword('wrong', stored), false);
});

test('verifyPassword rejects malformed hashes', async () => {
  assert.equal(await verifyPassword('x', 'not-a-hash'), false);
});

test('tokens round-trip and reject tampering', () => {
  const token = signToken('user-1');
  assert.equal(verifyToken(token).sub, 'user-1');
  assert.equal(verifyToken(token).role, 'coach');
  assert.equal(verifyToken(`${token}x`), null);
  assert.equal(verifyToken('garbage'), null);
});

test('tokens carry a role', () => {
  assert.equal(verifyToken(signToken('trainee-1', 'trainee')).role, 'trainee');
});

test('expired tokens are rejected', () => {
  const realNow = Date.now;
  Date.now = () => 1_000;
  const token = signToken('user-1');
  Date.now = realNow;

  assert.equal(verifyToken(token), null);
});

test('readCookie finds the requested cookie', () => {
  const req = { headers: { cookie: 'a=1; coachapp_session=abc.def; b=2' } };
  assert.equal(readCookie(req, 'coachapp_session'), 'abc.def');
  assert.equal(readCookie(req, 'missing'), null);
  assert.equal(readCookie({ headers: {} }, 'coachapp_session'), null);
});
