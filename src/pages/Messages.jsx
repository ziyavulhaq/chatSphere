import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, MessageCircleHeart, Sparkles, X } from 'lucide-react';
import { ChatListSidebar } from '../components/messaging/ChatListSidebar';
import { ChatHeader } from '../components/messaging/ChatHeader';
import { MessageBubble } from '../components/messaging/MessageBubble';
import { MessageComposer } from '../components/messaging/MessageComposer';
import { NewChatModal } from '../components/messaging/NewChatModal';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../services/supabaseClient';
import {
  createDirectChat,
  deleteChatMessage,
  editChatMessage,
  fetchConversationMessages,
  fetchUserConversations,
  markConversationMessagesRead,
  removeConversationForUser,
  sendChatMessage,
  toggleMessageReaction,
  updateConversationMembership,
} from '../services/messagingService';
import { formatDateSeparator } from '../utils/formatters';

export default function Messages({ onUnreadCountChange }) {
  const { user, profile, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [selectedId, setSelectedId] = useState(searchParams.get('chat') || null);
  const [listCollapsed, setListCollapsed] = useState(false);

  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [hasMoreMsgs, setHasMoreMsgs] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const [messageSearch, setMessageSearch] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [sending, setSending] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState('');
  const [typingUsers, setTypingUsers] = useState([]);

  const messagesEndRef = useRef(null);
  const typingChannelRef = useRef(null);
  const lastTypingSentRef = useRef(0);

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) || null,
    [conversations, selectedId]
  );

  const loadConversations = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoadingConvs(false);
      return;
    }
    try {
      const list = await fetchUserConversations(user.id);
      setConversations(list);
      const totalUnread = list.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
      onUnreadCountChange?.(totalUnread);

      // Auto-select first conversation on desktop if none selected
      if (!selectedId && list.length > 0 && window.innerWidth >= 768) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      showToast(err.message || 'Failed to load conversations.', 'error');
    } finally {
      setLoadingConvs(false);
    }
  }, [user, isSupabaseConfigured, selectedId, onUnreadCountChange, showToast]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Handle ?user=<targetUserId> query param from Profile "Message" button
  useEffect(() => {
    const targetUserId = searchParams.get('user');
    if (!targetUserId || !user || !isSupabaseConfigured) return;

    let active = true;
    createDirectChat(targetUserId)
      .then((convId) => {
        if (!active) return;
        setSelectedId(convId);
        setSearchParams({ chat: convId }, { replace: true });
        loadConversations();
      })
      .catch((err) => {
        showToast(err.message || 'Could not open chat.', 'error');
      });

    return () => {
      active = false;
    };
  }, [searchParams, user, isSupabaseConfigured, setSearchParams, loadConversations, showToast]);

  const loadMessages = useCallback(
    async (convId) => {
      if (!convId || !user || !isSupabaseConfigured) return;
      setLoadingMsgs(true);
      try {
        const { messages: list, hasMore } = await fetchConversationMessages(convId, { limit: 40 });
        setMessages(list);
        setHasMoreMsgs(hasMore);

        const incomingIds = list.filter((m) => m.sender_id !== user.id).map((m) => m.id);
        await markConversationMessagesRead(convId, user.id, incomingIds);
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
        );
      } catch (err) {
        showToast(err.message || 'Unable to load messages.', 'error');
      } finally {
        setLoadingMsgs(false);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      }
    },
    [user, isSupabaseConfigured, showToast]
  );

  useEffect(() => {
    if (selectedId) {
      setReplyTo(null);
      setEditingMsg(null);
      setMessageSearch('');
      loadMessages(selectedId);
    } else {
      setMessages([]);
    }
  }, [selectedId, loadMessages]);

  // Realtime subscriptions for active conversation & sidebar updates
  useEffect(() => {
    if (!user || !supabase) return;

    const channel = supabase
      .channel(`messages-sync-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        async (payload) => {
          loadConversations();
          if (selectedId && (payload.new?.conversation_id === selectedId || payload.old?.conversation_id === selectedId)) {
            const { messages: fresh } = await fetchConversationMessages(selectedId, { limit: 40 });
            setMessages(fresh);
            const incomingIds = fresh.filter((m) => m.sender_id !== user.id).map((m) => m.id);
            await markConversationMessagesRead(selectedId, user.id, incomingIds);
            setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'message_reactions' },
        async () => {
          if (selectedId) {
            const { messages: fresh } = await fetchConversationMessages(selectedId, { limit: 40 });
            setMessages(fresh);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'message_receipts' },
        async () => {
          if (selectedId) {
            const { messages: fresh } = await fetchConversationMessages(selectedId, { limit: 40 });
            setMessages(fresh);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        () => {
          loadConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, selectedId, loadConversations]);

  // Typing indicator broadcast channel per selected conversation
  useEffect(() => {
    if (!selectedId || !user || !supabase) {
      setTypingUsers([]);
      return;
    }

    const typingTimeouts = new Map();
    const channel = supabase
      .channel(`typing:${selectedId}`)
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (!payload || payload.userId === user.id) return;
        const name = payload.name || 'Someone';
        setTypingUsers((prev) => (prev.includes(name) ? prev : [...prev, name]));

        if (typingTimeouts.has(name)) clearTimeout(typingTimeouts.get(name));
        typingTimeouts.set(
          name,
          setTimeout(() => {
            setTypingUsers((prev) => prev.filter((n) => n !== name));
          }, 2600)
        );
      })
      .subscribe();

    typingChannelRef.current = channel;

    return () => {
      typingTimeouts.forEach((t) => clearTimeout(t));
      supabase.removeChannel(channel);
      typingChannelRef.current = null;
      setTypingUsers([]);
    };
  }, [selectedId, user]);

  const emitTyping = () => {
    if (!typingChannelRef.current || !user) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current < 1400) return;
    lastTypingSentRef.current = now;
    typingChannelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        userId: user.id,
        name: profile?.full_name || profile?.username || 'Someone',
      },
    });
  };

  const handleLoadOlder = async () => {
    if (!selectedId || !messages.length || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const oldest = messages[0].created_at;
      const { messages: older, hasMore } = await fetchConversationMessages(selectedId, {
        limit: 40,
        before: oldest,
      });
      setMessages((prev) => [...older, ...prev]);
      setHasMoreMsgs(hasMore);
    } catch (err) {
      showToast(err.message || 'Unable to load older messages.', 'error');
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSendMessage = async ({ content, file }) => {
    if (!selectedConversation || !user) return false;
    setSending(true);
    try {
      if (editingMsg) {
        const updated = await editChatMessage(editingMsg.id, user.id, content);
        setMessages((prev) =>
          prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m))
        );
        setEditingMsg(null);
        loadConversations();
        return true;
      }

      const recipientIds = (selectedConversation.members || []).map((m) => m.user_id);
      const sent = await sendChatMessage({
        conversationId: selectedConversation.id,
        senderId: user.id,
        content,
        file,
        replyToId: replyTo?.id || null,
        recipientIds,
      });

      setMessages((prev) => [...prev, sent]);
      setReplyTo(null);
      loadConversations();
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      return true;
    } catch (err) {
      showToast(err.message || 'Failed to send message.', 'error');
      return false;
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!user) return;
    try {
      const updated = await deleteChatMessage(messageId, user.id);
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, ...updated } : m))
      );
      loadConversations();
    } catch (err) {
      showToast(err.message || 'Unable to delete message.', 'error');
    }
  };

  const handleToggleReaction = async (messageId, emoji, alreadyReacted) => {
    if (!user) return;
    try {
      await toggleMessageReaction(messageId, user.id, emoji, alreadyReacted);
      const { messages: fresh } = await fetchConversationMessages(selectedId, { limit: 40 });
      setMessages(fresh);
    } catch (err) {
      showToast(err.message || 'Failed to react.', 'error');
    }
  };

  const handleTogglePin = async () => {
    if (!selectedConversation || !user) return;
    try {
      await updateConversationMembership(selectedConversation.id, user.id, {
        is_pinned: !selectedConversation.isPinned,
      });
      loadConversations();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleArchive = async () => {
    if (!selectedConversation || !user) return;
    try {
      await updateConversationMembership(selectedConversation.id, user.id, {
        is_archived: !selectedConversation.isArchived,
      });
      loadConversations();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteOrLeave = async () => {
    if (!selectedConversation || !user) return;
    try {
      await removeConversationForUser(
        selectedConversation.id,
        user.id,
        selectedConversation.created_by === user.id
      );
      setSelectedId(null);
      setSearchParams({}, { replace: true });
      loadConversations();
      showToast('Conversation removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Unable to remove conversation.', 'error');
    }
  };

  const filteredMessages = useMemo(() => {
    if (!messageSearch.trim()) return messages;
    const q = messageSearch.toLowerCase();
    return messages.filter((m) => (m.content || '').toLowerCase().includes(q));
  }, [messages, messageSearch]);

  return (
    <div className="h-full w-full p-2 sm:p-0">
      <div className="h-full w-full rounded-[28px] cs-glass-strong cs-neon-border overflow-hidden flex">
        {/* Left Conversation List (hidden on mobile when a chat is active) */}
        <div className={`${selectedId ? 'hidden md:flex' : 'flex w-full md:w-auto'} h-full`}>
          <ChatListSidebar
            conversations={conversations}
            loading={loadingConvs}
            selectedId={selectedId}
            onSelectConversation={(id) => {
              setSelectedId(id);
              setSearchParams({ chat: id }, { replace: true });
            }}
            onOpenNewChat={() => setShowNewChat(true)}
            currentUserId={user?.id}
            collapsed={listCollapsed}
            onToggleCollapse={() => setListCollapsed((prev) => !prev)}
          />
        </div>

        {/* Central Chat Window */}
        <section
          className={`flex-1 min-w-0 h-full flex flex-col bg-[#17102D]/85 ${
            !selectedId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {selectedConversation ? (
            <>
              <ChatHeader
                conversation={selectedConversation}
                typingUsers={typingUsers}
                searchQuery={messageSearch}
                onSearchChange={setMessageSearch}
                onBack={() => {
                  setSelectedId(null);
                  setSearchParams({}, { replace: true });
                }}
                onTogglePin={handleTogglePin}
                onToggleArchive={handleToggleArchive}
                onDeleteOrLeave={handleDeleteOrLeave}
              />

              {/* Message Thread */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
                {hasMoreMsgs && (
                  <div className="flex justify-center pb-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={loadingOlder}
                      onClick={handleLoadOlder}
                    >
                      Load older messages
                    </Button>
                  </div>
                )}

                {loadingMsgs ? (
                  <div className="h-full flex items-center justify-center text-[#A79DBB] gap-2 text-sm">
                    <Loader2 className="w-5 h-5 animate-spin text-[#8957FF]" />
                    Loading messages...
                  </div>
                ) : filteredMessages.length === 0 ? (
                  <EmptyState
                    icon={Sparkles}
                    title={messageSearch ? 'No matching messages' : 'Say hello!'}
                    description={
                      messageSearch
                        ? 'Try a different keyword to search inside this chat.'
                        : 'Send a message, photo, voice note, or reaction to kick off the conversation.'
                    }
                  />
                ) : (
                  filteredMessages.map((msg, idx) => {
                    const prevMsg = filteredMessages[idx - 1];
                    const showDateSeparator =
                      !prevMsg ||
                      new Date(prevMsg.created_at).toDateString() !==
                        new Date(msg.created_at).toDateString();

                    return (
                      <React.Fragment key={msg.id}>
                        {showDateSeparator && (
                          <div className="flex items-center justify-center my-3">
                            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#21183D] border border-white/10 text-[#A79DBB]">
                              {formatDateSeparator(msg.created_at)}
                            </span>
                          </div>
                        )}

                        <MessageBubble
                          message={msg}
                          isOwn={msg.sender_id === user?.id}
                          showSenderName={selectedConversation.type === 'group'}
                          currentUserId={user?.id}
                          onReply={(m) => {
                            setEditingMsg(null);
                            setReplyTo(m);
                          }}
                          onEdit={(m) => {
                            setReplyTo(null);
                            setEditingMsg(m);
                          }}
                          onDelete={handleDeleteMessage}
                          onToggleReaction={handleToggleReaction}
                          onPreviewImage={setLightboxUrl}
                        />
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <MessageComposer
                onSendMessage={handleSendMessage}
                onTyping={emitTyping}
                replyTo={replyTo}
                onCancelReply={() => setReplyTo(null)}
                editingMessage={editingMsg}
                onCancelEdit={() => setEditingMsg(null)}
                sending={sending}
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6">
              <EmptyState
                icon={MessageCircleHeart}
                title="Welcome to ChatSphere Messages"
                description="Select a conversation on the left or start a new 1-to-1 chat or group channel."
                action={
                  <Button onClick={() => setShowNewChat(true)}>
                    Start New Conversation
                  </Button>
                }
              />
            </div>
          )}
        </section>
      </div>

      <NewChatModal
        isOpen={showNewChat}
        onClose={() => setShowNewChat(false)}
        onCreated={(convId) => {
          setSelectedId(convId);
          setSearchParams({ chat: convId }, { replace: true });
          loadConversations();
        }}
      />

      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl('')}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <button
            onClick={() => setLightboxUrl('')}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full preview"
            className="max-w-full max-h-[90vh] rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
