import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Link2,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { formatMessageTime } from '../../utils/formatters';

export function CatchUpSummarySheet({
  isOpen,
  onClose,
  groupName,
  unreadCount,
  isUnreadDigest = true,
  loading,
  summary,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
          />

          {/* Slide-Up Bottom Sheet / Modal */}
          <motion.div
            initial={{ opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 48 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0] overflow-hidden"
          >
            {/* Drag Handle on Mobile */}
            <div className="sm:hidden flex justify-center pt-2.5">
              <span className="w-10 h-1 rounded-full bg-[#E2E8F0]" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#2563EB] shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-semibold text-base text-[#0F172A] truncate">
                    Catch-Up Summary
                  </h3>
                  <p className="text-xs text-[#64748B] truncate">
                    {groupName} · {unreadCount} {isUnreadDigest ? 'unread messages' : 'recent messages'}
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                aria-label="Close summary"
                className="p-1.5 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 max-h-[72vh] overflow-y-auto space-y-5">
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-[#64748B]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
                  <p className="text-xs font-medium">Summarizing unread messages…</p>
                </div>
              ) : !summary ? null : (
                <>
                  {/* 1. Key Decisions */}
                  <SummarySection
                    icon={CheckCircle2}
                    title="Key Decisions"
                    emptyText="No clear decisions or action items stood out."
                    items={summary.keyDecisions}
                    renderItem={(item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F172A]">
                            {item.sender}
                          </span>
                          <span className="text-[11px] text-[#64748B]">
                            {formatMessageTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-[#0F172A] leading-relaxed">{item.text}</p>
                      </div>
                    )}
                  />

                  {/* 2. Questions Directed at You */}
                  <SummarySection
                    icon={HelpCircle}
                    title="Questions Directed at You"
                    emptyText="No direct questions or mentions for you."
                    items={summary.questionsForYou}
                    renderItem={(item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-semibold text-[#0F172A] truncate">
                              {item.sender}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#2563EB] text-[10px] font-medium text-white shrink-0">
                              {item.reason}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#64748B] shrink-0">
                            {formatMessageTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-[#0F172A] leading-relaxed">{item.text}</p>
                      </div>
                    )}
                  />

                  {/* 3. Shared Links */}
                  <SummarySection
                    icon={Link2}
                    title="Shared Links"
                    emptyText="No links were shared while you were away."
                    items={summary.sharedLinks}
                    renderItem={(item) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] hover:border-[#2563EB] transition-colors group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#2563EB] group-hover:underline truncate">
                            {item.domain}
                          </p>
                          <p className="text-[11px] text-[#64748B] truncate">
                            {item.context || item.url} · Shared by {item.sender}
                          </p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-[#64748B] group-hover:text-[#2563EB] shrink-0" />
                      </a>
                    )}
                  />
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#FAFAFA] flex justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-white transition-colors"
              >
                Got it
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function SummarySection({ icon: Icon, title, emptyText, items, renderItem }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-[#2563EB]" />
        <h4 className="text-xs font-display font-semibold uppercase tracking-wide text-[#0F172A]">
          {title}
        </h4>
        <span className="text-[11px] text-[#64748B]">({items.length})</span>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-[#64748B] px-3 py-2.5 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0]">
          {emptyText}
        </p>
      ) : (
        <div className="space-y-2">{items.map(renderItem)}</div>
      )}
    </section>
  );
}
