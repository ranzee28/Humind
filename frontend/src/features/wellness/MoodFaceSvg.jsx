import React from 'react';

export const MOOD_PALETTE = {
  1: {
    color: '#EE4B1B',
    tintBg: '#FFF4F0',
    tintBorder: '#FAD4C8',
    textAccent: '#C23810',
  },
  2: {
    color: '#F58220',
    tintBg: '#FFF7EE',
    tintBorder: '#FCDDC0',
    textAccent: '#B85909',
  },
  3: {
    color: '#FBB017',
    tintBg: '#FFFBEB',
    tintBorder: '#FDE7AE',
    textAccent: '#A66D00',
  },
  4: {
    color: '#0B84F3',
    tintBg: '#EFF7FF',
    tintBorder: '#C7E2FE',
    textAccent: '#0B5BB5',
  },
  5: {
    color: '#1A7D2E',
    tintBg: '#EFFAF2',
    tintBorder: '#C3E9CD',
    textAccent: '#146224',
  },
};

const FACE_INK = '#231814';

/**
 * 5 minimalist flat circular mood vector characters:
 * 1: Berat (Red-Orange)
 * 2: Lelah (Warm Tangerine)
 * 3: Netral (Golden Amber)
 * 4: Baik (Vibrant Blue)
 * 5: Segar (Forest Green)
 */
export default function MoodFaceSvg({ level = 3, size = 48, className = '' }) {
  const safeLevel = Math.min(5, Math.max(1, Number(level) || 3));
  const bg = MOOD_PALETTE[safeLevel].color;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="48" fill={bg} />

      {/* Level 1: Berat — low-set eyes + tiny sad frown */}
      {safeLevel === 1 && (
        <g>
          <circle cx="36.5" cy="58.5" r="4.8" fill={FACE_INK} />
          <circle cx="63.5" cy="58.5" r="4.8" fill={FACE_INK} />
          <path
            d="M 45.2 64.5 Q 50 57.2 54.8 64.5"
            stroke={FACE_INK}
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {/* Level 2: Lelah — slightly weary tilted eyes + soft worried curve */}
      {safeLevel === 2 && (
        <g transform="rotate(-5 50 52)">
          <circle cx="36.5" cy="56" r="4.6" fill={FACE_INK} />
          <circle cx="63.5" cy="57.5" r="4.6" fill={FACE_INK} />
          <path
            d="M 31.5 48.5 L 40.5 46.5"
            stroke={FACE_INK}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M 68.5 49.5 L 59.5 47.5"
            stroke={FACE_INK}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M 44 65 Q 50 61.5 56 64.2"
            stroke={FACE_INK}
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {/* Level 3: Netral — wide-set eyes + calm flat oval mouth */}
      {safeLevel === 3 && (
        <g>
          <circle cx="36" cy="55.5" r="4.8" fill={FACE_INK} />
          <circle cx="64" cy="55.5" r="4.8" fill={FACE_INK} />
          <rect x="44" y="61" width="12" height="4.4" rx="2.2" fill={FACE_INK} />
        </g>
      )}

      {/* Level 4: Baik — playfully tilted cheerful smile */}
      {safeLevel === 4 && (
        <g transform="rotate(9 50 52)">
          <circle cx="35.5" cy="52.5" r="4.8" fill={FACE_INK} />
          <circle cx="64.5" cy="52.5" r="4.8" fill={FACE_INK} />
          <path
            d="M 44.5 57.5 Q 50 65.2 55.5 57.5"
            stroke={FACE_INK}
            strokeWidth="3.8"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {/* Level 5: Segar — joyful tilted open smile with tiny coral tongue peek */}
      {safeLevel === 5 && (
        <g transform="rotate(11 50 50)">
          <circle cx="35.5" cy="51.5" r="4.8" fill={FACE_INK} />
          <circle cx="64.5" cy="51.5" r="4.8" fill={FACE_INK} />
          <path
            d="M 42.5 56.5 Q 50 55 57.5 56.5 Q 56.5 67 50 67 Q 43.5 67 42.5 56.5 Z"
            fill={FACE_INK}
          />
          <ellipse cx="50" cy="64.2" rx="4.2" ry="2.2" fill="#EE5A3A" />
        </g>
      )}
    </svg>
  );
}
