import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Film,
  MessageCircle,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { Button } from '../components/common/Button';
import { Avatar } from '../components/common/Avatar';
import { StoriesCarousel } from '../components/stories/StoriesCarousel';
import { AddStoryModal } from '../components/stories/AddStoryModal';
import { StoryViewerModal } from '../components/stories/StoryViewerModal';
import { PostCard } from '../components/feed/PostCard';
import { CreatePostModal } from '../components/feed/CreatePostModal';
import { CommentsModal } from '../components/feed/CommentsModal';
import { FeedSkeleton } from '../components/common/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchActiveStories } from '../services/storiesService';
import { fetchUserConversations } from '../services/messagingService';
import {
  deletePost,
  fetchFeedPosts,
  fetchSuggestedAccounts,
  followOrRequestUser,
  incrementPostShare,
  toggleBookmark,
  togglePostLike,
  updatePost,
} from '../services/socialService';
import { formatChatTimestamp } from '../utils/formatters';

export default function Dashboard() {
  const { user, profile, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();

  const [stories, setStories] = useState([]);
  const [recentChats, setRecentChats] = useState([]);
  const [posts, setPosts] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAddStory, setShowAddStory] = useState(false);
  const [viewingStoryGroup, setViewingStoryGroup] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [commentPost, setCommentPost] = useState(null);

  const loadHome = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [storyList, convList, feedRes, suggestedList] = await Promise.all([
        fetchActiveStories(user.id),
        fetchUserConversations(user.id),
        fetchFeedPosts({ currentUserId: user.id, page: 0, pageSize: 6 }),
        fetchSuggestedAccounts(user.id, 5),
      ]);
      setStories(storyList);
      setRecentChats(convList.slice(0, 4));
      setPosts(feedRes.posts);
      setSuggested(suggestedList);
    } catch (err) {
      showToast(err.message || 'Failed to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, isSupabaseConfigured, showToast]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const handleToggleLike = async (post) => {
    const nextLiked = !post.isLiked;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              isLiked: nextLiked,
              likes_count: Math.max((p.likes_count || 0) + (nextLiked ? 1 : -1), 0),
            }
          : p
      )
    );
    try {
      await togglePostLike({
        postId: post.id,
        postOwnerId: post.user_id,
        userId: user.id,
        currentlyLiked: post.isLiked,
      });
    } catch {
      loadHome();
    }
  };

  const handleToggleBookmark = async (post) => {
    const nextSaved = !post.isBookmarked;
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, isBookmarked: nextSaved } : p))
    );
    await toggleBookmark({
      targetType: 'post',
      targetId: post.id,
      userId: user.id,
      currentlySaved: post.isBookmarked,
    });
  };

  const handleFollowSuggested = async (target) => {
    try {
      const status = await followOrRequestUser({ targetUser: target, currentUserId: user.id });
      setSuggested((prev) => prev.filter((u) => u.id !== target.id));
      showToast(
        status === 'requested' ? `Follow request sent to @${target.username}` : `Following @${target.username}`,
        'success'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Welcome Banner */}
      <GlassCard className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB]">
            <Sparkles className="w-3.5 h-3.5" />
            Welcome back, {profile?.full_name || profile?.username || 'Creator'}
          </span>
          <h1 className="text-2xl font-display font-bold text-[#0F172A] mt-1">
            Your ChatSphere Hub
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            Jump into active conversations, share 24-hour stories, or explore trending posts &amp; reels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" onClick={() => setShowAddStory(true)}>
            <Plus className="w-4 h-4" />
            Add Story
          </Button>
          <Button onClick={() => setShowCreatePost(true)}>
            <Plus className="w-4 h-4" />
            New Post
          </Button>
        </div>
      </GlassCard>

      {/* Stories Carousel */}
      <StoriesCarousel
        storyGroups={stories}
        onAddStory={() => setShowAddStory(true)}
        onSelectGroup={setViewingStoryGroup}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Feed Highlights */}
        <div className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base text-[#0F172A] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#2563EB]" />
              Recent Feed Activity
            </h2>
            <Link to="/feed" className="text-xs font-medium text-[#2563EB] hover:underline">
              Open full feed →
            </Link>
          </div>

          {loading ? (
            <FeedSkeleton />
          ) : posts.length === 0 ? (
            <GlassCard className="p-8 text-center space-y-3">
              <p className="text-sm font-medium text-[#0F172A]">No posts in your feed yet</p>
              <p className="text-xs text-[#64748B]">
                Share your first photo or follow creators from the Explore page.
              </p>
              <div className="flex justify-center gap-2">
                <Button onClick={() => setShowCreatePost(true)}>Create First Post</Button>
                <Link to="/explore">
                  <Button variant="secondary">
                    <Compass className="w-4 h-4" />
                    Explore
                  </Button>
                </Link>
              </div>
            </GlassCard>
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={user?.id}
                onToggleLike={handleToggleLike}
                onToggleBookmark={handleToggleBookmark}
                onOpenComments={setCommentPost}
                onShare={async (p) => {
                  await incrementPostShare(p.id, p.shares_count);
                  await navigator.clipboard?.writeText(`${window.location.origin}/feed`);
                  showToast('Post link copied to clipboard!', 'success');
                }}
                onEditSave={async (id, updates) => {
                  const updated = await updatePost(id, user.id, updates);
                  setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updated } : p)));
                }}
                onDelete={async (id) => {
                  await deletePost(id, user.id);
                  setPosts((prev) => prev.filter((p) => p.id !== id));
                }}
              />
            ))
          )}
        </div>

        {/* Right Utility Rail: Recent Chats + Quick Shortcuts + Suggested */}
        <div className="space-y-5">
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-[#0F172A] flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#2563EB]" />
                Recent Chats
              </h3>
              <Link to="/messages" className="text-xs font-medium text-[#2563EB] hover:underline">
                Open Inbox
              </Link>
            </div>

            {recentChats.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No conversations yet. Start chatting in Messages!
              </p>
            ) : (
              <div className="space-y-2">
                {recentChats.map((chat) => (
                  <Link
                    key={chat.id}
                    to={`/messages?chat=${chat.id}`}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] hover:bg-[#F1F5F9] transition-colors"
                  >
                    <Avatar
                      src={chat.displayAvatar}
                      name={chat.displayTitle}
                      size="sm"
                      isOnline={chat.peer?.is_online}
                      showStatus={chat.type === 'direct'}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-center gap-2">
                        <p className="text-xs font-semibold text-[#0F172A] truncate">
                          {chat.displayTitle}
                        </p>
                        <span className="text-[10px] text-[#64748B]">
                          {formatChatTimestamp(chat.last_message_at)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {chat.last_message_preview || 'Open conversation'}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-[#0F172A]">Suggested Creators</h3>
              <Link to="/explore" className="text-xs font-medium text-[#2563EB] hover:underline">
                See all
              </Link>
            </div>

            {suggested.length === 0 ? (
              <p className="text-xs text-[#64748B]">No new suggestions right now.</p>
            ) : (
              <div className="space-y-3">
                {suggested.map((person) => (
                  <div key={person.id} className="flex items-center justify-between gap-2">
                    <Link
                      to={`/profile/${person.username}`}
                      className="flex items-center gap-2.5 min-w-0"
                    >
                      <Avatar
                        src={person.avatar_url}
                        name={person.full_name || person.username}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0F172A] truncate">
                          {person.full_name || person.username}
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">@{person.username}</p>
                      </div>
                    </Link>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleFollowSuggested(person)}
                    >
                      {person.is_private ? 'Request' : 'Follow'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <Link
            to="/reels"
            className="block rounded-3xl p-5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white space-y-1.5 transition-colors"
          >
            <div className="flex items-center gap-2 font-display font-semibold text-sm">
              <Film className="w-4 h-4" />
              Watch ChatSphere Reels
            </div>
            <p className="text-xs text-white/85">
              Swipe through vertical creator clips with autoplay and live engagement.
            </p>
          </Link>
        </div>
      </div>

      <AddStoryModal
        isOpen={showAddStory}
        onClose={() => setShowAddStory(false)}
        onCreated={loadHome}
      />

      {viewingStoryGroup && (
        <StoryViewerModal
          group={viewingStoryGroup}
          onClose={() => setViewingStoryGroup(null)}
          onRefresh={loadHome}
        />
      )}

      <CreatePostModal
        isOpen={showCreatePost}
        onClose={() => setShowCreatePost(false)}
        onCreated={(post) => setPosts((prev) => [post, ...prev])}
      />

      <CommentsModal
        isOpen={Boolean(commentPost)}
        post={commentPost}
        onClose={() => setCommentPost(null)}
        onCommentAdded={(id) =>
          setPosts((prev) =>
            prev.map((p) =>
              p.id === id ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p
            )
          )
        }
      />
    </div>
  );
}
