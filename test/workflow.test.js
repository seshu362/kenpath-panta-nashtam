// Runs the real server with an empty in-memory database
import test, { before, after } from 'node:test';
import assert from 'node:assert';

process.env.DATABASE_URL = '';
process.env.DATA_FOLDER = 'memory://';
process.env.DEMO_PASSWORD = 'test-password';
process.env.GEMINI_API_KEY = '';

let server;
let url;
let vaa;
let mao;

async function call(cookie, method, path, body) {
  const res = await fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json', cookie: cookie || '' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json(), cookie: res.headers.get('set-cookie') };
}

async function login(username) {
  const res = await call('', 'POST', '/api/login', { username, password: 'test-password' });
  assert.equal(res.status, 200);
  return res.cookie.split(';')[0];
}

async function findId(name) {
  const res = await call(mao, 'GET', '/api/applications');
  return res.data.applications.find((app) => app.farmer_en === name).id;
}

before(async () => {
  const { createTables } = await import('../server/db.js');
  const { addSampleData } = await import('../server/seed.js');
  const { default: app } = await import('../server/app.js');
  await createTables();
  await addSampleData();
  await new Promise((done) => (server = app.listen(0, done)));
  url = 'http://localhost:' + server.address().port;
  vaa = await login('vaa');
  mao = await login('mao');
});

after(async () => {
  server.close();
  const { closeDb } = await import('../server/db.js');
  await closeDb();
});

test('login is needed and wrong password fails', async () => {
  assert.equal((await call('', 'GET', '/api/applications')).status, 401);
  assert.equal((await call('', 'POST', '/api/login', { username: 'vaa', password: 'no' })).status, 401);
});

test('village assistant sees only own village', async () => {
  const list = (await call(vaa, 'GET', '/api/applications')).data.applications;
  assert.ok(list.every((app) => app.village_en === 'Ramapuram'));
  const otherId = await findId('Guntur Srinivas');
  assert.equal((await call(vaa, 'GET', '/api/applications/' + otherId)).status, 404);
});

test('late application is first in the list', async () => {
  const list = (await call(mao, 'GET', '/api/applications')).data.applications;
  assert.equal(list[0].priority.reason, 'late');
});

test('full flow: papers, visit, approve, history', async () => {
  const path = '/api/applications/' + (await findId('Yerra Venkatesh'));
  const papers = { has_land: true, has_bank: true, has_aadhaar: true };

  assert.equal((await call(vaa, 'POST', path + '/documents', { ...papers, has_bank: false })).status, 400);
  assert.equal((await call(vaa, 'POST', path + '/documents', papers)).status, 200);
  assert.equal((await call(vaa, 'POST', path + '/documents', papers)).status, 409);

  const visit = { damage_percent: 50, damaged_area: 3, notes: 'x', report: 'ok' };
  assert.equal((await call(vaa, 'POST', path + '/visit', { ...visit, damaged_area: 10 })).status, 400);
  assert.equal((await call(vaa, 'POST', path + '/visit', visit)).status, 200);

  const decision = { decision: 'approved', letter: 'letter' };
  assert.equal((await call(vaa, 'POST', path + '/decision', decision)).status, 403);
  assert.equal((await call(mao, 'POST', path + '/decision', decision)).status, 200);

  const { data } = await call(mao, 'GET', path);
  assert.equal(data.application.result, 'approved');
  assert.equal(data.application.amount, 30000);
  assert.deepEqual(data.history.map((row) => row.action), ['created', 'documents_ok', 'visit_done', 'approved']);
});

test('name mismatch needs a note', async () => {
  const path = '/api/applications/' + (await findId('Konda Lakshmi')) + '/documents';
  const papers = { has_land: true, has_bank: true, has_aadhaar: true };
  assert.equal((await call(vaa, 'POST', path, papers)).data.error, 'note_needed');
  assert.equal((await call(vaa, 'POST', path, { ...papers, note: 'same person' })).status, 200);
});

test('approving below 33 percent needs a reason', async () => {
  const path = '/api/applications/' + (await findId('Pasupuleti Anitha')) + '/decision';
  const res = await call(mao, 'POST', path, { decision: 'approved', letter: 'letter' });
  assert.equal(res.data.error, 'reason_needed');
});

test('return to farmer and come back', async () => {
  const path = '/api/applications/' + (await findId('Guntur Srinivas'));
  assert.equal((await call(mao, 'POST', path + '/return', { to: 'farmer', letter: 'x' })).data.error, 'reason_needed');
  assert.equal((await call(mao, 'POST', path + '/return', { to: 'farmer', reason: 'r', letter: 'x' })).status, 200);
  assert.equal((await call(mao, 'POST', path + '/resubmit', {})).status, 200);
  assert.equal((await call(mao, 'GET', path)).data.application.step, 'documents');
});

test('without AI key the letter still works and AI never changes the step', async () => {
  const path = '/api/applications/' + (await findId('Pasupuleti Anitha'));
  const letter = await call(mao, 'POST', path + '/ai', { task: 'letter', decision: 'rejected', reason: 'r' });
  assert.equal(letter.data.from_ai, false);
  assert.equal((await call(mao, 'POST', path + '/ai', { task: 'summary' })).data.error, 'ai_off');
  assert.equal((await call(mao, 'GET', path)).data.application.step, 'decision');
});
