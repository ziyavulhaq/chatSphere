import React, { useState } from 'react';
import { ImagePlus, MapPin, X } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Input, TextArea } from '../common/Input';
import { Button } from '../common/Button';
import { createPost } from '../../services/socialService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateUploadFile } from '../../utils/validators';

export function CreatePostModal({ isOpen, onClose, onCreated }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleFiles = (fileList) => {
    const picked = Array.from(fileList || []);
    const valid = [];
    const urls = [];

    for (const f of picked) {
      const err = validateUploadFile(f, 'image');
      if (err) {
        showToast(err, 'error');
        continue;
      }
      valid.push(f);
      urls.push(URL.createObjectURL(f));
    }

    setFiles((prev) => [...prev, ...valid].slice(0, 6));
    setPreviews((prev) => [...prev, ...urls].slice(0, 6));
  };

  const removeAt = (idx) => {
    URL.revokeObjectURL(previews[idx]);
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!caption.trim() && files.length === 0) {
      showToast('Add a caption or at least one image.', 'error');
      return;
    }
    if (!user) {
      showToast('Please sign in to publish a post.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createPost({
        userId: user.id,
        caption,
        files,
        location,
      });
      previews.forEach((u) => URL.revokeObjectURL(u));
      setFiles([]);
      setPreviews([]);
      setCaption('');
      setLocation('');
      onCreated?.(created);
      onClose();
      showToast('Post published!', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to create post.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create a Post"
      subtitle="Upload up to 6 photos, write a caption, and tag with #hashtags"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextArea
          label="Caption"
          rows={3}
          placeholder="What's on your mind? Add #hashtags to appear in Explore..."
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />

        <Input
          label="Location (optional)"
          icon={MapPin}
          placeholder="San Francisco, CA"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#0F172A]">
            Photos ({files.length}/6)
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {previews.map((url, idx) => (
              <div key={url} className="relative aspect-square rounded-2xl overflow-hidden border border-[#E2E8F0]">
                <img src={url} alt="Upload" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  className="absolute top-1.5 right-1.5 p-1 rounded-full bg-[#0F172A]/75 text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {files.length < 6 && (
              <label className="aspect-square rounded-2xl border-2 border-dashed border-[#E2E8F0] hover:border-[#2563EB] bg-[#FAFAFA] flex flex-col items-center justify-center cursor-pointer transition-colors">
                <ImagePlus className="w-6 h-6 text-[#2563EB]" />
                <span className="text-[11px] text-[#64748B] mt-1">Add Photos</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => handleFiles(e.target.files)}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Share Post
          </Button>
        </div>
      </form>
    </Modal>
  );
}
