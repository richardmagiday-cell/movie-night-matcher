import type { Movie, Room, RoomFilters, RoomState } from '../types';

export class RoomNotFoundError extends Error {
  constructor(code: string) {
    super(`No room with code ${code}. Check the code and try again.`);
  }
}

/**
 * Everything the UI needs from a backend. Two implementations: Firestore for real
 * multi-device rooms, and a local one (localStorage + BroadcastChannel) for demos.
 */
export interface RoomStore {
  /** "firebase" or "local": shown in the UI so people know how rooms are shared. */
  readonly kind: 'firebase' | 'local';
  /** A stable id for this user (anonymous auth uid, or a per-tab id locally). */
  getUserId(): Promise<string>;
  /** Create a room with a unique code. Returns the code. */
  createRoom(room: Omit<Room, 'code'>, generateCode: () => string): Promise<string>;
  joinRoom(code: string, userId: string, name: string): Promise<void>;
  leaveRoom(code: string, userId: string): Promise<void>;
  /** Host only: lock in filters and the shared deck, and start swiping. */
  startSwiping(code: string, filters: RoomFilters, deck: Movie[]): Promise<void>;
  vote(code: string, userId: string, movieId: number, liked: boolean): Promise<void>;
  /** Live updates. Called with null if the room doesn't exist (or was deleted). */
  subscribe(code: string, onChange: (state: RoomState | null) => void, onError: (err: Error) => void): () => void;
}
