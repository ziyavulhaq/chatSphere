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
    primary:
      'bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold border border-[#2563EB] transition-colors',
    secondary:
      'bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] font-medium border border-[#E2E8F0] transition-colors',
    ghost:
      'bg-transparent hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A] transition-colors',
    danger:
      'bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium border border-rose-200 transition-colors',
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
