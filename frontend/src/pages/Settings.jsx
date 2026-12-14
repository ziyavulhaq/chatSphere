import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ban,
  Bell,
  KeyRound,
  LogOut,
  Save,
  Shield,
  User,
} from 'lucide-react';
import { GlassCard } from '../components/common/GlassCard';
import { Input, TextArea } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Avatar } from '../components/common/Avatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateUserPassword } from '../services/authService';
import { fetchBlockedUsers, unblockUser } from '../services/reelsExploreService';
import { validatePassword, validateUsername, validateWebsiteUrl } from '../utils/validators';

export default function Settings() {
  const { user, profile, patchProfile, signOut, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [account, setAccount] = useState({
    full_name: '',
    username: '',
    bio: '',
    website: '',
  });
  const [privacy, setPrivacy] = useState({
    is_private: false,
    show_online_status: true,
    show_read_receipts: true,
  });
  const [notifPrefs, setNotifPrefs] = useState({
    messages: true,
    likes: true,
    comments: true,
    follows: true,
    stories: true,
    groups: true,
  });

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const loadBlocked = useCallback(async () => {
    if (!user || !isSupabaseConfigured) return;
    try {
      const list = await fetchBlockedUsers(user.id);
      setBlockedUsers(list);
    } catch {
      // ignore if empty
    }
  }, [user, isSupabaseConfigured]);

  useEffect(() => {
    if (profile) {
      setAccount({
        full_name: profile.full_name || '',
        username: profile.username || '',
        bio: profile.bio || '',
        website: profile.website || '',
      });
      setPrivacy({
        is_private: Boolean(profile.is_private),
        show_online_status: profile.show_online_status !== false,
        show_read_receipts: profile.show_read_receipts !== false,
      });
      if (profile.notification_preferences) {
        setNotifPrefs((prev) => ({ ...prev, ...profile.notification_preferences }));
      }
    }
    loadBlocked();
  }, [profile, loadBlocked]);

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to save account settings.', 'error');
      return;
    }
    const userErr = validateUsername(account.username);
    if (userErr) {
      showToast(userErr, 'error');
      return;
    }
    const urlErr = validateWebsiteUrl(account.website);
    if (urlErr) {
      showToast(urlErr, 'error');
      return;
    }

    setSavingAccount(true);
    try {
      await patchProfile({
        full_name: account.full_name.trim(),
        username: account.username.trim(),
        bio: account.bio.trim(),
        website: account.website.trim(),
      });
      showToast('Account details updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not save account details.', 'error');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSavePrivacyAndNotifs = async (nextPrivacy, nextNotifs) => {
    try {
      await patchProfile({
        ...nextPrivacy,
        notification_preferences: nextNotifs,
      });
      showToast('Preferences saved.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update preferences.', 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    const passErr = validatePassword(newPassword);
    if (passErr) {
      showToast(passErr, 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await updateUserPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to update password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleUnblock = async (blockedId) => {
    try {
      await unblockUser(user.id, blockedId);
      setBlockedUsers((prev) => prev.filter((b) => b.blocked_id !== blockedId));
      showToast('User unblocked.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const controlsDisabled = !isSupabaseConfigured || !user;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-display font-bold text-[#0F172A]">Settings &amp; Privacy</h1>
        <p className="text-xs text-[#64748B] mt-0.5">
          Manage your ChatSphere account, visibility, security, notifications, and blocked users
        </p>
      </div>

      {/* Edit Account */}
      <GlassCard className="p-6 space-y-4">
        <h2 className="font-display font-semibold text-base text-[#0F172A] flex items-center gap-2">
          <User className="w-4 h-4 text-[#2563EB]" />
          Edit Account
        </h2>
        <form onSubmit={handleSaveAccount} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Full name"
              value={account.full_name}
              onChange={(e) => setAccount({ ...account, full_name: e.target.value })}
            />
            <Input
              label="Username"
              value={account.username}
              onChange={(e) => setAccount({ ...account, username: e.target.value })}
            />
          </div>
          <Input
            label="Website"
            type="url"
            placeholder="https://yoursite.com"
            value={account.website}
            onChange={(e) => setAccount({ ...account, website: e.target.value })}
          />
          <TextArea
            label="Bio"
            rows={3}
            value={account.bio}
            onChange={(e) => setAccount({ ...account, bio: e.target.value })}
          />
          <div className="flex justify-end">
            <Button type="submit" loading={savingAccount} disabled={controlsDisabled}>
              <Save className="w-4 h-4" />
              Save Account
            </Button>
          </div>
        </form>
      </GlassCard>

      {/* Privacy & Profile Visibility */}
      <GlassCard className="p-6 space-y-4">
        <h2 className="font-display font-semibold text-base text-[#0F172A] flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#2563EB]" />
          Profile Visibility &amp; Privacy
        </h2>

        <div className="space-y-3">
          <ToggleRow
            title="Private Account"
            description="Only approved followers can view your posts, stories, and reels."
            checked={privacy.is_private}
            disabled={controlsDisabled}
            onChange={(val) => {
              const next = { ...privacy, is_private: val };
              setPrivacy(next);
              handleSavePrivacyAndNotifs(next, notifPrefs);
            }}
          />
          <ToggleRow
            title="Show Online Status"
            description="Let contacts see when you are active on ChatSphere."
            checked={privacy.show_online_status}
            disabled={controlsDisabled}
            onChange={(val) => {
              const next = { ...privacy, show_online_status: val };
              setPrivacy(next);
              handleSavePrivacyAndNotifs(next, notifPrefs);
            }}
          />
          <ToggleRow
            title="Read Receipts"
            description="Display read indicators when you open incoming messages."
            checked={privacy.show_read_receipts}
            disabled={controlsDisabled}
            onChange={(val) => {
              const next = { ...privacy, show_read_receipts: val };
              setPrivacy(next);
              handleSavePrivacyAndNotifs(next, notifPrefs);
            }}
          />
        </div>
      </GlassCard>

      {/* Notification Preferences */}
      <GlassCard className="p-6 space-y-4">
        <h2 className="font-display font-semibold text-base text-[#0F172A] flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#2563EB]" />
          Notification Preferences
        </h2>

        <div className="grid sm:grid-cols-2 gap-3">
          {[
            ['messages', 'Direct & Group Messages'],
            ['likes', 'Post & Reel Likes'],
            ['comments', 'Comments & Replies'],
            ['follows', 'New Followers & Requests'],
            ['stories', 'Story Reactions & Replies'],
            ['groups', 'Group Invitations'],
          ].map(([key, label]) => (
            <ToggleRow
              key={key}
              title={label}
              checked={Boolean(notifPrefs[key])}
              disabled={controlsDisabled}
              onChange={(val) => {
                const next = { ...notifPrefs, [key]: val };
                setNotifPrefs(next);
                handleSavePrivacyAndNotifs(privacy, next);
              }}
            />
          ))}
        </div>
      </GlassCard>

      {/* Change Password */}
      <GlassCard className="p-6 space-y-4">
        <h2 className="font-display font-semibold text-base text-[#0F172A] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#2563EB]" />
          Change Password
        </h2>
        <form onSubmit={handlePasswordChange} className="grid sm:grid-cols-2 gap-4 items-end">
          <Input
            label="New password"
            type="password"
            placeholder="Minimum 8 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Input
            label="Confirm new password"
            type="password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={savingPassword} disabled={controlsDisabled}>
              Update Password
            </Button>
          </div>
        </form>
      </GlassCard>

      {/* Blocked Users */}
      <GlassCard className="p-6 space-y-4">
        <h2 className="font-display font-semibold text-base text-[#0F172A] flex items-center gap-2">
          <Ban className="w-4 h-4 text-rose-600" />
          Blocked Users ({blockedUsers.length})
        </h2>
        {blockedUsers.length === 0 ? (
          <p className="text-xs text-[#64748B]">You have not blocked any users.</p>
        ) : (
          <div className="space-y-2">
            {blockedUsers.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0]"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    src={row.blocked?.avatar_url}
                    name={row.blocked?.full_name || row.blocked?.username}
                    size="sm"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {row.blocked?.full_name || row.blocked?.username}
                    </p>
                    <p className="text-xs text-[#64748B]">@{row.blocked?.username}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleUnblock(row.blocked_id)}
                >
                  Unblock
                </Button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Sign Out */}
      <GlassCard className="p-6 flex items-center justify-between">
        <div>
          <h3 className="font-display font-semibold text-sm text-[#0F172A]">Session</h3>
          <p className="text-xs text-[#64748B]">
            Signed in as {user?.email || 'Not signed in'}
          </p>
        </div>
        <Button variant="danger" onClick={handleLogout}>
          <LogOut className="w-4 h-4" />
          Log Out
        </Button>
      </GlassCard>
    </div>
  );
}

function ToggleRow({ title, description, checked, disabled = false, onChange }) {
  return (
    <label
      className={`flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] transition-colors ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-[#F1F5F9]'
      }`}
    >
      <div>
        <p className="text-sm font-medium text-[#0F172A]">{title}</p>
        {description && <p className="text-xs text-[#64748B] mt-0.5">{description}</p>}
      </div>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[#2563EB] shrink-0 disabled:cursor-not-allowed"
      />
    </label>
  );
}
