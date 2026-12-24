import { Link } from 'react-router';
import { useLanguage } from '../i18n/language.jsx';

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <section className="mx-auto max-w-2xl px-4 pt-20 text-center sm:px-6">
      <p className="label text-accent">404</p>
      <h1 className="mt-4 font-display text-4xl">{t('notFound.title')}</h1>
      <p className="mt-4 font-serif text-lg text-muted">{t('notFound.body')}</p>
      <Link to="/" className="label mt-8 inline-block border-b border-accent pb-1 text-accent">
        {t('notFound.home')} →
      </Link>
    </section>
  );
}
