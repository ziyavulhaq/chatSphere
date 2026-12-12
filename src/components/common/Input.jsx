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
      {label && <label className="block text-xs font-medium text-[#A79DBB]">{label}</label>}
      <div className="relative flex items-center">
        {Icon && <Icon className="w-4 h-4 text-[#A79DBB] absolute left-3.5 pointer-events-none" />}
        <input
          className={`w-full rounded-2xl bg-[#130C26]/90 border ${
            error ? 'border-rose-500/60' : 'border-white/10 focus:border-[#8957FF]/70'
          } text-sm text-white placeholder-[#7A6F93] py-2.5 ${Icon ? 'pl-10' : 'pl-4'} ${
            rightElement ? 'pr-11' : 'pr-4'
          } outline-none transition-colors ${className}`}
          {...props}
        />
        {rightElement && <div className="absolute right-3 flex items-center">{rightElement}</div>}
      </div>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}

export function TextArea({ label, error, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-medium text-[#A79DBB]">{label}</label>}
      <textarea
        className={`w-full rounded-2xl bg-[#130C26]/90 border ${
          error ? 'border-rose-500/60' : 'border-white/10 focus:border-[#8957FF]/70'
        } text-sm text-white placeholder-[#7A6F93] p-3.5 outline-none transition-colors resize-none ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
