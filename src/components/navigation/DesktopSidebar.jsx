import React from 'react';
import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, LogOut } from 'lucide-react';
import { NAV_ITEMS } from './navConfig';
import { Logo } from '../common/Logo';
import { Avatar } from '../common/Avatar';

export function DesktopSidebar({
  collapsed,
  onToggleCollapse,
  profile,
  unreadMessages = 0,
  unreadNotifications = 0,
  onSignOut,
}) {
  const badges = {
    messages: unreadMessages,
    notifications: unreadNotifications,
  };

  return (
    <aside
      className={`hidden md:flex flex-col shrink-0 h-full rounded-[24px] bg-[#FFFFFF] border border-[#E2E8F0] transition-all duration-200 ${
        collapsed ? 'w-[78px] px-2.5 py-4' : 'w-[240px] px-3.5 py-4'
      }`}
    >
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} mb-5 px-1`}>
        <Logo collapsed={collapsed} />
        {!collapsed && (
          <button
            onClick={onToggleCollapse}
            title="Collapse navigation"
            className="p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          onClick={onToggleCollapse}
          title="Expand navigation"
          className="mx-auto mb-4 p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badge = item.badgeKey ? badges[item.badgeKey] : 0;

          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `group relative flex items-center ${
                  collapsed ? 'justify-center px-0 py-3' : 'gap-3 px-3.5 py-2.5'
                } rounded-2xl text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#2563EB]/25'
                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] border border-transparent'
                }`
              }
            >
              <Icon className="w-[19px] h-[19px] shrink-0" />
              {!collapsed && <span className="truncate flex-1">{item.label}</span>}
              {badge > 0 && (
                <span
                  className={`${
                    collapsed
                      ? 'absolute top-1.5 right-2 min-w-[16px] h-4 px-1 text-[10px]'
                      : 'min-w-[20px] h-5 px-1.5 text-[11px]'
                  } rounded-full bg-[#2563EB] text-white font-semibold flex items-center justify-center`}
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="pt-3 mt-3 border-t border-[#E2E8F0]">
        {profile ? (
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center flex-col gap-2' : 'justify-between gap-2 px-1.5'
            }`}
          >
            <NavLink
              to="/profile"
              className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity"
            >
              <Avatar
                src={profile.avatar_url}
                name={profile.full_name || profile.username}
                size="sm"
                isOnline={profile.is_online}
                showStatus
              />
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] truncate">
                    {profile.full_name || profile.username}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">@{profile.username}</p>
                </div>
              )}
            </NavLink>

            <button
              onClick={onSignOut}
              title="Log out"
              className="p-2 rounded-xl text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <NavLink
            to="/login"
            className="flex items-center justify-center py-2.5 px-3 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-white transition-colors"
          >
            {collapsed ? 'Sign' : 'Sign In'}
          </NavLink>
        )}
      </div>
    </aside>
  );
}
