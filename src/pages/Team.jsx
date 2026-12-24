import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import Reveal from '../components/Reveal.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { useApi } from '../lib/api.js';

const TEAMS = ['coordinator', 'volunteer', 'member'];

/** Coordinators, volunteers and listed community members; a team with nobody in it is left out. */
export default function Team() {
  const { lang, t } = useLanguage();
  const { data, error } = useApi(`/api/team?lang=${lang}`);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <PageHeader title={t('nav.team')} lead={t('team.lead')} />

      {error && <p className="mt-12 font-serif text-muted">{t('load.error')}</p>}
      {!data && !error && <div aria-busy="true" className="min-h-[50vh]" />}

      {data &&
        TEAMS.map((team) => {
          const people = data.team.filter((person) => person.team === team);
          if (people.length === 0) return null;
          return (
            <Reveal as="section" key={team} className="mt-16">
              <h2 className="label border-b-2 border-ink pb-3 text-accent">{t(`team.${team}`)}</h2>
              <ul className="grid gap-x-10 md:grid-cols-2">
                {people.map((person) => (
                  <li key={person.slug} className="border-b border-rule py-8">
                    <h3 className="font-display text-2xl">{person.name}</h3>
                    <p className="label mt-1 font-medium text-muted">{person.role}</p>
                    <p className="mt-4 font-serif text-lg leading-relaxed text-ink/85">{person.bio}</p>
                  </li>
                ))}
              </ul>
              {team === 'coordinator' && (
                <Link to="/meet" className="label mt-8 inline-block bg-ink px-5 py-3 text-paper transition-colors hover:bg-accent">
                  {t('action.book')} →
                </Link>
              )}
            </Reveal>
          );
        })}
    </div>
  );
}
