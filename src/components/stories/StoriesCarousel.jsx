import React from 'react';
import { Plus } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { useAuth } from '../../context/AuthContext';

export function StoriesCarousel({ storyGroups = [], onAddStory, onSelectGroup }) {
  const { profile } = useAuth();

  return (
    <div className="rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0] p-4">
      <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-1">
        {/* Prominent Add Story Button */}
        <button
          type="button"
          onClick={onAddStory}
          className="flex flex-col items-center gap-2 shrink-0 group"
        >
          <div className="relative w-16 h-16 rounded-full p-[2px] border-2 border-dashed border-[#2563EB]/60 group-hover:border-[#2563EB] transition-colors flex items-center justify-center bg-[#F1F5F9]">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt="Your story"
                className="w-full h-full rounded-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
              />
            ) : null}
            <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#2563EB] flex items-center justify-center text-white ring-2 ring-[#FFFFFF]">
              <Plus className="w-3.5 h-3.5" />
            </div>
          </div>
          <span className="text-xs font-medium text-[#0F172A] max-w-[70px] truncate">Add Story</span>
        </button>

        {/* Followed & Active Story Groups */}
        {storyGroups.map((group) => (
          <button
            key={group.userId}
            type="button"
            onClick={() => onSelectGroup(group)}
            className="flex flex-col items-center gap-2 shrink-0 group"
          >
            <Avatar
              src={group.author?.avatar_url}
              name={group.author?.full_name || group.author?.username}
              size="lg"
              hasStory
              storyViewed={!group.hasUnviewed && !group.isOwn}
              className="group-hover:scale-105 transition-transform"
            />
            <span className="text-xs text-[#64748B] group-hover:text-[#0F172A] max-w-[72px] truncate">
              {group.isOwn ? 'Your Story' : group.author?.username || 'User'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
