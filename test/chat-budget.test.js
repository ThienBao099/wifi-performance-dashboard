import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt, failureKind, CONTEXT_SIZE, RESPONSE_LIMIT } from '../public/chat-budget.js';

const tokenize = async text => new Uint8Array(text.length);
const user = content => ({ role: 'user', content });
const assistant = content => ({ role: 'assistant', content });

test('keeps short conversations and allows longer replies', async () => {
  const plan = await buildPrompt(tokenize, 'System', [user('Hello')]);
  assert.equal(plan.maxTokens, RESPONSE_LIMIT);
  assert.equal(plan.dropped, 0);
  assert.equal(plan.messages.length, 2);
});

test('drops older complete turns to reserve response space', async () => {
  const plan = await buildPrompt(tokenize, 'System', [
    user('a'.repeat(1500)), assistant('b'.repeat(1500)), user('new question')
  ]);
  assert.equal(plan.dropped, 2);
  assert.equal(plan.messages.at(-1).content, 'new question');
  assert.ok(plan.promptTokens + plan.maxTokens <= CONTEXT_SIZE);
});

test('reduces response budget for a large prompt and rejects oversized input', async () => {
  const plan = await buildPrompt(tokenize, 'System', [user('a'.repeat(3000))]);
  assert.ok(plan.maxTokens < RESPONSE_LIMIT);
  await assert.rejects(buildPrompt(tokenize, 'System', [user('a'.repeat(4096))]), /too long/);
});

test('classifies recoverable failures', () => {
  assert.equal(failureKind(new Error('Context window exceeded')), 'context');
  assert.equal(failureKind(new Error('GPU device lost')), 'gpu');
  assert.equal(failureKind(new Error('Unknown error')), 'other');
});
