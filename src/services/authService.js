import { requireSupabase } from './supabaseClient';
import { uploadAvatar } from './storageService';

export async function checkUsernameAvailable(username) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('id')
    .ilike('username', username.trim())
    .maybeSingle();

  if (error) throw error;
  return !data;
}

export async function signUpWithProfile({ email, password, username, fullName, bio, avatarFile }) {
  const client = requireSupabase();
  const cleanUsername = username.trim();

  const available = await checkUsernameAvailable(cleanUsername);
  if (!available) {
    throw new Error('That username is already taken. Please choose another.');
  }

  const redirectTo = `${import.meta.env.VITE_APP_URL || window.location.origin}/login`;
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        username: cleanUsername,
        full_name: (fullName || '').trim(),
        bio: (bio || '').trim(),
      },
    },
  });

  if (error) throw error;

  // If session is active immediately (when email confirmation is disabled) and avatar is selected
  if (data.user && data.session && avatarFile) {
    const uploaded = await uploadAvatar(avatarFile, data.user.id);
    await client
      .from('profiles')
      .update({ avatar_url: uploaded.url })
      .eq('id', data.user.id);
  }

  return data;
}

export async function signInWithEmail({ email, password }) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function resendVerificationEmail(email) {
  const client = requireSupabase();
  const redirectTo = `${import.meta.env.VITE_APP_URL || window.location.origin}/login`;
  const { error } = await client.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: redirectTo },
  });
  if (error) throw error;
}

export async function signOutUser(userId) {
  const client = requireSupabase();
  if (userId) {
    await client
      .from('profiles')
      .update({ is_online: false, last_seen: new Date().toISOString() })
      .eq('id', userId);
  }
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function sendPasswordResetEmail(email) {
  const client = requireSupabase();
  const redirectTo = `${import.meta.env.VITE_APP_URL || window.location.origin}/reset-password`;
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) throw error;
}

export async function updateUserPassword(newPassword) {
  const client = requireSupabase();
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function fetchProfileById(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateMyProfile(userId, updates) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
