import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Job } from '../src/models/Job.js';
import { Application } from '../src/models/Application.js';
import { Resume } from '../src/models/Resume.js';

let mongoServer;
let app;
let studentToken;
let recruiterToken;
let otherRecruiterToken;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([User.init(), Job.init(), Application.init(), Resume.init()]);
  app = createApp();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Job.deleteMany({}),
    Application.deleteMany({}),
    Resume.deleteMany({}),
  ]);

  const stu = await request(app).post('/api/auth/register').send({
    fullName: 'Student One',
    email: 'student1@lamb.dev',
    password: 'Password@123',
    role: 'student',
  });
  studentToken = stu.body.token;

  const rec1 = await request(app).post('/api/auth/register').send({
    fullName: 'Recruiter One',
    email: 'rec1@lamb.dev',
    password: 'Password@123',
    role: 'recruiter',
    company: 'TechNova',
  });
  recruiterToken = rec1.body.token;

  const rec2 = await request(app).post('/api/auth/register').send({
    fullName: 'Recruiter Two',
    email: 'rec2@lamb.dev',
    password: 'Password@123',
    role: 'recruiter',
    company: 'OtherCorp',
  });
  otherRecruiterToken = rec2.body.token;
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test('Recruiter can create, update, filter, and delete own jobs; students cannot post jobs', async () => {
  const denied = await request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({
      title: 'React Intern',
      company: 'Test',
      location: 'Kochi',
      jobType: 'Internship',
      description: 'Desc',
    });
  assert.equal(denied.status, 403);

  const created = await request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${recruiterToken}`)
    .send({
      title: 'Frontend Developer Intern',
      company: 'TechNova',
      location: 'Kochi',
      jobType: 'Internship',
      salary: '₹25,000/month',
      description: 'Build React UI components.',
      skills: ['React', 'Bootstrap'],
    });
  assert.equal(created.status, 201);
  const jobId = created.body.job._id;

  // Search & filter
  const searchRes = await request(app).get('/api/jobs?search=Frontend&location=Kochi');
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.jobs.length, 1);

  // Other recruiter cannot update or delete
  const forbiddenUpdate = await request(app)
    .put(`/api/jobs/${jobId}`)
    .set('Authorization', `Bearer ${otherRecruiterToken}`)
    .send({ title: 'Hijacked' });
  assert.equal(forbiddenUpdate.status, 403);

  // Owner updates job
  const updated = await request(app)
    .put(`/api/jobs/${jobId}`)
    .set('Authorization', `Bearer ${recruiterToken}`)
    .send({ salary: '₹30,000/month' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.job.salary, '₹30,000/month');

  // Owner deletes job
  const deleted = await request(app)
    .delete(`/api/jobs/${jobId}`)
    .set('Authorization', `Bearer ${recruiterToken}`);
  assert.equal(deleted.status, 200);
});

test('Student can apply with resume, prevent duplicate apply, and recruiter can manage status', async () => {
  const jobRes = await request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${recruiterToken}`)
    .send({
      title: 'Backend Developer',
      company: 'TechNova',
      location: 'Remote',
      jobType: 'Full Time',
      description: 'Node and MongoDB APIs',
    });
  const jobId = jobRes.body.job._id;

  const resumeRes = await request(app)
    .post('/api/resumes')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ title: 'Backend Resume', skills: ['Node.js', 'MongoDB'] });
  const resumeId = resumeRes.body.resume._id;

  // Recruiter cannot apply to jobs
  const recApply = await request(app)
    .post(`/api/jobs/${jobId}/apply`)
    .set('Authorization', `Bearer ${recruiterToken}`)
    .send({ coverNote: 'Test' });
  assert.equal(recApply.status, 403);

  // Student applies
  const applyRes = await request(app)
    .post(`/api/jobs/${jobId}/apply`)
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ resumeId, coverNote: 'I built MERN projects.' });
  assert.equal(applyRes.status, 201);
  const appId = applyRes.body.application._id;

  // Duplicate apply rejected
  const dupRes = await request(app)
    .post(`/api/jobs/${jobId}/apply`)
    .set('Authorization', `Bearer ${studentToken}`)
    .send({ coverNote: 'Again' });
  assert.equal(dupRes.status, 409);

  // Student sees application in /api/applications/me
  const myApps = await request(app)
    .get('/api/applications/me')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(myApps.status, 200);
  assert.equal(myApps.body.applications.length, 1);

  // Recruiter owner views applicants and shortlists candidate
  const jobApps = await request(app)
    .get(`/api/jobs/${jobId}/applications`)
    .set('Authorization', `Bearer ${recruiterToken}`);
  assert.equal(jobApps.status, 200);
  assert.equal(jobApps.body.applications.length, 1);

  const statusRes = await request(app)
    .patch(`/api/applications/${appId}/status`)
    .set('Authorization', `Bearer ${recruiterToken}`)
    .send({ status: 'shortlisted' });
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.application.status, 'shortlisted');
});
