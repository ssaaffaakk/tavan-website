import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { QUESTIONNAIRES, scoreQuestionnaire } from '../../shared/questionnaires.js';
import { EMAIL, PHONE } from '../content/contact.js';
import { useLanguage } from '../i18n/language.jsx';
import { requestJson } from '../lib/api.js';

const ORDER = ['gad7', 'phq9', 'wemwbs'];

const SHARE_PROBLEMS = {
  unknown_booking: 'check.share.unknown',
  already_shared: 'check.share.already',
  rate_limited: 'meet.rateLimited',
  mail_failed: 'confirm.mailFailed',
};

// Answers live only in this page's state: nothing is saved in the browser or sent anywhere
// unless the visitor presses "share".
export default function CheckIn() {
  const { t } = useLanguage();
  const { state } = useLocation();
  const [active, setActive] = useState(null);
  const [results, setResults] = useState({});
  const [status, setStatus] = useState(null); // 'shared' | 'discarded'

  if (active) {
    return (
      <Questionnaire
        questionnaire={QUESTIONNAIRES[active]}
        onCancel={() => setActive(null)}
        onDone={(answers) => {
          setResults({ ...results, [active]: { answers, score: scoreQuestionnaire(active, answers) } });
          setStatus(null);
          setActive(null);
        }}
      />
    );
  }

  const done = ORDER.filter((id) => results[id]);
  const selfHarm = done.some((id) => results[id].score.flags.selfHarm);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
      <header className="max-w-3xl">
        <p className="label text-accent">{t('check.label')}</p>
        <h1 className="mt-4 font-display text-5xl leading-tight text-balance sm:text-6xl">{t('check.title')}</h1>
        <p className="mt-6 font-serif text-xl leading-relaxed text-ink/85">{t('check.lead')}</p>
      </header>

      {selfHarm && <SupportNote />}

      <ul className="mt-12 divide-y divide-rule border-y-2 border-ink">
        {ORDER.map((id) => (
          <QuestionnaireRow key={id} questionnaire={QUESTIONNAIRES[id]} score={results[id]?.score} onStart={() => setActive(id)} />
        ))}
      </ul>
      <p className="mt-4 font-serif text-muted">{t('check.notDiagnosis')}</p>

      {status === 'discarded' && (
        <p role="status" className="mt-10 border-l-2 border-rule pl-4 font-serif text-lg">
          {t('check.discarded')}
        </p>
      )}
      {status === 'shared' && (
        <p role="status" className="mt-10 border-l-2 border-accent pl-4 font-serif text-lg">
          {t('check.shared')}
        </p>
      )}
      {done.length > 0 && status !== 'shared' && (
        <ShareBox
          initialReference={state?.reference ?? ''}
          results={done.map((id) => ({ id, answers: results[id].answers }))}
          onShared={() => {
            setResults({});
            setStatus('shared');
          }}
          onDiscard={() => {
            setResults({});
            setStatus('discarded');
          }}
        />
      )}
    </div>
  );
}

function QuestionnaireRow({ questionnaire, score, onStart }) {
  const { lang, t } = useLanguage();
  return (
    <li className="grid gap-4 py-6 sm:grid-cols-[1fr_auto] sm:items-center">
      <div>
        <p className="label text-muted">
          {questionnaire.name} · {questionnaire.items.length} {t('check.questions')}
        </p>
        <h2 className="mt-2 font-display text-3xl">{questionnaire.topic[lang]}</h2>
        {score && (
          <p className="mt-3 font-serif text-lg leading-relaxed">
            <strong className="font-semibold">
              {score.total} {t('check.of')} {score.max}.
            </strong>{' '}
            {t(score.band ? `check.band.${score.band}` : 'check.band.none')}
          </p>
        )}
        {questionnaire.attribution && <p className="mt-2 text-sm text-muted">{questionnaire.attribution}</p>}
      </div>
      <button
        type="button"
        onClick={onStart}
        className="label justify-self-start border border-ink px-5 py-3 transition-colors hover:bg-ink hover:text-paper"
      >
        {score ? t('check.again') : t('check.start')}
      </button>
    </li>
  );
}

/** One question at a time; choosing an answer moves on, and the last one finishes. */
function Questionnaire({ questionnaire, onCancel, onDone }) {
  const { lang, t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const questionRef = useRef(null);
  const count = questionnaire.items.length;

  // Move focus to each new question, so keyboard and screen reader users follow along.
  useEffect(() => {
    questionRef.current?.focus();
  }, [index]);

  function choose(value) {
    const next = [...answers];
    next[index] = value;
    setAnswers(next);
    if (index === count - 1) onDone(next);
    else setIndex(index + 1);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-10 sm:px-6">
      <p className="label text-accent">
        {questionnaire.name} · {questionnaire.topic[lang]}
      </p>
      <p className="mt-6 font-serif text-lg text-muted">{questionnaire.prompt[lang]}</p>
      <div className="mt-8 h-1 bg-rule" role="progressbar" aria-valuemin={0} aria-valuemax={count} aria-valuenow={index}>
        <div className="h-1 bg-accent transition-[width] duration-300" style={{ width: `${(index / count) * 100}%` }} />
      </div>
      <p className="label mt-3 text-muted">{t('check.question')} {index + 1} / {count}</p>

      <fieldset key={index} className="mt-8 animate-fade-in">
        <legend ref={questionRef} tabIndex={-1} className="font-display text-3xl leading-snug outline-none sm:text-4xl">
          {questionnaire.items[index][lang]}
        </legend>
        <div className="mt-8 grid gap-2">
          {questionnaire.options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={answers[index] === option.value}
              onClick={() => choose(option.value)}
              className="border border-rule bg-surface px-5 py-4 text-left font-serif text-lg transition-colors hover:border-accent aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
            >
              {option[lang]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-8 flex gap-6">
        <button
          type="button"
          onClick={() => (index === 0 ? onCancel() : setIndex(index - 1))}
          className="label border-b border-rule pb-1 hover:border-accent hover:text-accent"
        >
          ← {t('check.back')}
        </button>
        <button type="button" onClick={onCancel} className="label text-muted hover:text-accent">
          {t('check.cancel')}
        </button>
      </div>
      {questionnaire.attribution && <p className="mt-10 text-sm text-muted">{questionnaire.attribution}</p>}
    </div>
  );
}

/** Shown when PHQ-9 question 9 (thoughts of self-harm) was answered above "not at all". */
function SupportNote() {
  const { t } = useLanguage();
  return (
    <aside role="alert" className="mt-10 border-2 border-accent bg-surface p-6 sm:p-8">
      <h2 className="font-display text-3xl">{t('check.support.title')}</h2>
      <p className="mt-4 font-serif text-lg leading-relaxed">{t('check.support.body')}</p>
      <ul className="mt-4 space-y-2 font-serif text-lg">
        <li>
          {t('check.support.emergency')}{' '}
          <a href="tel:124" className="font-semibold text-accent underline underline-offset-4">
            124
          </a>
        </li>
        <li>
          {t('check.support.tavan')}{' '}
          <a href={`tel:${PHONE.replaceAll(' ', '')}`} className="text-accent underline underline-offset-4">
            {PHONE}
          </a>
          {' · '}
          <a href={`mailto:${EMAIL}`} className="text-accent underline underline-offset-4">
            {EMAIL}
          </a>
        </li>
      </ul>
    </aside>
  );
}

function ShareBox({ initialReference, results, onShared, onDiscard }) {
  const { t } = useLanguage();
  const [reference, setReference] = useState(initialReference);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState(null);

  async function share(event) {
    event.preventDefault();
    setSending(true);
    setProblem(null);
    try {
      await requestJson('/api/reports', { method: 'POST', body: { reference, results } });
      onShared();
    } catch (error) {
      setProblem(t(SHARE_PROBLEMS[error.code] ?? 'meet.error'));
      setSending(false);
    }
  }

  return (
    <section className="mt-14 border-t-2 border-ink pt-8" aria-labelledby="share-title">
      <h2 id="share-title" className="font-display text-3xl">
        {t('check.share.title')}
      </h2>
      <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed">{t('check.share.body')}</p>
      <form onSubmit={share} className="mt-6 max-w-md">
        <label htmlFor="reference" className="label text-muted">
          {t('meet.done.reference')}
        </label>
        <input
          id="reference"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          required
          placeholder="TAV-…"
          autoComplete="off"
          className="mt-2 block w-full border border-rule bg-surface px-4 py-3 font-serif text-lg uppercase focus:border-accent focus:outline-none"
        />
        <p className="mt-2 text-sm text-muted">
          {t('check.share.noReference')}{' '}
          <Link to="/meet" className="text-accent underline underline-offset-4">
            {t('action.book')}
          </Link>
        </p>
        {problem && (
          <p role="alert" className="mt-4 border-l-2 border-accent pl-4 font-serif">
            {problem}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <button
            type="submit"
            disabled={sending}
            className="label bg-ink px-6 py-4 text-paper transition-colors hover:bg-accent disabled:opacity-50"
          >
            {sending ? t('meet.sending') : t('check.share.button')}
          </button>
          <button type="button" onClick={onDiscard} className="label border-b border-rule pb-1 hover:border-accent hover:text-accent">
            {t('check.discard')}
          </button>
        </div>
      </form>
    </section>
  );
}
