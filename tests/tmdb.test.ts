import { describe, expect, it } from 'vitest';
import { buildDeck, DECK_SIZE, discoverParams, genreNames, normalizeMovie, posterUrl } from '../src/lib/tmdb';

describe('TMDB helpers', () => {
  const filters = { genreIds: [], minRating: 0, region: 'US', providerIds: [] };

  it('normalizes raw movies defensively', () => {
    expect(normalizeMovie({ id: 1, title: ' Heat ', release_date: '1995-12-15', vote_average: 7.94, genre_ids: [80], poster_path: '/p.jpg', overview: 'x' }))
      .toEqual({ id: 1, title: 'Heat', year: 1995, overview: 'x', posterPath: '/p.jpg', rating: 7.9, genreIds: [80] });
    expect(normalizeMovie({ id: 2, release_date: '' })).toMatchObject({ title: 'Untitled', year: null, posterPath: null, rating: 0, genreIds: [] });
  });

  it('builds discover queries from room filters', () => {
    expect(discoverParams(filters, 2)).toMatchObject({ sort_by: 'popularity.desc', page: 2, 'vote_count.gte': 150 });
    expect(discoverParams(filters, 1)).not.toHaveProperty('with_genres');
    const p = discoverParams({ genreIds: [35, 27], minRating: 7, region: 'GB', providerIds: [8, 337] }, 1);
    expect(p).toMatchObject({ with_genres: '35|27', 'vote_average.gte': 7, watch_region: 'GB', with_watch_providers: '8|337', with_watch_monetization_types: 'flatrate' });
  });

  it('builds image URLs and genre names', () => {
    expect(posterUrl('/abc.jpg', 'w342')).toBe('https://image.tmdb.org/t/p/w342/abc.jpg');
    expect(posterUrl(null)).toBeNull();
    expect(genreNames([35, 999, 27])).toEqual(['Comedy', 'Horror']);
  });

  it('uses the demo deck without a TMDB token, filtered by genre and seeded', async () => {
    const all = await buildDeck(filters, 1);
    expect(all.length).toBeLessThanOrEqual(DECK_SIZE);
    expect(await buildDeck(filters, 1)).toEqual(all);
    const horror = await buildDeck({ ...filters, genreIds: [27] }, 1);
    expect(horror.length).toBeGreaterThan(0);
    expect(horror.every((m) => m.genreIds.includes(27))).toBe(true);
  });
});
