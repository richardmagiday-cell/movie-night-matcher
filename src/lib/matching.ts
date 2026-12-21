import type { Member, Movie, Vote } from './types';

export type RankedMovie = { movie: Movie; likes: number; likedBy: string[] };

export type MatchSummary = {
  /** Movies every member liked (needs at least two members). */
  matches: RankedMovie[];
  /** Liked by everyone but one person, for groups of three or more. A good fallback. */
  nearMatches: RankedMovie[];
  /** Movies anyone liked, most-liked first. */
  ranked: RankedMovie[];
  /** How many cards each member has swiped. */
  progress: Record<string, number>;
  /** True once every member has swiped the whole deck. */
  everyoneDone: boolean;
};

const EMPTY: Vote = { likes: [], passes: [] };

export function swipedCount(vote: Vote | undefined, deck: Movie[]): number {
  const v = vote ?? EMPTY;
  const seen = new Set([...v.likes, ...v.passes]);
  return deck.filter((m) => seen.has(m.id)).length;
}

/** The next movie a member hasn't swiped yet, in deck order. */
export function nextUnswiped(vote: Vote | undefined, deck: Movie[]): Movie | null {
  const v = vote ?? EMPTY;
  const seen = new Set([...v.likes, ...v.passes]);
  return deck.find((m) => !seen.has(m.id)) ?? null;
}

export function computeMatches(members: Member[], votes: Record<string, Vote>, deck: Movie[]): MatchSummary {
  const memberIds = members.map((m) => m.id);
  const ranked: RankedMovie[] = [];

  for (const movie of deck) {
    const likedBy = memberIds.filter((id) => votes[id]?.likes.includes(movie.id));
    if (likedBy.length > 0) ranked.push({ movie, likes: likedBy.length, likedBy });
  }
  // Most likes first; ties keep deck order (Array.prototype.sort is stable).
  ranked.sort((a, b) => b.likes - a.likes);

  const n = memberIds.length;
  const progress = Object.fromEntries(memberIds.map((id) => [id, swipedCount(votes[id], deck)]));

  return {
    matches: n >= 2 ? ranked.filter((r) => r.likes === n) : [],
    nearMatches: n >= 3 ? ranked.filter((r) => r.likes === n - 1) : [],
    ranked,
    progress,
    everyoneDone: n > 0 && deck.length > 0 && memberIds.every((id) => progress[id] >= deck.length),
  };
}

/** Matches in `next` that weren't in `previous`, used to celebrate a new match as it happens. */
export function newMatches(previous: RankedMovie[], next: RankedMovie[]): RankedMovie[] {
  const before = new Set(previous.map((r) => r.movie.id));
  return next.filter((r) => !before.has(r.movie.id));
}
