import { createLocalStore } from './localStore';
import type { RoomStore } from './types';

const env = import.meta.env;
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const hasFirebase = Object.values(firebaseConfig).every(Boolean);

let store: Promise<RoomStore> | undefined;

/** The room backend: Firestore when configured, otherwise local demo mode. Firebase is loaded lazily. */
export function getStore(): Promise<RoomStore> {
  store ??= hasFirebase
    ? import('./firebaseStore').then(({ createFirebaseStore }) =>
        createFirebaseStore(firebaseConfig as Required<{ [K in keyof typeof firebaseConfig]: string }>),
      )
    : Promise.resolve(createLocalStore());
  return store;
}

export { RoomNotFoundError } from './types';
export type { RoomStore } from './types';
