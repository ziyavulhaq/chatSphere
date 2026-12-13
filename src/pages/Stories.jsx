import React, { useCallback, useEffect, useState } from 'react';
import { CircleDot, Clock, Eye, Plus } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Avatar } from '../components/common/Avatar';
import { EmptyState } from '../components/common/EmptyState';
import { AddStoryModal } from '../components/stories/AddStoryModal';
import { StoryViewerModal } from '../components/stories/StoryViewerModal';
import { fetchActiveStories } from '../services/storiesService';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime } from '../utils/formatters';

export default function Stories() {
  const { user, isSupabaseConfigured } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [activeGroup, setActiveGroup] = useState(null);

  const loadStories = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchActiveStories(user.id);
      setGroups(data);
    } finally {
      setLoading(false);
    }
  }, [user, isSupabaseConfigured]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F172A]">Stories</h1>
          <p className="text-xs text-[#64748B] flex items-center gap-1.5 mt-0.5">
            <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
            Ephemeral photo &amp; video moments that automatically expire after 24 hours
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="w-4 h-4" />
          Add Story
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="aspect-[9/14] rounded-3xl bg-[#E2E8F0]/60 animate-pulse" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0]">
          <EmptyState
            icon={CircleDot}
            title="No active stories right now"
            description="Share a photo or short video story — friends can react, reply, and you can track viewers for 24 hours."
            action={<Button onClick={() => setShowAdd(true)}>Create Your Story</Button>}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {groups.map((group) => {
            const latest = group.stories[group.stories.length - 1];
            return (
              <button
                key={group.userId}
                onClick={() => setActiveGroup(group)}
                className="group relative aspect-[9/14] rounded-3xl overflow-hidden bg-[#FFFFFF] border border-[#E2E8F0] text-left"
              >
                {latest?.media_type === 'video' ? (
                  <video
                    src={latest.media_url}
                    muted
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <img
                    src={latest?.media_url}
                    alt={group.author?.username}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/25" />

                <div className="absolute top-3 left-3">
                  <Avatar
                    src={group.author?.avatar_url}
                    name={group.author?.username}
                    size="sm"
                    hasStory
                    storyViewed={!group.hasUnviewed && !group.isOwn}
                  />
                </div>

                {group.isOwn && (
                  <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-black/55 text-[10px] text-white flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {latest?.views?.length || 0}
                  </div>
                )}

                <div className="absolute bottom-3 left-3 right-3">
                  <p className="text-sm font-semibold text-white truncate">
                    {group.isOwn ? 'Your Story' : group.author?.full_name || group.author?.username}
                  </p>
                  <p className="text-[11px] text-white/80">
                    {group.stories.length} {group.stories.length === 1 ? 'clip' : 'clips'} •{' '}
                    {formatRelativeTime(latest?.created_at)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <AddStoryModal isOpen={showAdd} onClose={() => setShowAdd(false)} onCreated={loadStories} />

      {activeGroup && (
        <StoryViewerModal
          group={activeGroup}
          onClose={() => setActiveGroup(null)}
          onRefresh={loadStories}
        />
      )}
    </div>
  );
}
