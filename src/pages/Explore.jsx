import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  Film,
  Hash,
  Heart,
  MessageCircle,
  Search,
  Users,
  X,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { Avatar } from '../components/common/Avatar';
import { EmptyState } from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import { fetchExploreData } from '../services/reelsExploreService';

export default function Explore() {
  const { user, isSupabaseConfigured } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [activeTag, setActiveTag] = useState(searchParams.get('tag') || '');
  const [data, setData] = useState({ users: [], posts: [], reels: [], trendingTags: [] });
  const [loading, setLoading] = useState(true);

  const loadExplore = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchExploreData({
        query,
        tag: activeTag,
        currentUserId: user.id,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [user, isSupabaseConfigured, query, activeTag]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadExplore();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadExplore]);

  const handleTagClick = (tag) => {
    const next = activeTag === tag ? '' : tag;
    setActiveTag(next);
    if (next) {
      setSearchParams({ tag: next });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* Search Header */}
      <GlassCard className="p-6 space-y-4 cs-neon-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-bold text-white">Explore ChatSphere</h1>
            <p className="text-xs text-[#A79DBB] mt-0.5">
              Discover creators, trending hashtags, posts, and vertical reels
            </p>
          </div>
          {activeTag && (
            <button
              onClick={() => handleTagClick(activeTag)}
              className="inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-full cs-active-chat text-xs text-white"
            >
              #{activeTag}
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[#A79DBB] absolute left-4" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creators, usernames, posts, or #hashtags..."
            className="w-full rounded-2xl bg-[#130C26]/95 border border-white/10 focus:border-[#8957FF] pl-11 pr-4 py-3 text-sm text-white placeholder-[#7A6F93] outline-none"
          />
        </div>

        {/* Trending Hashtags */}
        {data.trendingTags.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#A79DBB] shrink-0">
              <Hash className="w-3.5 h-3.5 text-[#E64BAA]" />
              Trending:
            </span>
            {data.trendingTags.map((t) => (
              <button
                key={t.name}
                onClick={() => handleTagClick(t.name)}
                className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 border transition-colors ${
                  activeTag === t.name
                    ? 'cs-gradient-btn text-white border-transparent'
                    : 'bg-white/[0.04] border-white/10 text-[#D8C7FF] hover:bg-white/10'
                }`}
              >
                #{t.name}
              </button>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Popular / Suggested Users */}
      <section className="space-y-3">
        <h2 className="font-display font-semibold text-base text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-[#8957FF]" />
          Creators &amp; Suggested People
        </h2>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 rounded-3xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : data.users.length === 0 ? (
          <GlassCard className="p-6 text-center text-xs text-[#A79DBB]">
            No matching creators found.
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {data.users.map((person) => (
              <Link key={person.id} to={`/profile/${person.username}`}>
                <GlassCard hover className="p-4 flex items-center gap-3 h-full">
                  <Avatar
                    src={person.avatar_url}
                    name={person.full_name || person.username}
                    size="md"
                    isOnline={person.is_online}
                    showStatus
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {person.full_name || person.username}
                    </p>
                    <p className="text-xs text-[#A79DBB] truncate">@{person.username}</p>
                    {person.bio && (
                      <p className="text-[11px] text-white/60 truncate mt-0.5">{person.bio}</p>
                    )}
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Discover Reels */}
      {data.reels.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base text-white flex items-center gap-2">
              <Film className="w-4 h-4 text-[#E64BAA]" />
              Trending Reels
            </h2>
            <Link to="/reels" className="text-xs text-[#B794FF] hover:text-white">
              Watch Reels →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {data.reels.map((r) => (
              <Link
                key={r.id}
                to="/reels"
                className="group relative aspect-[9/14] rounded-3xl overflow-hidden cs-glass border border-white/10"
              >
                <video
                  src={r.video_url}
                  muted
                  preload="metadata"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="text-xs font-semibold truncate">@{r.author?.username}</p>
                  <div className="flex items-center gap-2 text-[11px] text-white/80 mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3 h-3" /> {r.likes_count || 0}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Discover Posts Grid */}
      <section className="space-y-3">
        <h2 className="font-display font-semibold text-base text-white flex items-center gap-2">
          <Compass className="w-4 h-4 text-[#8957FF]" />
          Discover Posts
        </h2>

        {data.posts.length === 0 && !loading ? (
          <GlassCard>
            <EmptyState
              icon={Compass}
              title="No posts match your filter"
              description="Try clearing the search bar or publishing a post with hashtags."
            />
          </GlassCard>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {data.posts.map((post) => {
              const thumb = Array.isArray(post.media_urls) ? post.media_urls[0] : null;
              return (
                <Link
                  key={post.id}
                  to={`/profile/${post.author?.username}`}
                  className="group relative aspect-square rounded-3xl overflow-hidden cs-glass border border-white/10 flex items-center justify-center p-4"
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={post.caption || 'Explore post'}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <p className="text-xs text-white/85 line-clamp-5 text-center">{post.caption}</p>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
                    <span className="font-semibold truncate">@{post.author?.username}</span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" /> {post.likes_count || 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5" /> {post.comments_count || 0}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
