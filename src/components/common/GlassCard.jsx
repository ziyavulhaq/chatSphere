import React from 'react';

export function GlassCard({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`rounded-3xl cs-glass ${
        hover ? 'transition-all duration-200 hover:border-[#8957FF]/40 hover:bg-[#241944]/80' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
