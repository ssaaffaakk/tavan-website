import { useLanguage } from '../i18n/language.jsx';

/** The top of every "Tavan" page: section label, title and lead paragraph. */
export default function PageHeader({ title, lead }) {
  const { t } = useLanguage();
  return (
    <header className="max-w-3xl">
      <p className="label text-accent">{t('nav.tavan')}</p>
      <h1 className="mt-4 font-display text-5xl leading-tight text-balance sm:text-6xl">{title}</h1>
      {lead && <p className="mt-6 font-serif text-xl leading-relaxed text-ink/85 sm:text-2xl">{lead}</p>}
    </header>
  );
}
