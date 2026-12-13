import React from 'react';

export function Input({
  label,
  error,
  icon: Icon,
  rightElement,
  className = '',
  wrapperClassName = '',
  ...props
}) {
  return (
    <div className={`space-y-1.5 ${wrapperClassName}`}>
      {label && <label className="block text-xs font-medium text-[#0F172A]">{label}</label>}
      <div className="relative flex items-center">
        {Icon && <Icon className="w-4 h-4 text-[#64748B] absolute left-3.5 pointer-events-none" />}
        <input
          className={`w-full rounded-2xl bg-[#FFFFFF] border ${
            error
              ? 'border-rose-400 focus:ring-2 focus:ring-rose-500/20'
              : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20'
          } text-sm text-[#0F172A] placeholder-[#64748B] py-2.5 ${Icon ? 'pl-10' : 'pl-4'} ${
            rightElement ? 'pr-11' : 'pr-4'
          } outline-none transition-colors ${className}`}
          {...props}
        />
        {rightElement && <div className="absolute right-3 flex items-center">{rightElement}</div>}
      </div>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}

export function TextArea({ label, error, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-medium text-[#0F172A]">{label}</label>}
      <textarea
        className={`w-full rounded-2xl bg-[#FFFFFF] border ${
          error
            ? 'border-rose-400 focus:ring-2 focus:ring-rose-500/20'
            : 'border-[#E2E8F0] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20'
        } text-sm text-[#0F172A] placeholder-[#64748B] p-3.5 outline-none transition-colors resize-none ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
