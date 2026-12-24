import { Link } from 'react-router';
import Figure from '../components/Figure.jsx';
import Reveal from '../components/Reveal.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { useApi } from '../lib/api.js';
import { formatDate, postPath } from '../lib/format.js';

/** All texts or all news, newest first. `kind` is "text" or "news". */
export default function PostList({ kind }) {
  const { lang, t } = useLanguage();
  const { data, error } = useApi(`/api/posts?kind=${kind}&lang=${lang}`);
  const section = kind === 'text' ? 'texts' : 'news';

  return (
    <section className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
      <h1 className="font-display text-5xl">{t(`nav.${section}`)}</h1>
      <p className="mt-4 max-w-2xl font-serif text-xl text-muted">{t(`${section}.intro`)}</p>

      {error && <p className="mt-12 font-serif text-muted">{t('load.error')}</p>}
      {!data && !error && <div aria-busy="true" className="min-h-[50vh]" />}

      {data && (
        <ol className="mt-12 divide-y divide-rule border-t-2 border-ink">
          {data.posts.map((post) => (
            <Reveal as="li" key={post.slug}>
              <Link to={postPath(post)} className="group grid gap-5 py-8 sm:grid-cols-[1fr_12rem] sm:gap-8">
                <div>
                  <p className="label flex flex-wrap gap-x-3">
                    <span className="text-accent">{t(`category.${post.category}`)}</span>
                    <time dateTime={post.publishedAt} className="font-medium text-muted">
                      {formatDate(post.publishedAt, lang)}
                    </time>
                  </p>
                  <h2 className="mt-2 font-display text-3xl leading-snug transition-colors group-hover:text-accent">
                    {post.title}
                  </h2>
                  <p className="mt-3 font-serif text-lg leading-relaxed text-ink/85">{post.excerpt}</p>
                  {post.author && <p className="label mt-3 font-medium text-muted">{post.author}</p>}
                </div>
                <div className="order-first aspect-[4/3] overflow-hidden sm:order-none">
                  <Figure src={post.imageUrl} />
                </div>
              </Link>
            </Reveal>
          ))}
        </ol>
      )}
    </section>
  );
}
