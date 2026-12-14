import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Film,
  Heart,
  MessageCircle,
  Music2,
  Plus,
  Share2,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Avatar } from '../components/common/Avatar';
import { Modal } from '../components/common/Modal';
import { Input, TextArea } from '../components/common/Input';
import { EmptyState } from '../components/common/EmptyState';
import { CommentsModal } from '../components/feed/CommentsModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createReel,
  fetchReels,
  incrementReelShare,
  toggleReelLike,
} from '../services/reelsExploreService';
import { toggleBookmark } from '../services/socialService';
import { validateUploadFile } from '../utils/validators';

function ReelCard({ reel, muted, onToggleMute, onLike, onComment, onShare, onBookmark }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.play().then(() => setPlaying(true)).catch(() => {});
        } else {
          el.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.65 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  return (
    <div className="relative snap-center w-full max-w-[420px] h-[74vh] min-h-[500px] max-h-[760px] mx-auto rounded-[28px] overflow-hidden border border-[#E2E8F0] bg-slate-950">
      <video
        ref={videoRef}
        src={reel.video_url}
        loop
        playsInline
        muted={muted}
        preload="metadata"
        onClick={togglePlay}
        className="w-full h-full object-cover cursor-pointer"
      />

      {!playing && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
          <div className="w-14 h-14 rounded-full bg-white/90 border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] text-xs font-semibold">
            Play
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

      {/* Mute button */}
      <button
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute video' : 'Mute video'}
        className="absolute top-4 right-4 p-2.5 rounded-full bg-white/90 border border-[#E2E8F0] text-[#0F172A] hover:bg-white"
      >
        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>

      {/* Right Action Stack */}
      <div className="absolute right-3 bottom-6 flex flex-col items-center gap-4">
        <button onClick={() => onLike(reel)} className="flex flex-col items-center gap-1">
          <div
            className={`p-3 rounded-full border ${
              reel.isLiked
                ? 'bg-rose-600 border-rose-600 text-white'
                : 'bg-white/90 border-[#E2E8F0] text-[#0F172A] hover:bg-white'
            }`}
          >
            <Heart className={`w-5 h-5 ${reel.isLiked ? 'fill-current' : ''}`} />
          </div>
          <span className="text-[11px] font-semibold text-white">{reel.likes_count || 0}</span>
        </button>

        <button onClick={() => onComment(reel)} className="flex flex-col items-center gap-1">
          <div className="p-3 rounded-full bg-white/90 border border-[#E2E8F0] text-[#0F172A] hover:bg-white">
            <MessageCircle className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-semibold text-white">{reel.comments_count || 0}</span>
        </button>

        <button onClick={() => onShare(reel)} className="flex flex-col items-center gap-1">
          <div className="p-3 rounded-full bg-white/90 border border-[#E2E8F0] text-[#0F172A] hover:bg-white">
            <Share2 className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-semibold text-white">{reel.shares_count || 0}</span>
        </button>

        <button onClick={() => onBookmark(reel)} className="flex flex-col items-center gap-1">
          <div
            className={`p-3 rounded-full border ${
              reel.isBookmarked
                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                : 'bg-white/90 border-[#E2E8F0] text-[#0F172A] hover:bg-white'
            }`}
          >
            <Bookmark className={`w-5 h-5 ${reel.isBookmarked ? 'fill-current' : ''}`} />
          </div>
        </button>
      </div>

      {/* Bottom Creator Info & Caption */}
      <div className="absolute left-4 right-16 bottom-5 space-y-2">
        <Link
          to={`/profile/${reel.author?.username}`}
          className="inline-flex items-center gap-2.5 group"
        >
          <Avatar
            src={reel.author?.avatar_url}
            name={reel.author?.full_name || reel.author?.username}
            size="sm"
          />
          <span className="text-sm font-semibold text-white group-hover:underline">
            @{reel.author?.username}
          </span>
        </Link>

        {reel.caption && (
          <p className="text-xs text-white/90 line-clamp-3 leading-relaxed">{reel.caption}</p>
        )}

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 text-[11px] text-white">
          <Music2 className="w-3 h-3 text-[#60A5FA]" />
          <span className="truncate max-w-[180px]">{reel.audio_title || 'Original Audio'}</span>
        </div>
      </div>
    </div>
  );
}

export default function Reels() {
  const { user, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();

  const [reels, setReels] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [muted, setMuted] = useState(true);

  const [showUpload, setShowUpload] = useState(false);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState('');
  const [caption, setCaption] = useState('');
  const [audioTitle, setAudioTitle] = useState('Original Audio');
  const [uploading, setUploading] = useState(false);
  const [commentReel, setCommentReel] = useState(null);

  const loadReels = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchReels({ currentUserId: user.id, page: 0, pageSize: 8 });
      setReels(res.reels);
      setHasMore(res.hasMore);
      setPage(0);
    } catch (err) {
      showToast(err.message || 'Failed to load reels.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, isSupabaseConfigured, showToast]);

  useEffect(() => {
    loadReels();
  }, [loadReels]);

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore || !user) return;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const res = await fetchReels({ currentUserId: user.id, page: next, pageSize: 8 });
      setReels((prev) => [...prev, ...res.reels]);
      setHasMore(res.hasMore);
      setPage(next);
    } finally {
      setLoadingMore(false);
    }
  };

  const handlePickVideo = (file) => {
    if (!file) return;
    const err = validateUploadFile(file, 'video');
    if (err) {
      showToast(err, 'error');
      return;
    }
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!videoFile) {
      showToast('Please select a video file.', 'error');
      return;
    }
    if (!user) {
      showToast('Please sign in to publish a reel.', 'error');
      return;
    }
    setUploading(true);
    try {
      const created = await createReel({
        userId: user.id,
        videoFile,
        caption,
        audioTitle,
      });
      setReels((prev) => [created, ...prev]);
      URL.revokeObjectURL(videoPreview);
      setVideoFile(null);
      setVideoPreview('');
      setCaption('');
      setShowUpload(false);
      showToast('Reel published!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to publish reel.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#0F172A]">Reels</h1>
          <p className="text-xs text-[#64748B]">Vertical short videos with automatic playback</p>
        </div>
        <Button onClick={() => setShowUpload(true)}>
          <Plus className="w-4 h-4" />
          Upload Reel
        </Button>
      </div>

      {loading ? (
        <div className="w-full max-w-[420px] h-[540px] mx-auto rounded-[28px] bg-[#E2E8F0]/60 animate-pulse" />
      ) : reels.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0]">
          <EmptyState
            icon={Film}
            title="No reels uploaded yet"
            description="Upload a short vertical MP4 or WebM clip to kick off ChatSphere Reels."
            action={<Button onClick={() => setShowUpload(true)}>Upload First Reel</Button>}
          />
        </div>
      ) : (
        <div className="space-y-6 snap-y snap-mandatory">
          {reels.map((reel) => (
            <ReelCard
              key={reel.id}
              reel={reel}
              muted={muted}
              onToggleMute={() => setMuted((m) => !m)}
              onLike={async (r) => {
                const nextLiked = !r.isLiked;
                setReels((prev) =>
                  prev.map((item) =>
                    item.id === r.id
                      ? {
                          ...item,
                          isLiked: nextLiked,
                          likes_count: Math.max((item.likes_count || 0) + (nextLiked ? 1 : -1), 0),
                        }
                      : item
                  )
                );
                await toggleReelLike({
                  reelId: r.id,
                  reelOwnerId: r.user_id,
                  userId: user.id,
                  currentlyLiked: r.isLiked,
                });
              }}
              onComment={setCommentReel}
              onShare={async (r) => {
                await incrementReelShare(r.id, r.shares_count);
                setReels((prev) =>
                  prev.map((item) =>
                    item.id === r.id ? { ...item, shares_count: (item.shares_count || 0) + 1 } : item
                  )
                );
                await navigator.clipboard?.writeText(`${window.location.origin}/reels`);
                showToast('Reel link copied!', 'success');
              }}
              onBookmark={async (r) => {
                const nextSaved = !r.isBookmarked;
                setReels((prev) =>
                  prev.map((item) => (item.id === r.id ? { ...item, isBookmarked: nextSaved } : item))
                );
                await toggleBookmark({
                  targetType: 'reel',
                  targetId: r.id,
                  userId: user.id,
                  currentlySaved: r.isBookmarked,
                });
              }}
            />
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button variant="secondary" loading={loadingMore} onClick={handleLoadMore}>
                Load more reels
              </Button>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        title="Upload Short Video Reel"
        subtitle="MP4, WebM, or MOV up to 40 MB"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          {!videoPreview ? (
            <label className="flex flex-col items-center justify-center h-56 rounded-3xl border-2 border-dashed border-[#E2E8F0] hover:border-[#2563EB] bg-[#FAFAFA] cursor-pointer">
              <Video className="w-10 h-10 text-[#2563EB] mb-2" />
              <p className="text-sm font-medium text-[#0F172A]">Select short video</p>
              <p className="text-xs text-[#64748B] mt-1">Vertical 9:16 videos look best</p>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(e) => handlePickVideo(e.target.files?.[0])}
                className="hidden"
              />
            </label>
          ) : (
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 max-h-64 flex justify-center border border-[#E2E8F0]">
              <video src={videoPreview} controls className="max-h-64" />
            </div>
          )}

          <TextArea
            label="Caption & Hashtags"
            rows={2}
            placeholder="Check out this edit! #music #vibes"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          <Input
            label="Audio track name"
            value={audioTitle}
            onChange={(e) => setAudioTitle(e.target.value)}
          />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setShowUpload(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!videoFile} loading={uploading}>
              Publish Reel
            </Button>
          </div>
        </form>
      </Modal>

      <CommentsModal
        isOpen={Boolean(commentReel)}
        reel={commentReel}
        onClose={() => setCommentReel(null)}
        onCommentAdded={(id) =>
          setReels((prev) =>
            prev.map((r) =>
              r.id === id ? { ...r, comments_count: (r.comments_count || 0) + 1 } : r
            )
          )
        }
      />
    </div>
  );
}
