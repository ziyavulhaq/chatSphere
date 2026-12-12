import { requireSupabase, STORAGE_BUCKETS } from './supabaseClient';
import { uploadMediaFile } from './storageService';
import { extractHashtags } from '../utils/formatters';

export async function fetchFeedPosts({ currentUserId, page = 0, pageSize = 10, userIdFilter = null }) {
  const client = requireSupabase();
  const from = page * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('posts')
    .select(
      `
      *,
      author:profiles!posts_user_id_fkey (
        id,
        username,
        full_name,
        avatar_url,
        is_private
      ),
      post_likes ( user_id ),
      bookmarks ( user_id )
    `
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (userIdFilter) {
    query = query.eq('user_id', userIdFilter);
  }

  const { data, error } = await query;
  if (error) throw error;

  const posts = (data || []).map((post) => ({
    ...post,
    isLiked: (post.post_likes || []).some((l) => l.user_id === currentUserId),
    isBookmarked: (post.bookmarks || []).some((b) => b.user_id === currentUserId),
  }));

  return {
    posts,
    hasMore: (data || []).length === pageSize,
  };
}

export async function createPost({ userId, caption = '', files = [], location = '' }) {
  const client = requireSupabase();
  const uploadedUrls = [];

  for (const file of files) {
    const uploaded = await uploadMediaFile({
      file,
      bucket: STORAGE_BUCKETS.POSTS_MEDIA,
      userId,
      kind: 'image',
    });
    uploadedUrls.push(uploaded.url);
  }

  const hashtags = extractHashtags(caption);
  const { data, error } = await client
    .from('posts')
    .insert({
      user_id: userId,
      caption: caption.trim(),
      media_urls: uploadedUrls,
      hashtags,
      location: location.trim(),
    })
    .select(
      `
      *,
      author:profiles!posts_user_id_fkey (id, username, full_name, avatar_url)
    `
    )
    .single();

  if (error) throw error;
  return { ...data, isLiked: false, isBookmarked: false };
}

export async function updatePost(postId, userId, { caption, location = '' }) {
  const client = requireSupabase();
  const hashtags = extractHashtags(caption);
  const { data, error } = await client
    .from('posts')
    .update({
      caption: caption.trim(),
      hashtags,
      location: location.trim(),
    })
    .eq('id', postId)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deletePost(postId, userId) {
  const client = requireSupabase();
  const { error } = await client
    .from('posts')
    .delete()
    .eq('id', postId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function togglePostLike({ postId, postOwnerId, userId, currentlyLiked }) {
  const client = requireSupabase();
  if (currentlyLiked) {
    const { error } = await client
      .from('post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await client
      .from('post_likes')
      .insert({ post_id: postId, user_id: userId });
    if (error) throw error;

    if (postOwnerId && postOwnerId !== userId) {
      await client.from('notifications').insert({
        user_id: postOwnerId,
        actor_id: userId,
        type: 'like',
        title: 'Post liked',
        body: 'liked your post',
        entity_type: 'post',
        entity_id: postId,
      });
    }
  }
}

export async function toggleBookmark({ targetType, targetId, userId, currentlySaved }) {
  const client = requireSupabase();
  const matchCol = targetType === 'reel' ? 'reel_id' : 'post_id';

  if (currentlySaved) {
    const { error } = await client
      .from('bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq(matchCol, targetId);
    if (error) throw error;
  } else {
    const { error } = await client
      .from('bookmarks')
      .insert({ user_id: userId, [matchCol]: targetId });
    if (error) throw error;
  }
}

export async function incrementPostShare(postId, currentCount = 0) {
  const client = requireSupabase();
  await client
    .from('posts')
    .update({ shares_count: currentCount + 1 })
    .eq('id', postId);
}

export async function fetchComments({ postId = null, reelId = null, currentUserId }) {
  const client = requireSupabase();
  let query = client
    .from('comments')
    .select(
      `
      *,
      author:profiles!comments_user_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      ),
      comment_likes ( user_id )
    `
    )
    .order('created_at', { ascending: true });

  if (postId) query = query.eq('post_id', postId);
  if (reelId) query = query.eq('reel_id', reelId);

  const { data, error } = await query;
  if (error) throw error;

  return (data || []).map((c) => ({
    ...c,
    isLiked: (c.comment_likes || []).some((l) => l.user_id === currentUserId),
  }));
}

export async function addComment({
  postId = null,
  reelId = null,
  ownerId,
  userId,
  content,
  parentId = null,
}) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('comments')
    .insert({
      post_id: postId,
      reel_id: reelId,
      user_id: userId,
      parent_id: parentId,
      content: content.trim(),
    })
    .select(
      `
      *,
      author:profiles!comments_user_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      )
    `
    )
    .single();
  if (error) throw error;

  if (ownerId && ownerId !== userId) {
    await client.from('notifications').insert({
      user_id: ownerId,
      actor_id: userId,
      type: 'comment',
      title: 'New comment',
      body: content.trim().slice(0, 90),
      entity_type: postId ? 'post' : 'reel',
      entity_id: postId || reelId,
    });
  }

  return { ...data, isLiked: false };
}

export async function toggleCommentLike(commentId, userId, currentlyLiked) {
  const client = requireSupabase();
  if (currentlyLiked) {
    await client
      .from('comment_likes')
      .delete()
      .eq('comment_id', commentId)
      .eq('user_id', userId);
  } else {
    await client.from('comment_likes').insert({ comment_id: commentId, user_id: userId });
  }
}

// ============================================================================
// Profiles & Follow System
// ============================================================================

export async function fetchUserProfileFull(usernameOrId, viewerId) {
  const client = requireSupabase();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    usernameOrId
  );

  let query = client.from('profiles').select('*');
  query = isUuid ? query.eq('id', usernameOrId) : query.ilike('username', usernameOrId);

  const { data: profile, error } = await query.maybeSingle();
  if (error) throw error;
  if (!profile) return null;

  const [
    { count: followersCount },
    { count: followingCount },
    { count: postsCount },
    { data: followRow },
    { data: requestRow },
  ] = await Promise.all([
    client.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', profile.id),
    client.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', profile.id),
    client.from('posts').select('*', { count: 'exact', head: true }).eq('user_id', profile.id),
    client
      .from('follows')
      .select('id')
      .eq('follower_id', viewerId)
      .eq('following_id', profile.id)
      .maybeSingle(),
    client
      .from('follow_requests')
      .select('id, status')
      .eq('requester_id', viewerId)
      .eq('target_id', profile.id)
      .eq('status', 'pending')
      .maybeSingle(),
  ]);

  return {
    ...profile,
    followersCount: followersCount || 0,
    followingCount: followingCount || 0,
    postsCount: postsCount || 0,
    isFollowing: Boolean(followRow),
    hasPendingRequest: Boolean(requestRow),
  };
}

export async function followOrRequestUser({ targetUser, currentUserId }) {
  const client = requireSupabase();

  if (targetUser.isFollowing) {
    const { error } = await client
      .from('follows')
      .delete()
      .eq('follower_id', currentUserId)
      .eq('following_id', targetUser.id);
    if (error) throw error;
    return 'unfollowed';
  }

  if (targetUser.hasPendingRequest) {
    const { error } = await client
      .from('follow_requests')
      .delete()
      .eq('requester_id', currentUserId)
      .eq('target_id', targetUser.id);
    if (error) throw error;
    return 'cancelled';
  }

  if (targetUser.is_private) {
    const { error } = await client.from('follow_requests').upsert(
      {
        requester_id: currentUserId,
        target_id: targetUser.id,
        status: 'pending',
      },
      { onConflict: 'requester_id,target_id' }
    );
    if (error) throw error;

    await client.from('notifications').insert({
      user_id: targetUser.id,
      actor_id: currentUserId,
      type: 'follow_request',
      title: 'Follow request',
      body: 'requested to follow you',
      entity_type: 'profile',
      entity_id: currentUserId,
    });
    return 'requested';
  }

  const { error } = await client.from('follows').insert({
    follower_id: currentUserId,
    following_id: targetUser.id,
  });
  if (error) throw error;

  await client.from('notifications').insert({
    user_id: targetUser.id,
    actor_id: currentUserId,
    type: 'follow',
    title: 'New follower',
    body: 'started following you',
    entity_type: 'profile',
    entity_id: currentUserId,
  });

  return 'followed';
}

export async function fetchFollowList(userId, mode = 'followers') {
  const client = requireSupabase();
  if (mode === 'followers') {
    const { data, error } = await client
      .from('follows')
      .select('follower:profiles!follows_follower_id_fkey (id, username, full_name, avatar_url, bio)')
      .eq('following_id', userId);
    if (error) throw error;
    return (data || []).map((r) => r.follower).filter(Boolean);
  }

  const { data, error } = await client
    .from('follows')
    .select('following:profiles!follows_following_id_fkey (id, username, full_name, avatar_url, bio)')
    .eq('follower_id', userId);
  if (error) throw error;
  return (data || []).map((r) => r.following).filter(Boolean);
}

export async function fetchPendingFollowRequests(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('follow_requests')
    .select(
      `
      id,
      created_at,
      requester:profiles!follow_requests_requester_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      )
    `
    )
    .eq('target_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function respondToFollowRequest(requestId, accept) {
  const client = requireSupabase();
  const { error } = await client.rpc('respond_to_follow_request', {
    request_id: requestId,
    accept,
  });
  if (error) throw error;
}

export async function fetchSuggestedAccounts(currentUserId, limit = 6) {
  const client = requireSupabase();
  const { data: followingRows } = await client
    .from('follows')
    .select('following_id')
    .eq('follower_id', currentUserId);

  const excludeIds = new Set([currentUserId, ...(followingRows || []).map((r) => r.following_id)]);

  const { data, error } = await client
    .from('profiles')
    .select('id, username, full_name, avatar_url, bio, is_online, is_private')
    .limit(limit + 12);

  if (error) throw error;
  return (data || []).filter((p) => !excludeIds.has(p.id)).slice(0, limit);
}

export async function fetchSavedPosts(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('bookmarks')
    .select(
      `
      id,
      post:posts (
        *,
        author:profiles!posts_user_id_fkey (id, username, full_name, avatar_url),
        post_likes ( user_id )
      )
    `
    )
    .eq('user_id', userId)
    .not('post_id', 'is', null)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || [])
    .map((b) => b.post)
    .filter(Boolean)
    .map((post) => ({
      ...post,
      isLiked: (post.post_likes || []).some((l) => l.user_id === userId),
      isBookmarked: true,
    }));
}
