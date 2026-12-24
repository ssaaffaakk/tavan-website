import { expect, test } from 'vitest';
import { profile } from '../src/content/profile.js';

// The shape of a page without its words: what must match between the two languages.
const shape = ({ title, lead, facts, sections }) => ({
  title: Boolean(title),
  lead: Boolean(lead),
  facts: facts?.length ?? 0,
  sections: sections.map((s) => [s.paragraphs?.length ?? 0, s.list?.length ?? 0]),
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
