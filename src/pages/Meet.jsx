import { useState } from 'react';
import BookingSummary, { hourRange } from '../components/BookingSummary.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { requestJson, useApi } from '../lib/api.js';
import { formatDay, formatDayParts } from '../lib/format.js';

// Refusals the visitor can act on; anything else gets the general message.
const PROBLEMS = {
  mail_failed: 'meet.mailFailed',
  bookings_paused: 'meet.paused',
  rate_limited: 'meet.rateLimited',
};

/** Booking a first meeting: coordinator, then day and hour, then contact details. */
export default function Meet() {
  const { lang, t } = useLanguage();
  const [coordinator, setCoordinator] = useState(null);
  const [day, setDay] = useState(null);
  const [slot, setSlot] = useState(null);
  const [booking, setBooking] = useState(null);
  // Shown in step 2 when the chosen hour was taken by someone else, since step 3 closes then.
  const [slotTaken, setSlotTaken] = useState(false);

  const coordinators = useApi(`/api/bookings/coordinators?lang=${lang}`);
  const slots = useApi(coordinator ? `/api/bookings/slots?coordinator=${coordinator.slug}` : null);

  const chooseCoordinator = (next) => {
    setCoordinator(next);
    setDay(null);
    setSlot(null);
    setSlotTaken(false);
  };

  if (booking) return <Confirmation booking={booking} />;

  const freeSlots = coordinator && !slots.loading ? (slots.data?.slots ?? []) : [];
  const days = [...new Set(freeSlots.map((s) => s.date))];

  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
      <header className="max-w-3xl">
        <p className="label text-accent">{t('action.book')}</p>
        <h1 className="mt-4 font-display text-5xl leading-tight sm:text-6xl">{t('meet.title')}</h1>
        <p className="mt-6 font-serif text-xl leading-relaxed text-ink/85">{t('meet.lead')}</p>
      </header>

      <Step number={1} title={t('meet.step.coordinator')}>
        {coordinators.error && <p className="font-serif text-muted">{t('load.error')}</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          {coordinators.data?.coordinators.map((person) => (
            <button
              key={person.slug}
              type="button"
              aria-pressed={coordinator?.slug === person.slug}
              onClick={() => chooseCoordinator(person)}
              className="border border-rule bg-surface p-5 text-left transition-colors hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-paper"
            >
              <span className="block font-display text-xl">{person.name}</span>
              <span className="label mt-2 block font-medium opacity-75">{person.role}</span>
            </button>
          ))}
        </div>
      </Step>

      {coordinator && (
        <Step number={2} title={t('meet.step.time')}>
          {slots.error && <p className="font-serif text-muted">{t('load.error')}</p>}
          {slotTaken && (
            <p role="alert" className="mb-6 border-l-2 border-accent pl-4 font-serif text-lg">
              {t('meet.slotTaken')}
            </p>
          )}
          {slots.loading && <div aria-busy="true" className="h-24" />}
          {!slots.loading && days.length === 0 && !slots.error && (
            <p className="font-serif text-lg text-muted">{t('meet.noSlots')}</p>
          )}
          {/* Phones: two columns, weekday above date. Wider screens: one line per day. */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {days.map((date) => (
              <button
                key={date}
                type="button"
                aria-pressed={day === date}
                onClick={() => {
                  setDay(date);
                  setSlot(null);
                }}
                className="label border border-rule px-3 py-2 text-left font-medium transition-colors hover:border-accent aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
              >
                <span className="sm:hidden">
                  {formatDayParts(date, lang).map((part) => (
                    <span key={part} className="block">
                      {part}
                    </span>
                  ))}
                </span>
                <span className="hidden sm:inline">{formatDay(date, lang)}</span>
              </button>
            ))}
          </div>
          {day && (
            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {freeSlots
                .filter((s) => s.date === day)
                .map((s) => (
                  <button
                    key={s.startsAt}
                    type="button"
                    aria-pressed={slot?.startsAt === s.startsAt}
                    onClick={() => {
                      setSlot(s);
                      setSlotTaken(false);
                    }}
                    className="border border-rule bg-surface py-3 font-serif text-lg transition-colors hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-paper"
                  >
                    {hourRange(s.hour)}
                  </button>
                ))}
            </div>
          )}
        </Step>
      )}

      {slot && (
        <Step number={3} title={t('meet.step.details')}>
          <DetailsForm
            coordinator={coordinator}
            slot={slot}
            onBooked={setBooking}
            onSlotTaken={() => {
              setSlot(null);
              setSlotTaken(true);
              slots.reload();
            }}
          />
        </Step>
      )}
    </div>
  );
}

function Step({ number, title, children }) {
  return (
    <section className="mt-14 animate-fade-in">
      <h2 className="mb-6 flex items-baseline gap-4 border-b-2 border-ink pb-3">
        <span className="label text-accent">{number}</span>
        <span className="font-display text-2xl">{title}</span>
      </h2>
      {children}
    </section>
  );
}

function DetailsForm({ coordinator, slot, onBooked, onSlotTaken }) {
  const { lang, t } = useLanguage();
  const groups = useApi(`/api/groups?lang=${lang}`);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSending(true);
    setProblem(null);
    try {
      const { booking, email } = await requestJson('/api/bookings', {
        method: 'POST',
        body: {
          coordinator: coordinator.slug,
          startsAt: slot.startsAt,
          name: form.get('name'),
          email: form.get('email'),
          interests: form.getAll('interests'),
          message: form.get('message'),
          lang,
        },
      });
      onBooked({ ...booking, delivery: email.delivery });
    } catch (error) {
      if (error.code === 'slot_taken') return onSlotTaken();
      setProblem(t(PROBLEMS[error.code] ?? 'meet.error'));
      setSending(false);
    }
  }

  const field = 'mt-2 w-full border border-rule bg-surface px-4 py-3 font-serif text-lg focus:border-accent focus:outline-none';

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-6">
      <p className="font-serif text-lg">
        {formatDay(slot.date, lang)}, {hourRange(slot.hour)} · {coordinator.name}
      </p>
      <label className="block">
        <span className="label text-muted">{t('meet.name')}</span>
        <input name="name" required maxLength={100} autoComplete="name" className={field} />
      </label>
      <label className="block">
        <span className="label text-muted">{t('meet.email')}</span>
        <input name="email" type="email" required maxLength={254} autoComplete="email" className={field} />
      </label>
      {groups.data && (
        <fieldset>
          <legend className="label text-muted">{t('meet.interests')}</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {groups.data.groups.map((group) => (
              <label key={group.slug} className="flex items-center gap-3 font-serif text-lg">
                <input type="checkbox" name="interests" value={group.slug} className="size-4 accent-accent" />
                {group.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className="block">
        <span className="label text-muted">{t('meet.message')}</span>
        <textarea name="message" rows={4} maxLength={1000} className={field} />
      </label>
      <p className="font-serif text-muted">{t('meet.privacy')}</p>
      {problem && (
        <p role="alert" className="border-l-2 border-accent pl-4 font-serif text-lg">
          {problem}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className="label bg-ink px-6 py-4 text-paper transition-colors hover:bg-accent disabled:opacity-50"
      >
        {sending ? t('meet.sending') : t('meet.submit')}
      </button>
    </form>
  );
}

/** After booking: the hour is held until the visitor confirms it from the email. */
function Confirmation({ booking }) {
  const { t } = useLanguage();
  return (
    <section className="mx-auto max-w-2xl px-4 pt-16 sm:px-6" aria-live="polite">
      <p className="label text-accent">{t('action.book')}</p>
      <h1 className="mt-4 font-display text-5xl leading-tight">{t('meet.pending.title')}</h1>
      <p className="mt-6 font-serif text-xl leading-relaxed">{t('meet.pending.body')}</p>
      <BookingSummary {...booking} />
      {booking.delivery === 'outbox' && (
        <p className="mt-8 border-l-2 border-rule pl-4 font-serif text-muted">{t('meet.pending.outbox')}</p>
      )}
    </section>
  );
}
