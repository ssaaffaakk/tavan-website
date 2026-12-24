import { Link } from 'react-router';

/** Section name, a rule that fills the row, and an optional "all" link. */
export default function SectionHeading({ title, link, linkLabel }) {
  return (
    <div className="mb-8 flex items-center gap-5">
      <h2 className="font-sans text-xl font-bold tracking-tight uppercase">{title}</h2>
      <span aria-hidden="true" className="h-px flex-1 bg-ink/70" />
      {link && (
        <Link to={link} className="label shrink-0 text-accent hover:underline">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}
