import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Resume } from '../src/models/Resume.js';
import { InterviewSession } from '../src/models/InterviewSession.js';

let mongoServer;
let app;
let token;
const originalFetch = globalThis.fetch;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

beforeEach(async () => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  process.env.AI_PROVIDER = 'gemini';
  globalThis.fetch = originalFetch;

  await Promise.all([
    User.deleteMany({}),
    Resume.deleteMany({}),
    InterviewSession.deleteMany({}),
  ]);

  const reg = await request(app).post('/api/auth/register').send({
    fullName: 'AI Tester',
    email: 'aitester@lamb.dev',
    password: 'Password@123',
    skills: ['React', 'JavaScript'],
  });
  token = reg.body.token;
});

after(async () => {
  globalThis.fetch = originalFetch;
  await mongoose.disconnect();
  await mongoServer.stop();
});

test('AI endpoints report unconfigured status honestly and return 503 without API keys', async () => {
  const statusRes = await request(app).get('/api/ai/status');
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.configured, false);

  const recRes = await request(app)
    .post('/api/ai/recommendations')
    .set('Authorization', `Bearer ${token}`)
    .send({ careerGoal: 'Frontend Engineer' });
  assert.equal(recRes.status, 503);
  assert.equal(recRes.body.code, 'AI_NOT_CONFIGURED');
});

test('AI endpoints call Gemini API securely, parse structured JSON, and persist feedback & interview sessions', async () => {
  process.env.AI_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'test-gemini-key';

  let calledUrl = '';
  globalThis.fetch = async (url, options) => {
    calledUrl = String(url);
    const body = JSON.parse(options.body);
    const systemText = body.systemInstruction.parts[0].text;

    let payload;
    if (systemText.includes('ATS and technical recruiter')) {
      payload = {
        summary: 'Strong React foundation; add quantified metrics.',
        atsScoreEstimate: 78,
        strengths: ['React & JS skills'],
        improvements: ['Add measurable outcomes'],
        keywordSuggestions: ['TypeScript', 'Testing'],
      };
    } else if (systemText.includes('technical interviewer')) {
      payload = {
        questions: [
          {
            question: 'How does React reconciliation work?',
            topic: 'React',
            difficulty: 'Medium',
            sampleAnswerTips: 'Mention Virtual DOM diffing and keys.',
          },
        ],
      };
    } else if (systemText.includes('evaluating a candidate answer')) {
      payload = {
        score: 8,
        feedback: 'Clear explanation of Virtual DOM and list keys.',
      };
    } else {
      payload = {
        recommendedRoles: [{ title: 'Frontend Developer', fitReason: 'React fit', salaryRange: '₹6-10 LPA' }],
        roadmapSteps: [{ step: 'Build full-stack apps', timeline: '4 weeks', details: 'Integrate APIs' }],
        projectIdeas: ['Career Tracker'],
        learningResources: ['React Docs'],
      };
    }

    return new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  // Status check
  const statusRes = await request(app).get('/api/ai/status');
  assert.equal(statusRes.body.configured, true);
  assert.equal(statusRes.body.provider, 'gemini');

  // Recommendations
  const recRes = await request(app)
    .post('/api/ai/recommendations')
    .set('Authorization', `Bearer ${token}`)
    .send({ careerGoal: 'Frontend Engineer' });
  assert.equal(recRes.status, 200);
  assert.ok(calledUrl.includes('generativelanguage.googleapis.com'));
  assert.equal(recRes.body.recommendations.recommendedRoles[0].title, 'Frontend Developer');

  // Resume feedback saved to MongoDB
  const resumeRes = await request(app)
    .post('/api/resumes')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'My Resume', skills: ['React'] });
  const resumeId = resumeRes.body.resume._id;

  const feedbackRes = await request(app)
    .post('/api/ai/resume-feedback')
    .set('Authorization', `Bearer ${token}`)
    .send({ resumeId, targetRole: 'Frontend Developer' });
  assert.equal(feedbackRes.status, 200);
  assert.equal(feedbackRes.body.feedback.atsScoreEstimate, 78);
  assert.equal(
    feedbackRes.body.resume.aiFeedback.summary,
    'Strong React foundation; add quantified metrics.'
  );

  // Interview questions created in MongoDB & answer evaluated
  const genRes = await request(app)
    .post('/api/ai/interview-questions')
    .set('Authorization', `Bearer ${token}`)
    .send({ targetRole: 'Frontend Developer', count: 1 });
  assert.equal(genRes.status, 201);
  const sessionId = genRes.body.session._id;
  const questionId = genRes.body.session.questions[0]._id;

  const evalRes = await request(app)
    .post(`/api/ai/interview-sessions/${sessionId}/evaluate`)
    .set('Authorization', `Bearer ${token}`)
    .send({ questionId, userAnswer: 'React diffs virtual DOM trees using element types and keys.' });
  assert.equal(evalRes.status, 200);
  assert.equal(evalRes.body.evaluatedQuestion.score, 8);

  const listSessions = await request(app)
    .get('/api/ai/interview-sessions')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(listSessions.status, 200);
  assert.equal(listSessions.body.sessions.length, 1);

  const delSession = await request(app)
    .delete(`/api/ai/interview-sessions/${sessionId}`)
    .set('Authorization', `Bearer ${token}`);
  assert.equal(delSession.status, 200);
});

test('AI skill-suggestions works with OpenAI provider configuration', async () => {
  process.env.AI_PROVIDER = 'openai';
  process.env.OPENAI_API_KEY = 'test-openai-key';

  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), 'https://api.openai.com/v1/chat/completions');
    assert.ok(options.headers.Authorization.includes('Bearer test-openai-key'));
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                targetRole: 'Full Stack Developer',
                currentStrengths: ['React', 'JavaScript'],
                missingSkills: [{ skill: 'TypeScript', priority: 'High', reason: 'Type safety' }],
                actionPlan: [{ week: 'Week 1', focus: 'TS Basics', deliverable: 'Typed React app' }],
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const statusRes = await request(app).get('/api/ai/status');
  assert.equal(statusRes.body.configured, true);
  assert.equal(statusRes.body.provider, 'openai');

  const skillRes = await request(app)
    .post('/api/ai/skill-suggestions')
    .set('Authorization', `Bearer ${token}`)
    .send({ targetRole: 'Full Stack Developer' });
  assert.equal(skillRes.status, 200);
  assert.equal(skillRes.body.analysis.missingSkills[0].skill, 'TypeScript');
});
