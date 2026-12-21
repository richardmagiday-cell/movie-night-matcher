import { useEffect, useState } from 'react';
import { getStore, type RoomStore } from '../lib/store';
import type { RoomState } from '../lib/types';

type RoomConnection = {
  store: RoomStore | null;
  userId: string | null;
  /** undefined while loading, null if the room doesn't exist. */
  state: RoomState | null | undefined;
  error: string | null;
};

/** Connect to the store and keep a room's live state. */
export function useRoom(code: string): RoomConnection {
  const [store, setStore] = useState<RoomStore | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [state, setState] = useState<RoomState | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      try {
        const s = await getStore();
        const uid = await s.getUserId();
        if (cancelled) return;
        setStore(s);
        setUserId(uid);
        unsubscribe = s.subscribe(code, setState, (err) => setError(err.message));
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Couldn’t connect.');
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [code]);

  return { store, userId, state, error };
}
