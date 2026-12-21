import { useEffect, useState } from 'react';

export type Route = { name: 'home' } | { name: 'room'; code: string };

// Hash routes (#/room/K7MQ2X) work on any static host without server rewrites.
export function parseHash(hash: string): Route {
  const match = hash.match(/^#\/room\/([A-Za-z0-9]+)\/?$/);
  return match ? { name: 'room', code: match[1].toUpperCase() } : { name: 'home' };
}

export function roomHref(code: string) {
  return `#/room/${code}`;
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
