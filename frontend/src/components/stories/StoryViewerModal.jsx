import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { formatRelativeTime } from '../../utils/formatters';
import {
  deleteStory,
  reactToStory,
  recordStoryView,
  replyToStory,
} from '../../services/storiesService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const STORY_REACTIONS = ['❤️', '🔥', '😂', '😮', '👏', '💙'];

export function StoryViewerModal({ group, onClose, onRefresh }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [index, setIndex] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [showViewers, setShowViewers] = useState(false);
  const [sending, setSending] = useState(false);

  const stories = group?.stories || [];
  const current = stories[index];

  useEffect(() => {
    setIndex(0);
    setShowViewers(false);
  }, [group?.userId]);

  useEffect(() => {
    if (!current || !user) return;
    if (current.user_id !== user.id) {
      recordStoryView(current.id, user.id).catch(() => {});
    }
  }, [current, user]);

  useEffect(() => {
    if (!current || showViewers || current.media_type === 'video') return;
    const timer = setTimeout(() => {
      if (index < stories.length - 1) {
        setIndex((i) => i + 1);
      } else {
        onClose();
      }
    }, 6500);
    return () => clearTimeout(timer);
  }, [current, index, stories.length, showViewers, onClose]);

  if (!group || !current) return null;

  const isOwn = current.user_id === user?.id;

  const handleReact = async (emoji) => {
    if (!user || isOwn) return;
    try {
      await reactToStory({
        storyId: current.id,
        ownerId: current.user_id,
        viewerId: user.id,
        emoji,
      });
      showToast(`Sent ${emoji} reaction`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !user || isOwn) return;
    setSending(true);
    try {
      await replyToStory({
        storyId: current.id,
        ownerId: current.user_id,
        senderId: user.id,
        message: replyText,
      });
      setReplyText('');
      showToast('Reply sent to direct messages!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not send reply.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !isOwn) return;
    try {
      await deleteStory(current.id, user.id);
      showToast('Story deleted.', 'info');
      onRefresh?.();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="relative w-full max-w-md h-[88vh] max-h-[780px] rounded-[28px] overflow-hidden bg-[#FFFFFF] border border-[#E2E8F0] flex flex-col">
        {/* Progress Bars */}
        <div className="absolute top-3 left-3 right-3 z-20 flex gap-1.5">
          {stories.map((s, idx) => (
            <div key={s.id} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  idx < index
                    ? 'w-full bg-white'
                    : idx === index
                    ? 'w-full bg-[#2563EB]'
                    : 'w-0'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-6 left-3 right-3 z-20 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <Avatar
              src={group.author?.avatar_url}
              name={group.author?.full_name || group.author?.username}
              size="sm"
            />
            <div>
              <p className="text-sm font-semibold text-white">
                {group.author?.username}
              </p>
              <p className="text-[11px] text-white/80">
                {formatRelativeTime(current.created_at)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isOwn && (
              <button
                onClick={handleDelete}
                title="Delete story"
                className="p-2 rounded-full bg-black/50 text-white hover:bg-rose-600/80 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-black/50 text-white hover:bg-black/75 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Media Canvas */}
        <div className="relative flex-1 bg-slate-950 flex items-center justify-center overflow-hidden">
          {current.media_type === 'video' ? (
            <video
              src={current.media_url}
              autoPlay
              playsInline
              controls
              onEnded={() => {
                if (index < stories.length - 1) setIndex((i) => i + 1);
                else onClose();
              }}
              className="w-full h-full object-contain"
            />
          ) : (
            <img
              src={current.media_url}
              alt={current.caption || 'Story'}
              className="w-full h-full object-contain"
            />
          )}

          {current.emoji_overlay && (
            <div className="absolute top-20 right-6 text-5xl pointer-events-none">
              {current.emoji_overlay}
            </div>
          )}

          {current.caption && (
            <div className="absolute bottom-4 left-4 right-4 px-4 py-2.5 rounded-2xl bg-black/65 text-sm text-white text-center">
              {current.caption}
            </div>
          )}

          {index > 0 && (
            <button
              onClick={() => setIndex((i) => i - 1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/45 text-white hover:bg-black/70"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {index < stories.length - 1 && (
            <button
              onClick={() => setIndex((i) => i + 1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/45 text-white hover:bg-black/70"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Footer: Owner Viewers or Viewer Reactions & Reply */}
        <div className="p-3.5 bg-[#FFFFFF] border-t border-[#E2E8F0] space-y-2.5">
          {isOwn ? (
            <div>
              <button
                onClick={() => setShowViewers((p) => !p)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] hover:bg-[#F1F5F9] text-xs text-[#0F172A]"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Eye className="w-4 h-4 text-[#2563EB]" />
                  {current.views?.length || 0} viewers
                </span>
                <span className="text-[#64748B]">{showViewers ? 'Hide' : 'View list'}</span>
              </button>

              {showViewers && (
                <div className="mt-2 max-h-36 overflow-y-auto space-y-1.5">
                  {(current.views || []).length === 0 ? (
                    <p className="text-xs text-[#64748B] text-center py-2">No views yet</p>
                  ) : (
                    current.views.map((v) => (
                      <div key={v.id} className="flex items-center justify-between px-2 py-1">
                        <div className="flex items-center gap-2">
                          <Avatar
                            src={v.viewer?.avatar_url}
                            name={v.viewer?.username}
                            size="xs"
                          />
                          <span className="text-xs font-medium text-[#0F172A]">@{v.viewer?.username}</span>
                        </div>
                        {v.reaction && <span className="text-base">{v.reaction}</span>}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-around">
                {STORY_REACTIONS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handleReact(em)}
                    className="text-xl hover:scale-125 transition-transform"
                  >
                    {em}
                  </button>
                ))}
              </div>
              <form onSubmit={handleReply} className="flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Reply to ${group.author?.username}...`}
                  className="flex-1 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] placeholder-[#64748B] outline-none focus:border-[#2563EB]"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sending}
                  className="p-2 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
