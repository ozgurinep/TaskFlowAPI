const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('crypto');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const { setTimeout: delay } = require('timers/promises');

process.env.DATA_FILE = path.join(os.tmpdir(), `taskflow-test-${randomUUID()}.json`);

const request = require('supertest');
const app = require('../src/app');

beforeEach(() => fs.writeFile(process.env.DATA_FILE, '[]'));
after(() => fs.rm(process.env.DATA_FILE, { force: true }));

test('GET /health 200 ok döner ve X-Request-Id başlığı ekler', async () => {
  const res = await request(app).get('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.status, 'ok');
  assert.ok(res.headers['x-request-id']);
});

test('geçerli görev oluşturur ve varsayılanları atar', async () => {
  const res = await request(app).post('/api/tasks').send({ title: '  Test  ', assignee: '   ' });
  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.title, 'Test');
  assert.equal(res.body.data.description, '');
  assert.equal(res.body.data.status, 'pending');
  assert.equal(res.body.data.priority, 'medium');
  assert.equal(res.body.data.assignee, null);
  assert.equal(res.body.data.project, null);
  assert.ok(res.body.data.id);
  assert.ok(res.body.data.createdAt);
  assert.equal(res.body.data.updatedAt, res.body.data.createdAt);
});

test('boş title ile 400 döner', async () => {
  const res = await request(app).post('/api/tasks').send({ title: '   ' });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
});

test('JSON dizisi veya düz nesne olmayan body ile 400 döner', async () => {
  const arrayRes = await request(app)
    .post('/api/tasks')
    .set('Content-Type', 'application/json')
    .send('[]');
  assert.equal(arrayRes.status, 400);
  assert.equal(arrayRes.body.error.code, 'VALIDATION_ERROR');
});

test('bilinmeyen alanı reddeder', async () => {
  const res = await request(app).post('/api/tasks').send({ title: 'x', id: 'hack' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'UNKNOWN_FIELDS');
});

test('olmayan ID için 404 döner', async () => {
  const res = await request(app).get('/api/tasks/yok');
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'TASK_NOT_FOUND');
});

test('PATCH updatedAt yeniler, id, createdAt ve değişmeyen alanlar korunur', async () => {
  const created = (await request(app).post('/api/tasks').send({ title: 'A' })).body.data;
  await delay(5);
  const res = await request(app).patch(`/api/tasks/${created.id}`).send({ status: 'completed' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'completed');
  assert.equal(res.body.data.priority, 'medium');
  assert.equal(res.body.data.id, created.id);
  assert.equal(res.body.data.createdAt, created.createdAt);
  assert.notEqual(res.body.data.updatedAt, created.updatedAt);
});

test('PATCH ile priority güncellenebilir ve status completed olduğunda priority korunur', async () => {
  const mediumTask = (await request(app).post('/api/tasks').send({ title: 'Varsayılan öncelik' }))
    .body.data;
  assert.equal(mediumTask.priority, 'medium');

  const raised = await request(app)
    .patch(`/api/tasks/${mediumTask.id}`)
    .send({ priority: 'high' });
  assert.equal(raised.status, 200);
  assert.equal(raised.body.data.priority, 'high');
  assert.equal(raised.body.data.status, 'pending');

  const lowTask = (
    await request(app).post('/api/tasks').send({ title: 'Düşük öncelik', priority: 'low' })
  ).body.data;
  const completedLow = await request(app)
    .patch(`/api/tasks/${lowTask.id}`)
    .send({ status: 'completed' });
  assert.equal(completedLow.status, 200);
  assert.equal(completedLow.body.data.status, 'completed');
  assert.equal(completedLow.body.data.priority, 'low');
});

test('boş PATCH 400, bilinmeyen alan 400, olmayan ID PATCH 404 döner', async () => {
  const created = (await request(app).post('/api/tasks').send({ title: 'A' })).body.data;

  const emptyRes = await request(app).patch(`/api/tasks/${created.id}`).send({});
  assert.equal(emptyRes.status, 400);
  assert.equal(emptyRes.body.error.code, 'VALIDATION_ERROR');

  const unknownRes = await request(app).patch(`/api/tasks/${created.id}`).send({ id: 'x' });
  assert.equal(unknownRes.status, 400);
  assert.equal(unknownRes.body.error.code, 'UNKNOWN_FIELDS');

  const missingRes = await request(app).patch('/api/tasks/olmayan-id').send({ status: 'completed' });
  assert.equal(missingRes.status, 404);
  assert.equal(missingRes.body.error.code, 'TASK_NOT_FOUND');
});

test('DELETE sonrası GET 404 döner, olmayan ID DELETE 404 döner', async () => {
  const created = (await request(app).post('/api/tasks').send({ title: 'A' })).body.data;
  assert.equal((await request(app).delete(`/api/tasks/${created.id}`)).status, 200);
  assert.equal((await request(app).get(`/api/tasks/${created.id}`)).status, 404);
  assert.equal((await request(app).delete(`/api/tasks/${created.id}`)).status, 404);
});

test('bozuk JSON 400 INVALID_JSON döner', async () => {
  const res = await request(app)
    .post('/api/tasks')
    .set('Content-Type', 'application/json')
    .send('{"title": ');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'INVALID_JSON');
});

test('100kb üzerindeki body 413 PAYLOAD_TOO_LARGE döner', async () => {
  const huge = 'a'.repeat(110 * 1024);
  const res = await request(app)
    .post('/api/tasks')
    .set('Content-Type', 'application/json')
    .send(JSON.stringify({ title: 'x', description: huge }));
  assert.equal(res.status, 413);
  assert.equal(res.body.error.code, 'PAYLOAD_TOO_LARGE');
});

test('bilinmeyen route 404 ROUTE_NOT_FOUND döner', async () => {
  const res = await request(app).get('/api/yok');
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'ROUTE_NOT_FOUND');
});

test('geçersiz query parametrelerini reddeder', async () => {
  assert.equal(
    (await request(app).get('/api/tasks?status[]=pending&status[]=completed')).status,
    400
  );
  assert.equal((await request(app).get('/api/tasks?assignee=')).status, 400);
  assert.equal((await request(app).get('/api/tasks?search=')).status, 400);
  assert.equal((await request(app).get('/api/tasks?limit=101')).status, 400);
  assert.equal((await request(app).get('/api/tasks?page=0')).status, 400);
  assert.equal((await request(app).get(`/api/tasks?page=${'9'.repeat(350)}`)).status, 400);
  assert.equal((await request(app).get('/api/tasks?sort=status')).status, 400);
  assert.equal((await request(app).get('/api/tasks?foo=bar')).body.error.code, 'UNKNOWN_FIELDS');
});

test('filtre, arama, sıralama ve sayfalama birlikte çalışır', async () => {
  await request(app).post('/api/tasks').send({
    title: 'Alpha API',
    description: 'Backend endpoint',
    priority: 'high',
    assignee: 'Musa'
  });
  await request(app).post('/api/tasks').send({
    title: 'Beta UI',
    description: 'Frontend form',
    priority: 'low',
    assignee: 'Ayse'
  });
  await request(app).post('/api/tasks').send({
    title: 'Gamma API',
    description: 'Backend logger',
    priority: 'high',
    assignee: 'Musa'
  });

  const res = await request(app).get(
    '/api/tasks?priority=high&assignee=musa&search=backend&sort=-title&page=1&limit=1'
  );
  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 1);
  assert.equal(res.body.data[0].title, 'Gamma API');
  assert.equal(res.body.meta.total, 2);
  assert.equal(res.body.meta.totalPages, 2);
});

test('GET /api/reports/summary toplam ve durum dağılımını döner', async () => {
  await request(app).post('/api/tasks').send({ title: 'T1', status: 'pending' });
  await request(app).post('/api/tasks').send({ title: 'T2', status: 'completed' });
  await request(app).post('/api/tasks').send({ title: 'T3', status: 'completed' });

  const res = await request(app).get('/api/reports/summary');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.deepEqual(res.body.data, {
    total: 3,
    byStatus: {
      pending: 1,
      'in-progress': 0,
      completed: 2
    }
  });
});

test('eşzamanlı yazmalar kayıp yaratmaz', async () => {
  await Promise.all(
    Array.from({ length: 20 }, (_, i) => request(app).post('/api/tasks').send({ title: `t${i}` }))
  );
  const res = await request(app).get('/api/tasks');
  assert.equal(res.body.meta.total, 20);
});
