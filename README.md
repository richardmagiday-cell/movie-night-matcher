# Movie Night Matcher 🍿

Stop scrolling, start watching. Friends join a room, everyone swipes on the **same deck of movies**, and as soon as you all like the same one you get a match, along with **where it's streaming**.

Built with **React 19 + TypeScript (Vite)**, **Firebase** (anonymous auth + Firestore real-time sync) and the **TMDB API**.

> **Runs with zero setup.** Without API keys the app switches to demo mode: rooms sync between browser tabs on one device, using a built-in deck of public-domain classics. Open two tabs to play both sides.

## Features

- **Rooms with shareable codes** (`K7MQ2X`, with no look-alike characters such as 0/O or 1/I) and one-click invite links
- **Live lobby:** see friends join in real time. The host picks genres, a minimum rating, a country, and optionally "only on our streaming services".
- **Shared, seeded deck:** the host's filters build one deck from TMDB Discover, shuffled with a seed from the room code, so everyone sees the same movies in the same order.
- **Swiping:** drag cards with mouse, touch or pen (a far drag or a quick flick counts; a short drag snaps back), tap ♥ / ✕, or use the ← → keys
- **Instant matches:** an "It's a match!" dialog pops up for everyone the moment the last person likes a movie
- **Results:** full matches, "almost" matches (all but one, for groups of three or more), other likes, and live progress for each person
- **Where to watch:** streaming, rent and buy options per movie and region (JustWatch data via TMDB)
- Optimistic swipes (cards advance instantly and roll back if a write fails), `prefers-reduced-motion` support, labelled controls

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, TypeScript (strict), plain CSS |
| Build | Vite |
| Realtime backend | Firebase Firestore (`onSnapshot`), anonymous Firebase Auth |
| Movie data | TMDB API v3 (Discover, Watch Providers) |
| Tests | Vitest |
| CI | GitHub Actions |
| Hosting | Firebase Hosting config included (any static host works: routes use `#/room/CODE`) |

## Getting started

```bash
git clone https://github.com/richardmagiday-cell/movie-night-matcher.git
cd movie-night-matcher
npm install
npm run dev        # http://localhost:5173 (demo mode until you add keys)
```

### Going live with real data

1. **TMDB:** create an account, then copy the *API Read Access Token* from [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api).
2. **Firebase:** create a project, add a web app, enable **Authentication → Anonymous** and **Firestore**, then deploy the security rules:
   ```bash
   npx firebase-tools deploy --only firestore:rules
   ```
3. Copy `.env.example` to `.env.local` and fill in:

| Variable | What it is |
| --- | --- |
| `VITE_TMDB_READ_TOKEN` | TMDB read-access token |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | From Firebase project settings → Your apps |

Firebase web config values are meant to be public; access is controlled by `firestore.rules`. The TMDB token is read-only, but it does ship in the browser bundle. For a public deployment, proxy TMDB through a small serverless function instead.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type-check (`tsc -b`) and production build |
| `npm test` | Unit tests |
| `npm run preview` | Serve the production build |

## How it works

### Data model (Firestore)

```
rooms/{code}                 { code, hostId, status: "lobby" | "swiping", filters, deck: Movie[] }
rooms/{code}/members/{uid}   { id, name, joinedAt }
rooms/{code}/votes/{uid}     { likes: number[], passes: number[] }   ← written with arrayUnion
```

- **Each person writes only their own docs.** Votes live in one document per user, so swipes never conflict: there are no shared counters to race on. `firestore.rules` enforces that users only write their own member and vote docs, only the host can change the room, and names and deck size are bounded.
- **Matches are derived, not stored.** Each client subscribes to the room, its members and its votes, and computes matches with a pure function (`computeMatches`). A match is a movie every current member liked, so when someone leaves, matches update correctly on their own.
- **The deck is snapshotted into the room** when swiping starts, so everyone sees identical movies even if TMDB's popularity order changes mid-session.

### Two interchangeable backends

`src/lib/store/` defines a `RoomStore` interface with two implementations:

| | `firebaseStore` | `localStore` (demo) |
| --- | --- | --- |
| Identity | Anonymous Firebase Auth uid | Random id per tab (`sessionStorage`) |
| Storage | Firestore | `localStorage` |
| Live updates | `onSnapshot` listeners | `BroadcastChannel` + `storage` events |

The UI only talks to the interface. The Firebase SDK is code-split and loaded only when configured, so demo mode doesn't download it.

### Project structure

```
src/
  App.tsx                    Hash router: home or room
  components/
    Home.tsx                 Create or join a room
    RoomPage.tsx             Auto-join, optimistic votes, match detection
    Lobby.tsx                Invite, members, host filters, deck building
    Swiper.tsx, SwipeCard.tsx  Card stack, pointer-event drag, keyboard
    Results.tsx, MatchToast.tsx, WatchProviders.tsx
  lib/
    matching.ts              computeMatches(), nextUnswiped(), newMatches()
    swipe.ts                 Drag/flick decision and card tilt
    tmdb.ts                  Discover query builder, deck builder, watch providers
    shuffle.ts, roomCode.ts  Seeded shuffle (mulberry32 + FNV-1a), room codes
    store/                   RoomStore interface, Firestore and local implementations
firestore.rules              Security rules
tests/                       Vitest unit tests
```

## Testing

```bash
npm test
```

Unit tests cover match computation (full, near, departed members, progress), swipe gesture thresholds, room code generation and normalization, the seeded shuffle, TMDB query building and normalization, and the demo deck.

The two-person flow was also tested end to end in demo mode, with two headless-browser tabs: create → join via link → live lobby → shared deck → match dialog on both screens → drag gestures → results → leave.

## Ideas for next steps

- "Super like" to break ties, and a final group vote between near matches
- Re-deal: start a new deck in the same room
- TV shows as well as movies

## Credits

Movie data and images from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data by [JustWatch](https://www.justwatch.com).

## License

[MIT](LICENSE)
