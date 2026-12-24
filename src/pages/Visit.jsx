import { Link } from 'react-router';
import LocationMap, { DIRECTIONS_LINK } from '../components/LocationMap.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { ADDRESS, EMAIL, PHONE } from '../content/contact.js';
import { useLanguage } from '../i18n/language.jsx';

/** Address, contact, the way to a first meeting, and where to find Tavan on the map. */
export default function Visit() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <PageHeader title={t('nav.visit')} lead={t('visit.lead')} />

      <div className="mt-14 grid gap-12 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-10">
          <section>
            <h2 className="label border-b-2 border-ink pb-3 text-accent">{t('footer.address')}</h2>
            <address className="mt-4 font-serif text-xl leading-relaxed not-italic">
              {ADDRESS.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <a
              href={DIRECTIONS_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="label mt-4 inline-block text-accent hover:underline"
            >
              {t('visit.directions')} ↗
            </a>
          </section>
          <section>
            <h2 className="label border-b-2 border-ink pb-3 text-accent">{t('footer.contact')}</h2>
            <p className="mt-4 font-serif text-xl leading-relaxed">
              <a href={`tel:${PHONE.replaceAll(' ', '')}`} className="block hover:text-accent">
                {PHONE}
              </a>
              <a href={`mailto:${EMAIL}`} className="block hover:text-accent">
                {EMAIL}
              </a>
            </p>
          </section>
          <section className="border-t-2 border-accent pt-6">
            <p className="font-serif text-lg leading-relaxed">{t('visit.hours')}</p>
            <Link to="/meet" className="label mt-6 inline-block bg-ink px-5 py-3 text-paper transition-colors hover:bg-accent">
              {t('action.book')} →
            </Link>
          </section>
        </div>
        <div className="md:min-h-[28rem]">
          <LocationMap />
        </div>
      </div>
    </div>
  );
}
