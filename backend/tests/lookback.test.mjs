import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calendarCells, guessRounds, isDay, isMonth, rangeOf, recapMonth, recapOf, shiftMonth, throwbackDays,
} from '../../frontend/lib/lookback.ts';
import { feedQuerySchema } from '../src/validators/post.validator.ts';

const photo = (id, authorId, createdAt, hearts = 0) => ({
  id, authorId, authorName: authorId, createdAt, hearts, uri: 'x', caption: '', hearted: false, comments: 0,
});

test('Calendar starts on Monday and fills whole weeks', () => {
  const cells = calendarCells('2027-01'); // 1 January 2027 is a Friday
  assert.deepEqual(cells.slice(0, 5), [null, null, null, null, 1]);
  assert.equal(cells.length % 7, 0);
  assert.equal(cells.filter(Boolean).length, 31);
  assert.equal(calendarCells('2028-02').filter(Boolean).length, 29);
});

test('Months and days cross year ends', () => {
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(new Date(rangeOf('2026-12').to).getTime(), new Date(2027, 0, 1).getTime());
  assert.equal(new Date(rangeOf('2026-12-31').to).getTime(), new Date(2027, 0, 1).getTime());
  assert.ok(isMonth('2026-12') && !isMonth('2026-13') && isDay('2028-02-29') && !isDay('2027-02-29'));
});

test('Throwbacks skip dates that do not exist', () => {
  assert.deepEqual(throwbackDays(new Date(2027, 0, 2)).map((t) => t.day), ['2026-01-02', '2026-12-02', '2026-12-26']);
  assert.deepEqual(throwbackDays(new Date(2027, 2, 30)).map((t) => t.day), ['2026-03-30', '2027-03-23']);
});

test('Recap plays last month, or this month for a new circle', () => {
  const now = new Date(2027, 0, 2);
  assert.equal(recapMonth('2026-06-01T00:00:00Z', now), '2026-12');
  assert.equal(recapMonth(new Date(2027, 0, 1).toISOString(), now), '2027-01');
});

test('Recap picks the most hearted photos and plays them in order', () => {
  const photos = Array.from({ length: 20 }, (_, i) =>
    photo(`p${i}`, `u${i % 3}`, new Date(2026, 11, i + 1, 12).toISOString(), i),
  );
  const recap = recapOf(photos);
  assert.deepEqual([recap.photos, recap.people, recap.days, recap.picks.length], [20, 3, 20, 12]);
  assert.equal(recap.picks[0].id, 'p8');
  assert.equal(recap.picks.at(-1).id, 'p19');
});

test('Guessing never uses your own photos and always offers the right answer', () => {
  const at = '2026-12-01T12:00:00Z';
  const photos = [photo('a', 'me', at), photo('b', 'u1', at), photo('c', 'u2', at), photo('d', 'u3', at)];
  const rounds = guessRounds(photos, 'me');
  assert.equal(rounds.length, 3);
  for (const round of rounds) {
    const ids = round.choices.map((choice) => choice.id);
    assert.ok(ids.includes(round.photo.authorId) && !ids.includes('me'));
    assert.equal(new Set(ids).size, ids.length);
  }
  assert.deepEqual(guessRounds([photo('b', 'u1', at)], 'me'), []);
});

test('Feed dates are checked', () => {
  assert.ok(feedQuerySchema.safeParse({}).success);
  assert.ok(feedQuerySchema.safeParse({ ...rangeOf('2026-12'), mine: '1' }).success);
  assert.ok(!feedQuerySchema.safeParse({ from: 'yesterday' }).success);
});
