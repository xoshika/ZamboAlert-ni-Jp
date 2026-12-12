import test from 'node:test';
import assert from 'node:assert/strict';

import { isOfflineToken, profileBasePath, profilePaths, profilePhotoPath } from '../src/services/profilePaths.ts';

test('citizens and rescuers each get their own profile routes', () => {
  assert.equal(profileBasePath('citizen'), '/api/citizens/me');
  assert.equal(profileBasePath('rescuer'), '/api/rescuers/me');
  assert.deepEqual(profilePaths('rescuer'), {
    profile: '/api/rescuers/me',
    photo: '/api/rescuers/me/photo',
    password: '/api/rescuers/me/password',
  });
  assert.equal(profilePaths('citizen').password, '/api/citizens/me/password');
});

test('the photo path carries an encoded cache-busting version', () => {
  assert.equal(
    profilePhotoPath('citizen', '2026-12-12T08:00:00.000Z'),
    '/api/citizens/me/photo?v=2026-12-12T08%3A00%3A00.000Z',
  );
  assert.equal(profilePhotoPath('rescuer', null), '/api/rescuers/me/photo?v=');
});

test('sessions started offline are recognized by their local token', () => {
  assert.equal(isOfflineToken('offline-abc123'), true);
  assert.equal(isOfflineToken(''), true);
  assert.equal(isOfflineToken(null), true);
  assert.equal(isOfflineToken('3f9a0c'), false);
});
