import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { User } from '../src/models/User.js';
import { Job } from '../src/models/Job.js';
import { Application } from '../src/models/Application.js';
import { Post } from '../src/models/Post.js';
import { Resume } from '../src/models/Resume.js';
import { InterviewSession } from '../src/models/InterviewSession.js';
import { ContactMessage } from '../src/models/ContactMessage.js';

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([
    User.init(),
    Job.init(),
    Application.init(),
    Post.init(),
    Resume.init(),
    InterviewSession.init(),
    ContactMessage.init(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Job.deleteMany({}),
    Application.deleteMany({}),
    Post.deleteMany({}),
    Resume.deleteMany({}),
    InterviewSession.deleteMany({}),
    ContactMessage.deleteMany({}),
  ]);
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test('Mongoose schemas maintain relationships and enforce unique job application per student', async () => {
  const recruiter = await User.create({
    fullName: 'Hiring Lead',
    email: 'lead@tech.com',
    password: 'Password@123',
    role: 'recruiter',
    company: 'TechNova',
  });

  const student = await User.create({
    fullName: 'Student Dev',
    email: 'dev@student.edu',
    password: 'Password@123',
    role: 'student',
  });

  const job = await Job.create({
    title: 'MERN Stack Intern',
    company: 'TechNova',
    location: 'Remote',
    jobType: 'Internship',
    description: 'Build full-stack features with React and Express.',
    postedBy: recruiter._id,
  });

  const resume = await Resume.create({
    user: student._id,
    title: 'Software Intern Resume',
    personalInfo: { fullName: student.fullName, email: student.email },
    skills: ['React', 'Node.js', 'MongoDB'],
  });

  const appDoc = await Application.create({
    job: job._id,
    applicant: student._id,
    resume: resume._id,
    coverNote: 'Excited to contribute!',
  });
  assert.equal(appDoc.status, 'applied');

  // Duplicate application for same job + student should fail due to unique compound index
  await assert.rejects(
    () =>
      Application.create({
        job: job._id,
        applicant: student._id,
      }),
    (err) => err.code === 11000
  );

  const post = await Post.create({
    author: student._id,
    content: 'Just finished building my first MERN API!',
    likes: [recruiter._id],
    comments: [{ author: recruiter._id, text: 'Great work!' }],
  });
  assert.equal(post.likes.length, 1);
  assert.equal(post.comments.length, 1);

  const session = await InterviewSession.create({
    user: student._id,
    targetRole: 'Frontend Developer',
    questions: [{ question: 'Explain React reconciliation.', topic: 'React', difficulty: 'Medium' }],
  });
  assert.equal(session.questions.length, 1);

  const contact = await ContactMessage.create({
    name: 'Visitor',
    email: 'visitor@example.com',
    subject: 'Partnership',
    message: 'Hello LAMB team!',
  });
  assert.ok(contact._id);
});
