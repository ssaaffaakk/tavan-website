import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useLanguage } from '../i18n/language.jsx';
import { requestJson, useApi } from '../lib/api.js';

// Laid out after Novi Plamen's support page: a short letter, a callout, amount tiles,
// one button, a quote, where the money goes and why it matters.
const TILE_LABELS = { 10: 'donate.tile.small', 20: 'donate.tile.medium', 50: 'donate.tile.large' };
const SUGGESTED = 20;

const PROBLEMS = {
  invalid_amount: 'donate.error.amount',
  rate_limited: 'meet.rateLimited',
  payment_provider_failed: 'donate.error.provider',
  donations_unavailable: 'donate.unavailable',
};

export default function Donate() {
  const { lang, t } = useLanguage();
  const [params] = useSearchParams();
  const options = useApi('/api/donations/options');
  const [choice, setChoice] = useState(SUGGESTED); // a preset amount, or 'other'
  const [other, setOther] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState(null);

  const available = options.data?.available === true;
  const amount = choice === 'other' ? Number(other) : choice;

  async function donate(event) {
    event.preventDefault();
    setSending(true);
    setProblem(null);
    try {
      const { url } = await requestJson('/api/donations', { method: 'POST', body: { amount, lang } });
      window.location.assign(url); // Stripe's hosted payment page
    } catch (error) {
      setProblem(t(PROBLEMS[error.code] ?? 'error.general'));
      setSending(false);
    }
  }

  return (
    <article className="mx-auto max-w-2xl px-4 pt-10 sm:px-6">
      <p className="label text-accent">{t('action.donate')}</p>
      <h1 className="mt-4 font-display text-4xl leading-tight text-balance sm:text-5xl">{t('donate.title')}</h1>

      {params.get('cancelled') && (
        <p role="status" className="mt-8 border-l-2 border-rule pl-4 font-serif text-lg">
          {t('donate.cancelled')}
        </p>
      )}

      <div className="mt-8 space-y-5 font-serif text-lg leading-relaxed sm:text-xl">
        <p className="italic">{t('donate.greeting')}</p>
        <p>{t('donate.letter1')}</p>
        <p>{t('donate.letter2')}</p>
      </div>

      <p className="mt-10 border-l-2 border-t-2 border-accent px-5 py-4 font-serif text-xl font-semibold leading-relaxed">
        {t('donate.callout1')}
        <br />
        {t('donate.callout2')}
      </p>

      <form onSubmit={donate} className="mt-10">
        <fieldset disabled={!available}>
          <legend className="sr-only">{t('donate.amountLegend')}</legend>
          <div className="grid grid-cols-2 gap-3">
            {(options.data?.amounts ?? [10, 20, 50]).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={choice === value}
                onClick={() => setChoice(value)}
                className="relative border border-rule bg-surface px-4 py-6 text-center transition-colors hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/10 disabled:opacity-50"
              >
                {value === SUGGESTED && (
                  <span className="label absolute -top-2.5 left-1/2 -translate-x-1/2 bg-accent px-2 py-0.5 text-paper">
                    {t('donate.suggested')}
                  </span>
                )}
                <span className="block font-display text-3xl">{value} KM</span>
                <span className="label mt-2 block text-muted">{t(TILE_LABELS[value])}</span>
              </button>
            ))}
            <button
              type="button"
              aria-pressed={choice === 'other'}
              onClick={() => setChoice('other')}
              className="border border-rule bg-surface px-4 py-6 text-center transition-colors hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/10 disabled:opacity-50"
            >
              <span className="block font-serif text-xl font-semibold">{t('donate.other')}</span>
              <span className="label mt-2 block text-muted">{t('donate.otherHint')}</span>
            </button>
          </div>

          {choice === 'other' && (
            <div className="mt-4">
              <label htmlFor="other-amount" className="label text-muted">
                {t('donate.otherLabel')}
              </label>
              <input
                id="other-amount"
                type="number"
                inputMode="numeric"
                min={options.data?.min ?? 5}
                max={options.data?.max ?? 5000}
                step={1}
                required
                value={other}
                onChange={(event) => setOther(event.target.value)}
                className="mt-2 block w-40 border border-rule bg-surface px-4 py-3 font-serif text-lg focus:border-accent focus:outline-none"
              />
            </div>
          )}

          {problem && (
            <p role="alert" className="mt-6 border-l-2 border-accent pl-4 font-serif">
              {problem}
            </p>
          )}

          <div className="mt-8 text-center">
            <button
              type="submit"
              disabled={sending}
              className="label inline-flex items-center gap-2 bg-accent px-8 py-4 text-paper transition-colors hover:bg-ink disabled:opacity-50"
            >
              {sending ? t('meet.sending') : `${t('donate.button')} →`}
            </button>
            <p className="label mt-4 text-muted">{t('donate.reassurance')}</p>
          </div>
        </fieldset>
        {options.data && !available && (
          <p className="mt-6 border-l-2 border-rule pl-4 font-serif text-lg">{t('donate.unavailable')}</p>
        )}
      </form>

      <section className="mt-14" aria-labelledby="bank-title">
        <h2 id="bank-title" className="label text-accent">
          {t('donate.bank.title')}
        </h2>
        <Placeholder>{t('donate.bank.placeholder')}</Placeholder>
      </section>

      <figure className="my-16 border-y border-accent py-10 text-center">
        <figcaption className="label text-accent">{t('donate.quote.source')}</figcaption>
        <blockquote className="mt-4 font-display text-2xl leading-snug text-balance sm:text-3xl">
          „{t('donate.quote')}“
        </blockquote>
      </figure>

      <section className="border-t border-rule py-8" aria-labelledby="where-title">
        <h2 id="where-title" className="label text-accent">
          {t('donate.where.title')}
        </h2>
        <Placeholder>{t('donate.where.placeholder')}</Placeholder>
      </section>
      <section className="border-t border-rule py-8" aria-labelledby="why-title">
        <h2 id="why-title" className="label text-accent">
          {t('donate.why.title')}
        </h2>
        <p className="mt-3 font-serif text-lg leading-relaxed">{t('donate.why.body')}</p>
      </section>

      <p className="label mt-6 text-center text-muted">{t('donate.share.question')}</p>
      <p className="mt-3 text-center">
        <Link to="/texts" className="label border-b border-accent pb-1 text-accent">
          {t('donate.share.link')} →
        </Link>
      </p>
    </article>
  );
}

/** Text Tavan still has to supply (#12), shown as such rather than invented. */
function Placeholder({ children }) {
  return <p className="mt-3 border border-dashed border-rule px-4 py-3 font-serif text-muted">{children}</p>;
}
