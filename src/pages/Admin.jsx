import { useState } from 'react';
import ContentEditor from '../components/admin/ContentEditor.jsx';
import { hourRange } from '../components/BookingSummary.jsx';
import { useLanguage } from '../i18n/language.jsx';
import { requestJson, useApi } from '../lib/api.js';
import { formatDate, formatDay } from '../lib/format.js';
import { QUESTIONNAIRES } from '../../shared/questionnaires.js';

const CATEGORIES = { text: ['prose', 'poetry', 'essay'], news: ['news', 'event'] };
const today = () => new Date().toISOString().slice(0, 10);

const POST_FIELDS = [
  { name: 'kind', options: ['text', 'news'] },
  { name: 'category', options: (form) => CATEGORIES[form.kind] },
  { name: 'slug', hint: 'admin.hint.slug' },
  { name: 'published_at', type: 'date' },
  { name: 'author' },
  { name: 'image_url', hint: 'admin.hint.image' },
  { name: 'featured', type: 'checkbox' },
  { pair: 'title' },
  { pair: 'excerpt', rows: 3 },
  { pair: 'body', rows: 14 },
];

const PROJECT_FIELDS = [
  { name: 'status', options: ['ongoing', 'completed'] },
  { name: 'slug', hint: 'admin.hint.slug' },
  { name: 'funder' },
  { name: 'years' },
  { name: 'image_url', hint: 'admin.hint.image' },
  { name: 'sort_order', type: 'number' },
  { pair: 'title' },
  { pair: 'summary', rows: 3 },
  { pair: 'body', rows: 14 },
];

const blankPost = () => ({ kind: 'text', category: 'prose', slug: '', published_at: today(), featured: false });
const blankProject = () => ({ status: 'ongoing', slug: '', sort_order: 0 });

const TABS = ['posts', 'projects', 'bookings', 'reports'];

/** Tavan's admin page: sign in with ADMIN_PASSWORD, then manage content and see meetings and reports. */
export default function Admin() {
  const { t } = useLanguage();
  const session = useApi('/api/admin/session');
  const [tab, setTab] = useState('posts');

  async function signOut() {
    await requestJson('/api/admin/logout', { method: 'POST' });
    session.reload();
  }

  if (session.loading && !session.data && !session.error) return null;
  if (!session.data) return <SignIn onSignedIn={session.reload} />;

  return (
    <section className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-display text-4xl">{t('admin.title')}</h1>
        <button type="button" onClick={signOut} className="label border-b border-ink pb-1">
          {t('admin.signOut')}
        </button>
      </div>
      <div role="tablist" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-b border-rule">
        {TABS.map((name) => (
          <button
            key={name}
            role="tab"
            type="button"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className="label -mb-px border-b-2 border-transparent pb-3 text-muted aria-selected:border-accent aria-selected:text-ink"
          >
            {t(`admin.tab.${name}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-8">
        {tab === 'posts' && (
          <ContentEditor
            table="posts"
            fields={POST_FIELDS}
            blank={blankPost}
            describe={(post) => `${t(`admin.option.${post.kind}`)} · ${post.published_at} · /${post.slug}`}
            extraActions={(post, run, setNotice) => (
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm(t('admin.notify.confirm'))) return;
                  run(
                    () => requestJson(`/api/admin/posts/${post.id}/notify`, { method: 'POST' }),
                    ({ sent, failed }) => setNotice(`${t('admin.notify.sent')} ${sent} · ${t('admin.notify.failed')} ${failed}`),
                  );
                }}
                className="label border border-ink px-3 py-2"
              >
                {t('admin.notify.button')}
              </button>
            )}
          />
        )}
        {tab === 'projects' && (
          <ContentEditor
            table="projects"
            fields={PROJECT_FIELDS}
            blank={blankProject}
            describe={(project) => `${t(`admin.option.${project.status}`)} · /${project.slug}`}
          />
        )}
        {tab === 'bookings' && <Bookings />}
        {tab === 'reports' && <Reports />}
      </div>
    </section>
  );
}

function SignIn({ onSignedIn }) {
  const { t } = useLanguage();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState(null);
  const [sending, setSending] = useState(false);

  async function signIn(event) {
    event.preventDefault();
    setSending(true);
    setProblem(null);
    try {
      await requestJson('/api/admin/login', { method: 'POST', body: { password } });
      onSignedIn();
    } catch (error) {
      const known = { wrong_password: 'admin.wrongPassword', rate_limited: 'meet.rateLimited', admin_unavailable: 'admin.unavailable' };
      setProblem(t(known[error.code] ?? 'error.general'));
      setSending(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 pt-16 sm:px-6">
      <h1 className="font-display text-4xl">{t('admin.title')}</h1>
      <form onSubmit={signIn} className="mt-8">
        <label htmlFor="admin-password" className="label text-muted">
          {t('admin.password')}
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 block w-full border border-rule bg-surface px-4 py-3 font-serif text-lg focus:border-accent focus:outline-none"
        />
        {problem && (
          <p role="alert" className="mt-4 border-l-2 border-accent pl-4 font-serif">
            {problem}
          </p>
        )}
        <button type="submit" disabled={sending} className="label mt-6 bg-ink px-6 py-3 text-paper hover:bg-accent disabled:opacity-50">
          {sending ? t('meet.sending') : t('admin.signIn')}
        </button>
      </form>
    </section>
  );
}

function meeting(startsAt, lang) {
  const [date, time] = startsAt.split('T');
  return `${formatDay(date, lang)}, ${hourRange(Number(time.slice(0, 2)))}`;
}

function Bookings() {
  const { lang, t } = useLanguage();
  const { data, error } = useApi(`/api/admin/bookings?lang=${lang}`);
  if (error) return <p className="font-serif">{t('load.error')}</p>;
  if (!data) return null;
  if (!data.bookings.length) return <p className="font-serif text-lg text-muted">{t('admin.noBookings')}</p>;
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {data.bookings.map((booking) => (
        <li key={booking.reference} className="py-4 font-serif">
          <p className="text-lg">{meeting(booking.startsAt, lang)}</p>
          <p className="label mt-1 text-muted">
            {booking.coordinator} · {booking.reference}
          </p>
          <p className="mt-2">
            {booking.name} · <a href={`mailto:${booking.email}`} className="text-accent underline underline-offset-4">{booking.email}</a> ·{' '}
            {booking.lang.toUpperCase()}
          </p>
          {booking.groups.length > 0 && (
            <p className="mt-2">
              {t('home.groups')}: {booking.groups.join(', ')}
            </p>
          )}
          {booking.message && <p className="mt-2 whitespace-pre-line text-muted">{booking.message}</p>}
        </li>
      ))}
    </ul>
  );
}

function Reports() {
  const { lang, t } = useLanguage();
  const { data, error } = useApi('/api/admin/reports');
  if (error) return <p className="font-serif">{t('load.error')}</p>;
  if (!data) return null;
  if (!data.reports.length) return <p className="font-serif text-lg text-muted">{t('admin.noReports')}</p>;
  return (
    <>
      <p className="font-serif text-muted">{t('admin.reportsNote')}</p>
      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {data.reports.map((report) => (
          <li key={report.id} className="py-4 font-serif">
            <p className="text-lg">{meeting(report.startsAt, lang)}</p>
            <p className="label mt-1 text-muted">
              {report.coordinator} · {t('admin.sharedOn')} {formatDate(report.sharedAt.slice(0, 10), lang)}
            </p>
            <ul className="mt-3 space-y-1">
              {report.results.map((result) => (
                <li key={result.id}>
                  {QUESTIONNAIRES[result.id]?.name ?? result.id}: {result.total}/{result.max}
                  {result.band && ` · ${t(`admin.band.${result.band}`)}`}
                  {result.selfHarm && (
                    <>
                      {' '}
                      <strong className="ml-1 text-accent">{t('admin.selfHarm')}</strong>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
