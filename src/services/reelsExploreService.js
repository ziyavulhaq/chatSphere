import { requireSupabase, STORAGE_BUCKETS } from './supabaseClient';
import { uploadMediaFile } from './storageService';
import { extractHashtags } from '../utils/formatters';

export async function fetchReels({ currentUserId, page = 0, pageSize = 8, userIdFilter = null }) {
  const client = requireSupabase();
  const from = page * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('reels')
    .select(
      `
      *,
      author:profiles!reels_user_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      ),
      reel_likes ( user_id ),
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

  const reels = (data || []).map((r) => ({
    ...r,
    isLiked: (r.reel_likes || []).some((l) => l.user_id === currentUserId),
    isBookmarked: (r.bookmarks || []).some((b) => b.user_id === currentUserId),
  }));

  return {
    reels,
    hasMore: (data || []).length === pageSize,
  };
}

export async function createReel({ userId, videoFile, caption = '', audioTitle = 'Original Audio' }) {
  const client = requireSupabase();
  const uploaded = await uploadMediaFile({
    file: videoFile,
    bucket: STORAGE_BUCKETS.REELS_MEDIA,
    userId,
    kind: 'video',
  });

  const hashtags = extractHashtags(caption);
  const { data, error } = await client
    .from('reels')
    .insert({
      user_id: userId,
      video_url: uploaded.url,
      caption: caption.trim(),
      hashtags,
      audio_title: audioTitle.trim() || 'Original Audio',
    })
    .select(
      `
      *,
      author:profiles!reels_user_id_fkey (id, username, full_name, avatar_url)
    `
    )
    .single();

  if (error) throw error;
  return { ...data, isLiked: false, isBookmarked: false };
}

export async function toggleReelLike({ reelId, reelOwnerId, userId, currentlyLiked }) {
  const client = requireSupabase();
  if (currentlyLiked) {
    await client.from('reel_likes').delete().eq('reel_id', reelId).eq('user_id', userId);
  } else {
    await client.from('reel_likes').insert({ reel_id: reelId, user_id: userId });
    if (reelOwnerId && reelOwnerId !== userId) {
      await client.from('notifications').insert({
        user_id: reelOwnerId,
        actor_id: userId,
        type: 'like',
        title: 'Reel liked',
        body: 'liked your reel',
        entity_type: 'reel',
        entity_id: reelId,
      });
    }
  }
}

export async function incrementReelShare(reelId, currentCount = 0) {
  const client = requireSupabase();
  await client
    .from('reels')
    .update({ shares_count: currentCount + 1 })
    .eq('id', reelId);
}

// ============================================================================
// Explore & Discovery
// ============================================================================

export async function fetchExploreData({ query = '', tag = '', currentUserId }) {
  const client = requireSupabase();
  const cleanQuery = query.trim();
  const cleanTag = tag.trim().replace(/^#/, '').toLowerCase();

  let usersReq = client
    .from('profiles')
    .select('id, username, full_name, avatar_url, bio, is_online, is_private')
    .neq('id', currentUserId)
    .limit(18);

  if (cleanQuery) {
    const term = `%${cleanQuery}%`;
    usersReq = usersReq.or(`username.ilike.${term},full_name.ilike.${term}`);
  }

  let postsReq = client
    .from('posts')
    .select(
      `
      *,
      author:profiles!posts_user_id_fkey (id, username, full_name, avatar_url),
      post_likes ( user_id ),
      bookmarks ( user_id )
    `
    )
    .order('likes_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(24);

  if (cleanTag) {
    postsReq = postsReq.contains('hashtags', [cleanTag]);
  } else if (cleanQuery) {
    const cleanWord = cleanQuery.replace(/^#/, '').toLowerCase();
    postsReq = postsReq.or(`caption.ilike.%${cleanQuery}%,hashtags.cs.{${cleanWord}}`);
  }

  let reelsReq = client
    .from('reels')
    .select(
      `
      *,
      author:profiles!reels_user_id_fkey (id, username, full_name, avatar_url)
    `
    )
    .order('likes_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(12);

  if (cleanTag) {
    reelsReq = reelsReq.contains('hashtags', [cleanTag]);
  } else if (cleanQuery) {
    reelsReq = reelsReq.ilike('caption', `%${cleanQuery}%`);
  }

  const [{ data: users }, { data: posts }, { data: reels }] = await Promise.all([
    usersReq,
    postsReq,
    reelsReq,
  ]);

  // Compute trending hashtags from retrieved posts & reels
  const tagCounts = new Map();
  for (const item of [...(posts || []), ...(reels || [])]) {
    for (const h of item.hashtags || []) {
      tagCounts.set(h, (tagCounts.get(h) || 0) + 1);
    }
  }
  const trendingTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([name, count]) => ({ name, count }));

  return {
    users: users || [],
    posts: (posts || []).map((p) => ({
      ...p,
      isLiked: (p.post_likes || []).some((l) => l.user_id === currentUserId),
      isBookmarked: (p.bookmarks || []).some((b) => b.user_id === currentUserId),
    })),
    reels: reels || [],
    trendingTags,
  };
}

// ============================================================================
// Notifications
// ============================================================================

export async function fetchNotifications(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('notifications')
    .select(
      `
      *,
      actor:profiles!notifications_actor_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(60);

  if (error) throw error;
  return data || [];
}

export async function markNotificationAsRead(notificationId, userId) {
  const client = requireSupabase();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function markAllNotificationsAsRead(userId) {
  const client = requireSupabase();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

// ============================================================================
// Safety, Blocks & Reports
// ============================================================================

export async function fetchBlockedUsers(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('blocks')
    .select(
      `
      id,
      blocked_id,
      created_at,
      blocked:profiles!blocks_blocked_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      )
    `
    )
    .eq('blocker_id', userId);
  if (error) throw error;
  return data || [];
}

export async function blockUser(blockerId, blockedId) {
  const client = requireSupabase();
  const { error } = await client
    .from('blocks')
    .insert({ blocker_id: blockerId, blocked_id: blockedId });
  if (error) throw error;
}

export async function unblockUser(blockerId, blockedId) {
  const client = requireSupabase();
  const { error } = await client
    .from('blocks')
    .delete()
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId);
  if (error) throw error;
}

export async function submitReport({ reporterId, targetType, targetId, reason, details = '' }) {
  const client = requireSupabase();
  const { error } = await client.from('reports').insert({
    reporter_id: reporterId,
    target_type: targetType,
    target_id: targetId,
    reason,
    details,
  });
  if (error) throw error;
}
