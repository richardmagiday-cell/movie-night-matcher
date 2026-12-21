import { posterUrl } from '../lib/tmdb';
import type { Movie } from '../lib/types';

// Deterministic gradient per movie for cards without a poster (demo mode or missing art).
function gradientFor(id: number) {
  const hue = (id * 137) % 360;
  return `linear-gradient(160deg, hsl(${hue} 55% 32%), hsl(${(hue + 50) % 360} 60% 14%))`;
}

export default function Poster({ movie, size = 'w500' }: { movie: Movie; size?: 'w342' | 'w500' | 'w780' }) {
  const src = posterUrl(movie.posterPath, size);
  if (src) return <img className="poster" src={src} alt={`${movie.title} poster`} draggable={false} loading="lazy" />;
  return (
    <div className="poster poster-fallback" style={{ background: gradientFor(movie.id) }} role="img" aria-label={movie.title}>
      <span>{movie.title}</span>
      {movie.year && <small>{movie.year}</small>}
    </div>
  );
}
