import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import {
  fetchProfileById,
  signInWithEmail,
  signOutUser,
  updateMyProfile,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (uid) => {
    if (!uid || !supabase) {
      setProfile(null);
      return null;
    }
    try {
      const data = await fetchProfileById(uid);
      setProfile(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const activeSession = data?.session || null;
      setSession(activeSession);
      setUser(activeSession?.user || null);
      setLoading(false);
    });

    // Keep callback synchronous to avoid Supabase auth lock deadlocks
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user || null);
      if (!nextSession?.user) {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setProfile(null);
      return;
    }
    loadProfile(user.id);
  }, [user?.id, loadProfile]);

  // Online presence heartbeat & offline marker
  useEffect(() => {
    if (!user || !supabase) return;

    const markOnline = (online) => {
      supabase
        .from('profiles')
        .update({
          is_online: online,
          last_seen: new Date().toISOString(),
        })
        .eq('id', user.id)
        .then(() => {});
    };

    markOnline(true);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        markOnline(true);
      }
    }, 45000);

    const handleVisibility = () => {
      markOnline(document.visibilityState === 'visible');
    };

    const handleUnload = () => {
      markOnline(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [user]);

  const signIn = useCallback(
    async ({ email, password }) => {
      const data = await signInWithEmail({ email, password });
      if (data?.session) {
        setSession(data.session);
        setUser(data.session.user);
        await loadProfile(data.session.user.id);
      }
      return data;
    },
    [loadProfile]
  );

  const applySession = useCallback(
    async (nextSession) => {
      setSession(nextSession || null);
      setUser(nextSession?.user || null);
      if (nextSession?.user) {
        await loadProfile(nextSession.user.id);
      }
    },
    [loadProfile]
  );

  const refreshProfile = useCallback(async () => {
    if (!user) return null;
    return loadProfile(user.id);
  }, [user, loadProfile]);

  const patchProfile = useCallback(
    async (updates) => {
      if (!user) throw new Error('Not authenticated');
      const updated = await updateMyProfile(user.id, updates);
      setProfile(updated);
      return updated;
    },
    [user]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await signOutUser(user?.id);
    setSession(null);
    setUser(null);
    setProfile(null);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        isAuthenticated: Boolean(user),
        isSupabaseConfigured,
        signIn,
        applySession,
        refreshProfile,
        patchProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
