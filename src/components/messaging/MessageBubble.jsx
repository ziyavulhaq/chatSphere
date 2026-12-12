import React, { useState } from 'react';
import {
  Check,
  CheckCheck,
  Download,
  FileText,
  Pencil,
  Reply,
  Smile,
  Trash2,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { formatFileSize, formatMessageTime } from '../../utils/formatters';

const QUICK_EMOJIS = ['❤️', '😂', '😮', '😢', '🔥', '👍'];

export function MessageBubble({
  message,
  isOwn,
  showSenderName,
  currentUserId,
  onReply,
  onEdit,
  onDelete,
  onToggleReaction,
  onPreviewImage,
}) {
  const [showReactionPicker, setShowReactionPicker] = useState(false);

  // Aggregate reactions
  const groupedReactions = (message.reactions || []).reduce((acc, r) => {
    if (!acc[r.emoji]) {
      acc[r.emoji] = { emoji: r.emoji, count: 0, reactedByMe: false };
    }
    acc[r.emoji].count += 1;
    if (r.user_id === currentUserId) acc[r.emoji].reactedByMe = true;
    return acc;
  }, {});

  // Delivery/read status for outgoing messages
  const otherReceipts = (message.receipts || []).filter((r) => r.user_id !== currentUserId);
  const isRead = otherReceipts.some((r) => r.status === 'read');
  const isDelivered = otherReceipts.some((r) => r.status === 'delivered' || r.status === 'read');

  return (
    <div className={`group flex gap-2.5 ${isOwn ? 'justify-end' : 'justify-start'} items-end`}>
      {!isOwn && (
        <div className="shrink-0 mb-1">
          <Avatar
            src={message.sender?.avatar_url}
            name={message.sender?.full_name || message.sender?.username}
            size="xs"
          />
        </div>
      )}

      <div className={`relative max-w-[78%] sm:max-w-[66%] flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
        {/* Hover Action Toolbar */}
        {!message.is_deleted && (
          <div
            className={`opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 mb-1 px-1.5 py-0.5 rounded-full cs-glass-strong border border-white/10 ${
              isOwn ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            <button
              onClick={() => onReply(message)}
              title="Reply"
              className="p-1 text-[#A79DBB] hover:text-white rounded-full"
            >
              <Reply className="w-3.5 h-3.5" />
            </button>
            <div className="relative">
              <button
                onClick={() => setShowReactionPicker((prev) => !prev)}
                title="React"
                className="p-1 text-[#A79DBB] hover:text-white rounded-full"
              >
                <Smile className="w-3.5 h-3.5" />
              </button>
              {showReactionPicker && (
                <div
                  className={`absolute bottom-7 ${
                    isOwn ? 'right-0' : 'left-0'
                  } z-20 flex items-center gap-1 px-2 py-1 rounded-full cs-glass-strong cs-neon-border`}
                >
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => {
                        const existing = groupedReactions[emoji]?.reactedByMe || false;
                        onToggleReaction(message.id, emoji, existing);
                        setShowReactionPicker(false);
                      }}
                      className="hover:scale-125 transition-transform text-sm px-0.5"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {isOwn && message.message_type === 'text' && (
              <button
                onClick={() => onEdit(message)}
                title="Edit message"
                className="p-1 text-[#A79DBB] hover:text-white rounded-full"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {isOwn && (
              <button
                onClick={() => onDelete(message.id)}
                title="Delete message"
                className="p-1 text-[#A79DBB] hover:text-rose-400 rounded-full"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Bubble Body */}
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
            message.is_deleted
              ? 'bg-white/[0.04] border border-white/10 italic text-[#A79DBB]'
              : isOwn
              ? 'bg-gradient-to-br from-[#7B4DFF] to-[#C848B8] text-white rounded-br-md shadow-[0_6px_20px_rgba(137,87,255,0.22)]'
              : 'bg-[#261C46]/95 border border-white/10 text-white rounded-bl-md'
          }`}
        >
          {showSenderName && !isOwn && (
            <p className="text-[11px] font-semibold text-[#D4B8FF] mb-1">
              {message.sender?.full_name || message.sender?.username}
            </p>
          )}

          {/* Reply Preview */}
          {message.reply_to && !message.is_deleted && (
            <div className="mb-2 pl-2.5 py-1 pr-2 rounded-xl bg-black/25 border-l-2 border-[#E64BAA] text-xs">
              <p className="font-semibold text-[#F1B8E0]">
                {message.reply_to.sender?.full_name || message.reply_to.sender?.username || 'User'}
              </p>
              <p className="text-white/75 truncate max-w-[220px]">
                {message.reply_to.is_deleted
                  ? 'Deleted message'
                  : message.reply_to.content || `Attachment (${message.reply_to.message_type})`}
              </p>
            </div>
          )}

          {message.is_deleted ? (
            <span>This message was deleted</span>
          ) : (
            <div className="space-y-2">
              {message.message_type === 'image' && message.attachment_url && (
                <button
                  type="button"
                  onClick={() => onPreviewImage?.(message.attachment_url)}
                  className="block rounded-xl overflow-hidden max-w-[280px] border border-white/10"
                >
                  <img
                    src={message.attachment_url}
                    alt={message.attachment_name || 'Shared image'}
                    loading="lazy"
                    className="w-full max-h-64 object-cover"
                  />
                </button>
              )}

              {message.message_type === 'video' && message.attachment_url && (
                <video
                  src={message.attachment_url}
                  controls
                  preload="metadata"
                  className="rounded-xl max-w-[290px] max-h-64 border border-white/10 bg-black/40"
                />
              )}

              {message.message_type === 'audio' && message.attachment_url && (
                <audio
                  src={message.attachment_url}
                  controls
                  className="max-w-[240px] h-9"
                />
              )}

              {message.message_type === 'document' && message.attachment_url && (
                <a
                  href={message.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  download={message.attachment_name}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-black/25 border border-white/10 hover:bg-black/35 transition-colors"
                >
                  <div className="p-2 rounded-xl bg-white/10">
                    <FileText className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-white truncate">
                      {message.attachment_name || 'Document'}
                    </p>
                    <p className="text-[10px] text-white/70">
                      {formatFileSize(message.attachment_size)}
                    </p>
                  </div>
                  <Download className="w-4 h-4 text-white/80 shrink-0" />
                </a>
              )}

              {message.content && (
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
              )}
            </div>
          )}

          {/* Timestamp & Status */}
          <div
            className={`flex items-center gap-1 mt-1 text-[10px] ${
              isOwn ? 'justify-end text-white/80' : 'justify-start text-[#A79DBB]'
            }`}
          >
            {message.is_edited && !message.is_deleted && <span>edited</span>}
            <span>{formatMessageTime(message.created_at)}</span>
            {isOwn && !message.is_deleted && (
              isRead ? (
                <CheckCheck className="w-3.5 h-3.5 text-sky-200" />
              ) : isDelivered ? (
                <CheckCheck className="w-3.5 h-3.5 text-white/75" />
              ) : (
                <Check className="w-3.5 h-3.5 text-white/75" />
              )
            )}
          </div>
        </div>

        {/* Reaction Pills */}
        {Object.keys(groupedReactions).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.values(groupedReactions).map((r) => (
              <button
                key={r.emoji}
                onClick={() => onToggleReaction(message.id, r.emoji, r.reactedByMe)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border transition-colors ${
                  r.reactedByMe
                    ? 'bg-[#8957FF]/35 border-[#8957FF]/60 text-white'
                    : 'bg-[#21183D] border-white/10 text-[#A79DBB] hover:text-white'
                }`}
              >
                <span>{r.emoji}</span>
                <span>{r.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
