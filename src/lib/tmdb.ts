import { DEMO_MOVIES } from './demoMovies';
import { seededRandom, shuffle } from './shuffle';
import type { Movie, RoomFilters } from './types';

// TMDB v3 API, authenticated with a v4 read-access token (read-only, safe for a hobby client app).
const API = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';
const TOKEN = import.meta.env.VITE_TMDB_READ_TOKEN as string | undefined;

export const hasTmdb = Boolean(TOKEN);
export const DECK_SIZE = 30;

// TMDB's movie genre ids are fixed, so there's no need to fetch them.
export const GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 53, name: 'Thriller' },
] as const;

export type Provider = { id: number; name: string; logoPath: string | null };
export type WatchOptions = { link: string | null; stream: Provider[]; rent: Provider[]; buy: Provider[] };

export class TmdbError extends Error {}

async function tmdb<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`${API}${path}?${query}`, {
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' },
  });
  if (res.status === 401) throw new TmdbError('TMDB rejected the API token. Check VITE_TMDB_READ_TOKEN.');
  if (!res.ok) throw new TmdbError(`TMDB request failed (HTTP ${res.status}).`);
  return res.json() as Promise<T>;
}

type RawMovie = {
  id: number;
  title?: string;
  release_date?: string;
  overview?: string;
  poster_path?: string | null;
  vote_average?: number;
  genre_ids?: number[];
};

export function normalizeMovie(raw: RawMovie): Movie {
  const year = Number(raw.release_date?.slice(0, 4));
  return {
    id: raw.id,
    title: raw.title?.trim() || 'Untitled',
    year: Number.isInteger(year) && year > 1800 ? year : null,
    overview: raw.overview?.trim() ?? '',
    posterPath: raw.poster_path ?? null,
    rating: Math.round((raw.vote_average ?? 0) * 10) / 10,
    genreIds: raw.genre_ids ?? [],
  };
}

export function posterUrl(path: string | null, size: 'w342' | 'w500' | 'w780' = 'w500'): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

export function logoUrl(path: string | null): string | null {
  return path ? `${IMAGE_BASE}/w92${path}` : null;
}

/** Query parameters for TMDB's /discover/movie for a room's filters. */
export function discoverParams(filters: RoomFilters, page: number): Record<string, string | number> {
  const params: Record<string, string | number> = {
    sort_by: 'popularity.desc',
    include_adult: 'false',
    include_video: 'false',
    language: 'en-US',
    'vote_count.gte': 150, // skip obscure titles with a handful of ratings
    page,
  };
  if (filters.minRating > 0) params['vote_average.gte'] = filters.minRating;
  if (filters.genreIds.length > 0) params.with_genres = filters.genreIds.join('|'); // "|" = any of
  if (filters.providerIds.length > 0) {
    params.watch_region = filters.region;
    params.with_watch_providers = filters.providerIds.join('|');
    params.with_watch_monetization_types = 'flatrate';
  }
  return params;
}

/**
 * Build the shared deck for a room: a few pages of popular movies matching the filters,
 * de-duplicated and shuffled with a seed so the order is reproducible.
 */
export async function buildDeck(filters: RoomFilters, seed: number): Promise<Movie[]> {
  let movies: Movie[];
  if (!hasTmdb) {
    movies = DEMO_MOVIES.filter(
      (m) =>
        (filters.genreIds.length === 0 || m.genreIds.some((g) => filters.genreIds.includes(g))) &&
        (filters.minRating === 0 || m.rating === 0 || m.rating >= filters.minRating),
    );
  } else {
    const pages = await Promise.all(
      [1, 2, 3].map((page) => tmdb<{ results: RawMovie[] }>('/discover/movie', discoverParams(filters, page))),
    );
    const seen = new Set<number>();
    movies = pages
      .flatMap((p) => p.results.map(normalizeMovie))
      .filter((m) => !seen.has(m.id) && seen.add(m.id));
  }
  return shuffle(movies, seededRandom(seed)).slice(0, DECK_SIZE);
}

type RawProvider = { provider_id: number; provider_name: string; logo_path: string | null; display_priority?: number };

const toProvider = (p: RawProvider): Provider => ({ id: p.provider_id, name: p.provider_name, logoPath: p.logo_path });

/** The most popular streaming services in a region, for the room's "only on my services" filter. */
export async function getStreamingServices(region: string, limit = 12): Promise<Provider[]> {
  if (!hasTmdb) return [];
  const data = await tmdb<{ results: RawProvider[] }>('/watch/providers/movie', { watch_region: region });
  return [...data.results]
    .sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999))
    .slice(0, limit)
    .map(toProvider);
}

/** Where a movie is streaming, for rent or for sale in a region (data from JustWatch via TMDB). */
export async function getWatchOptions(movieId: number, region: string): Promise<WatchOptions | null> {
  if (!hasTmdb) return null;
  const data = await tmdb<{ results: Record<string, { link?: string; flatrate?: RawProvider[]; rent?: RawProvider[]; buy?: RawProvider[] }> }>(
    `/movie/${movieId}/watch/providers`,
  );
  const r = data.results[region];
  if (!r) return { link: null, stream: [], rent: [], buy: [] };
  return {
    link: r.link ?? null,
    stream: (r.flatrate ?? []).map(toProvider),
    rent: (r.rent ?? []).map(toProvider),
    buy: (r.buy ?? []).map(toProvider),
  };
}

export function genreNames(ids: number[]): string[] {
  return ids.flatMap((id) => {
    const genre = GENRES.find((g) => g.id === id);
    return genre ? [genre.name as string] : [];
  });
}
