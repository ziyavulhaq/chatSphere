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
            className={`opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 mb-1 px-1.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] ${
              isOwn ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            <button
              onClick={() => onReply(message)}
              title="Reply"
              className="p-1 text-[#64748B] hover:text-[#0F172A] rounded-full"
            >
              <Reply className="w-3.5 h-3.5" />
            </button>
            <div className="relative">
              <button
                onClick={() => setShowReactionPicker((prev) => !prev)}
                title="React"
                className="p-1 text-[#64748B] hover:text-[#0F172A] rounded-full"
              >
                <Smile className="w-3.5 h-3.5" />
              </button>
              {showReactionPicker && (
                <div
                  className={`absolute bottom-7 ${
                    isOwn ? 'right-0' : 'left-0'
                  } z-20 flex items-center gap-1 px-2 py-1 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] shadow-glass`}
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
                className="p-1 text-[#64748B] hover:text-[#0F172A] rounded-full"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {isOwn && (
              <button
                onClick={() => onDelete(message.id)}
                title="Delete message"
                className="p-1 text-[#64748B] hover:text-rose-600 rounded-full"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Bubble Body */}
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
            message.is_deleted
              ? 'bg-[#F1F5F9] border border-[#E2E8F0] italic text-[#64748B]'
              : isOwn
              ? 'bg-[#2563EB] text-[#FFFFFF] rounded-br-md'
              : 'bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A] rounded-bl-md'
          }`}
        >
          {showSenderName && !isOwn && (
            <p className="text-[11px] font-semibold text-[#2563EB] mb-1">
              {message.sender?.full_name || message.sender?.username}
            </p>
          )}

          {/* Reply Preview */}
          {message.reply_to && !message.is_deleted && (
            <div
              className={`mb-2 pl-2.5 py-1 pr-2 rounded-xl text-xs border-l-2 ${
                isOwn
                  ? 'bg-white/15 border-white/80 text-white'
                  : 'bg-[#FFFFFF] border-[#2563EB] text-[#0F172A]'
              }`}
            >
              <p className={`font-semibold ${isOwn ? 'text-white' : 'text-[#2563EB]'}`}>
                {message.reply_to.sender?.full_name || message.reply_to.sender?.username || 'User'}
              </p>
              <p className={`truncate max-w-[220px] ${isOwn ? 'text-white/85' : 'text-[#64748B]'}`}>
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
                  className="block rounded-xl overflow-hidden max-w-[280px] border border-[#E2E8F0]"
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
                  className="rounded-xl max-w-[290px] max-h-64 border border-[#E2E8F0] bg-slate-900"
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
                  className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors ${
                    isOwn
                      ? 'bg-white/15 border-white/25 hover:bg-white/20 text-white'
                      : 'bg-[#FFFFFF] border-[#E2E8F0] hover:bg-[#FAFAFA] text-[#0F172A]'
                  }`}
                >
                  <div className={`p-2 rounded-xl ${isOwn ? 'bg-white/20' : 'bg-[#EFF6FF] text-[#2563EB]'}`}>
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">
                      {message.attachment_name || 'Document'}
                    </p>
                    <p className={`text-[10px] ${isOwn ? 'text-white/80' : 'text-[#64748B]'}`}>
                      {formatFileSize(message.attachment_size)}
                    </p>
                  </div>
                  <Download className="w-4 h-4 shrink-0" />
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
              isOwn ? 'justify-end text-white/85' : 'justify-start text-[#64748B]'
            }`}
          >
            {message.is_edited && !message.is_deleted && <span>edited</span>}
            <span>{formatMessageTime(message.created_at)}</span>
            {isOwn && !message.is_deleted && (
              isRead ? (
                <CheckCheck className="w-3.5 h-3.5 text-white" />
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
                    ? 'bg-[#EFF6FF] border-[#2563EB]/40 text-[#2563EB]'
                    : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]'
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
