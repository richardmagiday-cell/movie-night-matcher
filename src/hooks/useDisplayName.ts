import { useState } from 'react';

const KEY = 'mnm:name';
export const MAX_NAME_LENGTH = 24;

export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
}

/** The user's display name, remembered between visits. */
export function useDisplayName(): [string, (name: string) => void] {
  const [name, setName] = useState(() => localStorage.getItem(KEY) ?? '');
  return [
    name,
    (next: string) => {
      setName(next);
      localStorage.setItem(KEY, cleanName(next));
    },
  ];
}
