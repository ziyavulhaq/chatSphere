import React from 'react';

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      {Icon && (
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-[#8957FF]/20 to-[#E64BAA]/20 border border-white/10 flex items-center justify-center mb-4 text-[#8957FF]">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-lg font-display font-semibold text-white">{title}</h3>
      {description && (
        <p className="text-sm text-[#A79DBB] max-w-md mt-1.5 leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
