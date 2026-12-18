import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Resume } from '../src/models/Resume.js';
import { ContactMessage } from '../src/models/ContactMessage.js';
import { Job } from '../src/models/Job.js';
import { Post } from '../src/models/Post.js';
import { seedDatabase } from '../src/seed/seedData.js';

let mongoServer;
let app;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Resume.deleteMany({}),
    ContactMessage.deleteMany({}),
    Job.deleteMany({}),
    Post.deleteMany({}),
  ]);
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test('Resume CRUD enforces ownership and persists updates in MongoDB', async () => {
  const u1 = await request(app).post('/api/auth/register').send({
    fullName: 'Resume Owner',
    email: 'owner@lamb.dev',
    password: 'Password@123',
  });
  const u2 = await request(app).post('/api/auth/register').send({
    fullName: 'Other User',
    email: 'other@lamb.dev',
    password: 'Password@123',
  });

  const createRes = await request(app)
    .post('/api/resumes')
    .set('Authorization', `Bearer ${u1.body.token}`)
    .send({
      title: 'Frontend Resume',
      personalInfo: { fullName: 'Resume Owner', email: 'owner@lamb.dev' },
      skills: ['React', 'Bootstrap'],
    });
  assert.equal(createRes.status, 201);
  const resumeId = createRes.body.resume._id;

  const listRes = await request(app)
    .get('/api/resumes')
    .set('Authorization', `Bearer ${u1.body.token}`);
  assert.equal(listRes.body.resumes.length, 1);

  const denied = await request(app)
    .get(`/api/resumes/${resumeId}`)
    .set('Authorization', `Bearer ${u2.body.token}`);
  assert.equal(denied.status, 403);

  const updateRes = await request(app)
    .put(`/api/resumes/${resumeId}`)
    .set('Authorization', `Bearer ${u1.body.token}`)
    .send({ skills: ['React', 'Bootstrap', 'TypeScript'] });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.resume.skills.length, 3);

  const delRes = await request(app)
    .delete(`/api/resumes/${resumeId}`)
    .set('Authorization', `Bearer ${u1.body.token}`);
  assert.equal(delRes.status, 200);
});

test('POST /api/contact validates and persists contact messages', async () => {
  const bad = await request(app).post('/api/contact').send({ name: 'Test' });
  assert.equal(bad.status, 400);

  const ok = await request(app).post('/api/contact').send({
    name: 'Sam',
    email: 'sam@example.com',
    subject: 'Feedback',
    message: 'Great career portal!',
  });
  assert.equal(ok.status, 201);
  assert.equal(await ContactMessage.countDocuments(), 1);
});

test('Seed script is idempotent and /api/dashboard returns role-specific metrics', async () => {
  const firstSeed = await seedDatabase();
  assert.equal(firstSeed.skipped, false);
  assert.equal(firstSeed.jobsCreated, 5);

  const secondSeed = await seedDatabase();
  assert.equal(secondSeed.skipped, true);

  const studentLogin = await request(app).post('/api/auth/login').send({
    email: 'student@lamb.dev',
    password: 'Password@123',
  });
  const dashStudent = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${studentLogin.body.token}`);
  assert.equal(dashStudent.status, 200);
  assert.equal(dashStudent.body.role, 'student');
  assert.equal(dashStudent.body.stats.resumesCount, 1);
  assert.ok(dashStudent.body.recommendedJobs.length > 0);

  const recruiterLogin = await request(app).post('/api/auth/login').send({
    email: 'recruiter@lamb.dev',
    password: 'Password@123',
  });
  const dashRecruiter = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${recruiterLogin.body.token}`);
  assert.equal(dashRecruiter.status, 200);
  assert.equal(dashRecruiter.body.role, 'recruiter');
  assert.equal(dashRecruiter.body.stats.postedJobsCount, 3);
});
