import { Link, useParams } from 'react-router';
import Figure from '../components/Figure.jsx';
import Reveal from '../components/Reveal.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { useApi } from '../lib/api.js';
import { formatDate, paragraphs } from '../lib/format.js';
import NotFound from './NotFound.jsx';

// Layout follows the Novi Plamen article page (docs/design-notes.md): title on the
// left, image on the right, a drop cap, and a donation reminder at the end.
export default function Article() {
  const { slug } = useParams();
  const { lang, t } = useLanguage();
  const { data, error } = useApi(`/api/posts/${encodeURIComponent(slug)}?lang=${lang}`);

  if (error?.code === 'not_found') return <NotFound />;
  if (error) return <p className="mx-auto max-w-2xl px-4 pt-16 text-center font-serif text-muted">{t('load.error')}</p>;
  if (!data) return <div aria-busy="true" className="min-h-[70vh]" />;

  const { post } = data;
  const section = post.kind === 'text' ? 'texts' : 'news';
  const poem = post.category === 'poetry';

  return (
    <article className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <header className="grid items-center gap-10 md:grid-cols-2 md:gap-14">
        <div>
          <p className="label flex flex-wrap gap-x-3">
            <Link to={`/${section}`} className="text-muted hover:text-accent">
              {t(`nav.${section}`)}
            </Link>
            <span aria-hidden="true" className="text-rule">/</span>
            <span className="text-accent">{t(`category.${post.category}`)}</span>
          </p>
          <h1 className="mt-5 font-display text-4xl leading-tight text-balance sm:text-5xl">{post.title}</h1>
          <p className="mt-5 font-serif text-xl leading-relaxed text-muted">{post.excerpt}</p>
          <p className="label mt-8 flex flex-wrap gap-x-4 border-t border-rule pt-4 font-medium text-muted">
            {post.author && <span className="text-ink">{post.author}</span>}
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, lang)}</time>
          </p>
        </div>
        <div className="aspect-[4/3] overflow-hidden">
          <Figure src={post.imageUrl} alt="" />
        </div>
      </header>

      <Reveal
        className={`mx-auto mt-16 max-w-2xl space-y-6 font-serif text-xl leading-relaxed ${poem ? 'whitespace-pre-line' : 'drop-cap'}`}
      >
        {paragraphs(post.body).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </Reveal>

      <aside className="mx-auto mt-20 max-w-2xl border-t-2 border-accent pt-6">
        <p className="label text-accent">{t('action.donate')}</p>
        <h2 className="mt-3 font-display text-2xl leading-snug">{t('article.supportTitle')}</h2>
        <p className="mt-3 font-serif text-lg leading-relaxed text-ink/85">{t('article.supportBody')}</p>
        <Link to="/donate" className="label mt-6 inline-block bg-ink px-5 py-3 text-paper transition-colors hover:bg-accent">
          {t('action.donate')} →
        </Link>
      </aside>
    </article>
  );
}
