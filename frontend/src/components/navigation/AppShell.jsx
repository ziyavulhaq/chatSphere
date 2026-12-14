import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileBottomNav, MobileTopBar } from './MobileNav';
import { useAuth } from '../../context/AuthContext';
import { SupabaseConfigBanner } from '../common/SupabaseConfigBanner';

export function AppShell({ unreadMessages = 0, unreadNotifications = 0 }) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isMessagesRoute = location.pathname.startsWith('/messages');
  const [collapsed, setCollapsed] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="h-screen w-screen overflow-hidden cs-ambient-bg flex flex-col">
      <MobileTopBar unreadNotifications={unreadNotifications} />

      <div className="flex-1 min-h-0 flex gap-3 md:p-3.5 max-w-[1680px] w-full mx-auto">
        <DesktopSidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          profile={profile}
          unreadMessages={unreadMessages}
          unreadNotifications={unreadNotifications}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 min-w-0 min-h-0 flex flex-col">
          <div className="px-3 md:px-0 mb-2 empty:hidden">
            <SupabaseConfigBanner compact />
          </div>
          <div
            className={`flex-1 min-h-0 ${
              isMessagesRoute ? 'overflow-hidden' : 'overflow-y-auto px-3 py-3 md:px-2 md:py-1'
            }`}
          >
            <Outlet />
          </div>
        </main>
      </div>

      <MobileBottomNav unreadMessages={unreadMessages} />
    </div>
  );
}
