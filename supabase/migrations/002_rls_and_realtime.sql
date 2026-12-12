-- ============================================================================
-- ChatSphere Database Schema - Migration 002: RLS Policies, RPCs & Realtime
-- ============================================================================

-- Helper functions (SECURITY DEFINER to avoid recursive RLS lookups)
create or replace function public.is_conversation_member(conv_id uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_members
    where conversation_id = conv_id and user_id = uid
  );
$$;

create or replace function public.is_conversation_admin(conv_id uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_members
    where conversation_id = conv_id
      and user_id = uid
      and role in ('owner', 'admin')
  );
$$;

create or replace function public.is_blocked_between(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.blocks
    where (blocker_id = user_a and blocked_id = user_b)
       or (blocker_id = user_b and blocked_id = user_a)
  );
$$;

create or replace function public.can_view_user_content(owner_id uuid, viewer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    case
      when owner_id = viewer_id then true
      when public.is_blocked_between(owner_id, viewer_id) then false
      when exists (select 1 from public.profiles where id = owner_id and is_private = false) then true
      when exists (select 1 from public.follows where follower_id = viewer_id and following_id = owner_id) then true
      else false
    end;
$$;

-- Atomic RPC: create or return existing 1-to-1 conversation
create or replace function public.create_direct_conversation(other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_uid uuid := auth.uid();
  existing_conv_id uuid;
  new_conv_id uuid;
begin
  if current_uid is null then
    raise exception 'Authentication required';
  end if;
  if other_user_id is null or other_user_id = current_uid then
    raise exception 'Invalid target user';
  end if;
  if public.is_blocked_between(current_uid, other_user_id) then
    raise exception 'Cannot message blocked user';
  end if;

  select c.id into existing_conv_id
  from public.conversations c
  join public.conversation_members cm1 on cm1.conversation_id = c.id and cm1.user_id = current_uid
  join public.conversation_members cm2 on cm2.conversation_id = c.id and cm2.user_id = other_user_id
  where c.type = 'direct'
  limit 1;

  if existing_conv_id is not null then
    return existing_conv_id;
  end if;

  insert into public.conversations (type, created_by)
  values ('direct', current_uid)
  returning id into new_conv_id;

  insert into public.conversation_members (conversation_id, user_id, role)
  values
    (new_conv_id, current_uid, 'owner'),
    (new_conv_id, other_user_id, 'member');

  return new_conv_id;
end;
$$;

-- Atomic RPC: create a group conversation and notify invited members
create or replace function public.create_group_conversation(
  group_name text,
  member_ids uuid[],
  group_description text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_uid uuid := auth.uid();
  new_conv_id uuid;
  mid uuid;
begin
  if current_uid is null then
    raise exception 'Authentication required';
  end if;
  if length(trim(coalesce(group_name, ''))) = 0 then
    raise exception 'Group name is required';
  end if;

  insert into public.conversations (type, name, description, created_by, last_message_preview)
  values ('group', trim(group_name), coalesce(group_description, ''), current_uid, 'Group created')
  returning id into new_conv_id;

  insert into public.conversation_members (conversation_id, user_id, role)
  values (new_conv_id, current_uid, 'owner');

  if member_ids is not null then
    foreach mid in array member_ids loop
      if mid <> current_uid and not public.is_blocked_between(current_uid, mid) then
        insert into public.conversation_members (conversation_id, user_id, role)
        values (new_conv_id, mid, 'member')
        on conflict (conversation_id, user_id) do nothing;

        insert into public.notifications (user_id, actor_id, type, title, body, entity_type, entity_id)
        values (
          mid,
          current_uid,
          'group_invite',
          'Added to group',
          'You were added to "' || trim(group_name) || '"',
          'conversation',
          new_conv_id
        );
      end if;
    end loop;
  end if;

  return new_conv_id;
end;
$$;

-- Atomic RPC: accept or reject an incoming follow request
create or replace function public.respond_to_follow_request(request_id uuid, accept boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  req record;
begin
  select * into req
  from public.follow_requests
  where id = request_id and target_id = auth.uid() and status = 'pending';

  if not found then
    raise exception 'Pending follow request not found';
  end if;

  if accept then
    update public.follow_requests set status = 'accepted' where id = request_id;
    insert into public.follows (follower_id, following_id)
    values (req.requester_id, req.target_id)
    on conflict do nothing;

    insert into public.notifications (user_id, actor_id, type, title, body, entity_type, entity_id)
    values (
      req.requester_id,
      req.target_id,
      'follow',
      'Follow request accepted',
      'accepted your follow request',
      'profile',
      req.target_id
    );
  else
    update public.follow_requests set status = 'rejected' where id = request_id;
  end if;
end;
$$;

-- Enable RLS across all tables
alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.message_receipts enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.stories enable row level security;
alter table public.story_views enable row level security;
alter table public.reels enable row level security;
alter table public.reel_likes enable row level security;
alter table public.follows enable row level security;
alter table public.follow_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.bookmarks enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

-- PROFILES
create policy "Profiles readable if not blocked"
  on public.profiles for select
  using (auth.uid() is not null and not public.is_blocked_between(id, auth.uid()));

create policy "Users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- CONVERSATIONS
create policy "Members view conversations"
  on public.conversations for select
  using (public.is_conversation_member(id, auth.uid()));

create policy "Authenticated users create conversations"
  on public.conversations for insert
  with check (auth.uid() = created_by);

create policy "Group admins update conversations"
  on public.conversations for update
  using (public.is_conversation_admin(id, auth.uid()));

create policy "Creators delete conversations"
  on public.conversations for delete
  using (created_by = auth.uid());

-- CONVERSATION MEMBERS
create policy "Members view membership in their conversations"
  on public.conversation_members for select
  using (public.is_conversation_member(conversation_id, auth.uid()));

create policy "Owners or admins add members"
  on public.conversation_members for insert
  with check (
    user_id = auth.uid()
    or public.is_conversation_admin(conversation_id, auth.uid())
  );

create policy "Members update own pin/archive/read state"
  on public.conversation_members for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Members leave or owner removes member"
  on public.conversation_members for delete
  using (
    user_id = auth.uid()
    or public.is_conversation_admin(conversation_id, auth.uid())
  );

-- MESSAGES
create policy "Conversation members read messages"
  on public.messages for select
  using (public.is_conversation_member(conversation_id, auth.uid()));

create policy "Conversation members send messages"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and public.is_conversation_member(conversation_id, auth.uid())
  );

create policy "Senders edit or soft-delete own messages"
  on public.messages for update
  using (sender_id = auth.uid())
  with check (sender_id = auth.uid());

create policy "Senders delete own messages"
  on public.messages for delete
  using (sender_id = auth.uid());

-- MESSAGE REACTIONS
create policy "Members view reactions"
  on public.message_reactions for select
  using (
    exists (
      select 1 from public.messages m
      where m.id = message_id and public.is_conversation_member(m.conversation_id, auth.uid())
    )
  );

create policy "Members react to messages"
  on public.message_reactions for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.messages m
      where m.id = message_id and public.is_conversation_member(m.conversation_id, auth.uid())
    )
  );

create policy "Users remove own reactions"
  on public.message_reactions for delete
  using (user_id = auth.uid());

-- MESSAGE RECEIPTS
create policy "Members read receipts"
  on public.message_receipts for select
  using (
    exists (
      select 1 from public.messages m
      where m.id = message_id and public.is_conversation_member(m.conversation_id, auth.uid())
    )
  );

create policy "Members upsert own receipt"
  on public.message_receipts for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.messages m
      where m.id = message_id and public.is_conversation_member(m.conversation_id, auth.uid())
    )
  );

create policy "Members update own receipt"
  on public.message_receipts for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- POSTS
create policy "View allowed posts"
  on public.posts for select
  using (public.can_view_user_content(user_id, auth.uid()));

create policy "Users create own posts"
  on public.posts for insert
  with check (user_id = auth.uid());

create policy "Users update own posts"
  on public.posts for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users delete own posts"
  on public.posts for delete
  using (user_id = auth.uid());

-- POST LIKES
create policy "View post likes"
  on public.post_likes for select
  using (auth.uid() is not null);

create policy "Users like posts"
  on public.post_likes for insert
  with check (user_id = auth.uid());

create policy "Users unlike own likes"
  on public.post_likes for delete
  using (user_id = auth.uid());

-- REELS
create policy "View allowed reels"
  on public.reels for select
  using (public.can_view_user_content(user_id, auth.uid()));

create policy "Users create own reels"
  on public.reels for insert
  with check (user_id = auth.uid());

create policy "Users update own reels"
  on public.reels for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users delete own reels"
  on public.reels for delete
  using (user_id = auth.uid());

-- REEL LIKES
create policy "View reel likes"
  on public.reel_likes for select
  using (auth.uid() is not null);

create policy "Users like reels"
  on public.reel_likes for insert
  with check (user_id = auth.uid());

create policy "Users unlike reels"
  on public.reel_likes for delete
  using (user_id = auth.uid());

-- COMMENTS
create policy "View comments"
  on public.comments for select
  using (auth.uid() is not null);

create policy "Users create comments"
  on public.comments for insert
  with check (user_id = auth.uid());

create policy "Users update own comments"
  on public.comments for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users delete own comments"
  on public.comments for delete
  using (user_id = auth.uid());

-- COMMENT LIKES
create policy "View comment likes"
  on public.comment_likes for select
  using (auth.uid() is not null);

create policy "Users like comments"
  on public.comment_likes for insert
  with check (user_id = auth.uid());

create policy "Users unlike comments"
  on public.comment_likes for delete
  using (user_id = auth.uid());

-- STORIES (only active, non-expired stories visible to authorized viewers)
create policy "View active stories from allowed users"
  on public.stories for select
  using (
    expires_at > timezone('utc', now())
    and (
      user_id = auth.uid()
      or (
        not public.is_blocked_between(user_id, auth.uid())
        and (
          exists (select 1 from public.follows where follower_id = auth.uid() and following_id = user_id)
          or exists (select 1 from public.profiles where id = user_id and is_private = false)
        )
      )
    )
  );

create policy "Users create own stories"
  on public.stories for insert
  with check (user_id = auth.uid());

create policy "Users delete own stories"
  on public.stories for delete
  using (user_id = auth.uid());

-- STORY VIEWS
create policy "Story owners and viewers see views"
  on public.story_views for select
  using (
    viewer_id = auth.uid()
    or exists (select 1 from public.stories s where s.id = story_id and s.user_id = auth.uid())
  );

create policy "Users record story views"
  on public.story_views for insert
  with check (viewer_id = auth.uid());

create policy "Users update own story reaction"
  on public.story_views for update
  using (viewer_id = auth.uid())
  with check (viewer_id = auth.uid());

-- FOLLOWS
create policy "Authenticated users read follows"
  on public.follows for select
  using (auth.uid() is not null);

create policy "Users follow public accounts or accepted requests"
  on public.follows for insert
  with check (
    follower_id = auth.uid()
    and not public.is_blocked_between(follower_id, following_id)
    and (
      exists (select 1 from public.profiles where id = following_id and is_private = false)
      or exists (
        select 1 from public.follow_requests
        where requester_id = auth.uid() and target_id = following_id and status = 'accepted'
      )
    )
  );

create policy "Users unfollow or target removes follower"
  on public.follows for delete
  using (follower_id = auth.uid() or following_id = auth.uid());

-- FOLLOW REQUESTS
create policy "Users see sent or received follow requests"
  on public.follow_requests for select
  using (requester_id = auth.uid() or target_id = auth.uid());

create policy "Users send follow requests"
  on public.follow_requests for insert
  with check (requester_id = auth.uid() and not public.is_blocked_between(requester_id, target_id));

create policy "Target accepts or rejects follow requests"
  on public.follow_requests for update
  using (target_id = auth.uid())
  with check (target_id = auth.uid());

create policy "Requester cancels or target deletes follow requests"
  on public.follow_requests for delete
  using (requester_id = auth.uid() or target_id = auth.uid());

-- NOTIFICATIONS
create policy "Users view own notifications"
  on public.notifications for select
  using (user_id = auth.uid());

create policy "Authenticated actors create notifications"
  on public.notifications for insert
  with check (actor_id = auth.uid());

create policy "Users mark own notifications read"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users delete own notifications"
  on public.notifications for delete
  using (user_id = auth.uid());

-- BOOKMARKS
create policy "Users view own bookmarks"
  on public.bookmarks for select
  using (user_id = auth.uid());

create policy "Users create own bookmarks"
  on public.bookmarks for insert
  with check (user_id = auth.uid());

create policy "Users delete own bookmarks"
  on public.bookmarks for delete
  using (user_id = auth.uid());

-- BLOCKS
create policy "Users view own blocks"
  on public.blocks for select
  using (blocker_id = auth.uid());

create policy "Users block others"
  on public.blocks for insert
  with check (blocker_id = auth.uid());

create policy "Users unblock others"
  on public.blocks for delete
  using (blocker_id = auth.uid());

-- REPORTS
create policy "Users view own reports"
  on public.reports for select
  using (reporter_id = auth.uid());

create policy "Users submit reports"
  on public.reports for insert
  with check (reporter_id = auth.uid());

-- Enable Realtime on live tables
do $$
declare
  rt_tbl text;
begin
  foreach rt_tbl in array array[
    'messages',
    'message_receipts',
    'message_reactions',
    'conversations',
    'conversation_members',
    'notifications',
    'profiles'
  ]
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I;', rt_tbl);
    exception
      when duplicate_object then null;
    end;
  end loop;
end;
$$;
