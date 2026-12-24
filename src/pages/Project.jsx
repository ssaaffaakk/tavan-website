import { Link, useParams } from 'react-router';
import Figure from '../components/Figure.jsx';
import Reveal from '../components/Reveal.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { useApi } from '../lib/api.js';
import { paragraphs } from '../lib/format.js';
import NotFound from './NotFound.jsx';

/** One project, laid out like an article: title on the left, image on the right. */
export default function Project() {
  const { slug } = useParams();
  const { lang, t } = useLanguage();
  const { data, error } = useApi(`/api/projects/${encodeURIComponent(slug)}?lang=${lang}`);

  if (error?.code === 'not_found') return <NotFound />;
  if (error) return <p className="mx-auto max-w-2xl px-4 pt-16 text-center font-serif text-muted">{t('load.error')}</p>;
  if (!data) return <div aria-busy="true" className="min-h-[70vh]" />;

  const { project } = data;
  return (
    <article className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <header className="grid items-center gap-10 md:grid-cols-2 md:gap-14">
        <div>
          <p className="label flex flex-wrap gap-x-3">
            <Link to="/projects" className="text-muted hover:text-accent">
              {t('nav.projects')}
            </Link>
            <span aria-hidden="true" className="text-rule">/</span>
            <span className="text-accent">{t(`status.${project.status}`)}</span>
          </p>
          <h1 className="mt-5 font-display text-4xl leading-tight text-balance sm:text-5xl">{project.title}</h1>
          <p className="mt-5 font-serif text-xl leading-relaxed text-muted">{project.summary}</p>
          <p className="label mt-8 flex flex-wrap gap-x-4 border-t border-rule pt-4 font-medium text-muted">
            {project.funder && <span className="text-ink">{project.funder}</span>}
            {project.years && <span>{project.years}</span>}
          </p>
        </div>
        <div className="aspect-[4/3] overflow-hidden">
          <Figure src={project.imageUrl} />
        </div>
      </header>

      <Reveal className="drop-cap mx-auto mt-16 max-w-2xl space-y-6 font-serif text-xl leading-relaxed">
        {paragraphs(project.body).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </Reveal>
    </article>
  );
}
