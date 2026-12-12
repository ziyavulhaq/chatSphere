import React from 'react';

export function Logo({ collapsed = false, size = 'md' }) {
  const iconSize = size === 'lg' ? 'w-10 h-10' : 'w-9 h-9';
  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${iconSize} rounded-2xl cs-gradient-btn flex items-center justify-center shadow-glow shrink-0 relative overflow-hidden`}
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5 text-white" fill="none">
          <path
            d="M16 4C9.373 4 4 8.925 4 15c0 2.712 1.073 5.195 2.852 7.11L5.5 27.5l5.768-1.922A12.92 12.92 0 0 0 16 26c6.627 0 12-4.925 12-11S22.627 4 16 4Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="11.5" cy="15" r="1.4" fill="currentColor" />
          <circle cx="16" cy="15" r="1.4" fill="currentColor" />
          <circle cx="20.5" cy="15" r="1.4" fill="currentColor" />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="font-display font-bold text-lg tracking-tight text-white">
            Chat<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#8957FF] to-[#E64BAA]">Sphere</span>
          </span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#A79DBB] mt-0.5">
            Social Universe
          </span>
        </div>
      )}
    </div>
  );
}
