import { useState } from 'react';
import { useLanguage } from '../i18n/language.jsx';
import { requestJson } from '../lib/api.js';
import Reveal from './Reveal.jsx';

const PROBLEMS = {
  invalid_email: 'newsletter.error.email',
  rate_limited: 'meet.rateLimited',
  mail_failed: 'newsletter.error.mail',
};

/** The newsletter signup at the end of the home page. The answer is the same whether or not the address is subscribed. */
export default function NewsletterBand() {
  const { lang, t } = useLanguage();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null); // { delivery }
  const [problem, setProblem] = useState(null);

  async function signUp(event) {
    event.preventDefault();
    setSending(true);
    setProblem(null);
    try {
      setResult(await requestJson('/api/newsletter', { method: 'POST', body: { email, lang } }));
    } catch (error) {
      setProblem(t(PROBLEMS[error.code] ?? 'error.general'));
    } finally {
      setSending(false);
    }
  }

  return (
    <Reveal as="section" aria-labelledby="newsletter-title" className="bg-ink px-6 py-12 text-paper sm:px-12 sm:py-16">
      <div className="grid gap-8 md:grid-cols-[1fr_1fr] md:items-end">
        <div>
          <p className="label text-paper/70">{t('newsletter.label')}</p>
          <h2 id="newsletter-title" className="mt-3 font-display text-4xl leading-tight text-balance sm:text-5xl">
            {t('newsletter.title')}
          </h2>
          <p className="mt-4 font-serif text-lg leading-relaxed text-paper/80">{t('newsletter.body')}</p>
        </div>
        <div aria-live="polite">
          {result ? (
            <>
              <p className="font-display text-2xl">{t('newsletter.sent.title')}</p>
              <p className="mt-3 font-serif text-lg text-paper/80">{t('newsletter.sent.body')}</p>
              {result.delivery === 'outbox' && (
                <p className="mt-4 border-l-2 border-paper/40 pl-4 font-serif text-paper/70">{t('meet.pending.outbox')}</p>
              )}
            </>
          ) : (
            <form onSubmit={signUp}>
              <label htmlFor="newsletter-email" className="label text-paper/70">
                {t('newsletter.email')}
              </label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <input
                  id="newsletter-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="min-w-0 flex-1 border border-paper/40 bg-transparent px-4 py-3 font-serif text-lg text-paper placeholder:text-paper/40 focus:border-paper focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="label bg-paper px-6 py-3 text-ink transition-colors hover:bg-accent hover:text-paper disabled:opacity-50"
                >
                  {sending ? t('meet.sending') : t('newsletter.submit')}
                </button>
              </div>
              {problem && (
                <p role="alert" className="mt-4 border-l-2 border-paper pl-4 font-serif">
                  {problem}
                </p>
              )}
              <p className="mt-4 font-serif text-sm text-paper/60">{t('newsletter.note')}</p>
            </form>
          )}
        </div>
      </div>
    </Reveal>
  );
}
