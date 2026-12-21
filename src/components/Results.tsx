import type { MatchSummary, RankedMovie } from '../lib/matching';
import { genreNames } from '../lib/tmdb';
import type { RoomState } from '../lib/types';
import Poster from './Poster';
import WatchProviders from './WatchProviders';

type Props = { state: RoomState; summary: MatchSummary; userId: string; onBack: (() => void) | null };

function MovieRow({ entry, total, region, showProviders }: { entry: RankedMovie; total: number; region: string; showProviders: boolean }) {
  const { movie } = entry;
  return (
    <li className="result-row">
      <div className="result-poster"><Poster movie={movie} size="w342" /></div>
      <div className="result-body">
        <h3>
          {movie.title} {movie.year && <span className="year">{movie.year}</span>}
        </h3>
        <p className="meta">
          {movie.rating > 0 && <span className="rating">★ {movie.rating.toFixed(1)}</span>}
          {genreNames(movie.genreIds).slice(0, 3).join(' · ')}
        </p>
        <p className="likes">
          ♥ {entry.likes} of {total}
        </p>
        {showProviders && <WatchProviders movieId={movie.id} region={region} />}
      </div>
    </li>
  );
}

export default function Results({ state, summary, userId, onBack }: Props) {
  const { room, members } = state;
  const total = members.length;
  const finished = members.filter((m) => (summary.progress[m.id] ?? 0) >= room.deck.length).length;
  const others = summary.ranked.filter((r) => r.likes < total - (total >= 3 ? 1 : 0));

  return (
    <div className="results">
      <header className="results-head">
        <h1>{summary.matches.length > 0 ? `${summary.matches.length} ${summary.matches.length === 1 ? 'match' : 'matches'}!` : 'Results'}</h1>
        <p className="muted">
          {summary.everyoneDone
            ? 'Everyone has finished swiping.'
            : `${finished} of ${total} finished. Results update live as people swipe.`}
        </p>
        {onBack && <button type="button" className="btn" onClick={onBack}>← Back to swiping</button>}
      </header>

      {summary.matches.length > 0 ? (
        <section>
          <h2>Everyone’s in</h2>
          <ul className="result-list">
            {summary.matches.map((r) => (
              <MovieRow key={r.movie.id} entry={r} total={total} region={room.filters.region} showProviders />
            ))}
          </ul>
        </section>
      ) : (
        <p className="panel empty">
          {total < 2
            ? 'Matches need at least two people. Share the room code to bring friends in.'
            : summary.everyoneDone
              ? 'No movie got everyone’s vote. Check the closest calls below, or start a new room with different filters.'
              : 'No matches yet. Keep swiping!'}
        </p>
      )}

      {summary.nearMatches.length > 0 && (
        <section>
          <h2>Almost: all but one</h2>
          <ul className="result-list">
            {summary.nearMatches.map((r) => (
              <MovieRow key={r.movie.id} entry={r} total={total} region={room.filters.region} showProviders={summary.matches.length === 0} />
            ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <section>
          <h2>Also liked</h2>
          <ul className="result-list compact">
            {others.slice(0, 10).map((r) => (
              <MovieRow key={r.movie.id} entry={r} total={total} region={room.filters.region} showProviders={false} />
            ))}
          </ul>
        </section>
      )}

      <p className="muted small your-likes">
        You liked {state.votes[userId]?.likes.length ?? 0} of {room.deck.length} movies.
      </p>
    </div>
  );
}
