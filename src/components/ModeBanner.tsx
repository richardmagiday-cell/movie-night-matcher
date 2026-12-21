import { hasFirebase } from '../lib/store';
import { hasTmdb } from '../lib/tmdb';

/** Tells people when the app is running without its backends, and what that means. */
export default function ModeBanner() {
  if (hasFirebase && hasTmdb) return null;
  return (
    <aside className="mode-banner">
      <strong>Demo mode.</strong>{' '}
      {!hasFirebase && <>Rooms sync between tabs on this device only (add Firebase config to play across devices). </>}
      {!hasTmdb && <>Movies come from a small built-in list of public-domain classics (add a TMDB token for the full catalog).</>}
    </aside>
  );
}
