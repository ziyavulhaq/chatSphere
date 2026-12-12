-- ============================================================================
-- ChatSphere Storage Buckets & Object RLS - Migration 003
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('posts-media', 'posts-media', true, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('stories-media', 'stories-media', true, 41943040, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime']),
  ('reels-media', 'reels-media', true, 41943040, array['video/mp4', 'video/webm', 'video/quicktime']),
  ('chat-media', 'chat-media', true, 41943040, array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav',
    'application/pdf', 'text/plain', 'application/zip',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ])
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for ChatSphere media buckets (files are stored under <user_id>/...)
drop policy if exists "Public read ChatSphere media" on storage.objects;
create policy "Public read ChatSphere media"
  on storage.objects for select
  using (bucket_id in ('avatars', 'posts-media', 'stories-media', 'reels-media', 'chat-media'));

-- Users can upload only into their own folder (<auth.uid()>/filename)
drop policy if exists "Authenticated users upload into own folder" on storage.objects;
create policy "Authenticated users upload into own folder"
  on storage.objects for insert
  with check (
    auth.uid() is not null
    and bucket_id in ('avatars', 'posts-media', 'stories-media', 'reels-media', 'chat-media')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can update/delete only their own uploaded files
drop policy if exists "Users update own media" on storage.objects;
create policy "Users update own media"
  on storage.objects for update
  using (
    auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete own media" on storage.objects;
create policy "Users delete own media"
  on storage.objects for delete
  using (
    auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
