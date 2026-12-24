import { Link } from 'react-router';
import Figure from '../components/Figure.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Reveal from '../components/Reveal.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { useApi } from '../lib/api.js';

/** Ongoing projects as large panels, completed ones as a numbered list. */
export default function Projects() {
  const { lang, t } = useLanguage();
  const { data, error } = useApi(`/api/projects?lang=${lang}`);
  const ongoing = data?.projects.filter((p) => p.status === 'ongoing') ?? [];
  const completed = data?.projects.filter((p) => p.status === 'completed') ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <PageHeader title={t('nav.projects')} lead={t('home.projectsIntro')} />

      {error && <p className="mt-12 font-serif text-muted">{t('load.error')}</p>}
      {!data && !error && <div aria-busy="true" className="min-h-[50vh]" />}

      {ongoing.map((project) => (
        <Reveal key={project.slug} as="section" className="mt-14 border border-rule bg-surface">
          <Link to={`/projects/${project.slug}`} className="group grid md:grid-cols-2">
            <div className="aspect-[4/3] overflow-hidden md:aspect-auto">
              <Figure src={project.imageUrl} />
            </div>
            <div className="p-6 sm:p-10">
              <p className="label flex flex-wrap items-center gap-3">
                <span className="bg-accent px-2 py-0.5 text-paper">{t('status.ongoing')}</span>
                {project.funder && <span className="font-medium text-muted">{project.funder}</span>}
              </p>
              <h2 className="mt-5 font-display text-4xl leading-tight transition-colors group-hover:text-accent">
                {project.title}
              </h2>
              <p className="mt-4 font-serif text-lg leading-relaxed text-ink/85">{project.summary}</p>
              <p className="label mt-6 text-accent">{t('home.more')} →</p>
            </div>
          </Link>
        </Reveal>
      ))}

      {completed.length > 0 && (
        <Reveal as="section" className="mt-20">
          <h2 className="label border-b-2 border-ink pb-3 text-accent">{t('projects.completed')}</h2>
          <ol className="divide-y divide-rule">
            {completed.map((project, index) => (
              <li key={project.slug}>
                <Link
                  to={`/projects/${project.slug}`}
                  className="group grid gap-2 py-8 sm:grid-cols-[3rem_1fr] md:grid-cols-[3rem_1fr_14rem] md:gap-8"
                >
                  <span className="label text-accent">{index + 1}</span>
                  <div>
                    <h3 className="font-display text-2xl leading-snug transition-colors group-hover:text-accent">
                      {project.title}
                    </h3>
                    <p className="mt-2 max-w-2xl font-serif text-lg leading-relaxed text-ink/85">{project.summary}</p>
                  </div>
                  <p className="label font-medium text-muted sm:col-start-2 md:col-start-auto">
                    {[project.funder, project.years].filter(Boolean).join(' · ')}
                  </p>
                </Link>
              </li>
            ))}
          </ol>
        </Reveal>
      )}
    </div>
  );
}
