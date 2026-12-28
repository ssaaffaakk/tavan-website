import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import Footer from '../src/components/Footer.jsx';
import { LanguageProvider } from '../src/i18n/language.jsx';

const html = renderToString(h(MemoryRouter, null, h(LanguageProvider, null, h(Footer))));

describe('footer', () => {
  test("links to Tavan's Facebook page in a new tab", () => {
    const link = html.match(/<a[^>]*href="https:\/\/www\.facebook\.com\/udruzenjetavan\/"[^>]*>[\s\S]*?<\/a>/)?.[0];
    expect(link).toContain('target="_blank"');
    expect(link).toContain('rel="noopener noreferrer"');
    expect(link).toContain('Facebook');
  });

  test("links to Tavan's Instagram profile in a new tab", () => {
    const link = html.match(/<a[^>]*href="https:\/\/www\.instagram\.com\/udruzenjetavan\/"[^>]*>[\s\S]*?<\/a>/)?.[0];
    expect(link).toContain('target="_blank"');
    expect(link).toContain('rel="noopener noreferrer"');
    expect(link).toContain('Instagram');
  });

  test('links to the admin page', () => {
    expect(html).toMatch(/<a[^>]*href="\/admin"[^>]*>[^<]*<\/a>/);
  });
});
