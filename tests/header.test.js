import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, test } from 'vitest';
import Header from '../src/components/Header.jsx';
import { LanguageProvider } from '../src/i18n/language.jsx';

// useTheme reads the theme class that index.html sets on <html>.
beforeAll(() => {
  globalThis.document = { documentElement: { classList: { contains: () => false } } };
});

const renderHeader = (path) =>
  renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LanguageProvider, null, h(Header))));

const headings = (html) => html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) ?? [];

describe('masthead heading', () => {
  test('is the page heading on the home page, which has no other', () => {
    const found = headings(renderHeader('/'));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('Tavan');
  });

  test('is not a heading on other pages, which have their own', () => {
    expect(headings(renderHeader('/about'))).toHaveLength(0);
  });
});
