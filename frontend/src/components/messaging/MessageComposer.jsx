import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Mic,
  Paperclip,
  Send,
  Smile,
  Square,
  Video,
  X,
} from 'lucide-react';
import { validateUploadFile } from '../../utils/validators';
import { useToast } from '../../context/ToastContext';

const EMOJI_PALETTE = [
  '😀', '😂', '🥰', '😍', '🤩', '😎', '🥳', '🤔',
  '🙌', '🔥', '✨', '💙', '💖', '🎉', '👍', '👏',
  '🙏', '💯', '🚀', '🎵', '📸', '🌙', '⚡', '🫶',
];

export function MessageComposer({
  onSendMessage,
  onTyping,
  replyTo,
  onCancelReply,
  editingMessage,
  onCancelEdit,
  sending,
}) {
  const { showToast } = useToast();
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  const imageInputRef = useRef(null);
  const docInputRef = useRef(null);
  const videoInputRef = useRef(null);

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.content || '');
    }
  }, [editingMessage]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFilePick = (file, kind) => {
    if (!file) return;
    const err = validateUploadFile(file, kind);
    if (err) {
      showToast(err, 'error');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    if (kind === 'image' || kind === 'video') {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl('');
    }
    setShowAttachMenu(false);
  };

  const clearAttachment = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
  };

  const handleSubmit = async () => {
    if (sending) return;
    if (!text.trim() && !selectedFile) return;

    const ok = await onSendMessage({
      content: text,
      file: selectedFile,
    });
    if (ok !== false) {
      setText('');
      clearAttachment();
      setShowEmojis(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const startVoiceRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Voice recording is not supported in this browser.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(timerRef.current);
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (blob.size > 0) {
          const audioFile = new File([blob], `voice-${Date.now()}.webm`, {
            type: 'audio/webm',
          });
          await onSendMessage({ content: '', file: audioFile });
        }
        setRecording(false);
        setRecordSeconds(0);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      showToast('Microphone permission denied.', 'error');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
    }
  };

  return (
    <div className="shrink-0 border-t border-[#E2E8F0] bg-[#FFFFFF] p-3 sm:p-4 space-y-2.5">
      {/* Reply / Edit Banner */}
      {(replyTo || editingMessage) && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-[#2563EB]">
              {editingMessage
                ? 'Editing message'
                : `Replying to ${replyTo.sender?.full_name || replyTo.sender?.username || 'User'}`}
            </p>
            <p className="text-[#64748B] truncate">
              {editingMessage
                ? editingMessage.content
                : replyTo.content || `Attachment (${replyTo.message_type})`}
            </p>
          </div>
          <button
            onClick={() => {
              if (editingMessage) {
                onCancelEdit();
                setText('');
              } else {
                onCancelReply();
              }
            }}
            className="p-1 text-[#64748B] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Selected File Preview */}
      {selectedFile && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0]">
          <div className="flex items-center gap-3 min-w-0">
            {previewUrl && selectedFile.type.startsWith('image/') ? (
              <img src={previewUrl} alt="Attachment" className="w-12 h-12 rounded-xl object-cover" />
            ) : previewUrl && selectedFile.type.startsWith('video/') ? (
              <video src={previewUrl} className="w-12 h-12 rounded-xl object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] flex items-center justify-center text-[#2563EB]">
                <FileText className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#0F172A] truncate">{selectedFile.name}</p>
              <p className="text-[11px] text-[#64748B]">Ready to send</p>
            </div>
          </div>
          <button onClick={clearAttachment} className="p-1 text-[#64748B] hover:text-[#0F172A]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Composer Bar */}
      <div className="relative flex items-end gap-2">
        {/* Emoji Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowEmojis((p) => !p);
              setShowAttachMenu(false);
            }}
            title="Add emoji"
            className="p-2.5 rounded-2xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] border border-[#E2E8F0] transition-colors"
          >
            <Smile className="w-5 h-5" />
          </button>

          {showEmojis && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowEmojis(false)}
              />
              <div className="absolute bottom-full mb-2.5 left-0 z-30 w-64 p-3 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-glass grid grid-cols-8 gap-1.5">
                {EMOJI_PALETTE.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setText((prev) => prev + emoji)}
                    className="text-lg hover:scale-125 transition-transform p-0.5"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Attachment Menu Button */}
        {!editingMessage && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowAttachMenu((p) => !p);
                setShowEmojis(false);
              }}
              title="Attach media or document"
              className="p-2.5 rounded-2xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] border border-[#E2E8F0] transition-colors"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            {showAttachMenu && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowAttachMenu(false)}
                />
                <div className="absolute bottom-full mb-2.5 left-0 z-30 w-44 p-1.5 rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-glass space-y-1">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[#0F172A] hover:bg-[#F1F5F9] text-left"
                  >
                    <ImageIcon className="w-4 h-4 text-[#2563EB]" />
                    Upload Image
                  </button>
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[#0F172A] hover:bg-[#F1F5F9] text-left"
                  >
                    <Video className="w-4 h-4 text-[#2563EB]" />
                    Upload Video
                  </button>
                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[#0F172A] hover:bg-[#F1F5F9] text-left"
                  >
                    <FileText className="w-4 h-4 text-[#2563EB]" />
                    Share Document
                  </button>
                </div>
              </>
            )}

            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFilePick(e.target.files?.[0], 'image');
                e.target.value = '';
              }}
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                handleFilePick(e.target.files?.[0], 'video');
                e.target.value = '';
              }}
            />
            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,.txt,.doc,.docx,.xls,.xlsx,.zip"
              className="hidden"
              onChange={(e) => {
                handleFilePick(e.target.files?.[0], 'document');
                e.target.value = '';
              }}
            />
          </div>
        )}

        {/* Text Input or Recording Status */}
        {recording ? (
          <div className="flex-1 flex items-center justify-between px-4 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span>Recording voice message... {recordSeconds}s</span>
            </div>
            <button
              type="button"
              onClick={stopVoiceRecording}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-600 text-white font-semibold"
            >
              <Square className="w-3 h-3 fill-current" />
              Send Voice
            </button>
          </div>
        ) : (
          <textarea
            rows={1}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              onTyping?.();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
            className="flex-1 max-h-32 min-h-[42px] rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 px-4 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none resize-none transition-colors"
          />
        )}

        {/* Voice / Send Buttons */}
        {!editingMessage && !recording && !text.trim() && !selectedFile ? (
          <button
            type="button"
            onClick={startVoiceRecording}
            title="Record voice message"
            className="p-2.5 rounded-2xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] border border-[#E2E8F0] transition-colors"
          >
            <Mic className="w-5 h-5" />
          </button>
        ) : (
          !recording && (
            <button
              type="button"
              disabled={sending || (!text.trim() && !selectedFile)}
              onClick={handleSubmit}
              title="Send message"
              className="p-2.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-40 transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          )
        )}
      </div>
    </div>
  );
}
