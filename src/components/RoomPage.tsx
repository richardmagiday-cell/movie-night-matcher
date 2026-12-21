import { useEffect, useMemo, useRef, useState } from 'react';
import { cleanName, MAX_NAME_LENGTH, useDisplayName } from '../hooks/useDisplayName';
import { useRoom } from '../hooks/useRoom';
import { computeMatches, newMatches, nextUnswiped, type RankedMovie } from '../lib/matching';
import { RoomNotFoundError } from '../lib/store';
import type { Movie, Vote } from '../lib/types';
import Lobby from './Lobby';
import MatchToast from './MatchToast';
import ModeBanner from './ModeBanner';
import Results from './Results';
import Swiper from './Swiper';

export default function RoomPage({ code }: { code: string }) {
  const { store, userId, state, error } = useRoom(code);
  const [name, setName] = useDisplayName();
  const [nameDraft, setNameDraft] = useState(name);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [pending, setPending] = useState<Vote>({ likes: [], passes: [] });
  const [showResults, setShowResults] = useState(false);
  const [celebrate, setCelebrate] = useState<Movie | null>(null);
  const previousMatches = useRef<RankedMovie[] | null>(null);
  const leaving = useRef(false);

  const isMember = !!state && !!userId && state.members.some((m) => m.id === userId);

  // Join automatically once we know who we are and have a name.
  useEffect(() => {
    if (!store || !userId || !state || isMember || !cleanName(name) || leaving.current) return;
    store.joinRoom(code, userId, cleanName(name)).catch((err) =>
      setJoinError(err instanceof RoomNotFoundError ? err.message : 'Couldn’t join the room.'),
    );
  }, [store, userId, state, isMember, name, code]);

  // My votes = what the store has confirmed plus swipes still in flight (so cards advance instantly).
  const myVote: Vote = useMemo(() => {
    const saved = (userId && state?.votes[userId]) || { likes: [], passes: [] };
    return {
      likes: [...new Set([...saved.likes, ...pending.likes])],
      passes: [...new Set([...saved.passes, ...pending.passes])],
    };
  }, [state, userId, pending]);

  const summary = useMemo(() => {
    if (!state || !userId) return null;
    return computeMatches(state.members, { ...state.votes, [userId]: myVote }, state.room.deck);
  }, [state, userId, myVote]);

  // Celebrate matches that appear while we're here (not ones that existed when we arrived).
  useEffect(() => {
    if (!summary || state?.room.status !== 'swiping') return;
    if (previousMatches.current) {
      const fresh = newMatches(previousMatches.current, summary.matches);
      if (fresh.length > 0) setCelebrate(fresh[0].movie);
    }
    previousMatches.current = summary.matches;
  }, [summary, state?.room.status]);

  function vote(movieId: number, liked: boolean) {
    if (!store || !userId) return;
    setPending((p) => (liked ? { ...p, likes: [...p.likes, movieId] } : { ...p, passes: [...p.passes, movieId] }));
    store.vote(code, userId, movieId, liked).catch(() => {
      // Roll back so the card comes back if the write failed.
      setPending((p) => ({ likes: p.likes.filter((id) => id !== movieId), passes: p.passes.filter((id) => id !== movieId) }));
      setJoinError('Your last swipe didn’t save. Check your connection.');
    });
  }

  async function leave() {
    if (!window.confirm('Leave this room? Your swipes will be removed.')) return;
    leaving.current = true; // don't let the auto-join effect put us straight back in
    if (store && userId && isMember) await store.leaveRoom(code, userId).catch(() => undefined);
    window.location.hash = '#/';
  }

  if (error) return <Message title="Connection problem" body={error} />;
  if (state === undefined || !userId || !store) return <Message title="Loading room…" />;
  if (state === null) {
    return <Message title="Room not found" body={`There’s no room with code ${code}. Check the code with whoever invited you.`} />;
  }

  if (!isMember && !cleanName(name)) {
    return (
      <div className="panel name-gate">
        <h1>Join room {code}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (cleanName(nameDraft)) setName(nameDraft);
          }}
        >
          <label htmlFor="join-name">Your name</label>
          <input id="join-name" value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} maxLength={MAX_NAME_LENGTH} autoFocus required />
          <button type="submit" className="btn primary big">Join movie night</button>
        </form>
      </div>
    );
  }

  if (!isMember || !summary) return <Message title="Joining…" body={joinError ?? undefined} />;

  const doneSwiping = state.room.status === 'swiping' && nextUnswiped(myVote, state.room.deck) === null;

  return (
    <div className="room">
      <div className="room-bar">
        <span className="room-tag">Room <strong>{code}</strong></span>
        <button type="button" className="link" onClick={leave}>Leave</button>
      </div>

      {joinError && <p className="error" role="alert">{joinError}</p>}

      {state.room.status === 'lobby' ? (
        <Lobby state={state} store={store} userId={userId} />
      ) : showResults || doneSwiping ? (
        <Results state={state} summary={summary} userId={userId} onBack={doneSwiping ? null : () => setShowResults(false)} />
      ) : (
        <Swiper state={state} myVote={myVote} summary={summary} userId={userId} onVote={vote} onShowResults={() => setShowResults(true)} />
      )}

      {celebrate && (
        <MatchToast
          movie={celebrate}
          region={state.room.filters.region}
          onClose={() => setCelebrate(null)}
          onSeeAll={() => {
            setCelebrate(null);
            setShowResults(true);
          }}
        />
      )}
      <ModeBanner />
    </div>
  );
}

function Message({ title, body }: { title: string; body?: string }) {
  return (
    <div className="panel message">
      <h1>{title}</h1>
      {body && <p>{body}</p>}
      <a className="btn" href="#/">Back home</a>
    </div>
  );
}
