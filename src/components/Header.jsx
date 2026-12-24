import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useLanguage } from '../i18n/language.jsx';
import { useTheme } from '../lib/useTheme.js';
import Logo from './Logo.jsx';
import { ChevronIcon, MenuIcon, MoonIcon, SunIcon } from './icons.jsx';
import { mainLinks, tavanLinks } from './navigation.js';

const navItem =
  'label inline-flex items-center gap-1 py-3 tracking-[0.2em] text-ink/80 transition-colors hover:text-accent aria-[current=page]:text-accent';

export default function Header() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const Masthead = pathname === '/' ? 'h1' : 'div';
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const mastheadRef = useRef(null);

  // Close the mobile menu after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  // Show the small logo in the top bar once the large one has scrolled away.
  useEffect(() => {
    // The top margin matches the sticky bar (h-12), which covers the masthead as it leaves.
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting), {
      rootMargin: '-48px 0px 0px 0px',
    });
    observer.observe(mastheadRef.current);
    return () => observer.disconnect();
  }, []);

  // The top bar sits outside <header> so it stays stuck for the whole page:
  // a sticky element only sticks within its parent.
  return (
    <>
      <div className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur-sm">
        <div className="relative mx-auto flex h-12 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              className="label flex items-center gap-2 md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MenuIcon open={menuOpen} />
              {menuOpen ? t('nav.close') : t('nav.menu')}
            </button>
            <LanguageSwitch />
            <ThemeSwitch />
          </div>

          <Link
            to="/"
            aria-label="Tavan"
            tabIndex={compact ? 0 : -1}
            className={`absolute left-1/2 hidden -translate-x-1/2 transition-opacity duration-300 sm:block ${compact ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          >
            <Logo className="size-8" />
          </Link>

          <div className="flex items-center gap-5">
            <Link to="/meet" className="label hidden text-ink/80 hover:text-accent sm:inline">
              {t('action.book')}
            </Link>
            <Link to="/donate" className="label border-b border-accent pb-0.5 text-accent">
              {t('action.donate')} →
            </Link>
          </div>
        </div>

        <nav id="mobile-menu" aria-label={t('nav.menu')} hidden={!menuOpen} className="border-t border-rule md:hidden">
          <ul className="mx-auto max-w-6xl animate-fade-in px-4 py-4 sm:px-6">
            <li className="label pb-2 pt-1 text-muted">{t('nav.tavan')}</li>
            {tavanLinks.map((link) => (
              <li key={link.to} className="pl-4">
                <NavLink to={link.to} className={navItem}>
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
            {mainLinks.map((link) => (
              <li key={link.to} className="border-t border-rule">
                <NavLink to={link.to} className={navItem}>
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
            <li className="border-t border-rule">
              <NavLink to="/meet" className={navItem}>
                {t('action.book')}
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>

      <header>
        <div ref={mastheadRef} className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-8 pb-5 sm:px-6">
          {/* The home page has no page title of its own, so the masthead is its heading. */}
          <Masthead>
            <Link to="/" className="flex flex-col items-center gap-3 text-ink">
              <Logo className="size-16 sm:size-20" />
              <span className="font-display text-3xl tracking-[0.3em] uppercase">Tavan</span>
            </Link>
          </Masthead>
          <p className="label mt-2 text-center font-medium tracking-[0.16em] text-muted">{t('site.tagline')}</p>
        </div>

        <nav aria-label="Tavan" className="hidden border-y border-rule md:block">
          <ul className="mx-auto flex max-w-6xl items-center justify-center gap-10 px-6">
            <li>
              <TavanDropdown />
            </li>
            {mainLinks.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className={navItem}>
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
    </>
  );
}

function TavanDropdown() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const active = tavanLinks.some((link) => pathname.startsWith(link.to));

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
    >
      <button
        type="button"
        data-active={active}
        className={`${navItem} data-[active=true]:text-accent`}
        aria-expanded={open}
        aria-controls="tavan-menu"
        onClick={() => setOpen((value) => !value)}
      >
        {t('nav.tavan')}
        <ChevronIcon open={open} />
      </button>
      <ul
        id="tavan-menu"
        data-open={open}
        className="invisible absolute left-1/2 z-20 w-60 -translate-x-1/2 translate-y-1 border border-t-2 border-rule border-t-accent bg-surface py-3 opacity-0 transition-[opacity,translate,visibility] duration-200 data-[open=true]:visible data-[open=true]:translate-y-0 data-[open=true]:opacity-100"
      >
        {tavanLinks.map((link) => (
          <li key={link.to}>
            <NavLink to={link.to} className={`${navItem} w-full px-6 py-2.5`}>
              {t(link.label)}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LanguageSwitch() {
  const { lang, setLang, t } = useLanguage();
  return (
    <div role="group" aria-label={t('switch.language')} className="label flex items-center gap-1.5">
      {[
        ['bs', 'BS', t('switch.toBosnian')],
        ['en', 'EN', t('switch.toEnglish')],
      ].map(([code, short, title], index) => (
        <span key={code} className="flex items-center gap-1.5">
          {index > 0 && <span className="text-rule">/</span>}
          <button
            type="button"
            lang={code}
            title={title}
            aria-pressed={lang === code}
            onClick={() => setLang(code)}
            className="text-muted transition-colors hover:text-ink aria-pressed:text-ink aria-pressed:underline aria-pressed:underline-offset-4"
          >
            {short}
          </button>
        </span>
      ))}
    </div>
  );
}

function ThemeSwitch() {
  const { t } = useLanguage();
  const { dark, toggle } = useTheme();
  const label = dark ? t('switch.light') : t('switch.dark');
  return (
    <button type="button" onClick={toggle} title={label} aria-label={label} className="text-muted hover:text-ink">
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
