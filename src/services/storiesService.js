import { requireSupabase, STORAGE_BUCKETS } from './supabaseClient';
import { uploadMediaFile } from './storageService';
import { createDirectChat, sendChatMessage } from './messagingService';

export async function fetchActiveStories(currentUserId) {
  const client = requireSupabase();
  const nowIso = new Date().toISOString();

  const { data: stories, error } = await client
    .from('stories')
    .select(
      `
      *,
      author:profiles!stories_user_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      ),
      views:story_views (
        id,
        viewer_id,
        reaction,
        viewed_at,
        viewer:profiles!story_views_viewer_id_fkey (
          id,
          username,
          full_name,
          avatar_url
        )
      )
    `
    )
    .gt('expires_at', nowIso)
    .order('created_at', { ascending: true });

  if (error) throw error;

  // Group stories by author
  const grouped = new Map();
  for (const story of stories || []) {
    const uid = story.user_id;
    const isViewedByMe = (story.views || []).some((v) => v.viewer_id === currentUserId);
    if (!grouped.has(uid)) {
      grouped.set(uid, {
        userId: uid,
        author: story.author,
        isOwn: uid === currentUserId,
        stories: [],
        hasUnviewed: false,
      });
    }
    const bucket = grouped.get(uid);
    bucket.stories.push({ ...story, isViewedByMe });
    if (!isViewedByMe && uid !== currentUserId) {
      bucket.hasUnviewed = true;
    }
  }

  // Put current user's stories first, then unviewed, then viewed
  return Array.from(grouped.values()).sort((a, b) => {
    if (a.isOwn !== b.isOwn) return a.isOwn ? -1 : 1;
    if (a.hasUnviewed !== b.hasUnviewed) return a.hasUnviewed ? -1 : 1;
    return 0;
  });
}

export async function createStory({ userId, file, caption = '', emojiOverlay = '' }) {
  const client = requireSupabase();
  const isVideo = file.type.startsWith('video/');
  const uploaded = await uploadMediaFile({
    file,
    bucket: STORAGE_BUCKETS.STORIES_MEDIA,
    userId,
    kind: isVideo ? 'video' : 'image',
  });

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await client
    .from('stories')
    .insert({
      user_id: userId,
      media_url: uploaded.url,
      media_type: isVideo ? 'video' : 'image',
      caption: caption.trim(),
      emoji_overlay: emojiOverlay,
      expires_at: expiresAt,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteStory(storyId, userId) {
  const client = requireSupabase();
  const { error } = await client
    .from('stories')
    .delete()
    .eq('id', storyId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function recordStoryView(storyId, viewerId) {
  const client = requireSupabase();
  await client.from('story_views').upsert(
    {
      story_id: storyId,
      viewer_id: viewerId,
      viewed_at: new Date().toISOString(),
    },
    { onConflict: 'story_id,viewer_id', ignoreDuplicates: true }
  );
}

export async function reactToStory({ storyId, ownerId, viewerId, emoji }) {
  const client = requireSupabase();
  const { error } = await client.from('story_views').upsert(
    {
      story_id: storyId,
      viewer_id: viewerId,
      reaction: emoji,
      viewed_at: new Date().toISOString(),
    },
    { onConflict: 'story_id,viewer_id' }
  );
  if (error) throw error;

  if (ownerId !== viewerId) {
    await client.from('notifications').insert({
      user_id: ownerId,
      actor_id: viewerId,
      type: 'story_reaction',
      title: 'Story reaction',
      body: `reacted ${emoji} to your story`,
      entity_type: 'story',
      entity_id: storyId,
    });
  }
}

export async function replyToStory({ storyId, ownerId, senderId, message }) {
  const client = requireSupabase();
  if (ownerId === senderId) throw new Error('Cannot reply to your own story.');

  const convId = await createDirectChat(ownerId);
  await sendChatMessage({
    conversationId: convId,
    senderId,
    content: `Replied to your story: "${message.trim()}"`,
    recipientIds: [ownerId],
  });

  await client.from('notifications').insert({
    user_id: ownerId,
    actor_id: senderId,
    type: 'story_reply',
    title: 'Story reply',
    body: message.trim().slice(0, 100),
    entity_type: 'story',
    entity_id: storyId,
  });

  return convId;
}
