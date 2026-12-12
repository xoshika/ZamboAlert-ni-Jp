// The signed-in rescuer edits their own profile from the app's Settings, with
// the same API as citizens (/api/citizens/me*). Name and number changes also
// reach the rescuers row the dashboard reads.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./_helpers');

const PASSWORD = 'Rescuer#123';
// Smallest JPEG/PNG headers the server recognises by magic bytes.
const JPEG = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 4]).toString('base64');
const PNG = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]).toString('base64');

const ROUTES = [
  ['GET', '/me'], ['PUT', '/me'],
  ['GET', '/me/photo'], ['PUT', '/me/photo'],
  ['DELETE', '/me/photo'], ['POST', '/me/password'],
];

let h;
let official;
before(async () => {
  h = await startApp();
  official = await h.approvedOfficialToken('rp.official@example.com');
});
after(async () => { await h.close(); });

async function rescuer(email) {
  const r = await h.createRescuer(email, official);
  return { ...r, auth: { Authorization: `Bearer ${r.token}` } };
}

test('rescuer profile routes need an approved rescuer token', async () => {
  const citizen = await h.citizenSession('rp.citizen@example.com');
  const citizenAuth = { Authorization: `Bearer ${citizen.token}` };
  const pending = await h.createRescuer('rp.pending@example.com', official, { approve: false });
  for (const [method, sub] of ROUTES) {
    const path = `/api/rescuers${sub}`;
    const body = method === 'GET' ? undefined : {};
    assert.equal((await h.api(method, path, body)).status, 401, `${method} ${path} no token`);
    assert.equal((await h.api(method, path, body, citizenAuth)).status, 401, `${method} ${path} citizen token`);
    assert.equal((await h.api(method, path, body, { Authorization: `Bearer ${official}` })).status, 401,
      `${method} ${path} official token`);
  }
  assert.equal(pending.token, null);
});

test('a rescuer token does not open the citizen profile routes', async () => {
  const r = await rescuer('rp.cross@example.com');
  for (const [method, sub] of ROUTES) {
    const path = `/api/citizens${sub}`;
    const resp = await h.api(method, path, method === 'GET' ? undefined : {}, r.auth);
    assert.equal(resp.status, 401, `${method} ${path}`);
  }
});

test('reads the profile, and saves name and number to users and rescuers', async () => {
  const r = await rescuer('rp.edit@example.com');
  const r0 = await h.api('GET', '/api/rescuers/me', undefined, r.auth);
  assert.equal(r0.status, 200);
  assert.deepEqual(r0.body, {
    firstName: 'Res', lastName: 'Cuer', email: 'rp.edit@example.com', contactNumber: '0917',
    hasPhoto: false, photoAt: null,
  });

  const put = await h.api('PUT', '/api/rescuers/me',
    { firstName: ' Juan ', lastName: 'Dela Cruz', contactNumber: '+63 917-555-1234' }, r.auth);
  assert.equal(put.status, 200);
  assert.equal(put.body.firstName, 'Juan');
  assert.equal(put.body.lastName, 'Dela Cruz');
  assert.equal(put.body.contactNumber, '+639175551234');
  assert.equal(put.body.user.name, 'Juan Dela Cruz');
  assert.equal(put.body.user.contactNumber, '+639175551234');
  assert.equal(put.body.user.role, 'rescuer');

  const user = await h.dbGet('SELECT first_name, last_name, contact_number, phone_number FROM users WHERE id=?', [r.userId]);
  assert.deepEqual({ ...user },
    { first_name: 'Juan', last_name: 'Dela Cruz', contact_number: '+639175551234', phone_number: '+639175551234' });

  // The dashboard's rescuer list shows the new name and number.
  const list = await h.api('GET', '/api/rescuers', undefined, { Authorization: `Bearer ${official}` });
  assert.equal(list.status, 200);
  const row = list.body.find(x => x.id === r.rescuerId);
  assert.equal(row.first_name, 'Juan');
  assert.equal(row.last_name, 'Dela Cruz');
  assert.equal(row.phone_number, '+639175551234');

  // The other /me routes still work after the profile routes were added.
  assert.equal((await h.api('GET', '/api/rescuers/me/session', undefined, r.auth)).status, 200);
  assert.equal((await h.api('GET', '/api/rescuers/me/assignment', undefined, r.auth)).status, 200);
  assert.equal((await h.api('GET', '/api/rescuers/me/pod', undefined, r.auth)).status, 200);
  assert.equal((await h.api('POST', '/api/rescuers/me/location', { lat: 6.9, lng: 122.07 }, r.auth)).status, 200);
});

test('refuses bad names and numbers without changing either table', async () => {
  const r = await rescuer('rp.bad@example.com');
  const bad = [
    {}, { firstName: '', lastName: 'X', contactNumber: '09171234567' },
    { firstName: 'A', lastName: 'X'.repeat(61), contactNumber: '09171234567' },
    { firstName: 'A', lastName: 'B', contactNumber: '12345' },
    { firstName: 'A', lastName: 'B', contactNumber: '0817 123 4567' },
    { firstName: 'A', lastName: 'B', contactNumber: 9171234567 },
  ];
  for (const body of bad) {
    const resp = await h.api('PUT', '/api/rescuers/me', body, r.auth);
    assert.equal(resp.status, 400, JSON.stringify(body));
    assert.ok(resp.body.message);
  }
  const contact = await h.api('PUT', '/api/rescuers/me', { firstName: 'A', lastName: 'B', contactNumber: '12345' }, r.auth);
  assert.equal(contact.body.message, 'Enter a mobile number like 09171234567 or +639171234567.');

  const user = await h.dbGet('SELECT first_name, contact_number FROM users WHERE id=?', [r.userId]);
  assert.equal(user.first_name, 'Res');
  assert.equal(user.contact_number, '0917');
  const row = await h.dbGet('SELECT first_name, phone_number FROM rescuers WHERE id=?', [r.rescuerId]);
  assert.equal(row.first_name, 'Res');
  assert.equal(row.phone_number, '0917');
});

test('sets, replaces, reads and removes the profile photo; only the owner sees it', async () => {
  const r = await rescuer('rp.photo@example.com');
  const other = await rescuer('rp.photo2@example.com');

  assert.equal((await h.api('GET', '/api/rescuers/me/photo', undefined, r.auth)).status, 404);
  const set = await h.api('PUT', '/api/rescuers/me/photo', { photo: JPEG }, r.auth);
  assert.equal(set.status, 200);
  assert.equal(set.body.hasPhoto, true);

  const rep = await h.api('PUT', '/api/rescuers/me/photo', { photo: `data:image/png;base64,${PNG}` }, r.auth);
  assert.equal(rep.status, 200);
  const got = await h.api('GET', '/api/rescuers/me', undefined, r.auth);
  assert.equal(got.body.hasPhoto, true);
  assert.equal(got.body.photoAt, rep.body.photoAt);

  const raw = await h.api('GET', '/api/rescuers/me/photo', undefined, r.auth);
  assert.equal(raw.status, 200);
  const stored = await h.dbGet('SELECT mime FROM profile_photos WHERE user_id=?', [r.userId]);
  assert.equal(stored.mime, 'image/png');
  assert.equal((await h.api('GET', '/api/rescuers/me/photo', undefined, other.auth)).status, 404);

  const del = await h.api('DELETE', '/api/rescuers/me/photo', undefined, r.auth);
  assert.equal(del.status, 200);
  assert.deepEqual(del.body, { hasPhoto: false, photoAt: null });
  assert.equal((await h.api('GET', '/api/rescuers/me', undefined, r.auth)).body.hasPhoto, false);
});

test('refuses photos that are not images', async () => {
  const r = await rescuer('rp.notimg@example.com');
  for (const photo of [undefined, '', 'not base64!', Buffer.from('hello world').toString('base64')]) {
    const resp = await h.api('PUT', '/api/rescuers/me/photo', { photo }, r.auth);
    assert.equal(resp.status, 400, String(photo));
  }
});

test('changes the password after checking the current one', async () => {
  const email = 'rp.pw@example.com';
  const r = await rescuer(email);
  const login = password => h.api('POST', '/api/auth/login', { email, password, role: 'rescuer' });

  const wrong = await h.api('POST', '/api/rescuers/me/password',
    { currentPassword: 'Nope#0000', newPassword: 'Changed#456' }, r.auth);
  assert.equal(wrong.status, 400);
  assert.equal(wrong.body.message, 'Current password is incorrect.');
  const row = await h.dbGet('SELECT failed_attempts FROM users WHERE id=?', [r.userId]);
  assert.equal(row.failed_attempts, 1);

  for (const body of [{}, { currentPassword: PASSWORD, newPassword: 'short' }, { currentPassword: PASSWORD, newPassword: PASSWORD }]) {
    assert.equal((await h.api('POST', '/api/rescuers/me/password', body, r.auth)).status, 400, JSON.stringify(body));
  }

  const before = await h.dbGet('SELECT password_hash, password_bcrypt FROM users WHERE id=?', [r.userId]);
  const ok = await h.api('POST', '/api/rescuers/me/password',
    { currentPassword: PASSWORD, newPassword: 'Changed#456' }, r.auth);
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body, { success: true, message: 'Password changed.' });
  const afterRow = await h.dbGet('SELECT password_hash, password_bcrypt, failed_attempts FROM users WHERE id=?', [r.userId]);
  assert.notEqual(afterRow.password_hash, before.password_hash);
  assert.notEqual(afterRow.password_bcrypt, before.password_bcrypt);
  assert.equal(afterRow.failed_attempts, 0);

  assert.equal((await login(PASSWORD)).status, 400);
  assert.equal((await login('Changed#456')).status, 200);
});
