import { Link, useSearchParams } from 'react-router';
import { useLanguage } from '../i18n/language.jsx';
import { useApi } from '../lib/api.js';

// Stripe sends the donor here with ?session_id=…; the server asks Stripe whether it is paid.
export default function DonateThanks() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  const result = useApi(sessionId ? `/api/donations/${encodeURIComponent(sessionId)}` : null);
  const donation = result.data?.donation;

  let title = t('donate.thanks.checking');
  let body = null;
  if (!sessionId || result.error?.code === 'unknown_donation') {
    title = t('donate.thanks.unknownTitle');
    body = t('donate.thanks.unknown');
  } else if (result.error) {
    title = t('donate.thanks.unknownTitle');
    body = t('donate.error.provider');
  } else if (donation?.status === 'paid') {
    title = t('donate.thanks.title');
    body = `${t('donate.thanks.body')} ${donation.amount} KM.`;
  } else if (donation) {
    title = t('donate.thanks.pendingTitle');
    body = t('donate.thanks.pending');
  }

  return (
    <section className="mx-auto max-w-2xl px-4 pt-16 sm:px-6" aria-live="polite" aria-busy={result.loading}>
      <p className="label text-accent">{t('action.donate')}</p>
      <h1 className="mt-4 font-display text-5xl leading-tight">{title}</h1>
      {body && <p className="mt-6 font-serif text-xl leading-relaxed">{body}</p>}
      {donation && donation.status !== 'paid' && (
        <button
          type="button"
          onClick={result.reload}
          className="label mt-8 border border-ink px-5 py-3 transition-colors hover:bg-ink hover:text-paper"
        >
          {t('donate.thanks.checkAgain')}
        </button>
      )}
      <p className="mt-10">
        <Link to="/" className="label border-b border-accent pb-1 text-accent">
          {t('donate.thanks.home')} →
        </Link>
      </p>
    </section>
  );
}
