import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { StoriesCarousel } from '../components/stories/StoriesCarousel';
import { AddStoryModal } from '../components/stories/AddStoryModal';
import { StoryViewerModal } from '../components/stories/StoryViewerModal';
import { PostCard } from '../components/feed/PostCard';
import { CreatePostModal } from '../components/feed/CreatePostModal';
import { CommentsModal } from '../components/feed/CommentsModal';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { FeedSkeleton } from '../components/common/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchActiveStories } from '../services/storiesService';
import {
  deletePost,
  fetchFeedPosts,
  incrementPostShare,
  toggleBookmark,
  togglePostLike,
  updatePost,
} from '../services/socialService';

export default function SocialFeed() {
  const { user, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();

  const [stories, setStories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [showAddStory, setShowAddStory] = useState(false);
  const [viewingStoryGroup, setViewingStoryGroup] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [commentPost, setCommentPost] = useState(null);

  const loadInitial = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [storyList, feedRes] = await Promise.all([
        fetchActiveStories(user.id),
        fetchFeedPosts({ currentUserId: user.id, page: 0, pageSize: 10 }),
      ]);
      setStories(storyList);
      setPosts(feedRes.posts);
      setHasMore(feedRes.hasMore);
      setPage(0);
    } catch (err) {
      showToast(err.message || 'Failed to load feed.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, isSupabaseConfigured, showToast]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const loadMore = async () => {
    if (!user || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await fetchFeedPosts({ currentUserId: user.id, page: nextPage, pageSize: 10 });
      setPosts((prev) => [...prev, ...res.posts]);
      setHasMore(res.hasMore);
      setPage(nextPage);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F172A]">Social Feed</h1>
          <p className="text-xs text-[#64748B]">Stories, moments, and creative updates</p>
        </div>
        <Button onClick={() => setShowCreatePost(true)}>
          <Plus className="w-4 h-4" />
          Create Post
        </Button>
      </div>

      <StoriesCarousel
        storyGroups={stories}
        onAddStory={() => setShowAddStory(true)}
        onSelectGroup={setViewingStoryGroup}
      />

      {loading ? (
        <FeedSkeleton />
      ) : posts.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0]">
          <EmptyState
            icon={Sparkles}
            title="Your feed is waiting"
            description="Create a post with multiple photos and hashtags or follow creators to populate your stream."
            action={<Button onClick={() => setShowCreatePost(true)}>Publish First Post</Button>}
          />
        </div>
      ) : (
        <>
          <div className="space-y-5">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={user?.id}
                onToggleLike={async (p) => {
                  const nextLiked = !p.isLiked;
                  setPosts((prev) =>
                    prev.map((item) =>
                      item.id === p.id
                        ? {
                            ...item,
                            isLiked: nextLiked,
                            likes_count: Math.max((item.likes_count || 0) + (nextLiked ? 1 : -1), 0),
                          }
                        : item
                    )
                  );
                  await togglePostLike({
                    postId: p.id,
                    postOwnerId: p.user_id,
                    userId: user.id,
                    currentlyLiked: p.isLiked,
                  });
                }}
                onToggleBookmark={async (p) => {
                  const nextSaved = !p.isBookmarked;
                  setPosts((prev) =>
                    prev.map((item) => (item.id === p.id ? { ...item, isBookmarked: nextSaved } : item))
                  );
                  await toggleBookmark({
                    targetType: 'post',
                    targetId: p.id,
                    userId: user.id,
                    currentlySaved: p.isBookmarked,
                  });
                }}
                onOpenComments={setCommentPost}
                onShare={async (p) => {
                  await incrementPostShare(p.id, p.shares_count);
                  setPosts((prev) =>
                    prev.map((item) =>
                      item.id === p.id ? { ...item, shares_count: (item.shares_count || 0) + 1 } : item
                    )
                  );
                  await navigator.clipboard?.writeText(`${window.location.origin}/feed`);
                  showToast('Link copied!', 'success');
                }}
                onEditSave={async (id, updates) => {
                  const updated = await updatePost(id, user.id, updates);
                  setPosts((prev) => prev.map((item) => (item.id === id ? { ...item, ...updated } : item)));
                  showToast('Post updated.', 'success');
                }}
                onDelete={async (id) => {
                  await deletePost(id, user.id);
                  setPosts((prev) => prev.filter((item) => item.id !== id));
                  showToast('Post deleted.', 'info');
                }}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button variant="secondary" loading={loadingMore} onClick={loadMore}>
                Load more posts
              </Button>
            </div>
          )}
        </>
      )}

      <AddStoryModal
        isOpen={showAddStory}
        onClose={() => setShowAddStory(false)}
        onCreated={loadInitial}
      />

      {viewingStoryGroup && (
        <StoryViewerModal
          group={viewingStoryGroup}
          onClose={() => setViewingStoryGroup(null)}
          onRefresh={loadInitial}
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
