const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, GATEWAY_KEY } = require('./_helpers');

let h;
let official;
let officialAuth;
before(async () => {
  h = await startApp();
  official = await h.approvedOfficialToken('locpod.official@example.com');
  officialAuth = { Authorization: `Bearer ${official}` };
});
after(async () => { await h.close(); });

const bearer = token => ({ Authorization: `Bearer ${token}` });
const postLocation = (token, body) => h.api('POST', '/api/rescuers/me/location', body, bearer(token));
const report = nodeId => ({
  nodeId, gatewayId: 'GW-1', seq: 1, msgType: 0, fix: true, lat: 6.91, lng: 122.07,
  gatewayLat: 6.92, gatewayLng: 122.08, sats: 7, bleVictims: 0, nearestRssi: -80,
  nearestVictimId: '', victimStatus: 0, hopCount: 0, uptime: 100, loraRssi: -90, loraSnr: 8.5,
});
const sendTelemetry = nodeId => h.api('POST', '/api/telemetry', report(nodeId), { 'X-Gateway-Key': GATEWAY_KEY });
const telemetryPod = async nodeId =>
  (await h.api('GET', '/api/telemetry', undefined, officialAuth)).body.find(p => p.nodeId === nodeId);

test('location: old clients and full bodies are stored; invalid optional fields are 400', async () => {
  const r = await h.createRescuer('loc.valid@example.com', official, { idNumber: 'L-1' });

  // Old client: lat/lng/accuracy only.
  const old = await postLocation(r.token, { lat: 6.9, lng: 122.07, accuracy: 15 });
  assert.equal(old.status, 200, old.text);
  assert.equal(old.body.stored, true);
  assert.equal(old.body.message, 'Location updated.');
  assert.ok(old.body.updatedAt);

  const full = await postLocation(r.token, {
    lat: 6.91, lng: 122.08, accuracy: 8.5, heading: 359.9, speed: 1.4, recordedAt: Date.now(),
  });
  assert.equal(full.status, 200, full.text);
  assert.equal(full.body.stored, true);
  const row = await h.dbGet('SELECT * FROM rescuers WHERE id=?', [r.rescuerId]);
  assert.equal(row.latitude, 6.91);
  assert.equal(row.location_accuracy, 8.5);
  assert.equal(row.location_heading, 359.9);
  assert.equal(row.location_speed, 1.4);
  assert.ok(row.location_recorded_at);

  // ISO recordedAt and nulls for optional fields.
  const iso = await postLocation(r.token, {
    lat: 6.92, lng: 122.09, accuracy: null, heading: null, speed: null, recordedAt: new Date().toISOString(),
  });
  assert.equal(iso.status, 200, iso.text);
  assert.equal((await h.dbGet('SELECT location_heading FROM rescuers WHERE id=?', [r.rescuerId])).location_heading, null);

  const bad = [
    { accuracy: -1 }, { accuracy: 10001 }, { accuracy: '5' },
    { heading: 360 }, { heading: -0.1 }, { heading: 'N' },
    { speed: -1 }, { speed: 200.1 }, { speed: true },
    { recordedAt: 'not a time' }, { recordedAt: {} },
  ];
  for (const extra of bad) {
    const res = await postLocation(r.token, { lat: 6.9, lng: 122.07, ...extra });
    assert.equal(res.status, 400, `body ${JSON.stringify(extra)}`);
  }
  assert.equal((await postLocation(r.token, { lat: 91, lng: 122 })).status, 400);
});

test('location: a fix older than 10 minutes is refused; a far-future fix is clamped to now', async () => {
  const r = await h.createRescuer('loc.age@example.com', official, { idNumber: 'L-2' });
  const tooOld = await postLocation(r.token, { lat: 6.9, lng: 122.07, recordedAt: Date.now() - 11 * 60 * 1000 });
  assert.equal(tooOld.status, 400);
  assert.equal(tooOld.body.message, 'Location fix is too old.');

  const before = Date.now();
  const future = await postLocation(r.token, { lat: 6.9, lng: 122.07, recordedAt: Date.now() + 60 * 60 * 1000 });
  assert.equal(future.status, 200, future.text);
  const row = await h.dbGet('SELECT location_recorded_at FROM rescuers WHERE id=?', [r.rescuerId]);
  const at = Date.parse(row.location_recorded_at);
  assert.ok(at >= before - 1000 && at <= Date.now() + 1000, `recorded ${row.location_recorded_at}`);
});

test('location: ageMs back-dates the fix by server time and wins over the phone clock', async () => {
  const r = await h.createRescuer('loc.agems@example.com', official, { idNumber: 'L-5' });
  const recordedAt = async () =>
    Date.parse((await h.dbGet('SELECT location_recorded_at FROM rescuers WHERE id=?', [r.rescuerId])).location_recorded_at);

  for (const ageMs of [-1, 600001, '5000', true]) {
    const res = await postLocation(r.token, { lat: 6.9, lng: 122.07, ageMs });
    assert.equal(res.status, 400, `ageMs ${JSON.stringify(ageMs)}`);
    assert.equal(res.body.message, 'ageMs must be a number from 0 to 600000.');
  }

  // ageMs back-dates recorded_at from the server's now.
  let t0 = Date.now();
  const aged = await postLocation(r.token, { lat: 6.9, lng: 122.07, ageMs: 120000 });
  assert.equal(aged.status, 200, aged.text);
  assert.equal(aged.body.stored, true);
  let at = await recordedAt();
  assert.ok(at >= t0 - 121000 && at <= Date.now() - 119000, `recorded ${new Date(at).toISOString()}`);

  // A phone clock 20 minutes slow would make recordedAt "too old"; ageMs wins.
  t0 = Date.now();
  const skewed = await postLocation(r.token, {
    lat: 6.91, lng: 122.08, ageMs: 1000, recordedAt: Date.now() - 20 * 60 * 1000,
  });
  assert.equal(skewed.status, 200, skewed.text);
  assert.equal(skewed.body.stored, true);
  at = await recordedAt();
  assert.ok(at >= t0 - 2000 && at <= Date.now(), `recorded ${new Date(at).toISOString()}`);
});

test('location: an out-of-order fix keeps the newer position but refreshes contact time', async () => {
  const r = await h.createRescuer('loc.order@example.com', official, { idNumber: 'L-3' });
  const newer = await postLocation(r.token, { lat: 6.95, lng: 122.05, recordedAt: Date.now() - 5000 });
  assert.equal(newer.body.stored, true);
  await h.dbRun("UPDATE rescuers SET location_updated_at='2020-01-01T00:00:00.000Z' WHERE id=?", [r.rescuerId]);

  const late = await postLocation(r.token, { lat: 6.80, lng: 122.00, recordedAt: Date.now() - 60000 });
  assert.equal(late.status, 200, late.text);
  assert.equal(late.body.stored, false);
  const row = await h.dbGet('SELECT latitude, location_updated_at FROM rescuers WHERE id=?', [r.rescuerId]);
  assert.equal(row.latitude, 6.95);
  assert.equal(row.location_updated_at, late.body.updatedAt);
  assert.ok(Date.now() - Date.parse(row.location_updated_at) < 5000);
});

test('locations list carries the new fields and the online flag; GET /api/rescuers has pod_id', async () => {
  const r = await h.createRescuer('loc.list@example.com', official, { idNumber: 'L-4', firstName: 'Lia', lastName: 'Ist' });
  await postLocation(r.token, { lat: 6.9, lng: 122.07, accuracy: 12, heading: 90, speed: 2 });
  assert.equal((await h.api('PUT', '/api/rescuers/me/pod', { podId: 'abcdef01' }, bearer(r.token))).status, 200);

  let list = await h.api('GET', '/api/rescuers/locations', undefined, officialAuth);
  assert.equal(list.status, 200);
  let mine = list.body.find(x => x.id === r.rescuerId);
  assert.equal(mine.online, true);
  assert.equal(mine.accuracy, 12);
  assert.equal(mine.heading, 90);
  assert.equal(mine.speed, 2);
  assert.ok(mine.recorded_at);
  assert.equal(mine.pod_id, 'ABCDEF01');
  assert.equal(mine.latitude, 6.9);
  assert.ok(mine.location_updated_at);

  const twoMinAgo = new Date(Date.now() - 120000).toISOString();
  await h.dbRun('UPDATE rescuers SET location_updated_at=? WHERE id=?', [twoMinAgo, r.rescuerId]);
  list = await h.api('GET', '/api/rescuers/locations', undefined, officialAuth);
  mine = list.body.find(x => x.id === r.rescuerId);
  assert.equal(mine.online, false);

  const all = await h.api('GET', '/api/rescuers', undefined, officialAuth);
  assert.equal(all.body.find(x => x.id === r.rescuerId).pod_id, 'ABCDEF01');

  await h.api('DELETE', '/api/rescuers/me/pod', undefined, bearer(r.token));
});

test('pod registration: format, conflict, replace, delete, official unlink', async () => {
  const a = await h.createRescuer('pod.a@example.com', official, { idNumber: 'P-1' });
  const b = await h.createRescuer('pod.b@example.com', official, { idNumber: 'P-2' });
  const aAuth = bearer(a.token), bAuth = bearer(b.token);

  assert.deepEqual((await h.api('GET', '/api/rescuers/me/pod', undefined, aAuth)).body, { podId: null, seen: false });

  for (const podId of ['A1B2C3D', 'A1B2C3D4E', 'G1B2C3D4', '', 12345678, null]) {
    const res = await h.api('PUT', '/api/rescuers/me/pod', { podId }, aAuth);
    assert.equal(res.status, 400, `podId ${JSON.stringify(podId)}`);
    assert.equal(res.body.message, 'Pod ID must be 8 characters (0-9, A-F).');
  }

  const set = await h.api('PUT', '/api/rescuers/me/pod', { podId: ' a1b2c3d4 ' }, aAuth);
  assert.equal(set.status, 200, set.text);
  assert.deepEqual(set.body, { podId: 'A1B2C3D4', seen: false });

  // Setting the same pod again is fine.
  assert.equal((await h.api('PUT', '/api/rescuers/me/pod', { podId: 'A1B2C3D4' }, aAuth)).status, 200);

  const taken = await h.api('PUT', '/api/rescuers/me/pod', { podId: 'A1B2C3D4' }, bAuth);
  assert.equal(taken.status, 409);
  assert.equal(taken.body.message, 'This pod is registered to another rescuer.');

  // seen once the pod is live.
  assert.equal((await sendTelemetry('A1B2C3D4')).status, 202);
  assert.deepEqual((await h.api('GET', '/api/rescuers/me/pod', undefined, aAuth)).body, { podId: 'A1B2C3D4', seen: true });

  // Replacing frees the old pod for someone else.
  assert.equal((await h.api('PUT', '/api/rescuers/me/pod', { podId: 'B0B0B0B0' }, aAuth)).body.podId, 'B0B0B0B0');
  assert.equal((await h.api('PUT', '/api/rescuers/me/pod', { podId: 'A1B2C3D4' }, bAuth)).status, 200);

  const del = await h.api('DELETE', '/api/rescuers/me/pod', undefined, aAuth);
  assert.equal(del.status, 200);
  assert.deepEqual(del.body, { podId: null });
  assert.equal((await h.dbGet('SELECT pod_id FROM rescuers WHERE id=?', [a.rescuerId])).pod_id, null);

  // Official unlink.
  assert.equal((await h.api('DELETE', `/api/rescuers/${b.rescuerId}/pod`, undefined, aAuth)).status, 403);
  const unlink = await h.api('DELETE', `/api/rescuers/${b.rescuerId}/pod`, undefined, officialAuth);
  assert.equal(unlink.status, 200, unlink.text);
  assert.deepEqual(unlink.body, { podId: null });
  assert.equal((await h.dbGet('SELECT pod_id FROM rescuers WHERE id=?', [b.rescuerId])).pod_id, null);
  assert.equal((await h.api('DELETE', '/api/rescuers/999999/pod', undefined, officialAuth)).status, 404);

  // Pod routes need a rescuer session.
  assert.equal((await h.api('GET', '/api/rescuers/me/pod', undefined, officialAuth)).status, 401);

  // The unique index backs the 409 check.
  await h.dbRun("UPDATE rescuers SET pod_id='C0C0C0C0' WHERE id=?", [a.rescuerId]);
  await assert.rejects(h.dbRun("UPDATE rescuers SET pod_id='C0C0C0C0' WHERE id=?", [b.rescuerId]), /UNIQUE/);
  await h.dbRun('UPDATE rescuers SET pod_id=NULL WHERE id=?', [a.rescuerId]);
});

test('telemetry: owned pod carries owner, position only while online; others owner null', async () => {
  const r = await h.createRescuer('tel.owner@example.com', official, { idNumber: 'T-1', firstName: 'Ona', lastName: 'Wner' });
  const auth = bearer(r.token);
  assert.equal((await h.api('PUT', '/api/rescuers/me/pod', { podId: 'D1D1D1D1' }, auth)).status, 200);
  await postLocation(r.token, { lat: 6.93, lng: 122.06, accuracy: 7, heading: 45 });

  await sendTelemetry('D1D1D1D1');
  await sendTelemetry('E2E2E2E2');

  let owned = await telemetryPod('D1D1D1D1');
  assert.equal(owned.lat, 6.91); // pod's own fields unchanged
  assert.equal(owned.owner.rescuerId, r.rescuerId);
  assert.equal(owned.owner.name, 'Ona Wner');
  assert.equal(owned.owner.status, 'available');
  assert.equal(owned.owner.online, true);
  assert.equal(owned.owner.lat, 6.93);
  assert.equal(owned.owner.lng, 122.06);
  assert.equal(owned.owner.accuracy, 7);
  assert.equal(owned.owner.heading, 45);
  assert.ok(owned.owner.locationUpdatedAt);

  assert.equal((await telemetryPod('E2E2E2E2')).owner, null);

  // Offline: last contact 2 minutes ago.
  const twoMinAgo = new Date(Date.now() - 120000).toISOString();
  await h.dbRun('UPDATE rescuers SET location_updated_at=? WHERE id=?', [twoMinAgo, r.rescuerId]);
  owned = await telemetryPod('D1D1D1D1');
  assert.equal(owned.owner.online, false);
  assert.equal(owned.owner.lat, null);
  assert.equal(owned.owner.lng, null);
  assert.equal(owned.owner.accuracy, null);
  assert.equal(owned.owner.heading, null);
  assert.equal(owned.owner.locationUpdatedAt, twoMinAgo);

  // Virtual citizen pods get owner null.
  const c = await h.citizenSession('tel.citizen@example.com');
  const sos = await h.api('POST', '/api/sos', { clientId: 'tel-sos-1', lat: 6.9, lng: 122.0, disasterType: 'flood' }, bearer(c.token));
  assert.ok(sos.status === 200 || sos.status === 201, sos.text);
  const all = (await h.api('GET', '/api/telemetry', undefined, officialAuth)).body;
  const virtual = all.filter(p => p.gatewayId === 'CITIZEN-APP-GATEWAY');
  assert.ok(virtual.length >= 1);
  for (const v of virtual) assert.equal(v.owner, null);

  // An owned pod that has gone silent is not added.
  await h.api('PUT', '/api/rescuers/me/pod', { podId: 'F3F3F3F3' }, auth);
  assert.equal(await telemetryPod('F3F3F3F3'), undefined);
});
