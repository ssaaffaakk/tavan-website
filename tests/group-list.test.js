import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import GroupList from '../src/components/GroupList.jsx';
import { LanguageProvider } from '../src/i18n/language.jsx';

const render = (groups) => renderToString(h(LanguageProvider, null, h(GroupList, { groups })));
const group = { slug: 'tai-chi', open: true, name: 'Tai chi', description: 'Weekly sessions.' };

describe('GroupList', () => {
  test("shows a group's picture", () => {
    const html = render([{ ...group, imageUrl: '/images/demo/instagram-tai-chi.jpg' }]);
    expect(html.match(/<img[^>]*>/g)).toHaveLength(1);
    expect(html).toContain('src="/images/demo/instagram-tai-chi.jpg"');
  });

  test('shows no picture or placeholder for a group without one', () => {
    const html = render([{ ...group, imageUrl: null }]);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('placeholder');
  });
});
