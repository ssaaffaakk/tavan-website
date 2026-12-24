import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, test } from 'vitest';
import { profile } from '../src/content/profile.js';
import { LanguageProvider } from '../src/i18n/language.jsx';
import ProfilePage from '../src/pages/ProfilePage.jsx';

// The shape of a page without its words: what must match between the two languages.
const shape = ({ title, lead, facts, sections }) => ({
  title: Boolean(title),
  lead: Boolean(lead),
  facts: facts?.length ?? 0,
  sections: sections.map((s) => [s.paragraphs?.length ?? 0, s.list?.length ?? 0, s.links?.length ?? 0]),
});

test.each(Object.keys(profile))('the %s page has the same structure in Bosnian and English', (page) => {
  expect(shape(profile[page].en)).toEqual(shape(profile[page].bs));
});

test('every section has a heading and some text', () => {
  for (const page of Object.values(profile)) {
    for (const { sections } of Object.values(page)) {
      for (const section of sections) {
        expect(section.heading.trim()).not.toBe('');
        expect((section.paragraphs?.length ?? 0) + (section.list?.length ?? 0)).toBeGreaterThan(0);
      }
    }
  }
});

test("the work page links to Tavan's book and catalogue online, in a new tab", () => {
  const html = renderToString(h(MemoryRouter, null, h(LanguageProvider, null, h(ProfilePage, { page: 'work' }))));
  for (const href of ['https://online.fliphtml5.com/jlagr/ftyu/', 'https://online.fliphtml5.com/vmech/nqmd/']) {
    const link = html.match(new RegExp(`<a[^>]*href="${href}"[^>]*>`))?.[0];
    expect(link, href).toContain('target="_blank"');
    expect(link, href).toContain('rel="noopener noreferrer"');
  }
});
