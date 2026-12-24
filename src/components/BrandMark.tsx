import { useState } from 'react';
import { BRAND_LOGO_URL } from '../lib/catalog';

interface BrandMarkProps {
  onClick?: () => void;
  size?: 'sm' | 'md' | 'hero';
  showWordmark?: boolean;
}

export function BrandMark({
  onClick,
  size = 'md',
  showWordmark = true,
}: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dim =
    size === 'hero'
      ? 'h-32 w-32 sm:h-40 sm:w-40'
      : size === 'sm'
        ? 'h-9 w-9'
        : 'h-10 w-10';

  const emblem = (
    <span
      className={`${dim} rounded-full bg-black overflow-hidden shrink-0 inline-flex items-center justify-center ring-1 ring-[#E5B842]/55 shadow-[0_0_28px_-6px_rgba(229,184,66,0.45)]`}
    >
      {!imgFailed ? (
        <img
          src={BRAND_LOGO_URL}
          alt="Vyomer site"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover scale-[1.03]"
        />
      ) : (
        <span className="font-display font-extrabold text-[#E5B842] text-sm">
          V
        </span>
      )}
    </span>
  );

  const content = (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      {emblem}
      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight text-white ${
            size === 'sm' ? 'text-base' : 'text-lg'
          }`}
          dir="ltr"
        >
          Vyomer <span className="text-[#E5B842]">site</span>
        </span>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 whitespace-nowrap shrink-0"
        aria-label="العودة إلى الرئيسية"
      >
        {content}
      </button>
    );
  }

  return content;
}
