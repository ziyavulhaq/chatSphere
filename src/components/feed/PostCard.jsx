import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { formatRelativeTime } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { TextArea, Input } from '../common/Input';
import { Button } from '../common/Button';

export function PostCard({
  post,
  currentUserId,
  onToggleLike,
  onToggleBookmark,
  onOpenComments,
  onShare,
  onEditSave,
  onDelete,
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption || '');
  const [editLocation, setEditLocation] = useState(post.location || '');
  const [saving, setSaving] = useState(false);

  const media = Array.isArray(post.media_urls) ? post.media_urls : [];
  const isOwner = post.user_id === currentUserId;

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onEditSave(post.id, { caption: editCaption, location: editLocation });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="rounded-3xl cs-glass overflow-hidden transition-colors hover:border-white/15">
      {/* Author Header */}
      <div className="flex items-center justify-between px-5 py-4">
        <Link
          to={`/profile/${post.author?.username}`}
          className="flex items-center gap-3 group min-w-0"
        >
          <Avatar
            src={post.author?.avatar_url}
            name={post.author?.full_name || post.author?.username}
            size="md"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white group-hover:text-[#D8C7FF] truncate">
              {post.author?.full_name || post.author?.username}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-[#A79DBB]">
              <span>@{post.author?.username}</span>
              <span>•</span>
              <span>{formatRelativeTime(post.created_at)}</span>
              {post.location && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-0.5 truncate max-w-[140px]">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {post.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </Link>

        {isOwner && (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((p) => !p)}
              className="p-2 rounded-xl text-[#A79DBB] hover:text-white hover:bg-white/10"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-10 z-20 w-40 rounded-2xl cs-glass-strong cs-neon-border p-1.5 space-y-1">
                  <button
                    onClick={() => {
                      setEditCaption(post.caption || '');
                      setEditLocation(post.location || '');
                      setEditing(true);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-white hover:bg-white/10"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#B794FF]" />
                    Edit post
                  </button>
                  <button
                    onClick={() => {
                      onDelete(post.id);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete post
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Media Carousel */}
      {media.length > 0 && (
        <div className="relative bg-black/40 max-h-[520px] flex items-center justify-center overflow-hidden">
          <img
            src={media[slideIdx]}
            alt="Post attachment"
            loading="lazy"
            className="w-full max-h-[520px] object-cover"
          />

          {media.length > 1 && (
            <>
              {slideIdx > 0 && (
                <button
                  onClick={() => setSlideIdx((i) => i - 1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white hover:bg-black/75"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              {slideIdx < media.length - 1 && (
                <button
                  onClick={() => setSlideIdx((i) => i + 1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white hover:bg-black/75"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 px-2.5 py-1 rounded-full bg-black/50">
                {media.map((_, i) => (
                  <span
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full ${
                      i === slideIdx ? 'bg-[#E64BAA]' : 'bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Actions & Caption */}
      <div className="px-5 py-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => onToggleLike(post)}
              className={`inline-flex items-center gap-1.5 text-sm transition-transform active:scale-95 ${
                post.isLiked ? 'text-[#E64BAA]' : 'text-[#A79DBB] hover:text-white'
              }`}
            >
              <Heart className={`w-5 h-5 ${post.isLiked ? 'fill-current' : ''}`} />
              <span className="text-xs font-semibold">{post.likes_count || 0}</span>
            </button>

            <button
              onClick={() => onOpenComments(post)}
              className="inline-flex items-center gap-1.5 text-sm text-[#A79DBB] hover:text-white"
            >
              <MessageCircle className="w-5 h-5" />
              <span className="text-xs font-semibold">{post.comments_count || 0}</span>
            </button>

            <button
              onClick={() => onShare(post)}
              className="inline-flex items-center gap-1.5 text-sm text-[#A79DBB] hover:text-white"
            >
              <Share2 className="w-5 h-5" />
              <span className="text-xs font-semibold">{post.shares_count || 0}</span>
            </button>
          </div>

          <button
            onClick={() => onToggleBookmark(post)}
            className={`p-1.5 rounded-xl transition-colors ${
              post.isBookmarked
                ? 'text-[#8957FF] bg-[#8957FF]/15'
                : 'text-[#A79DBB] hover:text-white hover:bg-white/10'
            }`}
            title={post.isBookmarked ? 'Remove bookmark' : 'Save post'}
          >
            <Bookmark className={`w-5 h-5 ${post.isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {post.caption && (
          <p className="text-sm text-white/95 leading-relaxed whitespace-pre-wrap">
            <Link
              to={`/profile/${post.author?.username}`}
              className="font-semibold text-white mr-2 hover:underline"
            >
              @{post.author?.username}
            </Link>
            {post.caption}
          </p>
        )}

        {Array.isArray(post.hashtags) && post.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.hashtags.map((tag) => (
              <Link
                key={tag}
                to={`/explore?tag=${encodeURIComponent(tag)}`}
                className="text-xs font-medium text-[#B794FF] hover:text-[#E64BAA]"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={editing} onClose={() => setEditing(false)} title="Edit Post">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <TextArea
            label="Caption"
            rows={4}
            value={editCaption}
            onChange={(e) => setEditCaption(e.target.value)}
          />
          <Input
            label="Location"
            value={editLocation}
            onChange={(e) => setEditLocation(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </article>
  );
}
