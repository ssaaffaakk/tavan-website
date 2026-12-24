import { useLanguage } from '../i18n/language.jsx';
import { formatDay } from '../lib/format.js';

export const hourRange = (hour) => `${hour}:00–${hour + 1}:00`;

/** When, with whom and the reference of a booking; `startsAt` is "YYYY-MM-DDTHH:00". */
export default function BookingSummary({ startsAt, coordinator, reference }) {
  const { lang, t } = useLanguage();
  const [date, time] = startsAt.split('T');
  return (
    <dl className="mt-10 divide-y divide-rule border-y-2 border-ink font-serif text-xl">
      {[
        [t('meet.done.when'), `${formatDay(date, lang)}, ${hourRange(Number(time.slice(0, 2)))}`],
        [t('meet.done.with'), coordinator],
        [t('meet.done.reference'), reference],
      ].map(([term, value]) => (
        <div key={term} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr]">
          <dt className="label pt-1.5 text-muted">{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
