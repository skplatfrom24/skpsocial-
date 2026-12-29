import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Image as ImageIcon,
  Video,
  MapPin,
  Smile,
  UserPlus,
  Globe,
  Users,
  Lock,
  Film,
  Radio,
  FileText,
  Play,
  Pause,
  Upload,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase.ts';
import { apiRequest } from '../../lib/api.ts';
import type { FeedPost, ReelItem, SessionUser } from '../../types/skp.ts';
import type { ToastItem } from '../shared/UiPrimitives.tsx';

export interface ActiveLiveSession {
  id: string;
  title: string;
  privacy: 'public' | 'followers';
  hostId: string;
  hostName: string;
  hostAvatar: string;
  startedAt: string;
}

type ModalTab = 'post' | 'reel' | 'live';
type PostPrivacy = 'public' | 'followers' | 'only_me';

const FEELING_OPTIONS = ['Happy', 'Blessed', 'Excited', 'Grateful', 'Creative', 'Relaxed', 'Inspired'];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function CreatePostModal({
  open,
  user,
  onClose,
  onUserChange,
  onPostPublished,
  onReelPublished,
  onLiveStarted,
  onToast,
}: {
  open: boolean;
  user: SessionUser | null;
  onClose: () => void;
  onUserChange: (u: SessionUser) => void;
  onPostPublished: () => Promise<void>;
  onReelPublished: () => Promise<void>;
  onLiveStarted: (session: ActiveLiveSession) => void;
  onToast: (tone: ToastItem['tone'], text: string) => void;
}) {
  const [tab, setTab] = useState<ModalTab>('post');
  const [submitting, setSubmitting] = useState(false);

  // Tab 1 — Post state
  const [postText, setPostText] = useState('');
  const [postImages, setPostImages] = useState<string[]>([]);
  const [postVideoUrl, setPostVideoUrl] = useState<string>('');
  const [postPrivacy, setPostPrivacy] = useState<PostPrivacy>('public');
  const [activeTool, setActiveTool] = useState<'location' | 'feeling' | 'tag' | null>(null);
  const [location, setLocation] = useState('');
  const [feeling, setFeeling] = useState('');
  const [tagged, setTagged] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);
  const postVideoInputRef = useRef<HTMLInputElement>(null);

  // Tab 2 — Reel state
  const [reelVideoUrl, setReelVideoUrl] = useState('');
  const [reelFileName, setReelFileName] = useState('');
  const [reelDuration, setReelDuration] = useState(0);
  const [reelPlaying, setReelPlaying] = useState(false);
  const [reelCaption, setReelCaption] = useState('');
  const reelVideoRef = useRef<HTMLVideoElement>(null);
  const reelInputRef = useRef<HTMLInputElement>(null);

  // Tab 3 — Live state
  const [liveTitle, setLiveTitle] = useState('');
  const [livePrivacy, setLivePrivacy] = useState<'public' | 'followers'>('public');

  useEffect(() => {
    if (!open) return;
    setTab('post');
  }, [open]);

  if (!open) return null;

  const resetAll = () => {
    setPostText('');
    setPostImages([]);
    setPostVideoUrl('');
    setPostPrivacy('public');
    setActiveTool(null);
    setLocation('');
    setFeeling('');
    setTagged('');
    setReelVideoUrl('');
    setReelFileName('');
    setReelDuration(0);
    setReelPlaying(false);
    setReelCaption('');
    setLiveTitle('');
    setLivePrivacy('public');
  };

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handlePostImagesPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    const remaining = Math.max(0, 6 - postImages.length);
    files.slice(0, remaining).forEach((file) => {
      if (file.size > 4 * 1024 * 1024) {
        onToast('error', `${file.name} is larger than 4 MB.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPostImages((prev) => (prev.length < 6 ? [...prev, reader.result as string] : prev));
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handlePostVideoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('video/')) return;
    if (file.size > 8 * 1024 * 1024) {
      onToast('error', 'Please pick a short video clip under 8 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPostVideoUrl(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleReelVideoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('video/')) {
      onToast('error', 'Please select a valid video file.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      onToast('error', 'For fast upload preview, choose a video under 8 MB.');
      e.target.value = '';
      return;
    }
    setReelFileName(file.name);
    setReelPlaying(false);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setReelVideoUrl(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleReelPlayback = () => {
    const el = reelVideoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setReelPlaying(true);
    } else {
      el.pause();
      setReelPlaying(false);
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim() && postImages.length === 0 && !postVideoUrl) {
      onToast('error', 'Write something or attach a photo/video first.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ post: FeedPost; user: SessionUser; warning?: string | null }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({
          type: 'create_post',
          payload: {
            caption: postText.trim(),
            images: postImages,
            videoUrl: postVideoUrl || undefined,
            privacy: postPrivacy,
            location: location.trim() || undefined,
            feeling: feeling || undefined,
            tagged: tagged.trim() || undefined,
          },
        }),
      });
      // Mirror to Firestore "posts" collection when Firebase Auth session is active
      if (auth.currentUser) {
        setDoc(
          doc(db, 'posts', res.post.id),
          {
            ...res.post,
            authorUid: auth.currentUser.uid,
            updatedAt: res.post.createdAt,
          },
          { merge: true }
        ).catch(() => {});
      }
      onUserChange(res.user);
      await onPostPublished();
      resetAll();
      onClose();
      onToast(res.warning ? 'info' : 'success', res.warning ? `Post published with mask (${res.warning})` : 'Post published.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reelVideoUrl && !reelCaption.trim()) {
      onToast('error', 'Upload a vertical video or write a caption.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ reel: ReelItem; user: SessionUser; cloudinaryStatus?: string }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({
          type: 'create_reel',
          payload: {
            caption: reelCaption.trim() || reelFileName.replace(/\.[^.]+$/, '') || 'New Reel',
            videoUrl: reelVideoUrl || undefined,
            durationSec: reelDuration || 15,
          },
        }),
      });
      // Mirror to Firestore "reels" collection when Firebase Auth session is active
      if (auth.currentUser) {
        setDoc(
          doc(db, 'reels', res.reel.id),
          {
            ...res.reel,
            authorUid: auth.currentUser.uid,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        ).catch(() => {});
      }
      onUserChange(res.user);
      await onReelPublished();
      resetAll();
      onClose();
      onToast(
        'success',
        res.cloudinaryStatus === 'not_configured'
          ? 'Reel published (add Cloudinary keys in Admin Section 35 for cloud transcoding).'
          : 'Reel published to Reels feed.'
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to publish reel.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveTitle.trim()) {
      onToast('error', 'Please give your live a title.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ liveSession: ActiveLiveSession; user: SessionUser }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({
          type: 'start_live',
          payload: { title: liveTitle.trim(), privacy: livePrivacy },
        }),
      });
      onUserChange(res.user);
      resetAll();
      onClose();
      onLiveStarted(res.liveSession);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to start live stream.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Create Post"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-purple-100 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {user?.avatarUrl && (
              <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover object-top" />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-display font-bold text-zinc-900 dark:text-slate-100 leading-tight">
                Create Post
              </h2>
              {user && <p className="text-[11px] text-zinc-500 truncate">{user.name}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-zinc-500 hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Tabs: Post · Reel · Live */}
        <div className="grid grid-cols-3 border-b border-zinc-100 dark:border-slate-800 bg-purple-50/40 dark:bg-slate-950/40 shrink-0">
          {[
            { id: 'post' as ModalTab, label: 'Post', icon: FileText },
            { id: 'reel' as ModalTab, label: 'Reel', icon: Film },
            { id: 'live' as ModalTab, label: 'Live', icon: Radio },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative py-3 flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'text-[#7C3AED] dark:text-purple-400 bg-white dark:bg-slate-900'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 ${t.id === 'live' && active ? 'text-[#EC4899]' : ''}`} />
                <span>{t.label}</span>
                {active && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[3px]"
                    style={{ background: 'linear-gradient(90deg, #7C3AED 0%, #EC4899 100%)' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Bodies */}
        <div className="p-5 overflow-y-auto flex-1">
          {/* TAB 1: POST */}
          {tab === 'post' && (
            <form onSubmit={handlePublishPost} className="space-y-4">
              {/* Privacy Selector */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-500">Audience</span>
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-slate-800">
                  {[
                    { id: 'public' as PostPrivacy, label: 'Public', icon: Globe },
                    { id: 'followers' as PostPrivacy, label: 'Followers', icon: Users },
                    { id: 'only_me' as PostPrivacy, label: 'Only Me', icon: Lock },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = postPrivacy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPostPrivacy(opt.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-white dark:bg-slate-900 text-[#7C3AED] shadow-sm'
                            : 'text-zinc-600 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Metadata Chips */}
              {(location || feeling || tagged) && (
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {feeling && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 dark:bg-pink-950/40 text-[#DB2777] font-medium">
                      <Smile className="w-3 h-3" /> Feeling {feeling}
                      <button type="button" onClick={() => setFeeling('')} aria-label="Remove feeling">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {location && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#7C3AED] font-medium">
                      <MapPin className="w-3 h-3" /> {location}
                      <button type="button" onClick={() => setLocation('')} aria-label="Remove location">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {tagged && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium">
                      <UserPlus className="w-3 h-3" /> with {tagged}
                      <button type="button" onClick={() => setTagged('')} aria-label="Remove tag">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                </div>
              )}

              {/* Large Textarea */}
              <textarea
                rows={4}
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="What's on your mind? Share an update..."
                className="w-full px-3.5 py-3 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/30 resize-none"
              />

              {/* Multiple Photo Upload Grid Preview */}
              {postImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {postImages.map((src, idx) => (
                    <div key={idx} className="relative rounded-xl overflow-hidden aspect-square bg-zinc-100 dark:bg-slate-800 border border-zinc-200 dark:border-slate-700">
                      <img src={src} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPostImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove photo"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/85"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Attached Video Preview */}
              {postVideoUrl && (
                <div className="relative rounded-xl overflow-hidden bg-black border border-zinc-200 dark:border-slate-700">
                  <video src={postVideoUrl} controls className="w-full max-h-56 object-contain" />
                  <button
                    type="button"
                    onClick={() => setPostVideoUrl('')}
                    aria-label="Remove video"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Hidden file pickers */}
              <input ref={photoInputRef} type="file" accept="image/*" multiple onChange={handlePostImagesPicked} className="hidden" />
              <input ref={postVideoInputRef} type="file" accept="video/*" onChange={handlePostVideoPicked} className="hidden" />

              {/* Icons Row: Photo, Video, Location, Feeling, Tag */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 bg-zinc-50/70 dark:bg-slate-800/40">
                <span className="text-xs font-medium text-zinc-500 hidden sm:inline">Add to post</span>
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                  >
                    <ImageIcon className="w-4 h-4" /> Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => postVideoInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Video className="w-4 h-4" /> Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTool(activeTool === 'location' ? null : 'location')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-purple-700 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/30"
                  >
                    <MapPin className="w-4 h-4" /> Location
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTool(activeTool === 'feeling' ? null : 'feeling')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                  >
                    <Smile className="w-4 h-4" /> Feeling
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTool(activeTool === 'tag' ? null : 'tag')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                  >
                    <UserPlus className="w-4 h-4" /> Tag
                  </button>
                </div>
              </div>

              {/* Inline Tool Popovers */}
              {activeTool === 'location' && (
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Add location (e.g., Dhaka, Bangladesh)"
                  className="w-full px-3.5 py-2 text-xs rounded-lg border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                />
              )}
              {activeTool === 'feeling' && (
                <div className="flex flex-wrap gap-1.5">
                  {FEELING_OPTIONS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        setFeeling(f);
                        setActiveTool(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        feeling === f
                          ? 'border-[#EC4899] bg-pink-50 text-[#DB2777]'
                          : 'border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              )}
              {activeTool === 'tag' && (
                <input
                  type="text"
                  value={tagged}
                  onChange={(e) => setTagged(e.target.value)}
                  placeholder="Tag friends (e.g., Riya, Ayesha)"
                  className="w-full px-3.5 py-2 text-xs rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-slate-700 text-zinc-700 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white skp-gradient-btn disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish Post'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: REEL */}
          {tab === 'reel' && (
            <form onSubmit={handlePublishReel} className="space-y-4">
              <input ref={reelInputRef} type="file" accept="video/*" onChange={handleReelVideoPicked} className="hidden" />

              {!reelVideoUrl ? (
                <button
                  type="button"
                  onClick={() => reelInputRef.current?.click()}
                  className="w-full h-60 rounded-2xl border-2 border-dashed border-purple-300 dark:border-purple-800 bg-purple-50/40 dark:bg-purple-950/20 flex flex-col items-center justify-center gap-2 text-center hover:bg-purple-50 dark:hover:bg-purple-950/35 transition-colors px-4"
                >
                  <span className="w-12 h-12 rounded-2xl skp-gradient-btn text-white flex items-center justify-center">
                    <Upload className="w-6 h-6" />
                  </span>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-slate-100">
                    Upload vertical video
                  </p>
                  <p className="text-xs text-zinc-500">MP4, WebM, or MOV · 9:16 recommended (max 8 MB preview)</p>
                </button>
              ) : (
                <div className="relative mx-auto max-w-[230px] aspect-[9/16] max-h-[300px] rounded-2xl overflow-hidden bg-black border border-purple-200 dark:border-purple-800">
                  <video
                    ref={reelVideoRef}
                    src={reelVideoUrl}
                    playsInline
                    loop
                    onLoadedMetadata={(e) => setReelDuration(e.currentTarget.duration || 0)}
                    onPause={() => setReelPlaying(false)}
                    onPlay={() => setReelPlaying(true)}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={toggleReelPlayback}
                    aria-label={reelPlaying ? 'Pause preview' : 'Play preview'}
                    className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition-colors"
                  >
                    <span className="w-12 h-12 rounded-full bg-white/90 text-[#7C3AED] flex items-center justify-center shadow-lg">
                      {reelPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </span>
                  </button>
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] font-semibold text-white">
                    <span className="px-2 py-0.5 rounded bg-black/60 tabular-nums">{formatDuration(reelDuration)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setReelVideoUrl('');
                        setReelFileName('');
                        setReelDuration(0);
                        setReelPlaying(false);
                      }}
                      className="px-2 py-0.5 rounded bg-rose-600/90 hover:bg-rose-600"
                    >
                      Replace
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-slate-400 mb-1">Caption</label>
                <input
                  type="text"
                  value={reelCaption}
                  onChange={(e) => setReelCaption(e.target.value)}
                  placeholder="Write a caption..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-slate-700 text-zinc-700 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white skp-gradient-btn disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish Reel'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: LIVE */}
          {tab === 'live' && (
            <form onSubmit={handleStartLive} className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border border-pink-100 dark:border-slate-800 flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl skp-gradient-btn text-white flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-900 dark:text-slate-100">Go Live with Your Followers</p>
                  <p className="text-xs text-zinc-600 dark:text-slate-400">
                    Connect in real time with live chat, viewer count, and gift ticker.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">Live Title</label>
                <input
                  type="text"
                  required
                  value={liveTitle}
                  onChange={(e) => setLiveTitle(e.target.value)}
                  placeholder="Give your live a title..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1.5">Privacy</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'public' as const, label: 'Public', desc: 'Anyone on SKP can join', icon: Globe },
                    { id: 'followers' as const, label: 'Followers', desc: 'Only your followers', icon: Users },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = livePrivacy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLivePrivacy(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? 'border-[#7C3AED] bg-purple-50/70 dark:bg-purple-950/30'
                            : 'border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-slate-100">
                          <Icon className="w-3.5 h-3.5 text-[#7C3AED]" />
                          {opt.label}
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-slate-700 text-zinc-700 dark:text-slate-300 hover:bg-zinc-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white skp-gradient-btn disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  <Radio className="w-4 h-4" />
                  {submitting ? 'Starting...' : 'Start Live'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
