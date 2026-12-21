import { useEffect, useRef } from 'react';
import { nextUnswiped, type MatchSummary } from '../lib/matching';
import type { RoomState, Vote } from '../lib/types';
import MemberList from './MemberList';
import SwipeCard, { type SwipeCardHandle } from './SwipeCard';

type Props = {
  state: RoomState;
  myVote: Vote;
  summary: MatchSummary;
  userId: string;
  onVote: (movieId: number, liked: boolean) => void;
  onShowResults: () => void;
};

export default function Swiper({ state, myVote, summary, userId, onVote, onShowResults }: Props) {
  const { room, members } = state;
  const cardRef = useRef<SwipeCardHandle>(null);
  const current = nextUnswiped(myVote, room.deck);
  const swiped = summary.progress[userId] ?? 0;

  // Arrow keys: ← pass, → like.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') cardRef.current?.fling('like');
      if (e.key === 'ArrowLeft') cardRef.current?.fling('pass');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!current) return null;
  const upcoming = room.deck.filter((m) => !myVote.likes.includes(m.id) && !myVote.passes.includes(m.id) && m.id !== current.id).slice(0, 2);

  return (
    <div className="swiper">
      <div className="swiper-top">
        <span className="muted">
          {swiped + 1} / {room.deck.length}
        </span>
        <button type="button" className="matches-pill" onClick={onShowResults}>
          ❤️ {summary.matches.length} {summary.matches.length === 1 ? 'match' : 'matches'}
        </button>
      </div>

      <div className="deck">
        {upcoming.map((m, i) => (
          <div key={m.id} className="deck-shadow" style={{ transform: `scale(${0.94 - i * 0.04}) translateY(${(i + 1) * 14}px)`, zIndex: 1 - i }} aria-hidden="true" />
        ))}
        <SwipeCard key={current.id} ref={cardRef} movie={current} onDecide={(liked) => onVote(current.id, liked)} />
      </div>

      <div className="swipe-buttons">
        <button type="button" className="round pass" aria-label={`Pass on ${current.title}`} onClick={() => cardRef.current?.fling('pass')}>
          ✕
        </button>
        <button type="button" className="round like" aria-label={`Like ${current.title}`} onClick={() => cardRef.current?.fling('like')}>
          ♥
        </button>
      </div>
      <p className="hint muted small">Drag the card, tap the buttons, or use ← → keys</p>

      {members.length > 1 && (
        <aside className="panel group-progress">
          <h2>Group progress</h2>
          <MemberList members={members} hostId={room.hostId} userId={userId} progress={summary.progress} total={room.deck.length} />
        </aside>
      )}
    </div>
  );
}
