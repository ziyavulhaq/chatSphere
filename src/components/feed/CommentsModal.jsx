import React, { useEffect, useState } from 'react';
import { Heart, Reply, Send } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Avatar } from '../common/Avatar';
import { addComment, fetchComments, toggleCommentLike } from '../../services/socialService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatRelativeTime } from '../../utils/formatters';

export function CommentsModal({ isOpen, onClose, post = null, reel = null, onCommentAdded }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [replyTarget, setReplyTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const postId = post?.id || null;
  const reelId = reel?.id || null;
  const ownerId = post?.user_id || reel?.user_id;

  useEffect(() => {
    if (!isOpen || (!postId && !reelId) || !user) return;
    setLoading(true);
    fetchComments({ postId, reelId, currentUserId: user.id })
      .then(setComments)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isOpen, postId, reelId, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || !user) return;
    setSubmitting(true);
    try {
      const added = await addComment({
        postId,
        reelId,
        ownerId,
        userId: user.id,
        content: text,
        parentId: replyTarget?.id || null,
      });
      setComments((prev) => [...prev, added]);
      setText('');
      setReplyTarget(null);
      onCommentAdded?.(postId || reelId);
    } catch (err) {
      showToast(err.message || 'Unable to post comment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikeComment = async (comment) => {
    if (!user) return;
    const nextLiked = !comment.isLiked;
    setComments((prev) =>
      prev.map((c) =>
        c.id === comment.id
          ? {
              ...c,
              isLiked: nextLiked,
              likes_count: Math.max((c.likes_count || 0) + (nextLiked ? 1 : -1), 0),
            }
          : c
      )
    );
    await toggleCommentLike(comment.id, user.id, comment.isLiked);
  };

  const topLevel = comments.filter((c) => !c.parent_id);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parent_id) {
      if (!acc[c.parent_id]) acc[c.parent_id] = [];
      acc[c.parent_id].push(c);
    }
    return acc;
  }, {});

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Comments" maxWidth="max-w-lg">
      <div className="space-y-4">
        <div className="max-h-80 overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <p className="text-xs text-[#64748B] text-center py-6">Loading comments...</p>
          ) : topLevel.length === 0 ? (
            <p className="text-xs text-[#64748B] text-center py-6">
              No comments yet. Start the conversation!
            </p>
          ) : (
            topLevel.map((c) => (
              <div key={c.id} className="space-y-2">
                <CommentItem
                  comment={c}
                  onLike={() => handleLikeComment(c)}
                  onReply={() => setReplyTarget(c)}
                />
                {(repliesByParent[c.id] || []).map((reply) => (
                  <div key={reply.id} className="pl-8">
                    <CommentItem
                      comment={reply}
                      onLike={() => handleLikeComment(reply)}
                      onReply={() => setReplyTarget(c)}
                    />
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        {replyTarget && (
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#2563EB]">
            <span>Replying to @{replyTarget.author?.username}</span>
            <button onClick={() => setReplyTarget(null)} className="hover:underline">
              Cancel
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={replyTarget ? 'Write a reply...' : 'Add a comment...'}
            className="flex-1 rounded-2xl bg-[#FAFAFA] border border-[#E2E8F0] px-4 py-2.5 text-xs text-[#0F172A] placeholder-[#64748B] outline-none focus:border-[#2563EB]"
          />
          <button
            type="submit"
            disabled={!text.trim() || submitting}
            className="p-2.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-40 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </Modal>
  );
}

function CommentItem({ comment, onLike, onReply }) {
  return (
    <div className="flex items-start gap-2.5">
      <Avatar
        src={comment.author?.avatar_url}
        name={comment.author?.username}
        size="xs"
      />
      <div className="flex-1 min-w-0 rounded-2xl bg-[#F1F5F9] border border-[#E2E8F0] px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#0F172A]">@{comment.author?.username}</span>
          <span className="text-[10px] text-[#64748B]">{formatRelativeTime(comment.created_at)}</span>
        </div>
        <p className="text-xs text-[#0F172A] mt-0.5 break-words">{comment.content}</p>
        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#64748B]">
          <button
            onClick={onLike}
            className={`inline-flex items-center gap-1 ${
              comment.isLiked ? 'text-rose-600' : 'hover:text-[#0F172A]'
            }`}
          >
            <Heart className={`w-3 h-3 ${comment.isLiked ? 'fill-current' : ''}`} />
            {comment.likes_count || 0}
          </button>
          <button onClick={onReply} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
            <Reply className="w-3 h-3" />
            Reply
          </button>
        </div>
      </div>
    </div>
  );
}
