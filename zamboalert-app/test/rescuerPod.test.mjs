import test from 'node:test';
import assert from 'node:assert/strict';

import {
  POD_OFFLINE_MESSAGE,
  getMyPod,
  normalizePodId,
  registerMyPod,
  removeMyPod,
} from '../src/rescuer/services/rescuerPod.ts';

const realFetch = globalThis.fetch;

function stubFetch(impl) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return impl(url, options);
  };
  return { calls, restore: () => { globalThis.fetch = realFetch; } };
}

const jsonResponse = (status, body) => ({
  status,
  ok: status >= 200 && status < 300,
  json: async () => body,
});

test('normalizePodId is re-exported by the service', () => {
  assert.equal(normalizePodId(' a1b2c3d4 '), 'A1B2C3D4');
});

test('get: returns the registered pod and whether a gateway heard it', async () => {
  const s = stubFetch(async () => jsonResponse(200, { podId: 'A1B2C3D4', seen: true }));
  try {
    assert.deepEqual(await getMyPod('tok'), { status: 'ok', podId: 'A1B2C3D4', seen: true });
    assert.match(s.calls[0].url, /\/api\/rescuers\/me\/pod$/);
    assert.equal(s.calls[0].options.method, 'GET');
    assert.equal(s.calls[0].options.headers.Authorization, 'Bearer tok');
  } finally {
    s.restore();
  }
});

test('get: none registered', async () => {
  const s = stubFetch(async () => jsonResponse(200, { podId: null, seen: false }));
  try {
    assert.deepEqual(await getMyPod('tok'), { status: 'ok', podId: null, seen: false });
  } finally {
    s.restore();
  }
});

test('register: sends the normalized ID', async () => {
  const s = stubFetch(async () => jsonResponse(200, { podId: 'A1B2C3D4', seen: false }));
  try {
    assert.deepEqual(await registerMyPod('tok', 'a1b2-c3d4'), { status: 'ok', podId: 'A1B2C3D4', seen: false });
    assert.equal(s.calls[0].options.method, 'PUT');
    assert.deepEqual(JSON.parse(s.calls[0].options.body), { podId: 'A1B2C3D4' });
    assert.equal(s.calls[0].options.headers['Content-Type'], 'application/json');
  } finally {
    s.restore();
  }
});

test('register: a bad ID is refused without a request', async () => {
  const s = stubFetch(async () => jsonResponse(200, {}));
  try {
    const result = await registerMyPod('tok', 'XYZ');
    assert.equal(result.status, 'invalid');
    assert.match(result.message, /8 characters/);
    assert.equal(s.calls.length, 0);
  } finally {
    s.restore();
  }
});

test('register: 409 gives the server message as a conflict', async () => {
  const s = stubFetch(async () => jsonResponse(409, { message: 'This pod is registered to another rescuer.' }));
  try {
    assert.deepEqual(await registerMyPod('tok', 'A1B2C3D4'), {
      status: 'conflict',
      message: 'This pod is registered to another rescuer.',
    });
  } finally {
    s.restore();
  }
});

test('register: 400 gives the server message as invalid', async () => {
  const s = stubFetch(async () => jsonResponse(400, { message: 'Pod ID must be 8 characters (0-9, A-F).' }));
  try {
    assert.deepEqual(await registerMyPod('tok', 'A1B2C3D4'), {
      status: 'invalid',
      message: 'Pod ID must be 8 characters (0-9, A-F).',
    });
  } finally {
    s.restore();
  }
});

test('no network, or an offline session: offline, never thrown', async () => {
  const s = stubFetch(async () => { throw new TypeError('Network request failed'); });
  try {
    assert.deepEqual(await registerMyPod('tok', 'A1B2C3D4'), { status: 'offline', message: POD_OFFLINE_MESSAGE });
    assert.deepEqual(await getMyPod('tok'), { status: 'offline', message: POD_OFFLINE_MESSAGE });
    assert.deepEqual(await removeMyPod('tok'), { status: 'offline', message: POD_OFFLINE_MESSAGE });
    const before = s.calls.length;
    assert.equal((await getMyPod('offline-123')).status, 'offline');
    assert.equal((await getMyPod(null)).status, 'offline');
    assert.equal(s.calls.length, before, 'an offline session sends nothing');
  } finally {
    s.restore();
  }
});

test('other statuses map to unauthorized, no_profile and error', async () => {
  for (const [code, status] of [[401, 'unauthorized'], [403, 'unauthorized'], [404, 'no_profile'], [500, 'error']]) {
    const s = stubFetch(async () => jsonResponse(code, null));
    try {
      const result = await getMyPod('tok');
      assert.equal(result.status, status, `HTTP ${code}`);
      assert.equal(typeof result.message, 'string');
    } finally {
      s.restore();
    }
  }
});

test('remove: DELETE, then no pod', async () => {
  const s = stubFetch(async () => jsonResponse(200, { podId: null }));
  try {
    assert.deepEqual(await removeMyPod('tok'), { status: 'ok', podId: null, seen: false });
    assert.equal(s.calls[0].options.method, 'DELETE');
    assert.equal(s.calls[0].options.body, undefined);
  } finally {
    s.restore();
  }
});
