-- ============================================================================
-- ChatSphere Database Schema - Migration 001: Core Tables, Constraints & Indexes
-- ============================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  full_name text not null default '',
  bio text not null default '',
  avatar_url text default '',
  website text default '',
  is_private boolean not null default false,
  is_online boolean not null default false,
  last_seen timestamptz not null default timezone('utc', now()),
  show_online_status boolean not null default true,
  show_read_receipts boolean not null default true,
  notification_preferences jsonb not null default '{
    "messages": true,
    "likes": true,
    "comments": true,
    "follows": true,
    "stories": true,
    "groups": true
  }'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint username_format check (username ~ '^[a-zA-Z0-9_]{3,24}$')
);

create index if not exists idx_profiles_username on public.profiles (lower(username));
create index if not exists idx_profiles_full_name on public.profiles (lower(full_name));

-- 2. CONVERSATIONS
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('direct', 'group')),
  name text default '',
  description text default '',
  avatar_url text default '',
  created_by uuid references public.profiles(id) on delete set null,
  last_message_at timestamptz default timezone('utc', now()),
  last_message_preview text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_conversations_last_msg on public.conversations (last_message_at desc);

-- 3. CONVERSATION MEMBERS
create table if not exists public.conversation_members (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  is_pinned boolean not null default false,
  is_archived boolean not null default false,
  muted_until timestamptz,
  last_read_at timestamptz default timezone('utc', now()),
  joined_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (conversation_id, user_id)
);

create index if not exists idx_conv_members_user on public.conversation_members (user_id, is_archived, is_pinned);
create index if not exists idx_conv_members_conv on public.conversation_members (conversation_id);

-- 4. MESSAGES
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  reply_to_id uuid references public.messages(id) on delete set null,
  content text not null default '',
  message_type text not null default 'text' check (
    message_type in ('text', 'image', 'video', 'document', 'audio', 'system')
  ),
  attachment_url text default '',
  attachment_name text default '',
  attachment_size bigint default 0,
  attachment_mime text default '',
  is_edited boolean not null default false,
  is_deleted boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_messages_conv_created on public.messages (conversation_id, created_at desc);
create index if not exists idx_messages_sender on public.messages (sender_id);

-- Supporting table: MESSAGE REACTIONS
create table if not exists public.message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (message_id, user_id, emoji)
);

create index if not exists idx_msg_reactions_msg on public.message_reactions (message_id);

-- 5. MESSAGE RECEIPTS
create table if not exists public.message_receipts (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'sent' check (status in ('sent', 'delivered', 'read')),
  delivered_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (message_id, user_id)
);

create index if not exists idx_msg_receipts_msg on public.message_receipts (message_id);
create index if not exists idx_msg_receipts_user on public.message_receipts (user_id, status);

-- 6. POSTS
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  caption text not null default '',
  media_urls jsonb not null default '[]'::jsonb,
  hashtags text[] not null default '{}',
  location text default '',
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  shares_count integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_posts_user_created on public.posts (user_id, created_at desc);
create index if not exists idx_posts_created on public.posts (created_at desc);
create index if not exists idx_posts_hashtags on public.posts using gin (hashtags);

-- 7. POST LIKES
create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (post_id, user_id)
);

create index if not exists idx_post_likes_post on public.post_likes (post_id);

-- 12. REELS (created before comments/bookmarks so foreign keys resolve cleanly)
create table if not exists public.reels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_url text not null,
  thumbnail_url text default '',
  caption text not null default '',
  hashtags text[] not null default '{}',
  audio_title text default 'Original Audio',
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  shares_count integer not null default 0,
  views_count integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reels_created on public.reels (created_at desc);
create index if not exists idx_reels_user on public.reels (user_id, created_at desc);
create index if not exists idx_reels_hashtags on public.reels using gin (hashtags);

create table if not exists public.reel_likes (
  id uuid primary key default gen_random_uuid(),
  reel_id uuid not null references public.reels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (reel_id, user_id)
);

-- 8. COMMENTS (supports post comments, reel comments, and nested replies)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade,
  reel_id uuid references public.reels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  content text not null,
  likes_count integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint comment_target_check check (
    (post_id is not null and reel_id is null) or
    (post_id is null and reel_id is not null)
  )
);

create index if not exists idx_comments_post on public.comments (post_id, created_at asc);
create index if not exists idx_comments_reel on public.comments (reel_id, created_at asc);
create index if not exists idx_comments_parent on public.comments (parent_id);

-- 9. COMMENT LIKES
create table if not exists public.comment_likes (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (comment_id, user_id)
);

-- 10. STORIES
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_url text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  caption text default '',
  emoji_overlay text default '',
  expires_at timestamptz not null default (timezone('utc', now()) + interval '24 hours'),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_stories_user_expires on public.stories (user_id, expires_at desc);
create index if not exists idx_stories_expires on public.stories (expires_at);

-- 11. STORY VIEWS
create table if not exists public.story_views (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  reaction text default '',
  viewed_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  unique (story_id, viewer_id)
);

create index if not exists idx_story_views_story on public.story_views (story_id);

-- 13. FOLLOWS
create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (follower_id, following_id),
  constraint no_self_follow check (follower_id <> following_id)
);

create index if not exists idx_follows_follower on public.follows (follower_id);
create index if not exists idx_follows_following on public.follows (following_id);

-- 14. FOLLOW REQUESTS
create table if not exists public.follow_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (requester_id, target_id),
  constraint no_self_follow_request check (requester_id <> target_id)
);

create index if not exists idx_follow_requests_target on public.follow_requests (target_id, status);

-- 15. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null check (
    type in (
      'message',
      'like',
      'comment',
      'follow',
      'follow_request',
      'story_reaction',
      'story_reply',
      'group_invite'
    )
  ),
  title text not null default '',
  body text not null default '',
  entity_type text default '',
  entity_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user_read on public.notifications (user_id, is_read, created_at desc);

-- 16. BOOKMARKS
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  reel_id uuid references public.reels(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  constraint bookmark_target_check check (
    (post_id is not null and reel_id is null) or
    (post_id is null and reel_id is not null)
  ),
  unique (user_id, post_id),
  unique (user_id, reel_id)
);

create index if not exists idx_bookmarks_user on public.bookmarks (user_id, created_at desc);

-- 17. BLOCKS
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (blocker_id, blocked_id),
  constraint no_self_block check (blocker_id <> blocked_id)
);

create index if not exists idx_blocks_blocker on public.blocks (blocker_id);
create index if not exists idx_blocks_blocked on public.blocks (blocked_id);

-- 18. REPORTS
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('user', 'post', 'comment', 'reel', 'message', 'story')),
  target_id uuid not null,
  reason text not null,
  details text default '',
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reports_reporter on public.reports (reporter_id);

-- Apply updated_at triggers
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'conversations',
    'conversation_members',
    'messages',
    'message_receipts',
    'posts',
    'reels',
    'comments',
    'stories',
    'follow_requests',
    'notifications',
    'reports'
  ]
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.handle_updated_at();',
      tbl,
      tbl
    );
  end loop;
end;
$$;

-- Automatically create a profile row when a user signs up in auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1), 'user'),
    '[^a-zA-Z0-9_]',
    '',
    'g'
  );
  if length(base_username) < 3 then
    base_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  base_username := left(base_username, 18);

  final_username := base_username;
  if exists (select 1 from public.profiles where lower(username) = lower(final_username)) then
    final_username := base_username || '_' || substr(replace(new.id::text, '-', ''), 1, 4);
  end if;

  insert into public.profiles (id, username, full_name, bio, avatar_url)
  values (
    new.id,
    final_username,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'bio', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep conversation preview synced on new messages
create or replace function public.handle_new_message_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  preview text;
begin
  preview := case
    when new.is_deleted then 'Message deleted'
    when new.message_type = 'image' then '📷 Photo'
    when new.message_type = 'video' then '🎥 Video'
    when new.message_type = 'audio' then '🎤 Voice message'
    when new.message_type = 'document' then '📎 ' || coalesce(nullif(new.attachment_name, ''), 'Document')
    else left(new.content, 100)
  end;

  update public.conversations
  set
    last_message_at = new.created_at,
    last_message_preview = preview
  where id = new.conversation_id;

  return new;
end;
$$;

drop trigger if exists trg_sync_conversation_on_message on public.messages;
create trigger trg_sync_conversation_on_message
  after insert or update of content, is_deleted on public.messages
  for each row execute function public.handle_new_message_sync();

-- Counter maintenance triggers for posts, reels, comments
create or replace function public.update_post_like_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set likes_count = likes_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_post_likes_count on public.post_likes;
create trigger trg_post_likes_count
  after insert or delete on public.post_likes
  for each row execute function public.update_post_like_count();

create or replace function public.update_reel_like_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.reels set likes_count = likes_count + 1 where id = new.reel_id;
  elsif tg_op = 'DELETE' then
    update public.reels set likes_count = greatest(likes_count - 1, 0) where id = old.reel_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_reel_likes_count on public.reel_likes;
create trigger trg_reel_likes_count
  after insert or delete on public.reel_likes
  for each row execute function public.update_reel_like_count();

create or replace function public.update_comment_counts()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.post_id is not null then
      update public.posts set comments_count = comments_count + 1 where id = new.post_id;
    elsif new.reel_id is not null then
      update public.reels set comments_count = comments_count + 1 where id = new.reel_id;
    end if;
  elsif tg_op = 'DELETE' then
    if old.post_id is not null then
      update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
    elsif old.reel_id is not null then
      update public.reels set comments_count = greatest(comments_count - 1, 0) where id = old.reel_id;
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_comments_count on public.comments;
create trigger trg_comments_count
  after insert or delete on public.comments
  for each row execute function public.update_comment_counts();

create or replace function public.update_comment_like_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.comments set likes_count = likes_count + 1 where id = new.comment_id;
  elsif tg_op = 'DELETE' then
    update public.comments set likes_count = greatest(likes_count - 1, 0) where id = old.comment_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_comment_likes_count on public.comment_likes;
create trigger trg_comment_likes_count
  after insert or delete on public.comment_likes
  for each row execute function public.update_comment_like_count();
