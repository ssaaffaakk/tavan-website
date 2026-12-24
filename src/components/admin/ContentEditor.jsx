import { useState } from 'react';
import { useLanguage } from '../../i18n/language.jsx';
import { requestJson, useApi } from '../../lib/api.js';
import { adminErrorMessage } from './errorMessage.js';

const input =
  'mt-1 block w-full border border-rule bg-surface px-3 py-2 font-serif text-base focus:border-accent focus:outline-none';

/**
 * The form with every choice still one its options allow: when a choice's options depend
 * on another field (a post's category on its kind), changing that field picks the first one.
 * A select whose value is not among its options shows the first option but keeps the old value.
 */
export function withValidChoices(fields, form) {
  const next = { ...form };
  for (const field of fields) {
    if (typeof field.options !== 'function') continue;
    const options = field.options(next);
    if (!options.includes(next[field.name])) next[field.name] = options[0];
  }
  return next;
}

/**
 * List, create, edit and delete for posts or projects. `fields` describes the form:
 * single fields by `name`, and `pair` for a field written in both languages.
 */
export default function ContentEditor({ table, fields, blank, describe, extraActions }) {
  const { t } = useLanguage();
  const list = useApi(`/api/admin/${table}`);
  const [form, setForm] = useState(null); // the row being edited, or a new one
  const [problem, setProblem] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(action, success) {
    setBusy(true);
    setProblem(null);
    setNotice(null);
    try {
      const result = await action();
      success?.(result);
      list.reload();
    } catch (error) {
      setProblem(adminErrorMessage(error, t));
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    const { id, ...body } = form;
    const request = id
      ? requestJson(`/api/admin/${table}/${id}`, { method: 'PUT', body })
      : requestJson(`/api/admin/${table}`, { method: 'POST', body });
    run(
      () => request,
      () => {
        setForm(null);
        setNotice(t('admin.saved'));
      },
    );
  }

  function remove(row) {
    if (!window.confirm(t('admin.deleteConfirm'))) return;
    run(() => requestJson(`/api/admin/${table}/${row.id}`, { method: 'DELETE' }), () => setNotice(t('admin.deleted')));
  }

  const set = (name, value) => setForm((current) => withValidChoices(fields, { ...current, [name]: value }));

  if (form) {
    return (
      <form onSubmit={save} className="space-y-5">
        <h2 className="font-display text-3xl">{form.id ? t('admin.edit') : t('admin.new')}</h2>
        {fields.map((field) =>
          field.pair ? (
            <div key={field.pair} className="grid gap-4 md:grid-cols-2">
              {['bs', 'en'].map((lang) => (
                <Field key={lang} field={{ ...field, name: `${field.pair}_${lang}` }} label={`${t(`admin.field.${field.pair}`)} (${lang.toUpperCase()})`} form={form} set={set} />
              ))}
            </div>
          ) : (
            <Field key={field.name} field={field} label={t(`admin.field.${field.name}`)} form={form} set={set} />
          ),
        )}
        {problem && (
          <p role="alert" className="border-l-2 border-accent pl-4 font-serif">
            {problem}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="label bg-ink px-5 py-3 text-paper hover:bg-accent disabled:opacity-50">
            {busy ? t('meet.sending') : t('admin.save')}
          </button>
          <button type="button" onClick={() => setForm(null)} className="label border border-ink px-5 py-3">
            {t('admin.cancel')}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div>
      <button type="button" onClick={() => setForm(blank())} className="label bg-ink px-5 py-3 text-paper hover:bg-accent">
        + {t('admin.new')}
      </button>
      <div aria-live="polite">
        {notice && <p className="mt-4 border-l-2 border-rule pl-4 font-serif">{notice}</p>}
        {problem && (
          <p role="alert" className="mt-4 border-l-2 border-accent pl-4 font-serif">
            {problem}
          </p>
        )}
      </div>
      {list.error && <p className="mt-6 font-serif">{t('load.error')}</p>}
      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {(list.data?.[table] ?? []).map((row) => (
          <li key={row.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-serif text-lg">{row.title_bs}</p>
              <p className="label mt-1 text-muted">{describe(row)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setForm(row)} className="label border border-ink px-3 py-2">
                {t('admin.edit')}
              </button>
              {extraActions?.(row, run, setNotice)}
              <button type="button" onClick={() => remove(row)} className="label border border-accent px-3 py-2 text-accent">
                {t('admin.delete')}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Field({ field, label, form, set }) {
  const { t } = useLanguage();
  const id = `field-${field.name}`;
  const value = form[field.name] ?? '';
  if (field.type === 'checkbox') {
    return (
      <label className="flex items-center gap-3 font-serif">
        <input type="checkbox" checked={Boolean(form[field.name])} onChange={(event) => set(field.name, event.target.checked)} />
        {label}
      </label>
    );
  }
  const options = typeof field.options === 'function' ? field.options(form) : field.options;
  return (
    <div>
      <label htmlFor={id} className="label text-muted">
        {label}
      </label>
      {options ? (
        <select id={id} value={value} onChange={(event) => set(field.name, event.target.value)} className={input}>
          {options.map((option) => (
            <option key={option} value={option}>
              {t(`admin.option.${option}`)}
            </option>
          ))}
        </select>
      ) : field.rows ? (
        <textarea id={id} rows={field.rows} value={value} onChange={(event) => set(field.name, event.target.value)} className={input} />
      ) : (
        <input
          id={id}
          type={field.type ?? 'text'}
          value={value}
          onChange={(event) => set(field.name, field.type === 'number' ? Number(event.target.value) : event.target.value)}
          className={input}
        />
      )}
      {field.hint && <p className="mt-1 font-serif text-sm text-muted">{t(field.hint)}</p>}
    </div>
  );
}
