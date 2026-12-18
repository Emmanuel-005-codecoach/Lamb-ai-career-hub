import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Post } from '../src/models/Post.js';

let mongoServer;
let app;
let userOneToken;
let userTwoToken;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Post.deleteMany({})]);

  const u1 = await request(app).post('/api/auth/register').send({
    fullName: 'Alice Student',
    email: 'alice@lamb.dev',
    password: 'Password@123',
  });
  userOneToken = u1.body.token;

  const u2 = await request(app).post('/api/auth/register').send({
    fullName: 'Bob Recruiter',
    email: 'bob@lamb.dev',
    password: 'Password@123',
    role: 'recruiter',
  });
  userTwoToken = u2.body.token;
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test('Community feed supports post creation, like toggle, comments, and owner-only deletion', async () => {
  const emptyPost = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${userOneToken}`)
    .send({ content: '   ' });
  assert.equal(emptyPost.status, 400);

  const created = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${userOneToken}`)
    .send({
      content: 'Sharing my React interview prep notes!',
      category: 'career-tip',
      tags: ['react', 'interview'],
    });
  assert.equal(created.status, 201);
  const postId = created.body.post._id;

  // Like & unlike
  const liked = await request(app)
    .post(`/api/posts/${postId}/like`)
    .set('Authorization', `Bearer ${userTwoToken}`);
  assert.equal(liked.status, 200);
  assert.equal(liked.body.post.likesCount, 1);
  assert.equal(liked.body.post.likedByMe, true);

  const unliked = await request(app)
    .post(`/api/posts/${postId}/like`)
    .set('Authorization', `Bearer ${userTwoToken}`);
  assert.equal(unliked.body.post.likesCount, 0);
  assert.equal(unliked.body.post.likedByMe, false);

  // Add comment
  const commented = await request(app)
    .post(`/api/posts/${postId}/comments`)
    .set('Authorization', `Bearer ${userTwoToken}`)
    .send({ text: 'Very helpful, thanks!' });
  assert.equal(commented.status, 201);
  assert.equal(commented.body.post.commentsCount, 1);

  // Other user cannot delete post
  const forbiddenDelete = await request(app)
    .delete(`/api/posts/${postId}`)
    .set('Authorization', `Bearer ${userTwoToken}`);
  assert.equal(forbiddenDelete.status, 403);

  // Author can delete post
  const deleted = await request(app)
    .delete(`/api/posts/${postId}`)
    .set('Authorization', `Bearer ${userOneToken}`);
  assert.equal(deleted.status, 200);
});
