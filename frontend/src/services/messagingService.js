import { requireSupabase, STORAGE_BUCKETS } from './supabaseClient';
import { uploadMediaFile } from './storageService';
import { detectAttachmentType } from '../utils/validators';

async function hydrateReplyMessages(client, rows = []) {
  if (!rows.length) return rows;

  const byId = new Map();
  for (const row of rows) {
    byId.set(row.id, row);
  }

  const missingIds = [
    ...new Set(
      rows
        .map((r) => r.reply_to_id)
        .filter((rid) => Boolean(rid) && !byId.has(rid))
    ),
  ];

  if (missingIds.length > 0) {
    const { data: parentMsgs } = await client
      .from('messages')
      .select(
        `
        id,
        sender_id,
        content,
        message_type,
        is_deleted,
        sender:profiles!messages_sender_id_fkey (
          id,
          username,
          full_name
        )
      `
      )
      .in('id', missingIds);

    for (const parent of parentMsgs || []) {
      byId.set(parent.id, parent);
    }
  }

  return rows.map((row) => {
    if (!row.reply_to_id) return { ...row, reply_to: null };
    const parent = byId.get(row.reply_to_id);
    return {
      ...row,
      reply_to: parent
        ? {
            id: parent.id,
            sender_id: parent.sender_id,
            content: parent.content,
            message_type: parent.message_type,
            is_deleted: parent.is_deleted,
            sender: parent.sender || null,
          }
        : null,
    };
  });
}

export async function fetchUserConversations(userId) {
  const client = requireSupabase();

  const { data: memberships, error: memErr } = await client
    .from('conversation_members')
    .select(
      `
      conversation_id,
      role,
      is_pinned,
      is_archived,
      last_read_at,
      conversation:conversations (
        id,
        type,
        name,
        description,
        avatar_url,
        created_by,
        last_message_at,
        last_message_preview,
        created_at
      )
    `
    )
    .eq('user_id', userId);

  if (memErr) throw memErr;
  if (!memberships?.length) return [];

  const convIds = memberships.map((m) => m.conversation_id);

  // Fetch all members for these conversations + exact unread counts per conversation
  const [{ data: allMembers, error: allMemErr }, unreadResults, latestMsgResults] =
    await Promise.all([
      client
        .from('conversation_members')
        .select(
          `
          conversation_id,
          user_id,
          role,
          last_read_at,
          profile:profiles (
            id,
            username,
            full_name,
            avatar_url,
            is_online,
            last_seen,
            show_online_status,
            show_read_receipts
          )
        `
        )
        .in('conversation_id', convIds),
      Promise.all(
        memberships.map(async (m) => {
          let q = client
            .from('messages')
            .select('id', { count: 'exact', head: true })
            .eq('conversation_id', m.conversation_id)
            .neq('sender_id', userId)
            .eq('is_deleted', false);
          if (m.last_read_at) {
            q = q.gt('created_at', m.last_read_at);
          }
          const { count } = await q;
          return [m.conversation_id, count || 0];
        })
      ),
      Promise.all(
        convIds.map(async (cid) => {
          const { data } = await client
            .from('messages')
            .select('sender_id')
            .eq('conversation_id', cid)
            .order('created_at', { ascending: false })
            .limit(1);
          return [cid, data?.[0]?.sender_id || null];
        })
      ),
    ]);

  if (allMemErr) throw allMemErr;

  const unreadByConv = new Map(unreadResults);
  const lastSenderByConv = new Map(latestMsgResults);
  const membersByConv = new Map();
  for (const row of allMembers || []) {
    if (!membersByConv.has(row.conversation_id)) {
      membersByConv.set(row.conversation_id, []);
    }
    membersByConv.get(row.conversation_id).push(row);
  }

  const enriched = memberships
    .filter((m) => m.conversation)
    .map((m) => {
      const conv = m.conversation;
      const members = membersByConv.get(conv.id) || [];
      const otherMembers = members.filter((mem) => mem.user_id !== userId);
      const peer = conv.type === 'direct' ? otherMembers[0]?.profile || null : null;

      return {
        ...conv,
        myRole: m.role,
        isPinned: m.is_pinned,
        isArchived: m.is_archived,
        lastReadAt: m.last_read_at,
        members,
        peer,
        unreadCount: unreadByConv.get(conv.id) || 0,
        lastMessageSenderId: lastSenderByConv.get(conv.id) || null,
        displayTitle:
          conv.type === 'direct'
            ? peer?.full_name || peer?.username || 'Direct Message'
            : conv.name || 'Group Chat',
        displayAvatar: conv.type === 'direct' ? peer?.avatar_url : conv.avatar_url,
      };
    });

  enriched.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.last_message_at || b.created_at) - new Date(a.last_message_at || a.created_at);
  });

  return enriched;
}

export async function fetchConversationUnreadSnapshot(conversationId, userId) {
  const client = requireSupabase();
  const { data: membership, error: memErr } = await client
    .from('conversation_members')
    .select('last_read_at, conversation:conversations(id, type, name)')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .maybeSingle();

  if (memErr) throw memErr;
  if (!membership) return null;

  let q = client
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('conversation_id', conversationId)
    .neq('sender_id', userId)
    .eq('is_deleted', false);

  if (membership.last_read_at) {
    q = q.gt('created_at', membership.last_read_at);
  }

  const { count } = await q;
  return {
    conversationId,
    type: membership.conversation?.type || 'direct',
    groupName: membership.conversation?.name || '',
    lastReadAt: membership.last_read_at,
    unreadCount: count || 0,
  };
}

export async function createDirectChat(otherUserId) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('create_direct_conversation', {
    other_user_id: otherUserId,
  });
  if (error) throw error;
  return data;
}

export async function createGroupChat({ name, description = '', memberIds = [] }) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('create_group_conversation', {
    group_name: name,
    member_ids: memberIds,
    group_description: description,
  });
  if (error) throw error;
  return data;
}

export async function fetchConversationMessages(conversationId, { limit = 40, before = null } = {}) {
  const client = requireSupabase();
  let query = client
    .from('messages')
    .select(
      `
      *,
      sender:profiles!messages_sender_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      ),
      reactions:message_reactions (
        id,
        user_id,
        emoji
      ),
      receipts:message_receipts (
        id,
        user_id,
        status,
        delivered_at,
        read_at
      )
    `
    )
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (before) {
    query = query.lt('created_at', before);
  }

  const { data, error } = await query;
  if (error) throw error;

  const chronological = (data || []).reverse();
  const hydrated = await hydrateReplyMessages(client, chronological);
  return {
    messages: hydrated,
    hasMore: (data || []).length === limit,
  };
}

export async function sendChatMessage({
  conversationId,
  senderId,
  content = '',
  file = null,
  replyToId = null,
  recipientIds = [],
}) {
  const client = requireSupabase();

  let messageType = 'text';
  let attachmentUrl = '';
  let attachmentName = '';
  let attachmentSize = 0;
  let attachmentMime = '';

  if (file) {
    messageType = detectAttachmentType(file);
    const kind =
      messageType === 'image'
        ? 'image'
        : messageType === 'video'
        ? 'video'
        : messageType === 'audio'
        ? 'audio'
        : 'document';
    const uploaded = await uploadMediaFile({
      file,
      bucket: STORAGE_BUCKETS.CHAT_MEDIA,
      userId: senderId,
      kind,
    });
    attachmentUrl = uploaded.url;
    attachmentName = uploaded.name;
    attachmentSize = uploaded.size;
    attachmentMime = uploaded.mime;
  }

  const { data: msg, error } = await client
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      reply_to_id: replyToId,
      content: content.trim(),
      message_type: messageType,
      attachment_url: attachmentUrl,
      attachment_name: attachmentName,
      attachment_size: attachmentSize,
      attachment_mime: attachmentMime,
    })
    .select(
      `
      *,
      sender:profiles!messages_sender_id_fkey (
        id,
        username,
        full_name,
        avatar_url
      ),
      reactions:message_reactions (id, user_id, emoji),
      receipts:message_receipts (id, user_id, status, delivered_at, read_at)
    `
    )
    .single();

  if (error) throw error;

  const [hydrated] = await hydrateReplyMessages(client, [msg]);

  // Record sent receipt for sender and notify recipients
  await client.from('message_receipts').upsert(
    {
      message_id: msg.id,
      user_id: senderId,
      status: 'sent',
    },
    { onConflict: 'message_id,user_id' }
  );

  if (recipientIds.length > 0) {
    const preview =
      messageType === 'text'
        ? content.trim().slice(0, 80)
        : `Sent a ${messageType} message`;
    const rows = recipientIds
      .filter((rid) => rid !== senderId)
      .map((rid) => ({
        user_id: rid,
        actor_id: senderId,
        type: 'message',
        title: 'New message',
        body: preview,
        entity_type: 'conversation',
        entity_id: conversationId,
      }));
    if (rows.length > 0) {
      await client.from('notifications').insert(rows);
    }
  }

  return hydrated;
}

export async function editChatMessage(messageId, senderId, nextContent) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('messages')
    .update({
      content: nextContent.trim(),
      is_edited: true,
    })
    .eq('id', messageId)
    .eq('sender_id', senderId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteChatMessage(messageId, senderId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('messages')
    .update({
      is_deleted: true,
      content: '',
      attachment_url: '',
      attachment_name: '',
    })
    .eq('id', messageId)
    .eq('sender_id', senderId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleMessageReaction(messageId, userId, emoji, alreadyReacted) {
  const client = requireSupabase();
  if (alreadyReacted) {
    const { error } = await client
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('user_id', userId)
      .eq('emoji', emoji);
    if (error) throw error;
  } else {
    const { error } = await client
      .from('message_reactions')
      .insert({ message_id: messageId, user_id: userId, emoji });
    if (error) throw error;
  }
}

export async function fetchUnreadMessagesForCatchUp(conversationId, lastReadAt) {
  const client = requireSupabase();
  let query = client
    .from('messages')
    .select(
      `
      id,
      sender_id,
      reply_to_id,
      content,
      message_type,
      attachment_url,
      attachment_name,
      is_deleted,
      created_at,
      sender:profiles!messages_sender_id_fkey (
        id,
        username,
        full_name
      )
    `
    )
    .eq('conversation_id', conversationId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: true })
    .limit(500);

  if (lastReadAt) {
    query = query.gt('created_at', lastReadAt);
  }

  const { data, error } = await query;
  if (error) throw error;
  return hydrateReplyMessages(client, data || []);
}

export async function markConversationMessagesRead(conversationId, userId, incomingMessageIds = []) {
  const client = requireSupabase();
  const now = new Date().toISOString();

  await client
    .from('conversation_members')
    .update({ last_read_at: now })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);

  if (incomingMessageIds.length > 0) {
    const receiptRows = incomingMessageIds.map((mid) => ({
      message_id: mid,
      user_id: userId,
      status: 'read',
      delivered_at: now,
      read_at: now,
    }));
    await client.from('message_receipts').upsert(receiptRows, {
      onConflict: 'message_id,user_id',
    });
  }
}

export async function updateConversationMembership(conversationId, userId, updates) {
  const client = requireSupabase();
  const { error } = await client
    .from('conversation_members')
    .update(updates)
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function removeConversationForUser(conversationId, userId, isCreator = false) {
  const client = requireSupabase();
  if (isCreator) {
    const { error } = await client
      .from('conversations')
      .delete()
      .eq('id', conversationId)
      .eq('created_by', userId);
    if (error) throw error;
  } else {
    const { error } = await client
      .from('conversation_members')
      .delete()
      .eq('conversation_id', conversationId)
      .eq('user_id', userId);
    if (error) throw error;
  }
}

export async function searchProfilesForChat(query, currentUserId) {
  const client = requireSupabase();
  let req = client
    .from('profiles')
    .select('id, username, full_name, avatar_url, bio, is_online, last_seen')
    .neq('id', currentUserId)
    .limit(20);

  if (query.trim()) {
    const term = `%${query.trim()}%`;
    req = req.or(`username.ilike.${term},full_name.ilike.${term}`);
  }

  const { data, error } = await req;
  if (error) throw error;
  return data || [];
}
