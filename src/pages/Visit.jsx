import { Link } from 'react-router';
import Figure from '../components/Figure.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { ADDRESS, EMAIL, PHONE } from '../content/contact.js';
import { useLanguage } from '../i18n/language.jsx';

/** Address, contact and the way to a first meeting. The map is a placeholder: no third-party embed. */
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
        <div className="aspect-[4/3] overflow-hidden md:aspect-auto md:min-h-[28rem]">
          <Figure placeholder="visit.mapPlaceholder" />
        </div>
      </div>
    </div>
  );
}
