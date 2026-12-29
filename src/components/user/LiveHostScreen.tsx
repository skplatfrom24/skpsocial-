import React, { useEffect, useState } from 'react';
import { Eye, Gift, Globe, Users, Send, X, Radio } from 'lucide-react';
import { auth, sendLiveRoomMessageToFirestore, subscribeLiveRoomMessages } from '../../lib/firebase.ts';
import type { GiftItem } from '../../types/skp.ts';
import type { ActiveLiveSession } from './CreatePostModal.tsx';

interface LiveMessage {
  id: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export function LiveHostScreen({
  session,
  gifts,
  onEndLive,
}: {
  session: ActiveLiveSession;
  gifts: GiftItem[];
  onEndLive: (stats: { durationSec: number; peakViewers: number; giftsEarned: number }) => Promise<void>;
}) {
  const [seconds, setSeconds] = useState(0);
  const [viewers, setViewers] = useState(1);
  const [peakViewers, setPeakViewers] = useState(1);
  const [giftsEarned, setGiftsEarned] = useState(0);
  const [giftTicker, setGiftTicker] = useState<Array<{ id: string; text: string }>>([]);
  const [messages, setMessages] = useState<LiveMessage[]>([
    {
      id: 'sys-welcome',
      senderName: 'SKP Live',
      text: `You are live: "${session.title}". Say hello to your viewers!`,
      createdAt: session.startedAt,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [ending, setEnding] = useState(false);

  // Elapsed timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Gentle live viewer count update while host is live
  useEffect(() => {
    const id = window.setInterval(() => {
      setViewers((prev) => {
        const next = Math.max(1, prev + (Math.random() > 0.35 ? 1 : 0));
        setPeakViewers((pk) => Math.max(pk, next));
        return next;
      });
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  // Real-time Firestore live room messages via onSnapshot when signed in
  useEffect(() => {
    if (!auth.currentUser) return;
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribeLiveRoomMessages(session.id, (items) => {
        if (items.length > 0) setMessages(items);
      });
    } catch {
      // Gracefully keep local state chat if rules/auth aren't active
    }
    return () => {
      if (unsub) unsub();
    };
  }, [session.id]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    const newMsg: LiveMessage = {
      id: `lm-${Date.now()}`,
      senderName: `${session.hostName} (Host)`,
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev.slice(-39), newMsg]);
    if (auth.currentUser) {
      sendLiveRoomMessageToFirestore(session.id, text).catch(() => {});
    }
  };

  const handleHighlightGift = (gift: GiftItem) => {
    setGiftsEarned((total) => total + gift.coinCost);
    const id = `gt-${Date.now()}`;
    setGiftTicker((prev) => [{ id, text: `${gift.name} (+${gift.coinCost} coins)` }, ...prev].slice(0, 3));
  };

  const handleEnd = async () => {
    setEnding(true);
    try {
      await onEndLive({ durationSec: Math.max(1, seconds), peakViewers, giftsEarned });
    } finally {
      setEnding(false);
    }
  };

  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col">
      {/* Subtle Live Studio Backdrop */}
      <div
        className="absolute inset-0 opacity-45 pointer-events-none"
        style={{ background: 'radial-gradient(circle at top right, #EC4899 0%, #5B3FF6 45%, #0F172A 100%)' }}
      />

      {/* Top Bar */}
      <header className="relative z-10 px-4 py-3 flex items-center justify-between gap-3 bg-black/35 backdrop-blur border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={session.hostAvatar}
            alt={session.hostName}
            className="w-10 h-10 rounded-full object-cover object-top border-2 border-[#EC4899] shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 text-[10px] font-bold uppercase tracking-wide">
                <Radio className="w-3 h-3" /> Live
              </span>
              <span className="text-xs font-semibold tabular-nums text-white/90">
                {String(mins).padStart(2, '0')}:{String(rem).padStart(2, '0')}
              </span>
            </div>
            <p className="text-sm font-bold truncate mt-0.5">{session.title}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 text-xs font-semibold tabular-nums">
            <Eye className="w-3.5 h-3.5" /> {viewers}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 text-xs font-medium capitalize">
            {session.privacy === 'public' ? <Globe className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
            {session.privacy}
          </span>
          <button
            type="button"
            disabled={ending}
            onClick={handleEnd}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold disabled:opacity-60"
          >
            <X className="w-3.5 h-3.5" /> {ending ? 'Ending...' : 'End Live'}
          </button>
        </div>
      </header>

      {/* Main Live Area */}
      <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Stage + Gift Ticker */}
        <div className="lg:col-span-7 flex flex-col justify-between p-4 min-h-0">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/40 backdrop-blur text-xs font-semibold tabular-nums">
              <Gift className="w-4 h-4 text-pink-400" />
              <span>Gifts earned: {giftsEarned} coins</span>
            </div>
          </div>

          <div className="my-auto text-center space-y-3 py-8">
            <div className="w-28 h-28 mx-auto rounded-full p-1 bg-gradient-to-tr from-[#7C3AED] to-[#EC4899] shadow-xl">
              <img
                src={session.hostAvatar}
                alt={session.hostName}
                className="w-full h-full rounded-full object-cover object-top"
              />
            </div>
            <h2 className="text-xl font-display font-bold">{session.hostName}</h2>
            <p className="text-xs text-white/75">Broadcasting live · {session.privacy === 'public' ? 'Open to everyone' : 'Followers only'}</p>
          </div>

          {/* Gift Ticker Bar */}
          <div className="space-y-2">
            {giftTicker.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {giftTicker.map((g) => (
                  <div
                    key={g.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#7C3AED]/90 to-[#EC4899]/90 text-xs font-semibold shadow-sm"
                  >
                    <Gift className="w-3.5 h-3.5" /> {g.text}
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {gifts.slice(0, 5).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleHighlightGift(g)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  {g.name} · {g.coinCost}c
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Chat Panel */}
        <aside className="lg:col-span-5 bg-black/40 backdrop-blur border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col min-h-[240px] max-h-[45vh] lg:max-h-none">
          <div className="px-4 py-2.5 border-b border-white/10 text-xs font-bold uppercase tracking-wider text-white/80">
            Live Chat
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {messages.map((m) => (
              <div key={m.id} className="text-xs leading-relaxed">
                <span className="font-bold text-pink-300">{m.senderName}: </span>
                <span className="text-white/95">{m.text}</span>
              </div>
            ))}
          </div>
          <form onSubmit={handleSendChat} className="p-3 border-t border-white/10 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Say something to viewers..."
              className="flex-1 bg-white/10 border border-white/15 rounded-full px-4 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-pink-400/50"
            />
            <button
              type="submit"
              aria-label="Send live message"
              className="p-2.5 rounded-full skp-gradient-btn text-white"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
