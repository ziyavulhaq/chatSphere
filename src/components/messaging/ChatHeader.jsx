import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  MoreVertical,
  Pin,
  Search,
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
    <header className="shrink-0 border-b border-white/10 bg-[#1B1233]/90 backdrop-blur-md px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              aria-label="Back to conversations"
              className="md:hidden p-2 -ml-1 rounded-xl text-[#A79DBB] hover:text-white hover:bg-white/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          {conversation.type === 'group' && !conversation.displayAvatar ? (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#8957FF] to-[#E64BAA] flex items-center justify-center text-white shrink-0">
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
                  className="font-display font-semibold text-sm sm:text-base text-white hover:text-[#D8C7FF] truncate"
                >
                  {conversation.displayTitle}
                </Link>
              ) : (
                <h3 className="font-display font-semibold text-sm sm:text-base text-white truncate">
                  {conversation.displayTitle}
                </h3>
              )}
              {isDirect && peer?.username && (
                <span className="hidden sm:inline text-xs text-[#A79DBB]">@{peer.username}</span>
              )}
            </div>
            <p
              className={`text-xs truncate ${
                typingUsers.length > 0
                  ? 'text-[#E64BAA] font-medium'
                  : isOnline
                  ? 'text-emerald-400'
                  : 'text-[#A79DBB]'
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
                ? 'bg-[#8957FF]/30 text-white'
                : 'text-[#A79DBB] hover:text-white hover:bg-white/10'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowMenu((prev) => !prev)}
            title="More options"
            className="p-2 rounded-xl text-[#A79DBB] hover:text-white hover:bg-white/10 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-11 z-30 w-52 rounded-2xl cs-glass-strong cs-neon-border p-1.5 space-y-0.5">
                {isDirect && peer?.username && (
                  <Link
                    to={`/profile/${peer.username}`}
                    onClick={() => setShowMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-white hover:bg-white/10"
                  >
                    <User className="w-4 h-4 text-[#B794FF]" />
                    View Profile
                  </Link>
                )}
                <button
                  onClick={() => {
                    onTogglePin();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-white hover:bg-white/10 text-left"
                >
                  <Pin className="w-4 h-4 text-[#B794FF]" />
                  {conversation.isPinned ? 'Unpin conversation' : 'Pin conversation'}
                </button>
                <button
                  onClick={() => {
                    onToggleArchive();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-white hover:bg-white/10 text-left"
                >
                  <Archive className="w-4 h-4 text-[#B794FF]" />
                  {conversation.isArchived ? 'Unarchive conversation' : 'Archive conversation'}
                </button>
                <button
                  onClick={() => {
                    onDeleteOrLeave();
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-300 hover:bg-rose-500/15 text-left"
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
        <div className="mt-2.5 flex items-center gap-2 bg-[#130C26] border border-white/10 rounded-2xl px-3 py-1.5">
          <Search className="w-3.5 h-3.5 text-[#A79DBB]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter messages in this conversation..."
            autoFocus
            className="flex-1 bg-transparent text-xs text-white placeholder-[#7A6F93] outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="text-[#A79DBB] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </header>
  );
}
