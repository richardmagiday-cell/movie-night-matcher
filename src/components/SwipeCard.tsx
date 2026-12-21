import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { decideSwipe, dragRotation } from '../lib/swipe';
import { genreNames } from '../lib/tmdb';
import type { Movie } from '../lib/types';
import Poster from './Poster';

type Props = { movie: Movie; onDecide: (liked: boolean) => void; ref?: Ref<SwipeCardHandle> };

/** Draggable movie card: drag right to like, left to pass (mouse, touch or pen via pointer events). */
export default function SwipeCard({ movie, onDecide, ref: handleRef }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; t: number } | null>(null);
  const last = useRef<{ x: number; t: number } | null>(null);
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState<'like' | 'pass' | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [dragging, setDragging] = useState(false);

  const width = ref.current?.offsetWidth ?? 360;

  function onPointerDown(e: React.PointerEvent) {
    if (leaving || (e.target as HTMLElement).closest('button')) return;
    ref.current?.setPointerCapture(e.pointerId);
    start.current = last.current = { x: e.clientX, t: e.timeStamp };
    setDragging(true);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!start.current) return;
    last.current = { x: e.clientX, t: e.timeStamp };
    setDx(e.clientX - start.current.x);
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!start.current) return;
    const prev = last.current ?? start.current;
    const dt = Math.max(e.timeStamp - prev.t, 1);
    const velocity = (e.clientX - prev.x) / dt;
    const decision = decideSwipe(e.clientX - start.current.x, velocity, width);
    start.current = last.current = null;
    setDragging(false);
    if (decision) fling(decision);
    else setDx(0);
  }

  function fling(decision: 'like' | 'pass') {
    if (leaving) return; // ignore double clicks while the card flies out
    setLeaving(decision);
    setDx(decision === 'like' ? width * 1.5 : -width * 1.5);
    window.setTimeout(() => onDecide(decision === 'like'), 220);
  }

  // Lets the like/pass buttons and arrow keys fly the card out with the same animation.
  useImperativeHandle(handleRef, () => ({ fling }));

  const genres = genreNames(movie.genreIds).slice(0, 3);
  const likeOpacity = Math.min(Math.max(dx / (width * 0.3), 0), 1);
  const passOpacity = Math.min(Math.max(-dx / (width * 0.3), 0), 1);

  return (
    <div
      ref={ref}
      className={`swipe-card ${dragging ? 'dragging' : ''}`}
      style={{ transform: `translateX(${dx}px) rotate(${dragRotation(dx, width)}deg)` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        start.current = null;
        setDragging(false);
        setDx(0);
      }}
    >
      <Poster movie={movie} />
      <span className="stamp like" style={{ opacity: likeOpacity }} aria-hidden="true">WATCH</span>
      <span className="stamp pass" style={{ opacity: passOpacity }} aria-hidden="true">NOPE</span>

      <div className={`card-info ${expanded ? 'expanded' : ''}`}>
        <h2>
          {movie.title} {movie.year && <span className="year">{movie.year}</span>}
        </h2>
        <p className="meta">
          {movie.rating > 0 && <span className="rating">★ {movie.rating.toFixed(1)}</span>}
          {genres.join(' · ')}
        </p>
        {movie.overview && (
          <button type="button" className="overview" onClick={() => setExpanded((x) => !x)} aria-expanded={expanded}>
            {movie.overview}
          </button>
        )}
      </div>
    </div>
  );
}

export type SwipeCardHandle = { fling: (decision: 'like' | 'pass') => void };
