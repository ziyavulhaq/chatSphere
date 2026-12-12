import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/navigation/AppShell';
import { fetchUserConversations } from './services/messagingService';
import { fetchNotifications } from './services/reelsExploreService';

const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Messages = lazy(() => import('./pages/Messages'));
const SocialFeed = lazy(() => import('./pages/SocialFeed'));
const Stories = lazy(() => import('./pages/Stories'));
const Reels = lazy(() => import('./pages/Reels'));
const Explore = lazy(() => import('./pages/Explore'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));

function FullScreenSpinner() {
  return (
    <div className="min-h-screen cs-ambient-bg flex items-center justify-center">
      <div className="w-10 h-10 rounded-full border-2 border-[#8957FF] border-t-transparent animate-spin" />
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading, isSupabaseConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullScreenSpinner />;
  }

  // Enforce real Supabase session auth whenever configured.
  // When credentials are absent, allow viewing the UI shell with explicit setup banners.
  if (isSupabaseConfigured && !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

function AppRoutes() {
  const { user, isSupabaseConfigured } = useAuth();
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const syncBadges = useCallback(async () => {
    if (!user || !isSupabaseConfigured) return;
    try {
      const [convs, notifs] = await Promise.all([
        fetchUserConversations(user.id),
        fetchNotifications(user.id),
      ]);
      setUnreadMessages(convs.reduce((acc, c) => acc + (c.unreadCount || 0), 0));
      setUnreadNotifications(notifs.filter((n) => !n.is_read).length);
    } catch {
      // silent background badge refresh
    }
  }, [user, isSupabaseConfigured]);

  useEffect(() => {
    syncBadges();
  }, [syncBadges]);

  return (
    <Suspense fallback={<FullScreenSpinner />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route
          element={
            <ProtectedRoute>
              <AppShell
                unreadMessages={unreadMessages}
                unreadNotifications={unreadNotifications}
              />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route
            path="/messages"
            element={<Messages onUnreadCountChange={setUnreadMessages} />}
          />
          <Route path="/feed" element={<SocialFeed />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/reels" element={<Reels />} />
          <Route path="/explore" element={<Explore />} />
          <Route
            path="/notifications"
            element={<Notifications onUnreadCountChange={setUnreadNotifications} />}
          />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:username" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
