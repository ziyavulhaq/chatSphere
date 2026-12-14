import React, { useState } from 'react';
import {
  Archive,
  CheckCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { ChatListSkeleton } from '../common/Skeleton';
import { formatChatTimestamp } from '../../utils/formatters';

export function ChatListSidebar({
  conversations,
  loading,
  selectedId,
  onSelectConversation,
  onOpenNewChat,
  currentUserId,
  collapsed,
  onToggleCollapse,
}) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all'); // 'all' | 'archived'

  const filtered = conversations.filter((conv) => {
    const matchesTab = tab === 'archived' ? conv.isArchived : !conv.isArchived;
    if (!matchesTab) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      conv.displayTitle.toLowerCase().includes(q) ||
      (conv.last_message_preview || '').toLowerCase().includes(q)
    );
  });

  const archivedCount = conversations.filter((c) => c.isArchived).length;

  return (
    <aside
      className={`flex flex-col h-full bg-[#FFFFFF] border-r border-[#E2E8F0] transition-all duration-200 shrink-0 ${
        collapsed ? 'w-full md:w-[84px]' : 'w-full md:w-[300px] lg:w-[340px]'
      }`}
    >
      {/* Top Header */}
      <div className="p-4 pb-3 border-b border-[#E2E8F0] space-y-3">
        <div className="flex items-center justify-between gap-2">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-lg text-[#0F172A]">Messages</h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                {conversations.filter((c) => !c.isArchived).length}
              </span>
            </div>
          )}

          <div className={`flex items-center gap-1 ${collapsed ? 'mx-auto flex-col' : ''}`}>
            <button
              onClick={onOpenNewChat}
              title="New conversation or group"
              className="p-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand chat list' : 'Collapse chat list'}
              className="hidden md:flex p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {!collapsed && (
          <>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 pl-9 pr-3.5 py-2 text-xs text-[#0F172A] placeholder-[#64748B] outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setTab('all')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  tab === 'all'
                    ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] border border-transparent'
                }`}
              >
                Recent Chats
              </button>
              <button
                onClick={() => setTab('archived')}
                className={`flex items-center justify-center gap-1.5 flex-1 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  tab === 'archived'
                    ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] border border-transparent'
                }`}
              >
                <Archive className="w-3.5 h-3.5" />
                Archived {archivedCount > 0 ? `(${archivedCount})` : ''}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {loading ? (
          <ChatListSkeleton />
        ) : filtered.length === 0 ? (
          !collapsed && (
            <div className="text-center py-12 px-4 space-y-2">
              <p className="text-sm font-medium text-[#0F172A]">
                {tab === 'archived' ? 'No archived conversations' : 'No conversations yet'}
              </p>
              <p className="text-xs text-[#64748B]">
                {tab === 'archived'
                  ? 'Archived chats will appear here.'
                  : 'Tap + above to start a direct chat or group.'}
              </p>
            </div>
          )
        ) : (
          filtered.map((conv) => {
            const isSelected = conv.id === selectedId;
            const isOnline =
              conv.type === 'direct' && conv.peer?.show_online_status !== false && conv.peer?.is_online;
            const sentByMe = conv.lastMessageSenderId === currentUserId;

            return (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2.5'
                } rounded-2xl text-left transition-colors duration-150 ${
                  isSelected
                    ? 'cs-active-chat'
                    : 'hover:bg-[#F1F5F9] border border-transparent'
                }`}
              >
                <div className="relative shrink-0">
                  {conv.type === 'group' && !conv.displayAvatar ? (
                    <div className="w-11 h-11 rounded-full bg-[#2563EB] flex items-center justify-center text-white">
                      <Users className="w-5 h-5" />
                    </div>
                  ) : (
                    <Avatar
                      src={conv.displayAvatar}
                      name={conv.displayTitle}
                      size="md"
                      isOnline={isOnline}
                      showStatus={conv.type === 'direct'}
                    />
                  )}
                  {collapsed && conv.unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#2563EB] text-[10px] font-bold text-white flex items-center justify-center">
                      {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                    </span>
                  )}
                </div>

                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-semibold text-[#0F172A] truncate">
                          {conv.displayTitle}
                        </span>
                        {conv.isPinned && <Pin className="w-3 h-3 text-[#2563EB] shrink-0" />}
                      </div>
                      <span className="text-[11px] text-[#64748B] shrink-0">
                        {formatChatTimestamp(conv.last_message_at || conv.created_at)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <div className="flex items-center gap-1 min-w-0">
                        {sentByMe && (
                          <CheckCheck className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                        )}
                        <p className="text-xs text-[#64748B] truncate">
                          {conv.last_message_preview || 'Start chatting...'}
                        </p>
                      </div>

                      {conv.unreadCount > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#2563EB] text-[11px] font-bold text-white flex items-center justify-center shrink-0">
                          {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
