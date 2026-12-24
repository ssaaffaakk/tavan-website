import { useLanguage } from '../i18n/language.jsx';
import Figure from './Figure.jsx';

/** The weekly support groups: a picture if there is one, name and whether it is open, then the description. */
export default function GroupList({ groups }) {
  const { t } = useLanguage();
  return (
    <ul className="mt-6 divide-y divide-rule border-t border-rule">
      {groups.map((group) => (
        <li key={group.slug} className="@container flex gap-4 py-5 sm:gap-6">
          {group.imageUrl && (
            <div className="size-16 shrink-0 overflow-hidden sm:size-20">
              <Figure src={group.imageUrl} />
            </div>
          )}
          <div className="grid flex-1 gap-1 @xl:grid-cols-[12rem_1fr] @xl:gap-6">
            <div>
              <h3 className="font-display text-xl">{group.name}</h3>
              <p className="label mt-1 font-medium text-muted">{t(group.open ? 'group.open' : 'group.closed')}</p>
            </div>
            <p className="font-serif leading-relaxed text-ink/85">{group.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
