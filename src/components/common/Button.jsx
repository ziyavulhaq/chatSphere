import React from 'react';
import { Loader2 } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-xl',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-5 py-3 text-sm rounded-2xl',
    icon: 'p-2.5 rounded-xl',
  };

  const variants = {
    primary: 'cs-gradient-btn text-white font-semibold border border-white/10',
    secondary:
      'bg-[#261B47] hover:bg-[#31235A] text-white font-medium border border-white/10 transition-colors',
    ghost:
      'bg-transparent hover:bg-white/10 text-[#A79DBB] hover:text-white transition-colors',
    danger:
      'bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/30 transition-colors',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        sizes[size] || sizes.md
      } ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
