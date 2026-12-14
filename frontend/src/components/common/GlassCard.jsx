import React from 'react';

export function GlassCard({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0] ${
        hover ? 'transition-colors duration-150 hover:border-[#CBD5E1] hover:bg-[#F8FAFC]' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
