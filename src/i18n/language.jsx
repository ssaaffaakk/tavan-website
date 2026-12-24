import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dictionary } from './dictionary.js';

const STORAGE_KEY = 'tavan-lang';
const LanguageContext = createContext(null);

function initialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'bs' || saved === 'en') return saved;
  } catch {
    /* storage blocked: fall through to the default */
  }
  return 'bs';
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
  }, [lang]);

  const t = useCallback((key) => dictionary[lang][key] ?? key, [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

/** `{ lang, setLang, t }`; `t(key)` returns the interface string in the current language. */
export function useLanguage() {
  return useContext(LanguageContext);
}
