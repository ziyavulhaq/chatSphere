import React from 'react';
import { NavLink } from 'react-router-dom';
import { Bell, CircleDot, Film, Settings } from 'lucide-react';
import { NAV_ITEMS } from './navConfig';
import { Logo } from '../common/Logo';

const PRIMARY_MOBILE_IDS = ['home', 'messages', 'feed', 'explore', 'profile'];

export function MobileTopBar({ unreadNotifications = 0 }) {
  return (
    <header className="md:hidden flex items-center justify-between px-4 py-2.5 cs-glass-strong border-b border-white/10 shrink-0">
      <NavLink to="/">
        <Logo size="sm" />
      </NavLink>
      <div className="flex items-center gap-1.5">
        <NavLink
          to="/stories"
          aria-label="Stories"
          className={({ isActive }) =>
            `p-2 rounded-xl transition-colors ${
              isActive ? 'bg-[#8957FF]/30 text-white' : 'text-[#A79DBB] hover:text-white'
            }`
          }
        >
          <CircleDot className="w-5 h-5" />
        </NavLink>
        <NavLink
          to="/reels"
          aria-label="Reels"
          className={({ isActive }) =>
            `p-2 rounded-xl transition-colors ${
              isActive ? 'bg-[#8957FF]/30 text-white' : 'text-[#A79DBB] hover:text-white'
            }`
          }
        >
          <Film className="w-5 h-5" />
        </NavLink>
        <NavLink
          to="/notifications"
          aria-label="Notifications"
          className={({ isActive }) =>
            `relative p-2 rounded-xl transition-colors ${
              isActive ? 'bg-[#8957FF]/30 text-white' : 'text-[#A79DBB] hover:text-white'
            }`
          }
        >
          <Bell className="w-5 h-5" />
          {unreadNotifications > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E64BAA]" />
          )}
        </NavLink>
        <NavLink
          to="/settings"
          aria-label="Settings"
          className={({ isActive }) =>
            `p-2 rounded-xl transition-colors ${
              isActive ? 'bg-[#8957FF]/30 text-white' : 'text-[#A79DBB] hover:text-white'
            }`
          }
        >
          <Settings className="w-5 h-5" />
        </NavLink>
      </div>
    </header>
  );
}

export function MobileBottomNav({ unreadMessages = 0 }) {
  const items = NAV_ITEMS.filter((item) => PRIMARY_MOBILE_IDS.includes(item.id));

  return (
    <nav className="md:hidden flex items-center justify-around px-2 py-2 cs-glass-strong border-t border-white/10 shrink-0">
      {items.map((item) => {
        const Icon = item.icon;
        const badge = item.id === 'messages' ? unreadMessages : 0;
        return (
          <NavLink
            key={item.id}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl text-[11px] font-medium transition-colors ${
                isActive ? 'text-white bg-[#8957FF]/25' : 'text-[#A79DBB]'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{item.label === 'Social Feed' ? 'Feed' : item.label}</span>
            {badge > 0 && (
              <span className="absolute top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#E64BAA] text-[10px] text-white font-semibold flex items-center justify-center">
                {badge > 9 ? '9+' : badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
