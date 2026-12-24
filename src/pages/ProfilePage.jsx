import PageHeader from '../components/PageHeader.jsx';
import Reveal from '../components/Reveal.jsx';
import { profile } from '../content/profile.js';
import { useLanguage } from '../i18n/language.jsx';

/** A page of the organisation profile: heading on the left of each section, text on the right. */
export default function ProfilePage({ page, children }) {
  const { lang } = useLanguage();
  const { title, lead, facts, sections } = profile[page][lang];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <PageHeader title={title} lead={lead} />

      {facts && (
        <Reveal as="dl" className="mt-14 grid grid-cols-2 border-t-2 border-ink md:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="border-b border-rule py-6 pr-4 md:border-b-0">
              <dt className="sr-only">{fact.label}</dt>
              <dd className="font-display text-5xl text-accent">{fact.value}</dd>
              <dd className="label mt-2 font-medium text-muted">{fact.label}</dd>
            </div>
          ))}
        </Reveal>
      )}

      <div className="mt-16 divide-y divide-rule border-t border-rule">
        {sections.map((section) => (
          <Reveal as="section" key={section.heading} className="grid gap-4 py-10 md:grid-cols-[16rem_1fr] md:gap-12">
            <h2 className="font-display text-2xl leading-snug">{section.heading}</h2>
            <div className="max-w-2xl space-y-5 font-serif text-lg leading-relaxed">
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.list && (
                <ul className="space-y-2 border-l-2 border-accent/50 pl-5">
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {section.links?.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-accent underline underline-offset-4 hover:text-ink"
                >
                  {link.label} ↗
                </a>
              ))}
            </div>
          </Reveal>
        ))}
      </div>

      {children}
    </div>
  );
}
