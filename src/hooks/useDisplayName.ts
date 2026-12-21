import { useState } from 'react';
import { hasFirebase } from '../lib/store';

const KEY = 'mnm:name';
// In local demo mode each tab plays a different person, so remember the name per tab.
const storage = () => (hasFirebase ? localStorage : sessionStorage);
export const MAX_NAME_LENGTH = 24;

export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
}

/** The user's display name, remembered between visits. */
export function useDisplayName(): [string, (name: string) => void] {
  const [name, setName] = useState(() => storage().getItem(KEY) ?? '');
  return [
    name,
    (next: string) => {
      setName(next);
      storage().setItem(KEY, cleanName(next));
    },
  ];
}
