import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { Member, Room, Vote } from '../types';
import { RoomNotFoundError, type RoomStore } from './types';

// Data model:
//   rooms/{code}                 Room (host, status, filters, shared deck)
//   rooms/{code}/members/{uid}   Member (display name, join time)
//   rooms/{code}/votes/{uid}     Vote (likes / passes as arrays of TMDB ids)
// Each user writes only their own member and vote docs; see firestore.rules.

export type FirebaseConfig = { apiKey: string; authDomain: string; projectId: string; appId: string };

export function createFirebaseStore(config: FirebaseConfig): RoomStore {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);

  // Anonymous auth gives every visitor a uid without a sign-up form.
  const userId = new Promise<string>((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        unsubscribe();
        resolve(user.uid);
      }
    });
    signInAnonymously(auth).catch(reject);
  });

  const roomRef = (code: string) => doc(db, 'rooms', code);

  return {
    kind: 'firebase',

    getUserId: () => userId,

    async createRoom(room, generateCode) {
      await userId;
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = generateCode();
        if ((await getDoc(roomRef(code))).exists()) continue;
        await setDoc(roomRef(code), { ...room, code });
        return code;
      }
      throw new Error('Couldn’t create a room. Please try again.');
    },

    async joinRoom(code, uid, name) {
      if (!(await getDoc(roomRef(code))).exists()) throw new RoomNotFoundError(code);
      const memberRef = doc(db, 'rooms', code, 'members', uid);
      const existing = await getDoc(memberRef);
      const member: Member = { id: uid, name, joinedAt: (existing.data() as Member | undefined)?.joinedAt ?? Date.now() };
      await setDoc(memberRef, member);
    },

    async leaveRoom(code, uid) {
      await Promise.all([
        deleteDoc(doc(db, 'rooms', code, 'members', uid)),
        deleteDoc(doc(db, 'rooms', code, 'votes', uid)),
      ]);
    },

    async startSwiping(code, filters, deck) {
      await updateDoc(roomRef(code), { status: 'swiping', filters, deck });
    },

    async vote(code, uid, movieId, liked) {
      await setDoc(
        doc(db, 'rooms', code, 'votes', uid),
        { [liked ? 'likes' : 'passes']: arrayUnion(movieId) },
        { merge: true },
      );
    },

    subscribe(code, onChange, onError) {
      // Combine three live queries into one RoomState; emit once the room doc has loaded.
      let room: Room | null | undefined;
      let members: Member[] = [];
      let votes: Record<string, Vote> = {};
      const emit = () => {
        if (room === undefined) return;
        onChange(room ? { room, members, votes } : null);
      };

      const unsubs = [
        onSnapshot(roomRef(code), (snap) => {
          room = snap.exists() ? (snap.data() as Room) : null;
          emit();
        }, onError),
        onSnapshot(collection(db, 'rooms', code, 'members'), (snap) => {
          members = snap.docs.map((d) => d.data() as Member).sort((a, b) => a.joinedAt - b.joinedAt);
          emit();
        }, onError),
        onSnapshot(collection(db, 'rooms', code, 'votes'), (snap) => {
          votes = Object.fromEntries(
            snap.docs.map((d) => {
              const v = d.data() as Partial<Vote>;
              return [d.id, { likes: v.likes ?? [], passes: v.passes ?? [] }];
            }),
          );
          emit();
        }, onError),
      ];
      return () => unsubs.forEach((u) => u());
    },
  };
}
