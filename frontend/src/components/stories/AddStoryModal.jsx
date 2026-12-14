import React, { useState } from 'react';
import { ImagePlus, Sparkles } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { createStory } from '../../services/storiesService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateUploadFile } from '../../utils/validators';

const STORY_EMOJIS = ['', '✨', '🔥', '💙', '🎉', '🌙', '💫', '🎧'];

export function AddStoryModal({ isOpen, onClose, onCreated }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [caption, setCaption] = useState('');
  const [emoji, setEmoji] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleFile = (picked) => {
    if (!picked) return;
    const isVideo = picked.type.startsWith('video/');
    const err = validateUploadFile(picked, isVideo ? 'video' : 'image');
    if (err) {
      showToast(err, 'error');
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      showToast('Please select a photo or video.', 'error');
      return;
    }
    if (!user) {
      showToast('Please sign in to publish a story.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await createStory({
        userId: user.id,
        file,
        caption,
        emojiOverlay: emoji,
      });
      showToast('Story published! Expires in 24 hours.', 'success');
      setFile(null);
      setPreview('');
      setCaption('');
      setEmoji('');
      onCreated?.();
      onClose();
    } catch (err) {
      showToast(err.message || 'Unable to publish story.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Share a Story"
      subtitle="Photos and short videos remain visible for 24 hours"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!preview ? (
          <label className="flex flex-col items-center justify-center h-60 rounded-3xl border-2 border-dashed border-[#E2E8F0] hover:border-[#2563EB] bg-[#FAFAFA] cursor-pointer transition-colors">
            <ImagePlus className="w-10 h-10 text-[#2563EB] mb-2" />
            <p className="text-sm font-medium text-[#0F172A]">Choose a photo or short video</p>
            <p className="text-xs text-[#64748B] mt-1">JPG, PNG, WebP, MP4 or WebM</p>
            <input
              type="file"
              accept="image/*,video/*"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
          </label>
        ) : (
          <div className="relative rounded-3xl overflow-hidden bg-slate-950 max-h-72 flex items-center justify-center border border-[#E2E8F0]">
            {file?.type.startsWith('video/') ? (
              <video src={preview} controls className="max-h-72 w-full object-contain" />
            ) : (
              <img src={preview} alt="Story preview" className="max-h-72 w-full object-contain" />
            )}
            {emoji && (
              <span className="absolute top-4 right-4 text-4xl">{emoji}</span>
            )}
            <label className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs font-medium text-[#0F172A] cursor-pointer">
              Change media
              <input
                type="file"
                accept="image/*,video/*"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="hidden"
              />
            </label>
          </div>
        )}

        <Input
          label="Caption (optional)"
          placeholder="Add a caption to your story..."
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#0F172A] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
            Mood Emoji Sticker
          </label>
          <div className="flex flex-wrap gap-2">
            {STORY_EMOJIS.map((em) => (
              <button
                key={em || 'none'}
                type="button"
                onClick={() => setEmoji(em)}
                className={`px-3 py-1.5 rounded-xl text-sm border transition-colors ${
                  emoji === em
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-[#2563EB] font-medium'
                    : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {em || 'None'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!file} loading={submitting}>
            Publish Story
          </Button>
        </div>
      </form>
    </Modal>
  );
}
