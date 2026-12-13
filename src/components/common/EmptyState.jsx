import React from 'react';

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      {Icon && (
        <div className="w-16 h-16 rounded-3xl bg-[#EFF6FF] border border-[#E2E8F0] flex items-center justify-center mb-4 text-[#2563EB]">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-lg font-display font-semibold text-[#0F172A]">{title}</h3>
      {description && (
        <p className="text-sm text-[#64748B] max-w-md mt-1.5 leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
