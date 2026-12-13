import React, { useEffect, useState } from 'react';
import { Check, Search, Users, MessageSquarePlus } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Avatar } from '../common/Avatar';
import {
  createDirectChat,
  createGroupChat,
  searchProfilesForChat,
} from '../../services/messagingService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function NewChatModal({ isOpen, onClose, onCreated }) {
  const { user, isSupabaseConfigured } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState('direct'); // 'direct' | 'group'
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    if (!isOpen || !user || !isSupabaseConfigured) return;
    let active = true;
    setLoading(true);
    searchProfilesForChat(query, user.id)
      .then((res) => {
        if (active) setUsers(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, query, user, isSupabaseConfigured]);

  const handleDirectStart = async (targetUserId) => {
    setSubmitting(true);
    try {
      const convId = await createDirectChat(targetUserId);
      onCreated(convId);
      onClose();
    } catch (err) {
      showToast(err.message || 'Unable to start conversation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGroupCreate = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) {
      showToast('Please enter a group name.', 'error');
      return;
    }
    if (selectedIds.length === 0) {
      showToast('Select at least one member for the group.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const convId = await createGroupChat({
        name: groupName,
        description: groupDescription,
        memberIds: selectedIds,
      });
      setGroupName('');
      setGroupDescription('');
      setSelectedIds([]);
      onCreated(convId);
      onClose();
      showToast('Group created!', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to create group.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Start a Conversation"
      subtitle="Message someone directly or launch a new group space"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F1F5F9] border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setMode('direct')}
            className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-colors ${
              mode === 'direct' ? 'bg-[#2563EB] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <MessageSquarePlus className="w-4 h-4" />
            Direct Chat
          </button>
          <button
            type="button"
            onClick={() => setMode('group')}
            className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-colors ${
              mode === 'group' ? 'bg-[#2563EB] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <Users className="w-4 h-4" />
            New Group
          </button>
        </div>

        {mode === 'group' && (
          <div className="space-y-3">
            <Input
              label="Group name"
              placeholder="Design Squad, Weekend Trip..."
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
            <Input
              label="Description (optional)"
              placeholder="What is this group about?"
              value={groupDescription}
              onChange={(e) => setGroupDescription(e.target.value)}
            />
          </div>
        )}

        <Input
          icon={Search}
          placeholder="Search people by name or username..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
          {loading ? (
            <p className="text-xs text-[#64748B] py-4 text-center">Searching users...</p>
          ) : users.length === 0 ? (
            <p className="text-xs text-[#64748B] py-6 text-center">
              No users found. Register another account to test multi-user messaging.
            </p>
          ) : (
            users.map((u) => {
              const isSelected = selectedIds.includes(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    mode === 'direct' ? handleDirectStart(u.id) : toggleMember(u.id)
                  }
                  className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl border transition-colors text-left ${
                    isSelected
                      ? 'cs-active-chat'
                      : 'bg-[#FAFAFA] hover:bg-[#F1F5F9] border-[#E2E8F0]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={u.avatar_url}
                      name={u.full_name || u.username}
                      size="sm"
                      isOnline={u.is_online}
                      showStatus
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {u.full_name || u.username}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">@{u.username}</p>
                    </div>
                  </div>
                  {mode === 'group' && (
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'border-[#CBD5E1]'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {mode === 'group' && (
          <Button
            onClick={handleGroupCreate}
            loading={submitting}
            className="w-full"
          >
            Create Group ({selectedIds.length} selected)
          </Button>
        )}
      </div>
    </Modal>
  );
}
