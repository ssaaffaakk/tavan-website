import { useState } from 'react';

const STORAGE_KEY = 'tavan-theme';

/** Light/dark switch. The first paint is handled by the inline script in index.html. */
export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
    setDark(next);
  }

  return { dark, toggle };
}
