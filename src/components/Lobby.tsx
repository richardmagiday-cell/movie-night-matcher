import { useEffect, useState } from 'react';
import { roomHref } from '../hooks/useHashRoute';
import { hashSeed } from '../lib/shuffle';
import type { RoomStore } from '../lib/store';
import { buildDeck, GENRES, getStreamingServices, hasTmdb, logoUrl, type Provider } from '../lib/tmdb';
import type { RoomFilters, RoomState } from '../lib/types';
import MemberList from './MemberList';

const REGIONS = [
  ['US', 'United States'],
  ['GB', 'United Kingdom'],
  ['CA', 'Canada'],
  ['AU', 'Australia'],
  ['IE', 'Ireland'],
  ['DE', 'Germany'],
  ['FR', 'France'],
  ['IN', 'India'],
] as const;

type Props = { state: RoomState; store: RoomStore; userId: string };

export default function Lobby({ state, store, userId }: Props) {
  const { room, members } = state;
  const isHost = room.hostId === userId;
  const [filters, setFilters] = useState<RoomFilters>(room.filters);
  const [services, setServices] = useState<Provider[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const inviteUrl = `${window.location.origin}${window.location.pathname}${roomHref(room.code)}`;

  useEffect(() => {
    if (!isHost || !hasTmdb) return;
    getStreamingServices(filters.region)
      .then(setServices)
      .catch(() => setServices([]));
  }, [isHost, filters.region]);

  function toggle(key: 'genreIds' | 'providerIds', id: number) {
    setFilters((f) => ({ ...f, [key]: f[key].includes(id) ? f[key].filter((x) => x !== id) : [...f[key], id] }));
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this invite link:', inviteUrl);
    }
  }

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const deck = await buildDeck(filters, hashSeed(`${room.code}:${room.createdAt}`));
      if (deck.length === 0) {
        setError('No movies match those filters. Try fewer genres or services, or a lower rating.');
        setBusy(false);
        return;
      }
      await store.startSwiping(room.code, filters, deck);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t load movies.');
      setBusy(false);
    }
  }

  return (
    <div className="lobby">
      <section className="panel invite">
        <p className="muted">Room code</p>
        <p className="room-code" aria-label={`Room code ${room.code.split('').join(' ')}`}>{room.code}</p>
        <button type="button" className="btn" onClick={copyInvite}>
          {copied ? '✓ Link copied' : '🔗 Copy invite link'}
        </button>
      </section>

      <section className="panel">
        <h2>Who’s here ({members.length})</h2>
        <MemberList members={members} hostId={room.hostId} userId={userId} />
        {members.length < 2 && <p className="muted small">Waiting for friends to join. You can also start solo.</p>}
      </section>

      {isHost ? (
        <section className="panel filters">
          <h2>Tonight’s options</h2>

          <fieldset>
            <legend>Genres <span className="muted">(any of)</span></legend>
            <div className="chips">
              {GENRES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`chip ${filters.genreIds.includes(g.id) ? 'on' : ''}`}
                  aria-pressed={filters.genreIds.includes(g.id)}
                  onClick={() => toggle('genreIds', g.id)}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="filter-row">
            <label>
              Minimum rating
              <select value={filters.minRating} onChange={(e) => setFilters({ ...filters, minRating: Number(e.target.value) })}>
                <option value={0}>Any</option>
                <option value={6}>6+</option>
                <option value={7}>7+</option>
                <option value={8}>8+</option>
              </select>
            </label>
            <label>
              Country
              <select
                value={filters.region}
                onChange={(e) => setFilters({ ...filters, region: e.target.value, providerIds: [] })}
              >
                {REGIONS.map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </label>
          </div>

          {services.length > 0 && (
            <fieldset>
              <legend>Only on our services <span className="muted">(optional)</span></legend>
              <div className="chips">
                {services.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`chip provider-chip ${filters.providerIds.includes(s.id) ? 'on' : ''}`}
                    aria-pressed={filters.providerIds.includes(s.id)}
                    onClick={() => toggle('providerIds', s.id)}
                  >
                    {s.logoPath && <img src={logoUrl(s.logoPath)!} alt="" width={20} height={20} />}
                    {s.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {error && <p className="error" role="alert">{error}</p>}
          <button type="button" className="btn primary big" onClick={start} disabled={busy}>
            {busy ? 'Shuffling the deck…' : `Start swiping${members.length > 1 ? ` with ${members.length} people` : ''}`}
          </button>
        </section>
      ) : (
        <section className="panel waiting">
          <div className="spinner" aria-hidden="true" />
          <p>
            Waiting for <strong>{members.find((m) => m.id === room.hostId)?.name ?? 'the host'}</strong> to pick
            tonight’s options and start…
          </p>
        </section>
      )}
    </div>
  );
}
