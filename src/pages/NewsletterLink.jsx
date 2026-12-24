import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useLanguage } from '../i18n/language.jsx';
import { requestJson } from '../lib/api.js';

// The confirm and unsubscribe links in newsletter emails open this page. Both take a
// click, because mail scanners open links on their own.
export default function NewsletterLink({ action }) {
  const { token } = useParams();
  const { t } = useLanguage();
  const [state, setState] = useState('ready'); // ready | sending | done | invalid | error

  async function submit() {
    setState('sending');
    try {
      await requestJson(`/api/newsletter/${action}`, { method: 'POST', body: { token } });
      setState('done');
    } catch (error) {
      setState(error.code === 'invalid_token' ? 'invalid' : 'error');
    }
  }

  const key = `newsletter.${action}`;
  return (
    <section className="mx-auto max-w-2xl px-4 pt-16 sm:px-6" aria-live="polite">
      <p className="label text-accent">{t('newsletter.label')}</p>
      <h1 className="mt-4 font-display text-5xl leading-tight">{t(state === 'done' ? `${key}.doneTitle` : `${key}.title`)}</h1>
      {state === 'done' && <p className="mt-6 font-serif text-xl leading-relaxed">{t(`${key}.doneBody`)}</p>}
      {state === 'invalid' && (
        <p role="alert" className="mt-6 border-l-2 border-accent pl-4 font-serif text-lg">
          {t(`${key}.invalid`)}
        </p>
      )}
      {state === 'error' && (
        <p role="alert" className="mt-6 border-l-2 border-accent pl-4 font-serif text-lg">
          {t('error.general')}
        </p>
      )}
      {state === 'done' || state === 'invalid' ? (
        <Link to="/" className="label mt-8 inline-block border-b border-accent pb-1 text-accent">
          {t('donate.thanks.home')} →
        </Link>
      ) : (
        <button
          type="button"
          onClick={submit}
          disabled={state === 'sending'}
          className="label mt-8 bg-ink px-6 py-3 text-paper transition-colors hover:bg-accent disabled:opacity-50"
        >
          {state === 'sending' ? t('meet.sending') : t(`${key}.button`)}
        </button>
      )}
    </section>
  );
}
