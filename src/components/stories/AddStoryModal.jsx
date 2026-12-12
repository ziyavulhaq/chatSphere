import React, { useState } from 'react';
import { ImagePlus, Sparkles } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { createStory } from '../../services/storiesService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateUploadFile } from '../../utils/validators';

const STORY_EMOJIS = ['', '✨', '🔥', '💜', '🎉', '🌙', '💫', '🎧'];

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
    if (!file || !user) return;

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
          <label className="flex flex-col items-center justify-center h-60 rounded-3xl border-2 border-dashed border-white/15 hover:border-[#8957FF]/60 bg-[#130C26]/70 cursor-pointer transition-colors">
            <ImagePlus className="w-10 h-10 text-[#8957FF] mb-2" />
            <p className="text-sm font-medium text-white">Choose a photo or short video</p>
            <p className="text-xs text-[#A79DBB] mt-1">JPG, PNG, WebP, MP4 or WebM</p>
            <input
              type="file"
              accept="image/*,video/*"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
          </label>
        ) : (
          <div className="relative rounded-3xl overflow-hidden bg-black/50 max-h-72 flex items-center justify-center border border-white/10">
            {file?.type.startsWith('video/') ? (
              <video src={preview} controls className="max-h-72 w-full object-contain" />
            ) : (
              <img src={preview} alt="Story preview" className="max-h-72 w-full object-contain" />
            )}
            {emoji && (
              <span className="absolute top-4 right-4 text-4xl drop-shadow-lg">{emoji}</span>
            )}
            <label className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl cs-glass-strong text-xs text-white cursor-pointer">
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
          <label className="text-xs font-medium text-[#A79DBB] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#E64BAA]" />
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
                    ? 'cs-active-chat text-white'
                    : 'bg-[#130C26] border-white/10 text-[#A79DBB] hover:text-white'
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
