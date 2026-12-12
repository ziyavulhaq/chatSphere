import React from 'react';
import { AlertTriangle, Database } from 'lucide-react';
import { isSupabaseConfigured } from '../../services/supabaseClient';

export function SupabaseConfigBanner({ compact = false }) {
  if (isSupabaseConfigured) return null;

  if (compact) {
    return (
      <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs">
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-300" />
        <span>
          Supabase not configured — copy <code className="text-white">.env.example</code> to{' '}
          <code className="text-white">.env</code> and add your project URL &amp; anon key to enable live persistence.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-4 text-sm text-amber-100">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 shrink-0">
          <Database className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h4 className="font-semibold text-white">Supabase Backend Configuration Required</h4>
          <p className="text-xs text-amber-100/80 leading-relaxed">
            Authentication, PostgreSQL storage, Realtime messaging, and media uploads require your Supabase project keys.
            Copy <code className="px-1.5 py-0.5 rounded bg-black/30 text-white">.env.example</code> to{' '}
            <code className="px-1.5 py-0.5 rounded bg-black/30 text-white">.env</code>, set{' '}
            <code className="px-1.5 py-0.5 rounded bg-black/30 text-white">VITE_SUPABASE_URL</code> and{' '}
            <code className="px-1.5 py-0.5 rounded bg-black/30 text-white">VITE_SUPABASE_ANON_KEY</code>, and run the SQL migrations in{' '}
            <code className="px-1.5 py-0.5 rounded bg-black/30 text-white">supabase/migrations/</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
