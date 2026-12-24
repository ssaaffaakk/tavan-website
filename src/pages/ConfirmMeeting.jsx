import { useState } from 'react';
import { Link, useParams } from 'react-router';
import BookingSummary from '../components/BookingSummary.jsx';
import { EMAIL } from '../content/contact.js';
import { useLanguage } from '../i18n/language.jsx';
import { requestJson } from '../lib/api.js';

// The link in the email opens this page; confirming takes a click, because mail
// scanners open links on their own and must not confirm bookings nobody made.
const PROBLEMS = {
  invalid_token: 'confirm.invalid',
  already_booked: 'confirm.alreadyBooked',
  mail_failed: 'confirm.mailFailed',
};

export default function ConfirmMeeting() {
  const { token } = useParams();
  const { t } = useLanguage();
  const [booking, setBooking] = useState(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState(null);

  async function confirm() {
    setSending(true);
    setProblem(null);
    try {
      setBooking((await requestJson('/api/bookings/confirm', { method: 'POST', body: { token } })).booking);
    } catch (error) {
      setProblem(error.code);
      setSending(false);
    }
  }

  const finished = problem === 'invalid_token' || problem === 'already_booked';

  return (
    <section className="mx-auto max-w-2xl px-4 pt-16 sm:px-6" aria-live="polite">
      <p className="label text-accent">{t('action.book')}</p>
      {booking ? (
        <>
          <h1 className="mt-4 font-display text-5xl leading-tight">{t('confirm.done.title')}</h1>
          <BookingSummary {...booking} />
          <Link
            to="/check-in"
            state={{ reference: booking.reference }}
            className="mt-8 inline-block border-b border-accent pb-1 font-serif text-lg text-accent"
          >
            {t('confirm.checkIn')} →
          </Link>
          <p className="mt-8 font-serif text-lg leading-relaxed">{t('meet.done.body')}</p>
          <p className="mt-3 font-serif text-lg">
            <a href={`mailto:${EMAIL}`} className="text-accent underline underline-offset-4">
              {EMAIL}
            </a>
          </p>
        </>
      ) : (
        <>
          <h1 className="mt-4 font-display text-5xl leading-tight">{t('confirm.title')}</h1>
          {!finished && <p className="mt-6 font-serif text-xl leading-relaxed">{t('confirm.body')}</p>}
          {problem && (
            <p role="alert" className="mt-6 border-l-2 border-accent pl-4 font-serif text-lg">
              {t(PROBLEMS[problem] ?? 'meet.error')}
            </p>
          )}
          {finished ? (
            <Link to="/meet" className="label mt-8 inline-block border-b border-accent pb-1 text-accent">
              {t('action.book')} →
            </Link>
          ) : (
            <button
              type="button"
              onClick={confirm}
              disabled={sending}
              className="label mt-8 bg-ink px-6 py-4 text-paper transition-colors hover:bg-accent disabled:opacity-50"
            >
              {sending ? t('meet.sending') : t('confirm.button')}
            </button>
          )}
        </>
      )}
    </section>
  );
}
