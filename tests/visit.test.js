import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { LanguageProvider } from '../src/i18n/language.jsx';
import Visit from '../src/pages/Visit.jsx';

const html = renderToString(h(MemoryRouter, null, h(LanguageProvider, null, h(Visit))));
const decoded = html.replaceAll('&amp;', '&');

describe('how to find us', () => {
  test('shows Tavan on an OpenStreetMap map, centred on Mehmeda Spahe', () => {
    const src = decoded.match(/<iframe[^>]*src="([^"]+)"/)?.[1];
    expect(src).toMatch(/^https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?bbox=/);
    const [west, south, east, north] = new URL(src).searchParams.get('bbox').split(',').map(Number);
    expect((west + east) / 2).toBeCloseTo(18.4195, 3);
    expect((south + north) / 2).toBeCloseTo(43.8596, 3);
    expect(html).not.toContain('Karta slijedi');
  });

  test('opens the exact address and directions in Google Maps', () => {
    expect(decoded).toContain('https://www.google.com/maps/search/?api=1&query=Mehmeda%20Spahe%2012%2C%2071000%20Sarajevo');
    expect(decoded).toContain('https://www.google.com/maps/dir/?api=1&destination=Mehmeda%20Spahe%2012%2C%2071000%20Sarajevo');
  });

  test('credits OpenStreetMap, as its licence requires', () => {
    expect(decoded).toContain('https://www.openstreetmap.org/copyright');
    expect(html).toContain('OpenStreetMap');
  });
});
