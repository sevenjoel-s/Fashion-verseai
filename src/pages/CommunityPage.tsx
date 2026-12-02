import React, { useEffect, useState } from 'react';
import { Heart, MessageSquare, Flag, Plus, Users, X, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FASHION_CATEGORIES } from '../data/fashionCatalog';
import { buildGarmentIllustrationSvg } from '../lib/fashionSvg';
import {
  addPostComment,
  listCommunityPosts,
  listPostComments,
  newId,
  saveOwnedDoc,
  togglePostLike,
} from '../services/firestoreService';
import type { CommunityPostDoc } from '../types/fashion';
import type { PublicRoute } from '../components/PublicNavbar';

export function CommunityPage({ onNavigate }: { onNavigate: (route: PublicRoute) => void }) {
  const { user, userProfile, notify } = useApp();
  const [posts, setPosts] = useState<CommunityPostDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<string>(FASHION_CATEGORIES[0]);
  const [garmentType, setGarmentType] = useState('Jackets');
  const [submitting, setSubmitting] = useState(false);

  const [activePost, setActivePost] = useState<CommunityPostDoc | null>(null);
  const [comments, setComments] = useState<{ id: string; authorName: string; body: string }[]>([]);
  const [commentText, setCommentText] = useState('');

  const [reportTarget, setReportTarget] = useState<CommunityPostDoc | null>(null);
  const [reportReason, setReportReason] = useState('');

  const loadPosts = async () => {
    setLoading(true);
    try {
      const data = await listCommunityPosts(40);
      setPosts(data);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not load community gallery.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPosts();
  }, []);

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userProfile) {
      onNavigate('auth');
      return;
    }
    setSubmitting(true);
    try {
      const postId = newId('pst');
      const previewSvg = buildGarmentIllustrationSvg({
        garmentType,
        primaryColor: '#8A2BE2',
        secondaryColor: '#0B1B4B',
        accentColor: '#FF2D95',
      });
      await saveOwnedDoc('communityPosts', postId, {
        authorId: user.uid,
        authorName: userProfile.displayName,
        title: title.trim().slice(0, 140),
        caption: caption.trim().slice(0, 1500),
        category,
        previewSvg,
        likesCount: 0,
        commentsCount: 0,
        visibility: 'public',
      });
      notify('success', 'Shared to the Fashion Verse Community.');
      setShowCreate(false);
      setTitle('');
      setCaption('');
      await loadPosts();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (post: CommunityPostDoc) => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    try {
      const liked = await togglePostLike(post.id, user.uid);
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, likesCount: Math.max(0, p.likesCount + (liked ? 1 : -1)) } : p))
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not update like.');
    }
  };

  const openComments = async (post: CommunityPostDoc) => {
    setActivePost(post);
    try {
      const list = await listPostComments(post.id);
      setComments(list);
    } catch {
      setComments([]);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userProfile || !activePost || !commentText.trim()) return;
    try {
      await addPostComment(activePost.id, user.uid, userProfile.displayName, commentText.trim());
      setCommentText('');
      const list = await listPostComments(activePost.id);
      setComments(list);
      setPosts((prev) =>
        prev.map((p) => (p.id === activePost.id ? { ...p, commentsCount: p.commentsCount + 1 } : p))
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to post comment.');
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reportTarget || !reportReason.trim()) return;
    try {
      await saveOwnedDoc('reports', newId('rep'), {
        reporterId: user.uid,
        targetType: 'post',
        targetId: reportTarget.id,
        reason: reportReason.trim().slice(0, 500),
        status: 'open',
      });
      notify('success', 'Report submitted for moderation review.');
      setReportTarget(null);
      setReportReason('');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to submit report.');
    }
  };

  const visiblePosts = posts.filter((p) => categoryFilter === 'All' || p.category === categoryFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#FF2D95]">Public Creator Showcase</p>
          <h1 className="text-3xl font-display font-bold mt-1">Fashion Community Gallery</h1>
          <p className="text-sm text-slate-400 mt-1">
            Private studio designs stay private. Only explicitly published looks appear here.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            aria-label="Filter community posts"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#0B1B4B]/70 border border-white/15 text-sm text-white"
          >
            <option value="All">All Categories</option>
            {FASHION_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => (user ? setShowCreate(true) : onNavigate('auth'))}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Share Design
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-2xl border border-white/10 bg-[#0B1B4B]/30" />
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0B1B4B]/30 p-12 text-center space-y-4">
          <Users className="w-8 h-8 text-[#FF2D95] mx-auto" />
          <h2 className="text-lg font-display font-bold">Community Gallery Awaits Your First Look</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Share a public concept look to receive feedback and likes from fellow designers.
          </p>
          <button
            type="button"
            onClick={() => (user ? setShowCreate(true) : onNavigate('auth'))}
            className="px-5 py-2.5 rounded-xl bg-[#8A2BE2] text-white text-sm font-semibold cursor-pointer"
          >
            Share First Look
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePosts.map((post) => (
            <article key={post.id} className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                {post.previewSvg && (
                  <div
                    className="rounded-xl overflow-hidden border border-white/10 bg-[#060D24] max-h-56 flex items-center justify-center"
                    dangerouslySetInnerHTML={{ __html: post.previewSvg }}
                  />
                )}
                <div className="text-xs font-mono text-[#00D4FF]">{post.category}</div>
                <h3 className="font-display font-bold text-lg">{post.title}</h3>
                {post.caption && <p className="text-xs text-slate-300">{post.caption}</p>}
                <div className="text-xs text-slate-400">By {post.authorName}</div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleLike(post)}
                    className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#FF2D95] font-mono tabular-nums cursor-pointer"
                  >
                    <Heart className="w-4 h-4" />
                    {post.likesCount}
                  </button>
                  <button
                    type="button"
                    onClick={() => openComments(post)}
                    className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#00D4FF] font-mono tabular-nums cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {post.commentsCount}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? setReportTarget(post) : onNavigate('auth'))}
                  aria-label="Report post"
                  className="text-slate-500 hover:text-rose-400 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handlePublishPost} className="max-w-lg w-full rounded-2xl border border-white/15 bg-[#0B1B4B] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl">Share Public Look</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Look Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Neo-Couture Indigo Trench"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                  >
                    {FASHION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Garment Preview</label>
                  <select
                    value={garmentType}
                    onChange={(e) => setGarmentType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                  >
                    <option value="Jackets">Jackets</option>
                    <option value="Dresses">Dresses</option>
                    <option value="Pants">Pants</option>
                    <option value="Bags">Bags</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Design Notes</label>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Share fabric inspiration, silhouette notes, or styling story..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish to Community'}
            </button>
          </form>
        </div>
      )}

      {activePost && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border border-white/15 bg-[#0B1B4B] p-6 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Comments · {activePost.title}</h2>
              <button type="button" onClick={() => setActivePost(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2.5">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No comments yet. Start the critique.</p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="rounded-lg border border-white/10 bg-[#060D24]/80 p-3">
                    <div className="text-xs font-semibold text-[#00D4FF]">{c.authorName}</div>
                    <p className="text-xs text-slate-200 mt-1">{c.body}</p>
                  </div>
                ))
              )}
            </div>
            {user ? (
              <form onSubmit={handleAddComment} className="flex gap-2 pt-2 border-t border-white/10">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write constructive feedback..."
                  className="flex-1 px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-[#F4B400] text-[#060D24] font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            ) : (
              <button type="button" onClick={() => onNavigate('auth')} className="text-xs text-[#F4B400] underline cursor-pointer">
                Sign in to leave a comment
              </button>
            )}
          </div>
        </div>
      )}

      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleReport} className="max-w-md w-full rounded-2xl border border-white/15 bg-[#0B1B4B] p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">Report Content</h2>
            <textarea
              required
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Explain why this post violates community guidelines..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setReportTarget(null)} className="px-4 py-2 rounded-lg border border-white/15 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-rose-500 text-white text-xs font-semibold cursor-pointer">
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
