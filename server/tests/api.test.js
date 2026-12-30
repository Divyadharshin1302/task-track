import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = randomBytes(32).toString('hex');
const { createApp } = await import('../src/app.js');

let mongo, api, alice, bob;
const password = randomBytes(8).toString('hex');

const register = async (name) => {
  const res = await api
    .post('/api/auth/register')
    .send({ name, email: `${name}@example.com`, password });
  assert.equal(res.status, 201);
  return { Authorization: `Bearer ${res.body.token}` };
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await mongoose.connection.asPromise();
  api = request(createApp());
  await mongoose.model('User').init(); // wait for the unique email index
  alice = await register('alice');
  bob = await register('bob');
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('registration validates input and rejects duplicates', async () => {
  const bad = await api.post('/api/auth/register').send({ email: 'nope', password: '1' });
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.body.errors.map((e) => e.field).sort(), ['email', 'name', 'password']);

  const dup = await api
    .post('/api/auth/register')
    .send({ name: 'A', email: 'ALICE@example.com', password });
  assert.equal(dup.status, 409);
});

test('login works and hides which part was wrong', async () => {
  const ok = await api.post('/api/auth/login').send({ email: 'alice@example.com', password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  assert.equal(ok.body.user.passwordHash, undefined);

  const wrong = await api
    .post('/api/auth/login')
    .send({ email: 'alice@example.com', password: `${password}x` });
  assert.equal(wrong.status, 401);
});

test('task routes require a valid token', async () => {
  assert.equal((await api.get('/api/tasks')).status, 401);
  const res = await api.get('/api/tasks').set('Authorization', 'Bearer junk');
  assert.equal(res.status, 401);
});

test('users can only access their own tasks', async () => {
  const created = await api
    .post('/api/tasks')
    .set(alice)
    .send({ title: 'Private', dueDate: '2027-01-10' });
  assert.equal(created.status, 201);
  const url = `/api/tasks/${created.body.task._id}`;

  assert.equal((await api.get(url).set(bob)).status, 404);
  assert.equal((await api.patch(url).set(bob).send({ title: 'x' })).status, 404);
  assert.equal((await api.delete(url).set(bob)).status, 404);
  assert.equal((await api.get('/api/tasks').set(bob)).body.total, 0);
  assert.equal((await api.get('/api/tasks/stats').set(bob)).body.total, 0);

  const updated = await api.patch(url).set(alice).send({ status: 'done' });
  assert.equal(updated.body.task.status, 'done');
  assert.equal(updated.body.task.title, 'Private');
  assert.equal((await api.delete(url).set(alice)).status, 204);
  assert.equal((await api.get(url).set(alice)).status, 404);
});

test('invalid task input gives a 400', async () => {
  const res = await api
    .post('/api/tasks')
    .set(alice)
    .send({ title: ' ', dueDate: '2027-02-30', priority: 'urgent' });
  assert.equal(res.status, 400);
  assert.equal(res.body.errors.length, 3);

  const json = await api
    .post('/api/tasks')
    .set(alice)
    .set('Content-Type', 'application/json')
    .send('{bad');
  assert.equal(json.status, 400);
});

test('search, filter, sort, paginate and count', async () => {
  const carol = await register('carol');
  const add = (title, dueDate, status, priority) =>
    api.post('/api/tasks').set(carol).send({ title, dueDate, status, priority });
  await add('Alpha report', '2027-03-03', 'todo', 'high');
  await add('Beta report', '2027-03-01', 'done', 'low');
  await add('Gamma (draft)', '2027-03-02', 'todo', 'low');

  const titles = async (query) => {
    const res = await api.get('/api/tasks').query(query).set(carol);
    assert.equal(res.status, 200);
    return res.body.tasks.map((t) => t.title);
  };

  assert.deepEqual(await titles({}), ['Beta report', 'Gamma (draft)', 'Alpha report']);
  assert.deepEqual(await titles({ sort: 'desc', limit: 1 }), ['Alpha report']);
  assert.deepEqual(await titles({ limit: 2, page: 2 }), ['Alpha report']);
  assert.deepEqual(await titles({ search: 'REPORT', status: 'todo' }), ['Alpha report']);
  assert.deepEqual(await titles({ priority: 'low', status: 'todo' }), ['Gamma (draft)']);
  assert.deepEqual(await titles({ search: '(' }), ['Gamma (draft)']);

  const stats = await api.get('/api/tasks/stats').set(carol);
  assert.deepEqual(stats.body, { byStatus: { todo: 2, 'in-progress': 0, done: 1 }, total: 3 });
});
