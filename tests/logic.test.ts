import { describe, expect, it } from 'vitest';
import { computeMatches, newMatches, nextUnswiped, swipedCount } from '../src/lib/matching';
import { generateRoomCode, normalizeRoomCode } from '../src/lib/roomCode';
import { hashSeed, seededRandom, shuffle } from '../src/lib/shuffle';
import { decideSwipe, dragRotation } from '../src/lib/swipe';
import type { Member, Movie, Vote } from '../src/lib/types';

const movie = (id: number): Movie => ({ id, title: `Movie ${id}`, year: 2000, overview: '', posterPath: null, rating: 7, genreIds: [] });
const deck = [1, 2, 3, 4].map(movie);
const member = (id: string): Member => ({ id, name: id, joinedAt: 0 });
const vote = (likes: number[], passes: number[] = []): Vote => ({ likes, passes });

describe('room codes', () => {
  it('generates 6 unambiguous characters', () => {
    const code = generateRoomCode();
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  });

  it('is driven by the random source', () => {
    expect(generateRoomCode(() => 0)).toBe('AAAAAA');
    expect(generateRoomCode(() => 0.9999)).toBe('999999');
  });

  it('normalizes typed codes and rejects invalid ones', () => {
    expect(normalizeRoomCode(' k7mq-2x ')).toBe('K7MQ2X');
    expect(normalizeRoomCode('K7MQ2')).toBeNull();
    expect(normalizeRoomCode('K7MQ2O')).toBeNull(); // O isn't in the alphabet
  });
});

describe('shuffle', () => {
  it('is reproducible with the same seed and keeps every item', () => {
    const items = Array.from({ length: 20 }, (_, i) => i);
    const a = shuffle(items, seededRandom(hashSeed('ROOM42')));
    const b = shuffle(items, seededRandom(hashSeed('ROOM42')));
    expect(a).toEqual(b);
    expect(a).not.toEqual(items);
    expect([...a].sort((x, y) => x - y)).toEqual(items);
  });

  it('does not mutate the input', () => {
    const items = [1, 2, 3];
    shuffle(items, seededRandom(1));
    expect(items).toEqual([1, 2, 3]);
  });

  it('produces values in [0, 1)', () => {
    const rand = seededRandom(123);
    for (let i = 0; i < 1000; i++) {
      const x = rand();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('computeMatches', () => {
  it('finds movies everyone liked', () => {
    const summary = computeMatches([member('a'), member('b')], { a: vote([1, 2]), b: vote([2, 3], [1]) }, deck);
    expect(summary.matches.map((r) => r.movie.id)).toEqual([2]);
    expect(summary.ranked.map((r) => [r.movie.id, r.likes])).toEqual([[2, 2], [1, 1], [3, 1]]);
  });

  it('has no "matches" for a single person', () => {
    expect(computeMatches([member('a')], { a: vote([1]) }, deck).matches).toEqual([]);
  });

  it('reports near matches for groups of three or more', () => {
    const summary = computeMatches(
      [member('a'), member('b'), member('c')],
      { a: vote([1, 2]), b: vote([1, 2]), c: vote([1], [2]) },
      deck,
    );
    expect(summary.matches.map((r) => r.movie.id)).toEqual([1]);
    expect(summary.nearMatches.map((r) => r.movie.id)).toEqual([2]);
  });

  it('ignores votes from people who left and movies not in the deck', () => {
    const summary = computeMatches([member('a'), member('b')], { a: vote([1, 99]), b: vote([1]), ghost: vote([2]) }, deck);
    expect(summary.ranked.map((r) => r.movie.id)).toEqual([1]);
  });

  it('tracks progress and when everyone is done', () => {
    const members = [member('a'), member('b')];
    const partial = computeMatches(members, { a: vote([1, 2], [3, 4]), b: vote([1]) }, deck);
    expect(partial.progress).toEqual({ a: 4, b: 1 });
    expect(partial.everyoneDone).toBe(false);
    const done = computeMatches(members, { a: vote([1, 2], [3, 4]), b: vote([1], [2, 3, 4]) }, deck);
    expect(done.everyoneDone).toBe(true);
  });

  it('detects newly formed matches', () => {
    const before = computeMatches([member('a'), member('b')], { a: vote([1, 2]), b: vote([1]) }, deck).matches;
    const after = computeMatches([member('a'), member('b')], { a: vote([1, 2]), b: vote([1, 2]) }, deck).matches;
    expect(newMatches(before, after).map((r) => r.movie.id)).toEqual([2]);
  });
});

describe('deck helpers', () => {
  it('finds the next unswiped card and counts swipes', () => {
    expect(nextUnswiped(vote([1], [2]), deck)?.id).toBe(3);
    expect(nextUnswiped(undefined, deck)?.id).toBe(1);
    expect(nextUnswiped(vote([1, 2, 3, 4]), deck)).toBeNull();
    expect(swipedCount(vote([1, 99], [2]), deck)).toBe(2);
  });
});

describe('swipe gestures', () => {
  it('needs a long drag or a quick flick', () => {
    expect(decideSwipe(120, 0, 400)).toBe('like');
    expect(decideSwipe(-130, 0, 400)).toBe('pass');
    expect(decideSwipe(60, 0.1, 400)).toBeNull();
    expect(decideSwipe(60, 0.8, 400)).toBe('like');
    expect(decideSwipe(20, 2, 400)).toBeNull(); // a tap, not a flick
    expect(decideSwipe(60, -0.8, 400)).toBeNull(); // flick against the drag direction
  });

  it('tilts cards with the drag, capped at 15 degrees', () => {
    expect(dragRotation(100, 400)).toBe(5);
    expect(dragRotation(-1000, 400)).toBe(-15);
  });
});
