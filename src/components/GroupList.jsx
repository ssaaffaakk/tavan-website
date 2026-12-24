import { useLanguage } from '../i18n/language.jsx';

/** The weekly support groups: name and whether it is open, then the description. */
export default function GroupList({ groups }) {
  const { t } = useLanguage();
  return (
    <ul className="mt-6 divide-y divide-rule border-t border-rule">
      {groups.map((group) => (
        <li key={group.slug} className="grid gap-1 py-5 sm:grid-cols-[12rem_1fr] sm:gap-6">
          <div>
            <h3 className="font-display text-xl">{group.name}</h3>
            <p className="label mt-1 font-medium text-muted">{t(group.open ? 'group.open' : 'group.closed')}</p>
          </div>
          <p className="font-serif leading-relaxed text-ink/85">{group.description}</p>
        </li>
      ))}
    </ul>
  );
}
