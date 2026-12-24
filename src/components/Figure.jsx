import { useLanguage } from '../i18n/language.jsx';

/**
 * An image, or a marked placeholder with the same shape until Tavan sends photos.
 * `tone="dark"` is for images with text laid over them.
 */
export default function Figure({ src, alt = '', tone = 'light', placeholder = 'figure.placeholder', className = '' }) {
  const { t } = useLanguage();
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${className}`}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`relative size-full transition-transform duration-500 group-hover:scale-[1.03] ${tone === 'dark' ? 'placeholder-dark' : 'placeholder'} ${className}`}
    >
      <span className={`label absolute top-3 right-3 text-[0.625rem] ${tone === 'dark' ? 'text-white/35' : 'text-muted/70'}`}>
        {t(placeholder)}
      </span>
    </div>
  );
}
