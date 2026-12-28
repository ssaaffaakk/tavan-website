import { Link } from 'react-router';
import { ADDRESS, EMAIL, FACEBOOK, INSTAGRAM, PHONE } from '../content/contact.js';
import { useLanguage } from '../i18n/language.jsx';
import Logo from './Logo.jsx';
import { mainLinks, tavanLinks } from './navigation.js';

export default function Footer() {
  const { t } = useLanguage();
  const links = [...tavanLinks, ...mainLinks, { to: '/meet', label: 'action.book' }, { to: '/check-in', label: 'check.label' }, { to: '/donate', label: 'action.donate' }];

  return (
    <footer className="mt-24 border-t border-rule bg-band">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr_2fr]">
        <div>
          <Logo className="size-12" />
          <p className="mt-4 max-w-xs font-serif text-muted">{t('footer.free')}</p>
        </div>

        <div>
          <h2 className="label text-muted">{t('footer.address')}</h2>
          <address className="mt-3 font-serif leading-relaxed not-italic">
            {ADDRESS.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
        </div>

        <div>
          <h2 className="label text-muted">{t('footer.contact')}</h2>
          <p className="mt-3 font-serif leading-relaxed">
            <a href={`tel:${PHONE.replaceAll(' ', '')}`} className="block hover:text-accent">
              {PHONE}
            </a>
            <a href={`mailto:${EMAIL}`} className="block hover:text-accent">
              {EMAIL}
            </a>
            <a href={FACEBOOK} target="_blank" rel="noopener noreferrer" className="block hover:text-accent">
              Facebook ↗
            </a>
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="block hover:text-accent">
              Instagram ↗
            </a>
          </p>
        </div>

        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="label font-medium text-ink/75 hover:text-accent">
                  {t(link.label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="label border-t border-rule py-5 text-center font-medium text-muted">
        © {new Date().getFullYear()} {t('footer.rights')} ·{' '}
        <Link to="/admin" className="hover:text-accent">
          {t('admin.title')}
        </Link>
      </p>
    </footer>
  );
}
