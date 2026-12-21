import type { Movie } from '../lib/types';
import Poster from './Poster';
import WatchProviders from './WatchProviders';

type Props = { movie: Movie; region: string; onClose: () => void; onSeeAll: () => void };

/** "It's a match!" dialog shown the moment everyone has liked the same movie. */
export default function MatchToast({ movie, region, onClose, onSeeAll }: Props) {
  return (
    <div className="match-overlay" role="dialog" aria-modal="true" aria-labelledby="match-title" onClick={onClose}>
      <div className="match-dialog" onClick={(e) => e.stopPropagation()}>
        <p className="match-kicker">🎉 It’s a match!</p>
        <div className="match-poster"><Poster movie={movie} size="w342" /></div>
        <h2 id="match-title">{movie.title}</h2>
        <p className="muted">Everyone wants to watch this one.</p>
        <WatchProviders movieId={movie.id} region={region} />
        <div className="match-actions">
          <button type="button" className="btn" onClick={onClose} autoFocus>Keep swiping</button>
          <button type="button" className="btn primary" onClick={onSeeAll}>See matches</button>
        </div>
      </div>
    </div>
  );
}
