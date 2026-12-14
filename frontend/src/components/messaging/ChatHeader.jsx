import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  MoreVertical,
  Pin,
  Search,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { formatLastSeen } from '../../utils/formatters';

export function ChatHeader({
  conversation,
  typingUsers = [],
  searchQuery,
  onSearchChange,
  onBack,
  onTogglePin,
  onToggleArchive,
  onDeleteOrLeave,
  onOpenCatchUp,
}) {
  const [showSearch, setShowSearch] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  if (!conversation) return null;

  const isDirect = conversation.type === 'direct';
  const peer = conversation.peer;
  const isOnline = isDirect && peer?.show_online_status !== false && peer?.is_online;

  const statusText =
    typingUsers.length > 0
      ? `${typingUsers.join(', ')} typing...`
      : isDirect
      ? formatLastSeen(peer?.last_seen, isOnline)
      : `${conversation.members?.length || 0} members`;

  return (
    <header className="shrink-0 border-b border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              aria-label="Back to conversations"
              className="md:hidden p-2 -ml-1 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          {conversation.type === 'group' && !conversation.displayAvatar ? (
            <div className="w-10 h-10 rounded-full bg-[#2563EB] flex items-center justify-center text-white shrink-0">
              <Users className="w-5 h-5" />
            </div>
          ) : (
            <Avatar
              src={conversation.displayAvatar}
              name={conversation.displayTitle}
              size="md"
              isOnline={isOnline}
              showStatus={isDirect}
            />
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {isDirect && peer?.username ? (
                <Link
                  to={`/profile/${peer.username}`}
                  className="font-display font-semibold text-sm sm:text-base text-[#0F172A] hover:text-[#2563EB] truncate"
                >
                  {conversation.displayTitle}
                </Link>
              ) : (
                <h3 className="font-display font-semibold text-sm sm:text-base text-[#0F172A] truncate">
                  {conversation.displayTitle}
                </h3>
              )}
              {isDirect && peer?.username && (
                <span className="hidden sm:inline text-xs text-[#64748B]">@{peer.username}</span>
              )}
            </div>
            <p
              className={`text-xs truncate ${
                typingUsers.length > 0
                  ? 'text-[#2563EB] font-medium'
                  : isOnline
                  ? 'text-emerald-600'
                  : 'text-[#64748B]'
              }`}
            >
              {statusText}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 relative">
          <button
            onClick={() => {
              setShowSearch((prev) => !prev);
              if (showSearch) onSearchChange('');
            }}
            title="Search within conversation"
            className={`p-2 rounded-xl transition-colors ${
              showSearch
                ? 'bg-[#EFF6FF] text-[#2563EB]'
                : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowMenu((prev) => !prev)}
            title="More options"
            className="p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-11 z-30 w-52 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-1.5 space-y-0.5 shadow-glass">
                {isDirect && peer?.username && (
                  <Link
                    to={`/profile/${peer.username}`}
                    onClick={() => setShowMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <User className="w-4 h-4 text-[#2563EB]" />
                    View Profile
                  </Link>
                )}
                <button
                  onClick={() => {
                    onOpenCatchUp?.();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[#0F172A] hover:bg-[#F1F5F9] text-left"
                >
                  <Sparkles className="w-4 h-4 text-[#2563EB]" />
                  Catch-Up Summary
                </button>
                <button
                  onClick={() => {
                    onTogglePin();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[#0F172A] hover:bg-[#F1F5F9] text-left"
                >
                  <Pin className="w-4 h-4 text-[#2563EB]" />
                  {conversation.isPinned ? 'Unpin conversation' : 'Pin conversation'}
                </button>
                <button
                  onClick={() => {
                    onToggleArchive();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[#0F172A] hover:bg-[#F1F5F9] text-left"
                >
                  <Archive className="w-4 h-4 text-[#2563EB]" />
                  {conversation.isArchived ? 'Unarchive conversation' : 'Archive conversation'}
                </button>
                <button
                  onClick={() => {
                    onDeleteOrLeave();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-600 hover:bg-rose-50 text-left"
                >
                  <Trash2 className="w-4 h-4" />
                  {conversation.type === 'group' && conversation.myRole !== 'owner'
                    ? 'Leave group'
                    : 'Delete conversation'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {showSearch && (
        <div className="mt-2.5 flex items-center gap-2 bg-[#FAFAFA] border border-[#E2E8F0] focus-within:border-[#2563EB] rounded-2xl px-3 py-1.5">
          <Search className="w-3.5 h-3.5 text-[#64748B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter messages in this conversation..."
            autoFocus
            className="flex-1 bg-transparent text-xs text-[#0F172A] placeholder-[#64748B] outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="text-[#64748B] hover:text-[#0F172A]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </header>
  );
}
