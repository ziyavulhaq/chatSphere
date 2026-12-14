import { requireSupabase, STORAGE_BUCKETS } from './supabaseClient';
import { validateUploadFile } from '../utils/validators';

export async function uploadMediaFile({ file, bucket, userId, kind = 'any' }) {
  const client = requireSupabase();
  if (!userId) throw new Error('You must be signed in to upload files.');

  const validationError = validateUploadFile(file, kind);
  if (validationError) {
    throw new Error(validationError);
  }

  const ext = (file.name?.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'bin'}`;
  const path = `${userId}/${safeName}`;

  const { error: uploadError } = await client.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (uploadError) {
    throw new Error(uploadError.message || 'Failed to upload file.');
  }

  const { data } = client.storage.from(bucket).getPublicUrl(path);
  return {
    url: data.publicUrl,
    path,
    name: file.name,
    size: file.size,
    mime: file.type,
  };
}

export async function uploadAvatar(file, userId) {
  return uploadMediaFile({
    file,
    bucket: STORAGE_BUCKETS.AVATARS,
    userId,
    kind: 'image',
  });
}
