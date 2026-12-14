import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Ban,
  Bookmark,
  Camera,
  Film,
  Flag,
  Grid3X3,
  Lock,
  MessageCircle,
  Pencil,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { Avatar } from '../components/common/Avatar';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input, TextArea } from '../components/common/Input';
import { EmptyState } from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchFeedPosts,
  fetchFollowList,
  fetchSavedPosts,
  fetchUserProfileFull,
  followOrRequestUser,
} from '../services/socialService';
import { blockUser, fetchReels, submitReport } from '../services/reelsExploreService';
import { uploadAvatar } from '../services/storageService';
import { validateUsername } from '../utils/validators';

export default function Profile() {
  const { username } = useParams();
  const { user, profile: myProfile, patchProfile, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [viewedProfile, setViewedProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [reels, setReels] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' | 'reels' | 'saved'
  const [loading, setLoading] = useState(true);

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: '',
    username: '',
    bio: '',
    is_private: false,
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [followModal, setFollowModal] = useState({ open: false, mode: 'followers', users: [] });

  const targetIdentifier = username || myProfile?.username || user?.id;
  const isOwnProfile = Boolean(user && viewedProfile && viewedProfile.id === user.id);

  const loadProfileData = useCallback(async () => {
    if (!user || !targetIdentifier || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const full = await fetchUserProfileFull(targetIdentifier, user.id);
      setViewedProfile(full);
      if (full) {
        const canSeeContent =
          full.id === user.id || !full.is_private || full.isFollowing;
        if (canSeeContent) {
          const [postsRes, reelsRes] = await Promise.all([
            fetchFeedPosts({ currentUserId: user.id, userIdFilter: full.id, pageSize: 30 }),
            fetchReels({ currentUserId: user.id, userIdFilter: full.id, pageSize: 20 }),
          ]);
          setPosts(postsRes.posts);
          setReels(reelsRes.reels);
        } else {
          setPosts([]);
          setReels([]);
        }
        if (full.id === user.id) {
          const saved = await fetchSavedPosts(user.id);
          setSavedPosts(saved);
        }
      }
    } catch (err) {
      showToast(err.message || 'Unable to load profile.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, targetIdentifier, isSupabaseConfigured, showToast]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const handleFollowToggle = async () => {
    if (!viewedProfile || !user) return;
    try {
      const status = await followOrRequestUser({
        targetUser: viewedProfile,
        currentUserId: user.id,
      });
      if (status === 'followed') {
        showToast(`Following @${viewedProfile.username}`, 'success');
      } else if (status === 'requested') {
        showToast('Follow request sent.', 'info');
      } else if (status === 'unfollowed') {
        showToast(`Unfollowed @${viewedProfile.username}`, 'info');
      }
      loadProfileData();
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    }
  };

  const openEditModal = () => {
    if (!viewedProfile) return;
    setEditForm({
      full_name: viewedProfile.full_name || '',
      username: viewedProfile.username || '',
      bio: viewedProfile.bio || '',
      is_private: Boolean(viewedProfile.is_private),
    });
    setAvatarFile(null);
    setShowEdit(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const userErr = validateUsername(editForm.username);
    if (userErr) {
      showToast(userErr, 'error');
      return;
    }

    setSaving(true);
    try {
      let avatarUrl = viewedProfile.avatar_url;
      if (avatarFile) {
        const uploaded = await uploadAvatar(avatarFile, user.id);
        avatarUrl = uploaded.url;
      }
      await patchProfile({
        full_name: editForm.full_name.trim(),
        username: editForm.username.trim(),
        bio: editForm.bio.trim(),
        is_private: editForm.is_private,
        avatar_url: avatarUrl,
      });
      setShowEdit(false);
      showToast('Profile updated!', 'success');
      loadProfileData();
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openFollowList = async (mode) => {
    if (!viewedProfile) return;
    const list = await fetchFollowList(viewedProfile.id, mode);
    setFollowModal({ open: true, mode, users: list });
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="h-56 rounded-3xl bg-[#E2E8F0]/60 animate-pulse" />
      </div>
    );
  }

  if (!viewedProfile) {
    return (
      <div className="max-w-4xl mx-auto">
        <GlassCard>
          <EmptyState
            icon={Lock}
            title="Profile not found"
            description="This account may not exist or is unavailable."
          />
        </GlassCard>
      </div>
    );
  }

  const isLocked = !isOwnProfile && viewedProfile.is_private && !viewedProfile.isFollowing;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* Profile Header Card */}
      <GlassCard className="p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <Avatar
            src={viewedProfile.avatar_url}
            name={viewedProfile.full_name || viewedProfile.username}
            size="2xl"
            isOnline={viewedProfile.is_online}
            showStatus
          />

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-display font-bold text-[#0F172A]">
                    {viewedProfile.full_name || viewedProfile.username}
                  </h1>
                  {viewedProfile.is_private && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] text-[#64748B]">
                      <Lock className="w-3 h-3" /> Private
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#64748B]">@{viewedProfile.username}</p>
              </div>

              <div className="flex items-center gap-2">
                {isOwnProfile ? (
                  <Button variant="secondary" onClick={openEditModal}>
                    <Pencil className="w-4 h-4" />
                    Edit Profile
                  </Button>
                ) : (
                  <>
                    <Button
                      variant={viewedProfile.isFollowing ? 'secondary' : 'primary'}
                      onClick={handleFollowToggle}
                    >
                      {viewedProfile.isFollowing ? (
                        <>
                          <UserCheck className="w-4 h-4" />
                          Following
                        </>
                      ) : viewedProfile.hasPendingRequest ? (
                        'Requested'
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          Follow
                        </>
                      )}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => navigate(`/messages?user=${viewedProfile.id}`)}
                    >
                      <MessageCircle className="w-4 h-4" />
                      Message
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Report user"
                      onClick={async () => {
                        await submitReport({
                          reporterId: user.id,
                          targetType: 'user',
                          targetId: viewedProfile.id,
                          reason: 'Inappropriate behavior',
                        });
                        showToast('Report submitted for review.', 'info');
                      }}
                    >
                      <Flag className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="danger"
                      size="icon"
                      title="Block user"
                      onClick={async () => {
                        await blockUser(user.id, viewedProfile.id);
                        showToast(`Blocked @${viewedProfile.username}.`, 'info');
                        navigate('/explore');
                      }}
                    >
                      <Ban className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>

            {viewedProfile.bio && (
              <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-wrap">
                {viewedProfile.bio}
              </p>
            )}

            <div className="flex items-center gap-6 pt-1 text-sm">
              <div>
                <span className="font-bold text-[#0F172A]">{viewedProfile.postsCount}</span>{' '}
                <span className="text-[#64748B]">posts</span>
              </div>
              <button
                onClick={() => openFollowList('followers')}
                className="hover:underline text-left"
              >
                <span className="font-bold text-[#0F172A]">{viewedProfile.followersCount}</span>{' '}
                <span className="text-[#64748B]">followers</span>
              </button>
              <button
                onClick={() => openFollowList('following')}
                className="hover:underline text-left"
              >
                <span className="font-bold text-[#0F172A]">{viewedProfile.followingCount}</span>{' '}
                <span className="text-[#64748B]">following</span>
              </button>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Tabs */}
      {isLocked ? (
        <GlassCard>
          <EmptyState
            icon={Lock}
            title="This account is private"
            description="Send a follow request to see their posts, reels, and updates."
          />
        </GlassCard>
      ) : (
        <>
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
            <button
              onClick={() => setActiveTab('posts')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-semibold transition-colors ${
                activeTab === 'posts'
                  ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
                  : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
              }`}
            >
              <Grid3X3 className="w-4 h-4" />
              Posts ({posts.length})
            </button>
            <button
              onClick={() => setActiveTab('reels')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-semibold transition-colors ${
                activeTab === 'reels'
                  ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
                  : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
              }`}
            >
              <Film className="w-4 h-4" />
              Reels ({reels.length})
            </button>
            {isOwnProfile && (
              <button
                onClick={() => setActiveTab('saved')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-semibold transition-colors ${
                  activeTab === 'saved'
                    ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
                    : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
                }`}
              >
                <Bookmark className="w-4 h-4" />
                Saved ({savedPosts.length})
              </button>
            )}
          </div>

          {activeTab === 'posts' && (
            <MediaGrid items={posts} emptyLabel="No posts shared yet." />
          )}

          {activeTab === 'reels' &&
            (reels.length === 0 ? (
              <GlassCard className="p-10 text-center text-sm text-[#64748B]">
                No reels uploaded yet.
              </GlassCard>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {reels.map((r) => (
                  <Link
                    key={r.id}
                    to="/reels"
                    className="aspect-[9/14] rounded-3xl overflow-hidden bg-slate-900 border border-[#E2E8F0]"
                  >
                    <video
                      src={r.video_url}
                      muted
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  </Link>
                ))}
              </div>
            ))}

          {activeTab === 'saved' && isOwnProfile && (
            <MediaGrid items={savedPosts} emptyLabel="No saved posts yet." />
          )}
        </>
      )}

      {/* Edit Profile Modal */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Profile">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="relative cursor-pointer">
              <Avatar
                src={avatarFile ? URL.createObjectURL(avatarFile) : viewedProfile.avatar_url}
                name={editForm.full_name || editForm.username}
                size="lg"
              />
              <span className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-[#2563EB] text-white ring-2 ring-[#FFFFFF]">
                <Camera className="w-3.5 h-3.5" />
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            <p className="text-xs text-[#64748B]">Tap avatar to upload a new profile photo</p>
          </div>

          <Input
            label="Full name"
            value={editForm.full_name}
            onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
          />
          <Input
            label="Username"
            value={editForm.username}
            onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
          />
          <TextArea
            label="Bio"
            rows={3}
            value={editForm.bio}
            onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
          />

          <label className="flex items-center justify-between p-3 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#0F172A]">Private Account</p>
              <p className="text-xs text-[#64748B]">
                Approve follow requests before people see your posts
              </p>
            </div>
            <input
              type="checkbox"
              checked={editForm.is_private}
              onChange={(e) => setEditForm({ ...editForm, is_private: e.target.checked })}
              className="w-4 h-4 accent-[#2563EB]"
            />
          </label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setShowEdit(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>

      {/* Followers / Following Modal */}
      <Modal
        isOpen={followModal.open}
        onClose={() => setFollowModal({ open: false, mode: 'followers', users: [] })}
        title={followModal.mode === 'followers' ? 'Followers' : 'Following'}
      >
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {followModal.users.length === 0 ? (
            <p className="text-xs text-[#64748B] text-center py-6">List is empty.</p>
          ) : (
            followModal.users.map((u) => (
              <Link
                key={u.id}
                to={`/profile/${u.username}`}
                onClick={() => setFollowModal({ open: false, mode: 'followers', users: [] })}
                className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[#F1F5F9]"
              >
                <Avatar src={u.avatar_url} name={u.full_name || u.username} size="sm" />
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{u.full_name || u.username}</p>
                  <p className="text-xs text-[#64748B]">@{u.username}</p>
                </div>
              </Link>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}

function MediaGrid({ items, emptyLabel }) {
  if (!items.length) {
    return (
      <GlassCard className="p-10 text-center text-sm text-[#64748B]">{emptyLabel}</GlassCard>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
      {items.map((post) => {
        const thumb = Array.isArray(post.media_urls) ? post.media_urls[0] : null;
        return (
          <div
            key={post.id}
            className="relative aspect-square rounded-3xl overflow-hidden bg-[#FFFFFF] border border-[#E2E8F0] flex items-center justify-center p-4"
          >
            {thumb ? (
              <img
                src={thumb}
                alt={post.caption || 'Post'}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <p className="text-xs text-[#0F172A] line-clamp-5 text-center">{post.caption}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
