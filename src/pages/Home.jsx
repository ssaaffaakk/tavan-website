import { Link } from 'react-router';
import Figure from '../components/Figure.jsx';
import GroupList from '../components/GroupList.jsx';
import NewsletterBand from '../components/NewsletterBand.jsx';
import Reveal from '../components/Reveal.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { useApi } from '../lib/api.js';
import { formatDate, postPath } from '../lib/format.js';

// The home page lists the same kind of content in different presentations,
// following the Novi Plamen sequence in docs/design-notes.md.
export default function Home() {
  const { lang, t } = useLanguage();
  const { data, error } = useApi(`/api/home?lang=${lang}`);

  if (error) return <p className="mx-auto max-w-2xl px-4 pt-16 text-center font-serif text-muted">{t('load.error')}</p>;
  if (!data) return <div aria-busy="true" className="min-h-[70vh]" />;

  return (
    <div className="mx-auto max-w-6xl space-y-20 px-4 pt-8 sm:px-6">
      <Mosaic posts={data.featured} />
      <TextCards posts={data.texts} />
      <ShortNews posts={data.news} />
      <ProjectsPanel projects={data.projects} />
      <GroupsAndJoin groups={data.groups} />
      <NewsletterBand />
    </div>
  );
}

function PostMeta({ post, onDark = false }) {
  const { lang, t } = useLanguage();
  return (
    <p className="label flex flex-wrap gap-x-3">
      <span className={onDark ? 'text-accent-on-dark' : 'text-accent'}>{t(`category.${post.category}`)}</span>
      <span className={`font-medium ${onDark ? 'text-white/70' : 'text-muted'}`}>{formatDate(post.publishedAt, lang)}</span>
    </p>
  );
}

/** Block 1: one large and four small tiles with the text over the image. */
function Mosaic({ posts }) {
  const { t } = useLanguage();
  return (
    <Reveal as="section" aria-label={t('home.featured')} className="grid grid-cols-2 gap-3 md:h-[34rem] md:grid-cols-4 md:grid-rows-2">
      {posts.map((post, index) => {
        const large = index === 0;
        return (
          <Link
            key={post.slug}
            to={postPath(post)}
            className={`group relative overflow-hidden ${large ? 'col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto' : 'col-span-2 aspect-[16/10] sm:col-span-1 sm:aspect-[4/3] md:aspect-auto'}`}
          >
            <div className="absolute inset-0">
              <Figure src={post.imageUrl} tone="dark" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className={`absolute inset-x-0 bottom-0 ${large ? 'p-6 sm:p-8' : 'p-4 sm:p-5'}`}>
              <PostMeta post={post} onDark />
              <h3 className={`mt-2 font-display leading-tight text-white ${large ? 'text-3xl sm:text-4xl' : 'text-xl'}`}>
                {post.title}
              </h3>
              {post.author && <p className="label mt-2 font-medium text-white/70">{post.author}</p>}
            </div>
          </Link>
        );
      })}
    </Reveal>
  );
}

/** Block 2: latest texts, image on top. */
function TextCards({ posts }) {
  const { t } = useLanguage();
  return (
    <Reveal as="section">
      <SectionHeading title={t('home.texts')} link="/texts" linkLabel={t('home.allTexts')} />
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <Link key={post.slug} to={postPath(post)} className="group block">
            <div className="aspect-[4/3] overflow-hidden">
              <Figure src={post.imageUrl} />
            </div>
            <div className="mt-4">
              <PostMeta post={post} />
              <h3 className="mt-2 font-display text-2xl leading-snug transition-colors group-hover:text-accent">
                {post.title}
              </h3>
              {post.author && <p className="label mt-2 font-medium text-muted">{post.author}</p>}
            </div>
          </Link>
        ))}
      </div>
    </Reveal>
  );
}

/** Block 3: short news without images, like Novi Plamen's "Iskre". */
function ShortNews({ posts }) {
  const { lang, t } = useLanguage();
  return (
    <Reveal as="section">
      <SectionHeading title={t('home.news')} link="/news" linkLabel={t('home.allNews')} />
      <div className="grid gap-x-8 gap-y-12 md:grid-cols-3">
        {posts.map((post) => (
          <article key={post.slug} className="flex flex-col">
            <p className="label border-b-2 border-ink pb-2 text-accent">{t(`category.${post.category}`)}</p>
            <p className="label mt-4 font-medium text-muted">{formatDate(post.publishedAt, lang)}</p>
            <h3 className="mt-2 font-display text-2xl leading-snug text-accent">
              <Link to={postPath(post)} className="hover:underline">
                {post.title}
              </Link>
            </h3>
            <p className="mt-3 flex-1 font-serif text-lg leading-relaxed text-ink/85">{post.excerpt}</p>
            <Link to={postPath(post)} className="label mt-4 text-accent hover:underline" aria-label={post.title}>
              {t('home.more')} →
            </Link>
          </article>
        ))}
      </div>
    </Reveal>
  );
}

/** Block 4: a framed panel with numbered projects, like Novi Plamen's "Dosije". */
function ProjectsPanel({ projects }) {
  const { t } = useLanguage();
  return (
    <Reveal as="section" className="border border-rule bg-surface px-6 py-10 sm:px-10 sm:py-12">
      <p className="label text-accent">{t('home.projects')}</p>
      <div className="mt-3 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <h2 className="max-w-2xl font-display text-3xl leading-tight sm:text-4xl">{t('home.projectsIntro')}</h2>
        <Link to="/projects" className="label shrink-0 border-b border-accent pb-1 text-accent">
          {t('home.allProjects')} →
        </Link>
      </div>
      <ol className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project, index) => (
          <li key={project.slug}>
            <div className="flex items-center gap-3">
              <span className="label text-accent">{index + 1}</span>
              <span aria-hidden="true" className="h-px flex-1 bg-accent/40" />
              {project.status === 'ongoing' && (
                <span className="label bg-accent px-2 py-0.5 text-[0.625rem] text-paper">{t('status.ongoing')}</span>
              )}
            </div>
            <h3 className="mt-4 font-display text-xl leading-snug">
              <Link to={`/projects/${project.slug}`} className="hover:text-accent">
                {project.title}
              </Link>
            </h3>
            {project.funder && <p className="label mt-2 font-medium text-muted">{project.funder}</p>}
          </li>
        ))}
      </ol>
    </Reveal>
  );
}

/** Block 5: the weekly groups next to the way in: a meeting with a coordinator. */
function GroupsAndJoin({ groups }) {
  const { t } = useLanguage();
  return (
    <Reveal as="section" className="grid gap-12 md:grid-cols-[1.4fr_1fr] md:gap-0 md:divide-x md:divide-rule">
      <div className="md:pr-12">
        <SectionHeading title={t('home.groups')} />
        <p className="font-serif text-lg text-muted">{t('home.groupsIntro')}</p>
        <GroupList groups={groups} />
      </div>
      <div className="md:pl-12">
        <div className="border-t-2 border-accent pt-6 md:sticky md:top-20">
          <p className="label text-accent">{t('home.join')}</p>
          <h2 className="mt-3 font-display text-3xl leading-tight">{t('home.joinTitle')}</h2>
          <p className="mt-4 font-serif text-lg leading-relaxed">{t('home.joinBody')}</p>
          <Link to="/meet" className="label mt-6 inline-block bg-ink px-5 py-3 text-paper transition-colors hover:bg-accent">
            {t('action.book')} →
          </Link>
        </div>
      </div>
    </Reveal>
  );
}
