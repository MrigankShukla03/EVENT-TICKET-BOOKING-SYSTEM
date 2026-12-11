import { getCategoryAccent } from '../../utils/formatters';

/**
 * Generates crisp, self-contained vector event imagery tailored to each category
 * so every card, banner, and booking thumbnail always renders cleanly with zero broken external URLs.
 */
export function EventArtwork({
  category,
  title,
  className = 'w-full h-full',
}: {
  category: string;
  title: string;
  className?: string;
}) {
  const accent = getCategoryAccent(category);
  const key = category.trim().toLowerCase();

  return (
    <div
      role="img"
      aria-label={`${title} (${category}) event banner`}
      className={`relative overflow-hidden bg-gradient-to-br ${accent.gradient} ${className}`}
    >
      <svg
        viewBox="0 0 600 260"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-30"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${key}`} cx="75%" cy="25%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="600" height="260" fill={`url(#glow-${key})`} />
        <circle cx="510" cy="52" r="95" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.4" />
        <circle cx="510" cy="52" r="145" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.25" />
        <path
          d="M0 215 Q 150 155 300 195 T 600 160 L 600 260 L 0 260 Z"
          fill="#0E054A"
          fillOpacity="0.38"
        />
        <path
          d="M0 235 Q 200 185 380 220 T 600 195 L 600 260 L 0 260 Z"
          fill="#FFFFFF"
          fillOpacity="0.14"
        />
      </svg>

      <div className="absolute right-4 bottom-3 pointer-events-none select-none">
        <span className="material-symbols-outlined text-white/25 text-[64px]" aria-hidden="true">
          {accent.icon}
        </span>
      </div>
    </div>
  );
}
