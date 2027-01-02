import assert from 'node:assert/strict';
import { test } from 'node:test';
import { circleState, widgetWords } from '../../frontend/lib/widget-state.ts';

const now = new Date('2026-12-20T15:00:00');
const photo = (id, authorId, day, uri = `https://x/${id}`) => ({
  id, authorId, uri, authorName: authorId, createdAt: new Date(`2026-12-${day}T10:00:00`).toISOString(),
});
const circle = { name: 'BCA 3rd Year', memberCount: 4 };

test('counts people once and only for today', () => {
  const state = circleState(circle, [photo('a', 'ravi', 20), photo('b', 'ravi', 20), photo('c', 'me', 19)], 'me', now);
  assert.equal(state.posted, 1);
  assert.equal(state.mine, false);
  assert.equal(widgetWords(state).detail, '1 of 4 added a photo today');
  assert.equal(widgetWords(state).path, 'create');
});

test('says you are done once your photo is in', () => {
  const state = circleState(circle, [photo('a', 'me', 20)], 'me', now);
  assert.equal(widgetWords(state).short, 'Done for today');
  assert.equal(widgetWords(state).path, 'home');
});

test('skips photos without a link and copes with an empty circle', () => {
  assert.equal(circleState(circle, [photo('a', 'x', 20, ''), photo('b', 'y', 19)], 'me', now).photo.id, 'b');
  const empty = circleState(circle, [], 'me', now);
  assert.equal(empty.photo, null);
  assert.equal(widgetWords(empty).detail, 'No photos today yet');
});

test('never asks someone to sign in just because loading failed', () => {
  assert.equal(widgetWords({ kind: 'not-loaded' }).action, 'Open Memora');
});
