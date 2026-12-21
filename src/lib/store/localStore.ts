import type { Member, Movie, Room, RoomFilters, RoomState, Vote } from '../types';
import { RoomNotFoundError, type RoomStore } from './types';

// Rooms are kept in localStorage and changes are announced over a BroadcastChannel, so several
// tabs on one device can act as different people. Each tab gets its own id via sessionStorage.

type StoredRoom = { room: Room; members: Record<string, Member>; votes: Record<string, Vote> };

const PREFIX = 'mnm:room:';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('movie-night-matcher') : null;

function read(code: string): StoredRoom | null {
  try {
    const raw = localStorage.getItem(PREFIX + code);
    return raw ? (JSON.parse(raw) as StoredRoom) : null;
  } catch {
    return null;
  }
}

function write(code: string, data: StoredRoom) {
  localStorage.setItem(PREFIX + code, JSON.stringify(data));
  channel?.postMessage({ code });
  window.dispatchEvent(new CustomEvent('mnm:local-change', { detail: { code } }));
}

function update(code: string, change: (data: StoredRoom) => void) {
  const data = read(code);
  if (!data) throw new RoomNotFoundError(code);
  change(data);
  write(code, data);
}

function toState(data: StoredRoom): RoomState {
  return {
    room: data.room,
    members: Object.values(data.members).sort((a, b) => a.joinedAt - b.joinedAt),
    votes: data.votes,
  };
}

export function createLocalStore(): RoomStore {
  return {
    kind: 'local',

    async getUserId() {
      let id = sessionStorage.getItem('mnm:uid');
      if (!id) {
        id = crypto.randomUUID();
        sessionStorage.setItem('mnm:uid', id);
      }
      return id;
    },

    async createRoom(room, generateCode) {
      let code = generateCode();
      while (read(code)) code = generateCode();
      write(code, { room: { ...room, code }, members: {}, votes: {} });
      return code;
    },

    async joinRoom(code, userId, name) {
      update(code, (data) => {
        const existing = data.members[userId];
        data.members[userId] = { id: userId, name, joinedAt: existing?.joinedAt ?? Date.now() };
      });
    },

    async leaveRoom(code, userId) {
      update(code, (data) => {
        delete data.members[userId];
        delete data.votes[userId];
      });
    },

    async startSwiping(code, filters: RoomFilters, deck: Movie[]) {
      update(code, (data) => {
        data.room = { ...data.room, status: 'swiping', filters, deck };
      });
    },

    async vote(code, userId, movieId, liked) {
      update(code, (data) => {
        const v = data.votes[userId] ?? { likes: [], passes: [] };
        const list = liked ? v.likes : v.passes;
        if (!list.includes(movieId)) list.push(movieId);
        data.votes[userId] = v;
      });
    },

    subscribe(code, onChange) {
      const emit = () => {
        const data = read(code);
        onChange(data ? toState(data) : null);
      };
      const onMessage = (e: MessageEvent<{ code: string }>) => e.data?.code === code && emit();
      const onLocal = (e: Event) => (e as CustomEvent<{ code: string }>).detail.code === code && emit();
      const onStorage = (e: StorageEvent) => e.key === PREFIX + code && emit();

      channel?.addEventListener('message', onMessage);
      window.addEventListener('mnm:local-change', onLocal);
      window.addEventListener('storage', onStorage);
      emit();
      return () => {
        channel?.removeEventListener('message', onMessage);
        window.removeEventListener('mnm:local-change', onLocal);
        window.removeEventListener('storage', onStorage);
      };
    },
  };
}
