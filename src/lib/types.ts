export type Movie = {
  id: number;
  title: string;
  year: number | null;
  overview: string;
  posterPath: string | null;
  rating: number;
  genreIds: number[];
};

export type RoomFilters = {
  genreIds: number[];
  minRating: number;
  /** ISO 3166-1 country code used for streaming availability, e.g. "US". */
  region: string;
  /** Only include movies on these streaming services (TMDB provider ids). Empty = any. */
  providerIds: number[];
};

export type RoomStatus = 'lobby' | 'swiping';

export type Room = {
  code: string;
  hostId: string;
  status: RoomStatus;
  createdAt: number;
  filters: RoomFilters;
  deck: Movie[];
};

export type Member = {
  id: string;
  name: string;
  joinedAt: number;
};

export type Vote = { likes: number[]; passes: number[] };

/** Everything a client needs to render a room, assembled from the store's live updates. */
export type RoomState = {
  room: Room;
  members: Member[];
  votes: Record<string, Vote>;
};
