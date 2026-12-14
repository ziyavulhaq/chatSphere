import React from 'react';
import { getInitials } from '../../utils/formatters';

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
  '2xl': 'w-24 h-24 text-2xl',
};

const DOT_MAP = {
  xs: 'w-2 h-2',
  sm: 'w-2.5 h-2.5',
  md: 'w-3 h-3',
  lg: 'w-3.5 h-3.5',
  xl: 'w-4 h-4',
  '2xl': 'w-4 h-4',
};

export function Avatar({
  src,
  name,
  size = 'md',
  isOnline = false,
  showStatus = false,
  hasStory = false,
  storyViewed = false,
  className = '',
  onClick,
}) {
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;
  const dotClass = DOT_MAP[size] || DOT_MAP.md;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${sizeClass} ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
      onClick={onClick}
    >
      {hasStory ? (
        <div
          className={`w-full h-full rounded-full p-[2px] ${
            storyViewed ? 'bg-[#E2E8F0]' : 'cs-story-ring'
          }`}
        >
          <div className="w-full h-full rounded-full p-[2px] bg-[#FFFFFF]">
            <AvatarInner src={src} name={name} />
          </div>
        </div>
      ) : (
        <div className="w-full h-full rounded-full overflow-hidden border border-[#E2E8F0] bg-[#F1F5F9]">
          <AvatarInner src={src} name={name} />
        </div>
      )}

      {showStatus && (
        <span
          className={`absolute bottom-0 right-0 rounded-full ring-2 ring-[#FFFFFF] ${dotClass} ${
            isOnline ? 'bg-emerald-500' : 'bg-[#94A3B8]'
          }`}
        />
      )}
    </div>
  );
}

function AvatarInner({ src, name }) {
  if (src) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        loading="lazy"
        className="w-full h-full rounded-full object-cover"
      />
    );
  }
  return (
    <div className="w-full h-full rounded-full bg-[#EFF6FF] flex items-center justify-center font-semibold text-[#2563EB] select-none">
      {getInitials(name)}
    </div>
  );
}
