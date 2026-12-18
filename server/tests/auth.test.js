import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { authorize, protect } from '../src/middleware/auth.js';

let mongoServer;
let app;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

beforeEach(async () => {
  await User.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test('POST /api/auth/register enforces strong password and hashes password in MongoDB', async () => {
  // Weak password rejected
  const weakRes = await request(app).post('/api/auth/register').send({
    fullName: 'Emmanuel George',
    email: 'emmanuel@example.com',
    password: 'weak',
  });
  assert.equal(weakRes.status, 400);

  // Valid registration succeeds
  const res = await request(app).post('/api/auth/register').send({
    fullName: 'Emmanuel George',
    email: 'emmanuel@example.com',
    password: 'Password@123',
    role: 'student',
    headline: 'Web Developer | B.Tech Student',
  });

  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'emmanuel@example.com');
  assert.equal(res.body.user.role, 'student');
  assert.equal(res.body.user.password, undefined);

  // Verify stored hash is not plaintext
  const dbUser = await User.findOne({ email: 'emmanuel@example.com' }).select('+password');
  assert.ok(dbUser.password.startsWith('$2'));
  assert.notEqual(dbUser.password, 'Password@123');
});

test('POST /api/auth/register rejects duplicate email with 409', async () => {
  await request(app).post('/api/auth/register').send({
    fullName: 'User One',
    email: 'dup@example.com',
    password: 'Password@123',
  });

  const dupRes = await request(app).post('/api/auth/register').send({
    fullName: 'User Two',
    email: 'dup@example.com',
    password: 'Password@123',
  });

  assert.equal(dupRes.status, 409);
});

test('POST /api/auth/login authenticates valid user and rejects wrong password', async () => {
  await request(app).post('/api/auth/register').send({
    fullName: 'Recruiter Jane',
    email: 'jane@company.com',
    password: 'Password@123',
    role: 'recruiter',
    company: 'TechCorp',
  });

  const badRes = await request(app).post('/api/auth/login').send({
    email: 'jane@company.com',
    password: 'WrongPassword@1',
  });
  assert.equal(badRes.status, 401);

  const okRes = await request(app).post('/api/auth/login').send({
    email: 'jane@company.com',
    password: 'Password@123',
  });
  assert.equal(okRes.status, 200);
  assert.ok(okRes.body.token);
  assert.equal(okRes.body.user.role, 'recruiter');
  assert.equal(okRes.body.user.company, 'TechCorp');
});

test('GET /api/auth/me and PUT /api/users/profile require valid JWT and prevent role escalation', async () => {
  const unauthRes = await request(app).get('/api/auth/me');
  assert.equal(unauthRes.status, 401);

  const regRes = await request(app).post('/api/auth/register').send({
    fullName: 'Student Sam',
    email: 'sam@example.com',
    password: 'Password@123',
    role: 'student',
  });
  const token = regRes.body.token;

  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.email, 'sam@example.com');

  // Attempt to update skills + education + maliciously escalate role
  const updateRes = await request(app)
    .put('/api/users/profile')
    .set('Authorization', `Bearer ${token}`)
    .send({
      headline: 'MERN Stack Learner',
      skills: ['HTML', 'CSS', 'React', 'Node.js'],
      education: [{ institution: 'CUSAT', degree: 'B.Tech', field: 'CSE', year: '2027' }],
      projects: [{ title: 'LAMB', description: 'AI Career Hub', technologies: ['React', 'MongoDB'] }],
      role: 'recruiter',
    });

  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.user.headline, 'MERN Stack Learner');
  assert.deepEqual(updateRes.body.user.skills, ['HTML', 'CSS', 'React', 'Node.js']);
  assert.equal(updateRes.body.user.role, 'student');
});

test('PUT /api/auth/password updates password securely', async () => {
  const regRes = await request(app).post('/api/auth/register').send({
    fullName: 'Alex',
    email: 'alex@example.com',
    password: 'Password@123',
  });
  const token = regRes.body.token;

  const changeRes = await request(app)
    .put('/api/auth/password')
    .set('Authorization', `Bearer ${token}`)
    .send({
      currentPassword: 'Password@123',
      newPassword: 'NewPassword@456',
    });
  assert.equal(changeRes.status, 200);

  const loginNew = await request(app).post('/api/auth/login').send({
    email: 'alex@example.com',
    password: 'NewPassword@456',
  });
  assert.equal(loginNew.status, 200);
});

test('authorize middleware enforces student vs recruiter roles', async () => {
  const testApp = express();
  testApp.get('/recruiter-only', protect, authorize('recruiter'), (_req, res) => {
    res.json({ ok: true });
  });

  const studentRes = await request(app).post('/api/auth/register').send({
    fullName: 'Student',
    email: 'stu@example.com',
    password: 'Password@123',
    role: 'student',
  });
  const recruiterRes = await request(app).post('/api/auth/register').send({
    fullName: 'Recruiter',
    email: 'rec@example.com',
    password: 'Password@123',
    role: 'recruiter',
  });

  const denied = await request(testApp)
    .get('/recruiter-only')
    .set('Authorization', `Bearer ${studentRes.body.token}`);
  assert.equal(denied.status, 403);

  const allowed = await request(testApp)
    .get('/recruiter-only')
    .set('Authorization', `Bearer ${recruiterRes.body.token}`);
  assert.equal(allowed.status, 200);
  assert.equal(allowed.body.ok, true);
});
