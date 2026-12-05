import React from 'react';
import markUrl from '../assets/attaie-mark.png';

/** Sampled from the supplied logo artwork so the type matches the mark exactly. */
export const BRAND_GREEN = '#14a850';
export const BRAND_BLUE = '#0072bc';
export const BRAND_GRAY = '#58585a';

interface AttaieLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
}

/**
 * The supplied logo file is cropped at its right edge (the last E of ATTAIE and
 * the S of PROPERTIES are cut), so the complete icon is used as artwork and the
 * company name is set in live type beside it. That keeps the brand sharp at any
 * size, in print and in the exported PDF.
 */
const markDimensions = {
  sm: { height: 32, name: 'text-xs', sub: 'text-[8.5px]', fa: 'text-[9px]' },
  md: { height: 44, name: 'text-base', sub: 'text-[10.5px]', fa: 'text-[10px]' },
  lg: { height: 56, name: 'text-xl', sub: 'text-[12px]', fa: 'text-[11px]' },
  xl: { height: 80, name: 'text-3xl', sub: 'text-[15px]', fa: 'text-sm' },
};

export const AttaieLogo: React.FC<AttaieLogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
}) => {
  const { height, name, sub, fa } = markDimensions[size];

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`} dir="ltr">
      <img
        src={markUrl}
        alt=""
        width={354}
        height={480}
        style={{ height, width: 'auto' }}
        className="shrink-0 object-contain"
        decoding="async"
      />

      {showText && (
        <span className="flex flex-col justify-center leading-none">
          <span className="flex items-baseline gap-1.5">
            <span
              className={`font-black tracking-tight ${name}`}
              style={{ color: BRAND_GREEN }}
            >
              ATTAIE
            </span>
            <span
              className={`font-light tracking-[0.18em] ${sub}`}
              style={{ color: BRAND_GRAY }}
            >
              PROPERTIES
            </span>
          </span>
          <span
            className={`font-naskh font-bold mt-1 tracking-wide ${fa}`}
            style={{ color: '#0d7a3c' }}
            dir="rtl"
          >
            خدمات املاک عطایی
          </span>
        </span>
      )}
    </div>
  );
};
