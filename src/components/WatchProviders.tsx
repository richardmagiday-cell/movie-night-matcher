import { useEffect, useState } from 'react';
import { getWatchOptions, hasTmdb, logoUrl, type Provider, type WatchOptions } from '../lib/tmdb';

function ProviderRow({ label, providers }: { label: string; providers: Provider[] }) {
  if (providers.length === 0) return null;
  return (
    <div className="provider-row">
      <span className="muted small">{label}</span>
      <ul>
        {providers.slice(0, 6).map((p) => (
          <li key={p.id} title={p.name}>
            {p.logoPath ? <img src={logoUrl(p.logoPath)!} alt={p.name} width={32} height={32} /> : p.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Where to watch a movie in the room's country. Data from JustWatch via TMDB (attribution required). */
export default function WatchProviders({ movieId, region }: { movieId: number; region: string }) {
  const [options, setOptions] = useState<WatchOptions | null | undefined>(undefined);

  useEffect(() => {
    if (!hasTmdb) return;
    let cancelled = false;
    getWatchOptions(movieId, region)
      .then((o) => !cancelled && setOptions(o))
      .catch(() => !cancelled && setOptions(null));
    return () => {
      cancelled = true;
    };
  }, [movieId, region]);

  if (!hasTmdb) return <p className="muted small">Streaming availability needs a TMDB token.</p>;
  if (options === undefined) return <p className="muted small">Checking where it’s streaming…</p>;
  if (options === null) return <p className="muted small">Couldn’t load streaming info.</p>;

  const none = options.stream.length + options.rent.length + options.buy.length === 0;
  return (
    <div className="providers">
      {none ? (
        <p className="muted small">Not available to stream, rent or buy in {region} right now.</p>
      ) : (
        <>
          <ProviderRow label="Stream" providers={options.stream} />
          <ProviderRow label="Rent" providers={options.rent} />
          {options.stream.length === 0 && <ProviderRow label="Buy" providers={options.buy} />}
        </>
      )}
      <p className="attribution">
        {options.link ? (
          <a href={options.link} target="_blank" rel="noreferrer">All options on TMDB ↗</a>
        ) : null}{' '}
        Streaming data by JustWatch.
      </p>
    </div>
  );
}
