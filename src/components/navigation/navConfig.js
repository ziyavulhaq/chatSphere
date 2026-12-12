import {
  Home,
  MessageCircle,
  LayoutGrid,
  CircleDot,
  Film,
  Compass,
  Bell,
  User,
  Settings,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'home', label: 'Home', path: '/', icon: Home },
  { id: 'messages', label: 'Messages', path: '/messages', icon: MessageCircle, badgeKey: 'messages' },
  { id: 'feed', label: 'Social Feed', path: '/feed', icon: LayoutGrid },
  { id: 'stories', label: 'Stories', path: '/stories', icon: CircleDot },
  { id: 'reels', label: 'Reels', path: '/reels', icon: Film },
  { id: 'explore', label: 'Explore', path: '/explore', icon: Compass },
  {
    id: 'notifications',
    label: 'Notifications',
    path: '/notifications',
    icon: Bell,
    badgeKey: 'notifications',
  },
  { id: 'profile', label: 'Profile', path: '/profile', icon: User },
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
];
