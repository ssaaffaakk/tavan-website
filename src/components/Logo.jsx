// The Tavan mark: a ladder between two shards inside a circle, traced from the logo file.
// Drawn in currentColor so it follows the theme.
export default function Logo({ className = 'size-14', title = 'Tavan' }) {
  return (
    <svg viewBox="0 0 920 920" className={className} role="img" aria-label={title} fill="currentColor">
      <circle cx="460" cy="460" r="448" fill="none" stroke="currentColor" strokeWidth="16" />
      <polygon points="356,55 173,583 238,805" />
      <polygon points="606,92 728,518 606,870" />
      <polygon points="409,42 556,84 556,239 378,239" />
      <polygon points="371,282 556,282 556,446 345,446" />
      <polygon points="338,489 556,489 556,651 312,651" />
      <polygon points="305,695 556,695 556,863 285,825" />
    </svg>
  );
}
