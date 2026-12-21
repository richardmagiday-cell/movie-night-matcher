import { useState } from 'react';
import { cleanName, MAX_NAME_LENGTH, useDisplayName } from '../hooks/useDisplayName';
import { roomHref } from '../hooks/useHashRoute';
import { generateRoomCode, normalizeRoomCode } from '../lib/roomCode';
import { getStore } from '../lib/store';
import ModeBanner from './ModeBanner';

const DEFAULT_FILTERS = { genreIds: [], minRating: 0, region: 'US', providerIds: [] };

export default function Home() {
  const [name, setName] = useDisplayName();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validName = cleanName(name).length > 0;

  async function create() {
    if (!validName) return setError('Enter your name first.');
    setBusy(true);
    setError(null);
    try {
      const store = await getStore();
      const userId = await store.getUserId();
      const roomCode = await store.createRoom(
        { hostId: userId, status: 'lobby', createdAt: Date.now(), filters: DEFAULT_FILTERS, deck: [] },
        generateRoomCode,
      );
      await store.joinRoom(roomCode, userId, cleanName(name));
      window.location.hash = roomHref(roomCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t create a room.');
      setBusy(false);
    }
  }

  function join(event: React.FormEvent) {
    event.preventDefault();
    if (!validName) return setError('Enter your name first.');
    const normalized = normalizeRoomCode(code);
    if (!normalized) return setError('Room codes are 6 letters and numbers, like K7MQ2X.');
    window.location.hash = roomHref(normalized);
  }

  return (
    <div className="home">
      <header className="home-hero">
        <div className="logo-mark" aria-hidden="true">🍿</div>
        <h1>Movie Night Matcher</h1>
        <p>Stop scrolling, start watching. Everyone swipes on the same movies, and you get a match when you all like one.</p>
      </header>

      <div className="panel home-panel">
        <label htmlFor="name">Your name</label>
        <input
          id="name"
          value={name}
          maxLength={MAX_NAME_LENGTH}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Sam"
          autoComplete="nickname"
        />

        <button type="button" className="btn primary big" onClick={create} disabled={busy}>
          {busy ? 'Creating…' : 'Start a movie night'}
        </button>

        <div className="divider"><span>or join friends</span></div>

        <form onSubmit={join} className="join-form">
          <label htmlFor="code" className="sr-only">Room code</label>
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Room code"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={8}
          />
          <button type="submit" className="btn">Join</button>
        </form>

        {error && <p className="error" role="alert">{error}</p>}
      </div>

      <ol className="how-it-works">
        <li><strong>Start a room</strong> and share the code or link.</li>
        <li><strong>Pick genres and services</strong> so everyone sees the same deck.</li>
        <li><strong>Swipe right</strong> on what you’d watch. Matches appear instantly.</li>
      </ol>

      <ModeBanner />
    </div>
  );
}
