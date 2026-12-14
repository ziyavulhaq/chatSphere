import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  Heart,
  MessageCircle,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { Button } from '../components/common/Button';
import { Avatar } from '../components/common/Avatar';
import { EmptyState } from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../services/supabaseClient';
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/reelsExploreService';
import {
  fetchPendingFollowRequests,
  respondToFollowRequest,
} from '../services/socialService';
import { formatRelativeTime } from '../utils/formatters';

const ICON_BY_TYPE = {
  message: { Icon: MessageCircle, tone: 'text-[#2563EB] bg-[#EFF6FF]' },
  like: { Icon: Heart, tone: 'text-rose-600 bg-rose-50' },
  comment: { Icon: MessageCircle, tone: 'text-sky-600 bg-sky-50' },
  follow: { Icon: UserPlus, tone: 'text-emerald-600 bg-emerald-50' },
  follow_request: { Icon: UserPlus, tone: 'text-amber-600 bg-amber-50' },
  story_reaction: { Icon: Sparkles, tone: 'text-[#2563EB] bg-[#EFF6FF]' },
  story_reply: { Icon: MessageCircle, tone: 'text-[#2563EB] bg-[#EFF6FF]' },
  group_invite: { Icon: Users, tone: 'text-indigo-600 bg-indigo-50' },
};

export default function Notifications({ onUnreadCountChange }) {
  const { user, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [followRequests, setFollowRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    try {
      const [notifList, reqList] = await Promise.all([
        fetchNotifications(user.id),
        fetchPendingFollowRequests(user.id),
      ]);
      setItems(notifList);
      setFollowRequests(reqList);
      onUnreadCountChange?.(notifList.filter((n) => !n.is_read).length);
    } catch (err) {
      showToast(err.message || 'Unable to load notifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, isSupabaseConfigured, onUnreadCountChange, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Realtime notifications listener
  useEffect(() => {
    if (!user || !supabase) return;
    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          loadAll();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, loadAll]);

  const handleMarkRead = async (id) => {
    await markNotificationAsRead(id, user.id);
    setItems((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, is_read: true } : n));
      onUnreadCountChange?.(next.filter((n) => !n.is_read).length);
      return next;
    });
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsAsRead(user.id);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    onUnreadCountChange?.(0);
    showToast('All notifications marked as read.', 'success');
  };

  const handleFollowRequestAction = async (requestId, accept) => {
    try {
      await respondToFollowRequest(requestId, accept);
      setFollowRequests((prev) => prev.filter((r) => r.id !== requestId));
      showToast(accept ? 'Follow request accepted.' : 'Follow request declined.', 'info');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    }
  };

  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F172A] flex items-center gap-2.5">
            Notifications
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs bg-[#2563EB] text-white">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Real-time alerts for messages, likes, comments, follows, stories, and group invites
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Pending Follow Requests */}
      {followRequests.length > 0 && (
        <GlassCard className="p-5 space-y-3">
          <h2 className="font-display font-semibold text-sm text-[#0F172A]">
            Follow Requests ({followRequests.length})
          </h2>
          <div className="space-y-2.5">
            {followRequests.map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0]"
              >
                <Link
                  to={`/profile/${req.requester?.username}`}
                  className="flex items-center gap-3 min-w-0"
                >
                  <Avatar
                    src={req.requester?.avatar_url}
                    name={req.requester?.full_name || req.requester?.username}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">
                      {req.requester?.full_name || req.requester?.username}
                    </p>
                    <p className="text-xs text-[#64748B] truncate">@{req.requester?.username}</p>
                  </div>
                </Link>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => handleFollowRequestAction(req.id, true)}
                  >
                    <Check className="w-3.5 h-3.5" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleFollowRequestAction(req.id, false)}
                  >
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Notification List */}
      <GlassCard className="p-3 sm:p-4">
        {loading ? (
          <div className="space-y-3 p-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 rounded-2xl bg-[#F1F5F9] animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="When someone messages you, likes your post, follows you, or reacts to your story, it will show up here in real time."
          />
        ) : (
          <div className="space-y-1.5">
            {items.map((item) => {
              const meta = ICON_BY_TYPE[item.type] || ICON_BY_TYPE.message;
              const TypeIcon = meta.Icon;
              const targetHref =
                item.entity_type === 'conversation' && item.entity_id
                  ? `/messages?chat=${item.entity_id}`
                  : item.actor?.username
                  ? `/profile/${item.actor.username}`
                  : '/feed';

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!item.is_read) handleMarkRead(item.id);
                  }}
                  className={`flex items-center justify-between gap-3 p-3 rounded-2xl transition-colors cursor-pointer ${
                    item.is_read
                      ? 'hover:bg-[#F1F5F9] border border-transparent'
                      : 'bg-[#EFF6FF] border border-[#BFDBFE]'
                  }`}
                >
                  <Link to={targetHref} className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="relative shrink-0">
                      <Avatar
                        src={item.actor?.avatar_url}
                        name={item.actor?.full_name || item.actor?.username || 'ChatSphere'}
                        size="md"
                      />
                      <span
                        className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-[#FFFFFF] border border-[#E2E8F0] ${meta.tone}`}
                      >
                        <TypeIcon className="w-3 h-3" />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[#0F172A] leading-snug">
                        <span className="font-semibold">
                          {item.actor?.full_name || item.actor?.username || 'Someone'}
                        </span>{' '}
                        <span className="text-[#475569]">{item.body || item.title}</span>
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {formatRelativeTime(item.created_at)}
                      </p>
                    </div>
                  </Link>

                  {!item.is_read && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
