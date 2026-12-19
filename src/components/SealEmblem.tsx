import React from 'react';

interface SealEmblemProps {
  chars: string;
  color: string;
  earned: boolean;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export const SealEmblem: React.FC<SealEmblemProps> = ({
  chars,
  color,
  earned,
  size = 'md',
  animated = false,
}) => {
  const dimension =
    size === 'sm' ? 'w-11 h-11' : size === 'lg' ? 'w-20 h-20' : 'w-14 h-14';
  const fontSize =
    size === 'sm' ? 17 : size === 'lg' ? 18 : 18;

  return (
    <div
      className={`${dimension} shrink-0 relative ${animated && earned ? 'animate-seal' : ''}`}
      aria-label={earned ? `已收集印记：${chars}` : `待解锁印记：${chars}`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        {/* Slightly imperfect carved stone seal border */}
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="4"
          fill={earned ? color : 'transparent'}
          fillOpacity={earned ? 0.94 : 0}
          stroke={earned ? '#F7EFE2' : 'currentColor'}
          strokeOpacity={earned ? 0.8 : 0.28}
          strokeWidth={earned ? 2 : 1.5}
          strokeDasharray={earned ? undefined : '4 3'}
        />
        <rect
          x="8"
          y="8"
          width="48"
          height="48"
          rx="2"
          fill="none"
          stroke={earned ? '#F7EFE2' : 'currentColor'}
          strokeOpacity={earned ? 0.48 : 0.16}
          strokeWidth="1"
        />
        {/* Vertical two-character traditional inscription */}
        <text
          x="32"
          y="27"
          textAnchor="middle"
          fill={earned ? '#FBF5EA' : 'currentColor'}
          fillOpacity={earned ? 1 : 0.35}
          fontFamily="Noto Serif SC, Songti SC, serif"
          fontWeight="700"
          fontSize={fontSize}
        >
          {chars.slice(0, 1)}
        </text>
        <text
          x="32"
          y="48"
          textAnchor="middle"
          fill={earned ? '#FBF5EA' : 'currentColor'}
          fillOpacity={earned ? 1 : 0.35}
          fontFamily="Noto Serif SC, Songti SC, serif"
          fontWeight="700"
          fontSize={fontSize}
        >
          {chars.slice(1, 2)}
        </text>
      </svg>
    </div>
  );
};
