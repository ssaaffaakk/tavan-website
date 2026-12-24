import { ADDRESS, LOCATION } from '../content/contact.js';
import { useLanguage } from '../i18n/language.jsx';
import Logo from './Logo.jsx';

const place = encodeURIComponent(`${ADDRESS[0]}, ${ADDRESS[1]}`);
// Google Maps URLs (the documented api=1 form) find the exact house number.
export const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${place}`;
export const DIRECTIONS_LINK = `https://www.google.com/maps/dir/?api=1&destination=${place}`;

// The embed fits this box and centres on it, which is where the pin is drawn.
const { lat, lon } = LOCATION;
const bbox = [lon - 0.006, lat - 0.003, lon + 0.006, lat + 0.003].map((n) => n.toFixed(4)).join(',');
const EMBED = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`;

/**
 * OpenStreetMap in the site's colours: grey with a brown tint, inverted in the dark theme.
 * The map is a picture, not a widget, so it never traps the page scroll on a phone;
 * the whole frame opens Google Maps.
 */
export default function LocationMap() {
  const { t } = useLanguage();
  return (
    <figure className="flex h-full flex-col">
      <a
        href={MAP_LINK}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${t('visit.openMap')}: ${ADDRESS[0]}, ${ADDRESS[1]}`}
        className="group relative block min-h-[22rem] flex-1 overflow-hidden border border-rule bg-band"
      >
        {/* Larger than the frame on every side, so OSM's own buttons fall outside it. */}
        <iframe
          title={t('visit.mapTitle')}
          src={EMBED}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-16 h-[calc(100%+8rem)] w-[calc(100%+8rem)] border-0 grayscale contrast-[1.08] dark:brightness-90 dark:invert"
        />
        <span aria-hidden="true" className="absolute inset-0 bg-accent/12 mix-blend-multiply dark:bg-accent/8 dark:mix-blend-screen" />
        <span aria-hidden="true" className="absolute inset-0 shadow-[inset_0_0_70px_10px_var(--color-paper)]" />

        <span aria-hidden="true" className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-full flex-col items-center">
          <span className="absolute top-0 size-14 rounded-full bg-accent/35 motion-safe:animate-ping" />
          <span className="relative grid size-14 place-items-center rounded-full bg-ink text-paper shadow-lg ring-4 ring-paper transition-transform duration-300 group-hover:-translate-y-1">
            <Logo className="size-9" title="" />
          </span>
          <span className="h-4 w-0.5 bg-ink" />
          <span className="size-1.5 rounded-full bg-ink" />
        </span>

        <span className="absolute bottom-4 left-4 bg-paper/90 px-3 py-2 backdrop-blur-sm">
          <span className="block font-serif text-base text-ink">{ADDRESS[0]}</span>
          <span className="label block text-[0.625rem] text-muted">
            {lat.toFixed(4)}° N · {lon.toFixed(4)}° E
          </span>
        </span>
        <span className="label absolute top-4 right-4 bg-ink px-4 py-2.5 text-[0.6875rem] text-paper transition-colors group-hover:bg-accent">
          {t('visit.openMap')} ↗
        </span>
      </a>
      <figcaption className="mt-3 text-right text-xs text-muted">
        {t('visit.mapCredit')}{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline hover:text-accent">
          © OpenStreetMap
        </a>{' '}
        contributors
      </figcaption>
    </figure>
  );
}
