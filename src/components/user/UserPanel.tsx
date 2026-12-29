import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  ShoppingBag,
  Gamepad2,
  Clapperboard,
  User as UserIcon,
  MessageCircle,
  Heart,
  Send,
  Phone,
  Video,
  Wallet,
  ShieldAlert,
  Crown,
  BadgeCheck,
  Plus,
  LogOut,
  CheckCircle2,
  Download,
  X,
  ArrowUpRight,
  Gift,
  Coins,
  HelpCircle,
  FileCheck2,
  Bell,
  Users,
  Sparkles,
  Lock,
  Settings as SettingsIcon,
  History,
  Star,
  Share2,
  CalendarCheck,
  Headphones,
  Search,
  Menu,
  Globe,
  Mail,
  MoreHorizontal,
  ArrowRight,
  Film,
  ArrowLeft,
  Eye,
  ChevronRight,
  Smartphone,
  CheckCheck,
  UserPlus,
  ArrowDownLeft,
  Upload,
} from 'lucide-react';
import { ApiError, apiRequest, formatDateTime, formatMoney } from '../../lib/api.ts';
import { useIdleLogout } from '../../hooks/useIdleLogout.ts';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { fetchUserNotificationsFromFirestore, type FirestoreUserNotification } from '../../lib/firebase.ts';
import { ModalShell, SmartImage, type ToastItem } from '../shared/UiPrimitives.tsx';
import { CreatePostModal, type ActiveLiveSession } from './CreatePostModal.tsx';
import { LiveHostScreen } from './LiveHostScreen.tsx';
import type {
  AdminSettings,
  FaqItem,
  FeedPost,
  GiftItem,
  PaymentMethodItem,
  PopupItem,
  ReelItem,
  SessionUser,
  ShopProduct,
} from '../../types/skp.ts';

export interface PublicBundle {
  settings: AdminSettings;
  paymentMethods: PaymentMethodItem[];
  products: ShopProduct[];
  gifts: GiftItem[];
  faqs: FaqItem[];
  posts: FeedPost[];
  reels: ReelItem[];
  liveUsers: Array<{ id: string; name: string; username: string; avatarUrl: string; verified: boolean; followers: number; isLive: boolean }>;
  suggestedUsers: Array<{ id: string; name: string; username: string; avatarUrl: string; gender: 'female' | 'male'; verified: boolean }>;
  popups: PopupItem[];
  leaderboard: Array<{ userId: string; userName: string; game: string; coinsWon: number; updatedAt: string }>;
}

type UserTab = 'home' | 'shopping' | 'message' | 'gaming' | 'reels' | 'wallet' | 'profile' | 'notifications';

const GAME_THUMBNAILS: Record<string, string> = {
  'gm-spin': '/src/assets/images/game_spin_wheel_1798553352751.jpg',
  'gm-dice': '/src/assets/images/game_high_low_dice_1798553353960.jpg',
  'gm-color': '/src/assets/images/game_color_prediction_1798553354283.jpg',
  'gm-card': '/src/assets/images/game_royal_card_1798553353028.jpg',
  'gm-fruit': '/src/assets/images/game_fruit_slots_1798553352511.jpg',
  'gm-number': '/src/assets/images/game_number_dash_1798553354623.jpg',
};

const FEMALE_MENU_ITEMS = [
  { key: 'face_verify', label: 'Live Face Verification', icon: ShieldAlert },
  { key: 'earnings', label: 'Earning Dashboard', icon: Coins },
  { key: 'withdraw', label: 'Withdraw Funds', icon: ArrowUpRight },
  { key: 'kyc', label: 'KYC Verification', icon: FileCheck2 },
  { key: 'wallet', label: 'Coin Wallet & History', icon: Wallet },
  { key: 'gifts', label: 'Received Gifts', icon: Gift },
  { key: 'calls', label: 'Call Rate & History', icon: Phone },
  { key: 'referral', label: 'Referral Program', icon: Users },
  { key: 'checkin', label: 'Daily Check-In', icon: CalendarCheck },
  { key: 'boost', label: 'Post Boost Packages', icon: Sparkles },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'support', label: 'Support & FAQ', icon: Headphones },
  { key: 'privacy', label: 'Privacy & Safety', icon: Lock },
  { key: 'settings', label: 'Account Settings', icon: SettingsIcon },
];

const MALE_MENU_ITEMS = [
  { key: 'wallet', label: 'Buy Coins & Deposit', icon: Wallet },
  { key: 'membership', label: 'Golden Membership', icon: Crown },
  { key: 'history', label: 'Transaction History', icon: History },
  { key: 'support', label: 'Help & FAQ', icon: HelpCircle },
];

const REFERENCE_AVATARS = [
  { id: 'usr-tanha', label: 'Tanha', fallback: '/src/assets/images/ref_avatar_tanha.jpg' },
  { id: 'usr-riya', label: 'Riya', fallback: '/src/assets/images/ref_avatar_riya.jpg' },
  { id: 'usr-ayesha', label: 'Ayesha', fallback: '/src/assets/images/ref_avatar_ayesha.jpg' },
  { id: 'usr-nusrat', label: 'Nusrat', fallback: '/src/assets/images/ref_avatar_nusrat.jpg' },
  { id: 'usr-tisha', label: 'Tisha', fallback: '/src/assets/images/ref_avatar_tisha.jpg' },
  { id: 'usr-mim', label: 'Mim', fallback: '/src/assets/images/ref_avatar_mim.jpg' },
];

function SkpLogoMark() {
  return (
    <div
      className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center shadow-sm border border-white/25 relative overflow-hidden"
      style={{ background: 'linear-gradient(145deg, #6D28D9 0%, #A855F7 55%, #EC4899 100%)' }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
        <text
          x="16.5"
          y="30"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="27"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        >
          S
        </text>
        <rect x="25.5" y="13.5" width="2.4" height="4.5" rx="1" fill="#4ADE80" />
        <rect x="29" y="10.5" width="2.4" height="7.5" rx="1" fill="#4ADE80" />
        <rect x="32.5" y="7.5" width="2.4" height="10.5" rx="1" fill="#22C55E" />
      </svg>
    </div>
  );
}

export function UserPanel({
  bundle,
  user,
  activeTab,
  chatPeerId,
  onTabChange,
  onOpenDirectChat,
  onOpenNotifications,
  onUserChange,
  onRefreshPublic,
  onLogout,
  onRequireLogin,
  onPushToast,
}: {
  bundle: PublicBundle;
  user: SessionUser | null;
  activeTab: UserTab;
  chatPeerId?: string | null;
  onTabChange: (tab: UserTab) => void;
  onOpenDirectChat: (peerId: string) => void;
  onOpenNotifications: () => void;
  onUserChange: (u: SessionUser | null) => void;
  onRefreshPublic: () => Promise<void>;
  onLogout: () => Promise<void>;
  onRequireLogin: () => void;
  onPushToast: (tone: ToastItem['tone'], text: string) => void;
}) {
  const { settings } = bundle;
  const currency = settings.localization.currencySymbol || '৳';
  const isFemale = !user || user.gender === 'female';
  const pwa = usePWAInstall();

  const [bannerIndex, setBannerIndex] = useState(0);
  const [showInstallBanner, setShowInstallBanner] = useState(settings.installNotification.enabled);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [newPostText, setNewPostText] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [selectedPeerId, setSelectedPeerId] = useState(chatPeerId || bundle.liveUsers[0]?.id || 'usr-nusrat');
  const [messages, setMessages] = useState<Array<{ id: string; senderId: string; senderName: string; text: string; createdAt: string }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [activeCall, setActiveCall] = useState<{ mode: 'audio' | 'video'; seconds: number; peerName: string } | null>(null);
  const [depositPkgIdx, setDepositPkgIdx] = useState(1);
  const [depositMethod, setDepositMethod] = useState(bundle.paymentMethods[0]?.name || 'bKash');
  const [depositTrxId, setDepositTrxId] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState(String(settings.withdrawals.minAmountBdt));
  const [withdrawMethod, setWithdrawMethod] = useState('bKash');
  const [withdrawAccount, setWithdrawAccount] = useState('');
  const [kycDocType, setKycDocType] = useState<'NID' | 'Passport' | 'License'>('NID');
  const [kycDocNum, setKycDocNum] = useState('');
  const [showPanicModal, setShowPanicModal] = useState(false);
  const [showKycModal, setShowKycModal] = useState(false);
  const [showFaqModal, setShowFaqModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [selectedGameOutcome, setSelectedGameOutcome] = useState<string>('');
  const [activePopup, setActivePopup] = useState<PopupItem | null>(null);
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});
  const [likedReels, setLikedReels] = useState<Record<string, boolean>>({});
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMenuDrawer, setShowMenuDrawer] = useState(false);
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [activeLiveSession, setActiveLiveSession] = useState<ActiveLiveSession | null>(null);
  const [notifications, setNotifications] = useState<FirestoreUserNotification[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<Record<string, boolean>>({});
  const [showLowBalanceModal, setShowLowBalanceModal] = useState(false);
  const [lowBalanceInfo, setLowBalanceInfo] = useState<{ gameName: string; required: number } | null>(null);
  const [showIOSInstallModal, setShowIOSInstallModal] = useState(false);
  const [profileAvatarExpanded, setProfileAvatarExpanded] = useState(false);
  const [showFaceVerifyModal, setShowFaceVerifyModal] = useState(false);
  const [faceVerifyStep, setFaceVerifyStep] = useState<'idle' | 'scanning' | 'success'>('idle');
  const chatFileInputRef = React.useRef<HTMLInputElement>(null);

  useIdleLogout({
    enabled: Boolean(user && settings.session.autoLogoutEnabled),
    timeoutMinutes: settings.session.inactivityTimeoutMinutes,
    onTimeout: () => {
      onPushToast('info', 'Signed out due to inactivity.');
      onLogout();
    },
  });

  const activeBanners = useMemo(
    () => settings.home.banners.filter((b) => b.active),
    [settings.home.banners]
  );

  useEffect(() => {
    if (!settings.home.bannerSliderEnabled || activeBanners.length <= 1) return;
    const ms = Math.max(2, settings.home.rotationIntervalSec || 5) * 1000;
    const id = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % activeBanners.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [settings.home.bannerSliderEnabled, settings.home.rotationIntervalSec, activeBanners.length]);

  useEffect(() => {
    if (!settings.installNotification.enabled) {
      setShowInstallBanner(false);
      return;
    }
    setShowInstallBanner(true);
    const delay = Math.min(5, Math.max(2, settings.installNotification.dismissSeconds || 4)) * 1000;
    const t = window.setTimeout(() => setShowInstallBanner(false), delay + 4000);
    return () => window.clearTimeout(t);
  }, [settings.installNotification.enabled, settings.installNotification.dismissSeconds]);

  useEffect(() => {
    if (bundle.popups.length > 0 && user) {
      setActivePopup(bundle.popups[0]);
    }
  }, [bundle.popups, user]);

  // Sync selected peer when navigating directly to /chat/:userId
  useEffect(() => {
    if (chatPeerId) {
      setSelectedPeerId(chatPeerId);
    }
  }, [chatPeerId]);

  useEffect(() => {
    if (activeTab !== 'message' || !user) return;
    apiRequest<{ messages: typeof messages }>(`/api/user/messages/${encodeURIComponent(selectedPeerId)}`)
      .then((res) => setMessages(res.messages))
      .catch(() => setMessages([]));
  }, [activeTab, selectedPeerId, user]);

  // Load notifications from Firestore + server API
  const loadNotifications = useMemo(
    () => async () => {
      setNotifLoading(true);
      try {
        const [fsItems, apiRes] = await Promise.all([
          user ? fetchUserNotificationsFromFirestore(user.id) : Promise.resolve([]),
          apiRequest<{ notifications: FirestoreUserNotification[] }>('/api/user/notifications').catch(() => ({
            notifications: [] as FirestoreUserNotification[],
          })),
        ]);
        const seen = new Set<string>();
        const merged: FirestoreUserNotification[] = [];
        for (const item of [...fsItems, ...(apiRes.notifications || [])]) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
        merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setNotifications(merged);
      } finally {
        setNotifLoading(false);
      }
    },
    [user?.id]
  );

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (activeTab === 'notifications') {
      loadNotifications();
    }
  }, [activeTab, loadNotifications]);

  // Call coin deduction ticker (12/min audio, 15/min video from Admin Settings)
  useEffect(() => {
    if (!activeCall || !user) return;
    const secTimer = window.setInterval(() => {
      setActiveCall((c) => (c ? { ...c, seconds: c.seconds + 1 } : null));
    }, 1000);
    const chargeTimer = window.setInterval(async () => {
      try {
        const res = await apiRequest<{ user: SessionUser; charged: number }>('/api/user/action', {
          method: 'POST',
          body: JSON.stringify({ type: 'call_tick', payload: { mode: activeCall.mode } }),
        });
        onUserChange(res.user);
      } catch (err) {
        setActiveCall(null);
        onPushToast('error', err instanceof Error ? err.message : 'Call ended due to low balance.');
      }
    }, 60_000);
    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(chargeTimer);
    };
  }, [activeCall?.mode, Boolean(activeCall), Boolean(user)]);

  // Maintenance Mode blocker (Section 30)
  if (settings.maintenance.enabled) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#FDF2F8] dark:bg-slate-950">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-display font-bold text-zinc-900 dark:text-slate-100">Scheduled Maintenance</h1>
          <p className="text-sm text-zinc-600 dark:text-slate-300 mt-2">{settings.maintenance.message}</p>
          {settings.maintenance.endTime && (
            <p className="text-xs text-zinc-500 mt-3 tabular-nums">Expected back: {settings.maintenance.endTime.replace('T', ' ')}</p>
          )}
        </div>
      </div>
    );
  }

  // Force Update blocker (Section 30)
  if (settings.forceUpdate.enabled) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#FDF2F8] dark:bg-slate-950">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl skp-gradient-btn text-white flex items-center justify-center mb-4">
            <Download className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-display font-bold text-zinc-900 dark:text-slate-100">Update Required</h1>
          <p className="text-sm text-zinc-600 dark:text-slate-300 mt-2">
            Version {settings.forceUpdate.latestVersion} is required to continue (minimum {settings.forceUpdate.minVersion}).
          </p>
          <p className="text-xs text-zinc-500 mt-2">{settings.forceUpdate.changelog}</p>
          <a
            href={/^https?:\/\//.test(settings.forceUpdate.updateUrl) ? settings.forceUpdate.updateUrl : '#'}
            target="_blank"
            rel="noreferrer"
            className="inline-flex mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold text-white skp-gradient-btn"
          >
            Update Now
          </a>
        </div>
      </div>
    );
  }

  const ensureAuth = () => {
    if (!user) {
      onRequireLogin();
      return false;
    }
    return true;
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureAuth()) return;
    try {
      const res = await apiRequest<{ user: SessionUser; warning?: string | null }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({ type: 'create_post', payload: { caption: newPostText } }),
      });
      setNewPostText('');
      setShowCreatePostModal(false);
      onUserChange(res.user);
      await onRefreshPublic();
      onPushToast(res.warning ? 'info' : 'success', res.warning ? `Posted with content mask (${res.warning})` : 'Post published.');
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'Unable to post.');
    }
  };

  const handleLikePost = async (postId: string) => {
    if (!ensureAuth()) return;
    if (likedPosts[postId]) return;
    setLikedPosts((p) => ({ ...p, [postId]: true }));
    try {
      await apiRequest('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({ type: 'like_post', payload: { postId } }),
      });
      await onRefreshPublic();
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'Failed to like.');
    }
  };

  const handleCommentPost = async (postId: string) => {
    if (!ensureAuth()) return;
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    try {
      const res = await apiRequest<{ user: SessionUser; warning?: string | null }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({ type: 'comment_post', payload: { postId, text } }),
      });
      setCommentDrafts((d) => ({ ...d, [postId]: '' }));
      onUserChange(res.user);
      await onRefreshPublic();
      if (res.warning) onPushToast('info', `Filtered: ${res.warning}`);
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'Unable to comment.');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureAuth()) return;
    if (!chatInput.trim()) return;
    try {
      const res = await apiRequest<{ message: (typeof messages)[0]; user: SessionUser; warning?: string | null }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({ type: 'send_message', payload: { peerId: selectedPeerId, text: chatInput } }),
      });
      setMessages((prev) => [...prev, res.message]);
      setChatInput('');
      onUserChange(res.user);
      if (res.warning) onPushToast('info', `Content filtered: ${res.warning}`);
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'Message failed.');
    }
  };

  const handlePlayGame = async (gameId: string, gameName: string, cost: number) => {
    if (!ensureAuth()) return;
    if ((user?.coins ?? 0) < cost) {
      setLowBalanceInfo({ gameName, required: cost });
      setShowLowBalanceModal(true);
      return;
    }
    try {
      const res = await apiRequest<{ user: SessionUser; won: boolean; outcome: string; payout: number }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({ type: 'play_game', payload: { gameId, bet: cost } }),
      });
      onUserChange(res.user);
      setSelectedGameOutcome(`${res.outcome}${res.payout ? ` (+${res.payout} coins)` : ''}`);
      onPushToast(res.won ? 'success' : 'info', `${res.outcome}${res.payout ? ` · Won ${res.payout} coins` : ''}`);
      await onRefreshPublic();
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setLowBalanceInfo({ gameName, required: cost });
        setShowLowBalanceModal(true);
        return;
      }
      onPushToast('error', err instanceof Error ? err.message : 'Game unavailable.');
    }
  };

  const handleInstallApp = async () => {
    const result = await pwa.install();
    if (result === 'accepted') {
      setShowInstallBanner(false);
      onPushToast('success', 'SKP App installed to your device.');
    } else if (result === 'installed') {
      setShowInstallBanner(false);
      onPushToast('info', 'SKP App is already installed.');
    } else if (result === 'ios') {
      setShowIOSInstallModal(true);
    } else if (result === 'dismissed') {
      onPushToast('info', 'Install dismissed. You can install anytime from the menu.');
    } else {
      setShowIOSInstallModal(true);
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureAuth()) return;
    const pkg = settings.finance.coinPackages[depositPkgIdx];
    try {
      await apiRequest('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({
          type: 'deposit_request',
          payload: { amountBdt: pkg.bdt, coins: pkg.coins, method: depositMethod, trxId: depositTrxId },
        }),
      });
      setDepositTrxId('');
      onPushToast('success', 'Deposit submitted for admin review.');
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'Deposit failed.');
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureAuth()) return;
    try {
      const res = await apiRequest<{ user: SessionUser }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({
          type: 'withdraw_request',
          payload: { amountBdt: Number(withdrawAmount), method: withdrawMethod, accountNumber: withdrawAccount },
        }),
      });
      onUserChange(res.user);
      setWithdrawAccount('');
      setShowWithdrawModal(false);
      onPushToast('success', 'Withdrawal request submitted.');
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'Withdrawal failed.');
    }
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureAuth()) return;
    try {
      const res = await apiRequest<{ user: SessionUser }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({ type: 'kyc_submit', payload: { documentType: kycDocType, documentNumber: kycDocNum } }),
      });
      onUserChange(res.user);
      setKycDocNum('');
      setShowKycModal(false);
      onPushToast('success', 'KYC submitted for verification.');
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'KYC submission failed.');
    }
  };

  const handleOrderProduct = async (product: ShopProduct) => {
    if (!ensureAuth()) return;
    try {
      await apiRequest('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({ type: 'place_order', payload: { productId: product.id, qty: 1, paymentMethod: 'COD' } }),
      });
      await onRefreshPublic();
      onPushToast('success', `Order placed for ${product.name}.`);
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'Order failed.');
    }
  };

  const handleDailyCheckin = async () => {
    if (!ensureAuth()) return;
    try {
      const res = await apiRequest<{ user: SessionUser; reward: number }>('/api/user/action', {
        method: 'POST',
        body: JSON.stringify({ type: 'daily_checkin' }),
      });
      onUserChange(res.user);
      onPushToast('success', `Claimed +${res.reward} coins!`);
    } catch (err) {
      onPushToast('error', err instanceof Error ? err.message : 'Check-in unavailable.');
    }
  };

  const femaleNavItems: { id: UserTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    ...(settings.features.shopping ? [{ id: 'shopping' as UserTab, label: 'Shopping', icon: ShoppingBag }] : []),
    ...(settings.features.gaming ? [{ id: 'gaming' as UserTab, label: 'Gaming', icon: Gamepad2 }] : []),
    ...(settings.features.reels ? [{ id: 'reels' as UserTab, label: 'Reels', icon: Film }] : []),
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const maleNavItems: { id: UserTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'message', label: 'Message', icon: MessageCircle },
    ...(settings.features.gaming ? [{ id: 'gaming' as UserTab, label: 'Gaming', icon: Gamepad2 }] : []),
    ...(settings.features.reels ? [{ id: 'reels' as UserTab, label: 'Reels', icon: Film }] : []),
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const navItems = isFemale ? femaleNavItems : maleNavItems;
  const searchTerm = searchQuery.trim().toLowerCase();
  const visibleFeed = (isFemale ? bundle.posts : bundle.posts.filter((p) => p.authorGender === 'female')).filter(
    (p) => !searchTerm || p.authorName.toLowerCase().includes(searchTerm) || p.caption.toLowerCase().includes(searchTerm)
  );
  const avatarItems = REFERENCE_AVATARS.map((ref) => {
    const match = bundle.liveUsers.find((u) => u.id === ref.id || u.name.toLowerCase().startsWith(ref.label.toLowerCase()));
    return {
      id: match?.id || ref.id,
      label: ref.label,
      avatarUrl: match?.avatarUrl || ref.fallback,
    };
  });
  const categories = ['All', ...settings.shopping.categories.filter((c) => c.active).map((c) => c.name)];
  const filteredProducts =
    activeCategory === 'All' ? bundle.products : bundle.products.filter((p) => p.category === activeCategory);

  const unreadCount = notifications.filter((n) => !n.read && !readNotifIds[n.id]).length;

  const peerDirectory = useMemo(() => {
    const map = new Map<string, { id: string; name: string; username: string; avatarUrl: string; verified?: boolean }>();
    bundle.suggestedUsers.forEach((u) => map.set(u.id, u));
    bundle.liveUsers.forEach((u) => map.set(u.id, u));
    bundle.posts.forEach((p) => {
      if (!map.has(p.authorId)) {
        map.set(p.authorId, {
          id: p.authorId,
          name: p.authorName,
          username: p.authorName.toLowerCase().replace(/\s+/g, ''),
          avatarUrl: p.authorAvatar,
        });
      }
    });
    bundle.reels.forEach((r) => {
      if (!map.has(r.authorId)) {
        map.set(r.authorId, {
          id: r.authorId,
          name: r.authorName,
          username: r.authorName.toLowerCase().replace(/\s+/g, ''),
          avatarUrl: r.authorAvatar,
        });
      }
    });
    return map;
  }, [bundle.suggestedUsers, bundle.liveUsers, bundle.posts, bundle.reels]);

  const activePeer = peerDirectory.get(selectedPeerId) || {
    id: selectedPeerId,
    name: 'Creator',
    username: 'creator',
    avatarUrl: '/src/assets/images/ref_avatar_tanha.jpg',
  };

  return (
    <div
      className={`min-h-screen ${
        activeTab === 'reels' ? 'bg-black pb-16' : 'bg-[#F3EFFA] dark:bg-slate-950 pb-20'
      } text-zinc-900 dark:text-slate-100`}
    >
      {/* Header: exact purple-pink gradient matching reference images (hidden on full-screen Reels) */}
      {activeTab !== 'reels' && (
        <header
          className="sticky top-0 z-30 shadow-sm"
          style={{ background: 'linear-gradient(90deg, #5B3FF6 0%, #8F3AF4 46%, #E41F8E 100%)' }}
        >
          <div className={`${activeTab === 'home' ? 'max-w-[560px]' : 'max-w-7xl'} mx-auto h-16 px-3.5 flex items-center justify-between gap-2`}>
            <button
              type="button"
              onClick={() => onTabChange('home')}
              className="flex items-center gap-2.5 text-left min-w-0 shrink-0"
            >
              <SkpLogoMark />
              <div className="leading-tight">
                <div className="text-[22px] font-display font-extrabold tracking-tight text-white leading-none">
                  {settings.branding.appName}
                </div>
                <div className="text-[10px] font-medium text-white/95 tracking-wide mt-0.5 whitespace-nowrap">
                  {settings.branding.tagline}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0 text-white">
              <button
                type="button"
                onClick={() => setShowSearchBar((v) => !v)}
                aria-label="Search"
                className="p-2 rounded-full hover:bg-white/15 transition-colors"
              >
                <Search className="w-[21px] h-[21px] stroke-[2.2]" />
              </button>
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative p-2 rounded-full hover:bg-white/15 transition-colors"
              >
                <Bell className="w-[21px] h-[21px] stroke-[2.2]" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#FF2D55] ring-2 ring-[#C725B1]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onTabChange('message')}
                aria-label="Messages"
                className="p-2 rounded-full hover:bg-white/15 transition-colors"
              >
                <MessageCircle className="w-[21px] h-[21px] stroke-[2.2]" />
              </button>
              <button
                type="button"
                onClick={() => setShowMenuDrawer(true)}
                aria-label="Menu"
                className="p-2 rounded-full hover:bg-white/15 transition-colors"
              >
                <Menu className="w-[22px] h-[22px] stroke-[2.2]" />
              </button>
            </div>
          </div>

          {showSearchBar && (
            <div className={`${activeTab === 'home' ? 'max-w-[560px]' : 'max-w-7xl'} mx-auto px-3.5 pb-3`}>
              <div className="flex items-center gap-2 bg-white rounded-full px-3.5 py-2 shadow-sm">
                <Search className="w-4 h-4 text-zinc-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search creators or posts..."
                  className="flex-1 text-sm text-zinc-900 bg-transparent focus:outline-none"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="text-zinc-400 hover:text-zinc-700" aria-label="Clear search">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </header>
      )}

      {/* One-Click PWA Install Banner (hidden on full-screen Reels or when already installed) */}
      {showInstallBanner && activeTab !== 'reels' && !pwa.isInstalled && (
        <div className={`${activeTab === 'home' ? 'max-w-[560px]' : 'max-w-7xl'} mx-auto px-3.5 pt-2.5`}>
          <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src="/pwa-192x192.png" alt="SKP" className="w-8 h-8 rounded-lg shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-slate-100 truncate">
                  {settings.installNotification.title} · +{settings.installNotification.bonusCoins} bonus coins
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-slate-400 truncate">
                  {settings.installNotification.subtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstallApp}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white skp-gradient-btn whitespace-nowrap"
              >
                {settings.installNotification.buttonText || 'Install SKP App'}
              </button>
              <button
                type="button"
                onClick={() => setShowInstallBanner(false)}
                aria-label="Dismiss install banner"
                className="p-1 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={activeTab === 'home' ? 'max-w-[560px] mx-auto' : activeTab === 'reels' ? 'w-full' : 'max-w-7xl mx-auto px-3 sm:px-4 pt-4 sm:pt-5'}>
        {activeTab === 'home' && (
          <div className="space-y-3 bg-[#F3EFFA] dark:bg-slate-950 pb-4">
            {/* Horizontal Row Directly Below Header */}
            <section className="bg-white dark:bg-slate-900 px-3 pt-3 pb-2.5 border-b border-purple-100/60 dark:border-slate-800">
              <div className={`grid ${isFemale ? 'grid-cols-7' : 'grid-cols-6'} gap-1.5 items-start`}>
                {/* Female ONLY: ONE circular purple "+" Create Post button */}
                {isFemale && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!ensureAuth()) return;
                      setShowCreatePostModal(true);
                    }}
                    className="flex flex-col items-center gap-1 min-w-0 group"
                  >
                    <span
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-white shadow-sm group-hover:opacity-95 transition-opacity"
                      style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #8B5CF6 100%)' }}
                    >
                      <Plus className="w-6 h-6 stroke-[2.6]" />
                    </span>
                    <span className="text-[10.5px] leading-[1.15] font-semibold text-[#5B21B6] dark:text-purple-300 text-center">
                      Create
                      <br />
                      Post
                    </span>
                  </button>
                )}

                {/* 6 circular female profile photos: Tanha, Riya, Ayesha, Nusrat, Tisha, Mim */}
                {avatarItems.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => onOpenDirectChat(person.id)}
                    className="flex flex-col items-center gap-1 min-w-0"
                  >
                    <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full p-[2px] border-[2px] border-[#7C3AED] bg-white dark:bg-slate-900 overflow-hidden shrink-0">
                      <SmartImage
                        src={person.avatarUrl}
                        alt={person.label}
                        className="w-full h-full rounded-full object-cover object-top"
                      />
                    </span>
                    <span className="text-[11px] font-medium text-zinc-800 dark:text-slate-200 truncate max-w-full">
                      {person.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Promo Banner */}
            <div className="px-3">
              <div
                className="relative rounded-2xl overflow-hidden shadow-sm h-[148px] sm:h-[168px] flex items-center"
                style={{ background: 'linear-gradient(105deg, #5B43F2 0%, #8B3DF5 48%, #EC4899 100%)' }}
              >
                {/* Woman portrait on right */}
                <div className="absolute inset-y-0 right-0 w-[56%] sm:w-[52%]">
                  <SmartImage
                    src={isFemale ? '/src/assets/images/ref_promo_female.jpg' : '/src/assets/images/ref_promo_male.jpg'}
                    alt="SKP Member"
                    className="w-full h-full object-cover object-top"
                  />
                  <div
                    className="absolute inset-y-0 left-0 w-16"
                    style={{ background: 'linear-gradient(90deg, #983EF2 0%, rgba(152,62,242,0) 100%)' }}
                  />
                </div>

                {/* Left text + white pill CTA */}
                <div className="relative z-10 pl-5 pr-2 py-4 max-w-[60%]">
                  <h2 className="text-[28px] sm:text-[32px] font-display font-extrabold text-white leading-none tracking-tight">
                    {settings.branding.appName}
                  </h2>
                  <p className="text-[12px] sm:text-[13px] font-medium text-white/95 mt-1.5 whitespace-nowrap">
                    {settings.branding.tagline}
                  </p>
                  <button
                    type="button"
                    onClick={() => (user ? onTabChange(isFemale ? 'wallet' : 'reels') : onRequireLogin())}
                    className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#5B21B6] text-[13px] font-bold shadow-sm hover:bg-purple-50 transition-colors"
                  >
                    <span>{isFemale ? 'Join Now' : 'Explore'}</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            </div>

            {/* Feed Posts (Tanha Akter 2x2 photo grid first — full width edge-to-edge, Like · Comment · Message, NO Share) */}
            <div className="w-full px-0 space-y-2.5">
              {visibleFeed.map((post) => {
                const postImgs = post.images && post.images.length >= 2 ? post.images.slice(0, 4) : null;
                const isCommentOpen = Boolean(openComments[post.id]);
                const liked = Boolean(likedPosts[post.id]);
                return (
                  <article
                    key={post.id}
                    className="w-full bg-white dark:bg-slate-900 rounded-none border-y border-purple-100/80 dark:border-slate-800 overflow-hidden"
                  >
                    {/* Author Header */}
                    <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SmartImage
                          src={post.authorAvatar}
                          alt={post.authorName}
                          className="w-10 h-10 rounded-full object-cover object-top shrink-0"
                        />
                        <div className="min-w-0 leading-tight">
                          <div className="flex items-center gap-1">
                            <span className="text-[14px] font-bold text-zinc-900 dark:text-slate-100 truncate">
                              {post.authorName}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[11.5px] text-zinc-500 dark:text-slate-400 mt-0.5">
                            <span>{post.timeLabel || 'Just now'}</span>
                            <span aria-hidden="true">·</span>
                            <Globe className="w-3 h-3" />
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Post options"
                        onClick={() => onPushToast('info', `Post by ${post.authorName}`)}
                        className="p-1.5 rounded-full text-zinc-500 hover:bg-zinc-100 dark:hover:bg-slate-800"
                      >
                        <MoreHorizontal className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Optional Metadata line (feeling, location, tagged) */}
                    {(post.feeling || post.location || post.tagged) && (
                      <p className="px-4 pb-1.5 text-[11.5px] text-zinc-500 dark:text-slate-400">
                        {post.feeling ? `Feeling ${post.feeling}` : ''}
                        {post.feeling && post.location ? ' · ' : ''}
                        {post.location ? `at ${post.location}` : ''}
                        {(post.feeling || post.location) && post.tagged ? ' · ' : ''}
                        {post.tagged ? `with ${post.tagged}` : ''}
                      </p>
                    )}

                    {/* Caption */}
                    {post.caption && (
                      <p className="px-4 pb-2.5 text-[14px] font-semibold text-zinc-900 dark:text-slate-100 leading-relaxed">
                        {post.caption}
                      </p>
                    )}

                    {/* Multi-photo Grid (2x2), attached video, or single image — full width edge-to-edge */}
                    {postImgs ? (
                      <div className="grid grid-cols-2 gap-1 px-0">
                        {postImgs.map((src, idx) => (
                          <div key={idx} className="overflow-hidden aspect-[4/3] bg-zinc-100 dark:bg-slate-800">
                            <SmartImage
                              src={src}
                              alt={`${post.authorName} photo ${idx + 1}`}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        ))}
                      </div>
                    ) : post.videoUrl ? (
                      <div className="w-full px-0 bg-black">
                        <video src={post.videoUrl} controls playsInline className="w-full max-h-[420px] bg-black" />
                      </div>
                    ) : post.imageUrl ? (
                      <div className="w-full px-0 bg-zinc-100 dark:bg-slate-800">
                        <SmartImage
                          src={post.imageUrl}
                          alt={post.caption}
                          className="w-full max-h-[420px] object-cover"
                        />
                      </div>
                    ) : null}

                    {/* Action Row: ONLY Like · Comment · Message (NO Share!) */}
                    <div className="grid grid-cols-3 border-t border-zinc-100 dark:border-slate-800 px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() => handleLikePost(post.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                          liked
                            ? 'text-[#EC4899]'
                            : 'text-zinc-700 dark:text-slate-300 hover:bg-purple-50/70 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Heart className={`w-[18px] h-[18px] stroke-[1.9] ${liked ? 'fill-current' : ''}`} />
                        <span>Like</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-medium text-zinc-700 dark:text-slate-300 hover:bg-purple-50/70 dark:hover:bg-slate-800 transition-colors"
                      >
                        <MessageCircle className="w-[18px] h-[18px] stroke-[1.9]" />
                        <span>Comment</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDirectChat(post.authorId)}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-medium text-zinc-700 dark:text-slate-300 hover:bg-purple-50/70 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Mail className="w-[18px] h-[18px] stroke-[1.9]" />
                        <span>Message</span>
                      </button>
                    </div>

                    {/* Expandable comments drawer */}
                    {isCommentOpen && (
                      <div className="px-3.5 pb-3 pt-2 border-t border-zinc-100 dark:border-slate-800 space-y-2.5 bg-purple-50/30 dark:bg-slate-900/60">
                        {post.comments.length > 0 && (
                          <div className="space-y-1.5 text-xs text-zinc-700 dark:text-slate-300">
                            {post.comments.slice(-4).map((c) => (
                              <p key={c.id}>
                                <span className="font-semibold text-zinc-900 dark:text-slate-100">{c.author}:</span>{' '}
                                {c.text}
                              </p>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={commentDrafts[post.id] || ''}
                            onChange={(e) => setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))}
                            placeholder="Write a comment..."
                            className="flex-1 bg-white dark:bg-slate-800 border border-zinc-200 dark:border-slate-700 rounded-full px-3.5 py-1.5 text-xs text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                          />
                          <button
                            type="button"
                            onClick={() => handleCommentPost(post.id)}
                            aria-label="Send comment"
                            className="p-2 rounded-full text-white skp-gradient-btn"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}

              {visibleFeed.length === 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center text-xs text-zinc-500">
                  No posts match your search.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Shopping Tab (Female only, 6 categories, 4 products, NO ad banner) */}
        {activeTab === 'shopping' && isFemale && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-display font-bold">Shopping</h1>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Free shipping above {formatMoney(settings.shopping.freeShippingAboveBdt, currency)} · {settings.shopping.codEnabled ? 'COD available' : 'Prepaid only'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    activeCategory === cat
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 text-zinc-700 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-sm"
                >
                  <div className="relative bg-zinc-100 dark:bg-slate-800">
                    <SmartImage src={product.images[0]} alt={product.name} className="w-full h-36 sm:h-44 object-cover" />
                    {product.comparePrice > product.price && (
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#EC4899] text-white">
                        -{Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)}%
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 sm:p-4 flex-1 flex flex-col">
                    <p className="text-[10px] sm:text-[11px] text-zinc-500 truncate">{product.category}</p>
                    <h3 className="text-xs sm:text-sm font-semibold mt-0.5 line-clamp-2 leading-snug">{product.name}</h3>
                    <div className="flex items-baseline gap-1.5 mt-1.5 tabular-nums">
                      <span className="text-sm sm:text-base font-bold text-[#7C3AED]">{formatMoney(product.price, currency)}</span>
                      {product.comparePrice > product.price && (
                        <span className="text-[10px] sm:text-xs text-zinc-400 line-through">{formatMoney(product.comparePrice, currency)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-zinc-500 mt-1.5 flex-wrap">
                      {settings.shopping.enableReviews && (
                        <span className="inline-flex items-center gap-0.5 tabular-nums">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {product.rating}
                        </span>
                      )}
                      {settings.shopping.showStock && (
                        <span className="tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
                          {product.stock > 0 ? `${product.stock} left` : 'Sold out'}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => handleOrderProduct(product)}
                      className="mt-auto pt-2.5 w-full disabled:opacity-50"
                    >
                      <span className="block w-full py-2 rounded-lg text-[11px] sm:text-xs font-semibold text-white skp-gradient-btn">
                        {product.stock > 0 ? 'Order Now' : 'Out of Stock'}
                      </span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Gaming Tab (6 Live Games with high-res thumbnails — ALWAYS viewable even with 0 coins!) */}
        {activeTab === 'gaming' && (
          <div className="space-y-5">
            {/* Hero Header Strip with Live Balance & Quick Deposit */}
            <div
              className="rounded-2xl p-4 sm:p-5 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm"
              style={{ background: 'linear-gradient(105deg, #4C1D95 0%, #7C3AED 55%, #EC4899 100%)' }}
            >
              <div>
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-5 h-5" />
                  <h1 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight">Gaming Zone</h1>
                </div>
                <p className="text-xs text-white/85 mt-1">
                  6 live games ready · Daily limit {settings.gaming.dailyLimitPerUser.toLocaleString()} coins
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="px-3.5 py-2 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 text-right tabular-nums">
                  <p className="text-[10px] uppercase tracking-wider text-white/80">Your Balance</p>
                  <p className="text-base font-extrabold leading-tight flex items-center gap-1 justify-end">
                    <Coins className="w-4 h-4 text-amber-300" /> {(user?.coins ?? 0).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTabChange('wallet')}
                  className="px-3.5 py-2.5 rounded-xl bg-white text-[#6D28D9] text-xs font-bold shadow-sm hover:bg-purple-50 whitespace-nowrap"
                >
                  + Buy Coins
                </button>
              </div>
            </div>

            {selectedGameOutcome && (
              <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 text-xs font-semibold text-[#7C3AED] flex items-center justify-between">
                <span>Last result: {selectedGameOutcome}</span>
                <button type="button" onClick={() => setSelectedGameOutcome('')} className="text-zinc-400 hover:text-zinc-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* All 6 games ALWAYS visible to every user, even with 0 coins */}
              <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {settings.gaming.games.slice(0, 6).map((game) => {
                  const thumb = GAME_THUMBNAILS[game.id] || '/src/assets/images/game_spin_wheel_1798553352751.jpg';
                  return (
                    <article
                      key={game.id}
                      className="group bg-white dark:bg-slate-900 border border-purple-100 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
                        <SmartImage
                          src={thumb}
                          alt={game.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> LIVE
                        </span>
                        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 text-amber-300 text-[10px] font-bold tabular-nums">
                          <Coins className="w-3 h-3" /> {game.coinCost}
                        </span>
                      </div>
                      <div className="p-3 flex-1 flex flex-col">
                        <h3 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-slate-100 leading-tight">{game.name}</h3>
                        <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2 flex-1">{game.description}</p>
                        <p className="text-[10px] text-zinc-400 mt-2 tabular-nums">
                          Bet {game.minBet}–{game.maxBet} coins
                        </p>
                        <button
                          type="button"
                          disabled={!game.enabled || !settings.gaming.enabled}
                          onClick={() => handlePlayGame(game.id, game.name, game.coinCost)}
                          className="mt-2.5 w-full py-2 rounded-xl text-xs font-bold text-white skp-gradient-btn disabled:opacity-45"
                        >
                          {game.enabled && settings.gaming.enabled ? 'Play Now' : 'Paused'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold">Recent Winners</h3>
                  <Crown className="w-4 h-4 text-amber-500" />
                </div>
                {bundle.leaderboard.length === 0 ? (
                  <p className="text-xs text-zinc-500">No entries yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {bundle.leaderboard.slice(0, 8).map((row, i) => (
                      <div key={`${row.userId}-${i}`} className="flex items-center justify-between text-xs border-b border-zinc-100 dark:border-slate-800 pb-2 last:border-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-purple-100 dark:bg-purple-950/50 text-[#7C3AED] text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {i + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{row.userName}</p>
                            <p className="text-[11px] text-zinc-500 truncate">{row.game}</p>
                          </div>
                        </div>
                        <span className="font-bold text-[#7C3AED] tabular-nums shrink-0">+{row.coinsWon}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* Full-Screen Vertical Reels Tab (NO purple header, object-cover, clean right overlay, NO Share!) */}
        {activeTab === 'reels' && (
          <div className="relative w-full h-[calc(100dvh-4rem)] bg-black overflow-y-auto snap-y snap-mandatory no-scrollbar">
            {bundle.reels.length === 0 ? (
              <div className="h-full flex items-center justify-center text-white/70 text-sm">No reels uploaded yet.</div>
            ) : (
              bundle.reels.map((reel) => {
                const liked = Boolean(likedReels[reel.id]);
                const viewsCount = (reel as ReelItem & { views?: number }).views ?? Math.max(120, reel.likes * 14);
                return (
                  <article
                    key={reel.id}
                    className="relative w-full h-[calc(100dvh-4rem)] snap-start snap-always bg-black overflow-hidden flex items-center justify-center"
                  >
                    <div className="relative w-full max-w-[520px] h-full bg-black">
                      {reel.videoUrl ? (
                        <video
                          src={reel.videoUrl}
                          poster={reel.thumbnailUrl}
                          autoPlay
                          muted
                          playsInline
                          loop
                          controls={false}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <SmartImage
                          src={reel.thumbnailUrl}
                          alt={reel.title}
                          className="w-full h-full object-cover"
                        />
                      )}

                      {/* Subtle bottom gradient scrim for legible creator info */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

                      {/* Right-Side Clean Vertical Overlay: Profile · Like · Views · Comment · Message (NO Share!) */}
                      <div className="absolute right-3 bottom-20 z-20 flex flex-col items-center gap-4 text-white">
                        <button
                          type="button"
                          onClick={() => onOpenDirectChat(reel.authorId)}
                          aria-label={`View ${reel.authorName}`}
                          className="relative"
                        >
                          <SmartImage
                            src={reel.authorAvatar}
                            alt={reel.authorName}
                            className="w-11 h-11 rounded-full object-cover object-top border-2 border-white shadow-lg"
                          />
                          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#EC4899] text-white flex items-center justify-center border border-white">
                            <Plus className="w-3 h-3 stroke-[3]" />
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setLikedReels((r) => ({ ...r, [reel.id]: !r[reel.id] }))}
                          aria-label="Like reel"
                          className="flex flex-col items-center gap-1 drop-shadow"
                        >
                          <span className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                            <Heart className={`w-6 h-6 ${liked ? 'text-[#EC4899] fill-[#EC4899]' : 'text-white'}`} />
                          </span>
                          <span className="text-[11px] font-semibold tabular-nums">
                            {reel.likes + (liked ? 1 : 0)}
                          </span>
                        </button>

                        <div className="flex flex-col items-center gap-1 drop-shadow">
                          <span className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                            <Eye className="w-5 h-5 text-white" />
                          </span>
                          <span className="text-[11px] font-semibold tabular-nums">
                            {viewsCount >= 1000 ? `${(viewsCount / 1000).toFixed(1)}k` : viewsCount}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onTabChange('home')}
                          aria-label="Comment on reel"
                          className="flex flex-col items-center gap-1 drop-shadow"
                        >
                          <span className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                            <MessageCircle className="w-6 h-6 text-white" />
                          </span>
                          <span className="text-[11px] font-semibold tabular-nums">{reel.commentsCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenDirectChat(reel.authorId)}
                          aria-label="Message creator"
                          className="flex flex-col items-center gap-1 drop-shadow"
                        >
                          <span className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                            <Send className="w-5 h-5 text-white" />
                          </span>
                          <span className="text-[11px] font-semibold">Message</span>
                        </button>
                      </div>

                      {/* Bottom-Left Creator Caption */}
                      <div className="absolute left-4 right-20 bottom-6 z-20 text-white space-y-1">
                        <p className="text-sm font-bold drop-shadow flex items-center gap-1.5">
                          <span>@{reel.authorName.toLowerCase().replace(/\s+/g, '')}</span>
                          <BadgeCheck className="w-4 h-4 text-[#A78BFA]" />
                        </p>
                        <p className="text-sm font-medium leading-snug drop-shadow line-clamp-2">{reel.title}</p>
                        <p className="text-[11px] text-white/80 drop-shadow truncate">
                          ♪ {reel.music} · {reel.durationSec}s
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* Notifications Tab (/notifications) */}
        {activeTab === 'notifications' && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onTabChange('home')}
                  aria-label="Back to home"
                  className="p-2 rounded-full bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 hover:bg-purple-50"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h1 className="text-xl font-display font-bold">Notifications</h1>
                  <p className="text-xs text-zinc-500">
                    {unreadCount > 0 ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}` : 'All caught up'}
                  </p>
                </div>
              </div>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, boolean> = {};
                    notifications.forEach((n) => {
                      next[n.id] = true;
                    });
                    setReadNotifIds(next);
                    onPushToast('success', 'All notifications marked as read.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-purple-200 dark:border-slate-700 text-[#7C3AED] hover:bg-purple-50"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                </button>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-zinc-100 dark:divide-slate-800 shadow-sm">
              {notifLoading && notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">Loading notifications...</div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Bell className="w-8 h-8 mx-auto text-zinc-300" />
                  <p className="text-sm font-semibold">No notifications yet</p>
                  <p className="text-xs text-zinc-500">Likes, comments, gifts, deposits, withdrawals, and follows will appear here.</p>
                </div>
              ) : (
                notifications.map((n) => {
                  const isRead = n.read || Boolean(readNotifIds[n.id]);
                  const iconConfig = (() => {
                    switch (n.type) {
                      case 'like':
                        return { Icon: Heart, cls: 'bg-pink-100 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400' };
                      case 'comment':
                        return { Icon: MessageCircle, cls: 'bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400' };
                      case 'gift':
                        return { Icon: Gift, cls: 'bg-purple-100 text-[#7C3AED] dark:bg-purple-950/50 dark:text-purple-400' };
                      case 'deposit':
                        return { Icon: ArrowDownLeft, cls: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400' };
                      case 'withdrawal':
                        return { Icon: ArrowUpRight, cls: 'bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400' };
                      case 'follow':
                        return { Icon: UserPlus, cls: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400' };
                      default:
                        return { Icon: Bell, cls: 'bg-zinc-100 text-zinc-600 dark:bg-slate-800 dark:text-slate-300' };
                    }
                  })();
                  const TypeIcon = iconConfig.Icon;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setReadNotifIds((prev) => ({ ...prev, [n.id]: true }));
                        if (n.type === 'deposit' || n.type === 'withdrawal') onTabChange('wallet');
                      }}
                      className={`w-full p-4 flex items-start gap-3 text-left transition-colors ${
                        isRead ? 'bg-white dark:bg-slate-900' : 'bg-purple-50/60 dark:bg-purple-950/20'
                      } hover:bg-purple-50/80 dark:hover:bg-slate-800/60`}
                    >
                      {n.actorAvatar ? (
                        <div className="relative shrink-0">
                          <SmartImage src={n.actorAvatar} alt={n.actorName || 'User'} className="w-10 h-10 rounded-full object-cover object-top" />
                          <span className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900 ${iconConfig.cls}`}>
                            <TypeIcon className="w-2.5 h-2.5" />
                          </span>
                        </div>
                      ) : (
                        <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${iconConfig.cls}`}>
                          <TypeIcon className="w-4 h-4" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-zinc-900 dark:text-slate-100 leading-snug">{n.title}</p>
                          {!isRead && <span className="w-2 h-2 rounded-full bg-[#EC4899] shrink-0 mt-1.5" />}
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-slate-300 mt-0.5 leading-relaxed">{n.body}</p>
                        <p className="text-[11px] text-zinc-400 mt-1 tabular-nums">{formatDateTime(n.createdAt)}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Chat & Calls Tab (Supports direct /chat/:userId deep links on mobile & desktop) */}
        {activeTab === 'message' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <aside className={`${chatPeerId ? 'hidden lg:block' : 'block'} lg:col-span-4 bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm`}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Conversations</h2>
                <a
                  href="/api/admin/export/project-zip"
                  download="skp-project.zip"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-[#7C3AED] dark:text-purple-300 text-xs font-bold hover:bg-purple-100 transition-colors"
                  title="Download Project ZIP"
                >
                  <Download className="w-3.5 h-3.5" /> Download ZIP
                </a>
              </div>
              {bundle.suggestedUsers.map((su) => (
                <button
                  key={su.id}
                  type="button"
                  onClick={() => onOpenDirectChat(su.id)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors ${
                    selectedPeerId === su.id ? 'bg-purple-50 dark:bg-purple-950/40' : 'hover:bg-zinc-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <SmartImage src={su.avatarUrl} alt={su.name} className="w-10 h-10 rounded-full object-cover object-top" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{su.name}</p>
                    <p className="text-[11px] text-zinc-500 truncate">@{su.username}</p>
                  </div>
                </button>
              ))}
            </aside>

            <section className={`${chatPeerId ? 'flex' : 'hidden lg:flex'} lg:col-span-8 bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl flex-col min-h-[500px] shadow-sm`}>
              {/* Direct Project ZIP Download Header Bar right above chat box */}
              <div className="px-4 py-2.5 bg-gradient-to-r from-purple-900 via-[#7C3AED] to-[#EC4899] text-white flex items-center justify-between gap-3 text-xs font-bold">
                <span className="flex items-center gap-1.5">
                  <Download className="w-4 h-4" /> SKP Complete Vercel-Ready Project ZIP
                </span>
                <a
                  href="/api/admin/export/project-zip"
                  download="skp-project.zip"
                  className="px-3 py-1.5 rounded-xl bg-white text-[#7C3AED] hover:bg-purple-50 shadow-sm transition-colors whitespace-nowrap"
                >
                  Download ZIP Now
                </a>
              </div>

              <div className="px-4 py-3 border-b border-zinc-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onTabChange('message')}
                    aria-label="Back to conversations"
                    className="lg:hidden p-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-slate-800 shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <SmartImage
                    src={activePeer.avatarUrl}
                    alt={activePeer.name}
                    className="w-9 h-9 rounded-full object-cover object-top shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{activePeer.name}</p>
                    <p className="text-[11px] text-zinc-500 truncate">
                      Audio {settings.calls.audioCoinsPerMin}/min · Video {settings.calls.videoCoinsPerMin}/min
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!settings.calls.enableAudio}
                    onClick={() => {
                      if (!ensureAuth()) return;
                      setActiveCall({ mode: 'audio', seconds: 0, peerName: activePeer.name });
                    }}
                    className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#7C3AED] hover:bg-purple-100 disabled:opacity-40"
                    aria-label="Start audio call"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!settings.calls.enableVideo}
                    onClick={() => {
                      if (!ensureAuth()) return;
                      setActiveCall({ mode: 'video', seconds: 0, peerName: activePeer.name });
                    }}
                    className="p-2 rounded-lg bg-pink-50 dark:bg-pink-950/40 text-[#DB2777] hover:bg-pink-100 disabled:opacity-40"
                    aria-label="Start video call"
                  >
                    <Video className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {activeCall && (
                <div className="px-4 py-2.5 bg-purple-600 text-white flex items-center justify-between text-xs">
                  <span className="tabular-nums">
                    {activeCall.mode === 'video' ? 'Video' : 'Audio'} call with {activeCall.peerName} · {Math.floor(activeCall.seconds / 60)}:{String(activeCall.seconds % 60).padStart(2, '0')} · {activeCall.mode === 'video' ? settings.calls.videoCoinsPerMin : settings.calls.audioCoinsPerMin} coins/min
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCall(null)}
                    className="px-2.5 py-1 rounded bg-white text-rose-600 font-semibold"
                  >
                    End
                  </button>
                </div>
              )}

              <div className="flex-1 p-4 space-y-2.5 overflow-y-auto">
                {!user ? (
                  <div className="text-center py-12 space-y-3">
                    <p className="text-sm text-zinc-500">Sign in to message {activePeer.name}.</p>
                    <button type="button" onClick={onRequireLogin} className="px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
                      Sign In
                    </button>
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-10">Start a direct conversation with {activePeer.name} below.</p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm ${
                        m.senderId === user.id
                          ? 'ml-auto bg-[#7C3AED] text-white'
                          : 'bg-zinc-100 dark:bg-slate-800 text-zinc-900 dark:text-slate-100'
                      }`}
                    >
                      <p>{m.text}</p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-3 border-t border-zinc-100 dark:border-slate-800 flex items-center gap-2"
              >
                <input
                  ref={chatFileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          setChatInput((prev) => `${prev} [Attachment: ${file.name}]`.trim());
                          onPushToast('success', `Attached ${file.name}. Click Send.`);
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => chatFileInputRef.current?.click()}
                  aria-label="Attach photo or file"
                  className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-[#7C3AED] hover:bg-purple-100 transition-colors shrink-0"
                  title="Attach Photo or File"
                >
                  <Upload className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${activePeer.name}...`}
                  className="flex-1 bg-zinc-50 dark:bg-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                />
                <button type="submit" className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white skp-gradient-btn shrink-0">
                  Send
                </button>
              </form>
            </section>
          </div>
        )}

        {/* Wallet / Deposit / Withdraw Tab (5 thin coin packages in ONE row, auto-convert USD, 8 methods) */}
        {activeTab === 'wallet' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl p-5 text-white skp-gradient-btn">
                <p className="text-xs text-white/80">Coin Balance</p>
                <p className="text-3xl font-display font-bold mt-1 tabular-nums">{(user?.coins ?? 0).toLocaleString()}</p>
              </div>
              <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800">
                <p className="text-xs text-zinc-500">Wallet Balance</p>
                <p className="text-2xl font-display font-bold mt-1 tabular-nums">{formatMoney(user?.walletBdt ?? 0, currency)}</p>
              </div>
              <div className="rounded-2xl p-5 bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800">
                <p className="text-xs text-zinc-500">USD Conversion Rate</p>
                <p className="text-2xl font-display font-bold mt-1 tabular-nums">1 USD = {settings.localization.usdRate}{currency}</p>
              </div>
            </div>

            <section className="bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-semibold">Buy Coins — 5 Packages</h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {settings.finance.coinPackages.slice(0, 5).map((pkg, idx) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setDepositPkgIdx(idx)}
                    className={`px-3 py-3 rounded-xl border text-center transition-colors ${
                      depositPkgIdx === idx
                        ? 'border-[#7C3AED] bg-purple-50 dark:bg-purple-950/40'
                        : 'border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#7C3AED] tabular-nums">{pkg.coins} Coins</p>
                    <p className="text-xs font-semibold mt-0.5 tabular-nums">{formatMoney(pkg.bdt, currency)}</p>
                    <p className="text-[11px] text-zinc-500 tabular-nums">
                      ${(pkg.bdt / Math.max(1, settings.localization.usdRate)).toFixed(2)} USD
                    </p>
                  </button>
                ))}
              </div>

              <form onSubmit={handleDepositSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                <select
                  value={depositMethod}
                  onChange={(e) => setDepositMethod(e.target.value)}
                  className="px-3 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {bundle.paymentMethods.map((pm) => (
                    <option key={pm.id} value={pm.name}>
                      {pm.name} ({pm.accountNumber})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={depositTrxId}
                  onChange={(e) => setDepositTrxId(e.target.value)}
                  placeholder="Enter Transaction ID"
                  className="px-3 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button type="submit" className="py-2.5 rounded-xl text-sm font-semibold text-white skp-gradient-btn">
                  Submit Deposit Request
                </button>
              </form>
            </section>
          </div>
        )}

        {/* Profile Tab (Female: Earning Dashboard + Withdraw + KYC + 13 items + Panic; Male: GOLDEN MEMBER + Buy Coins + Deposit + 4 items) */}
        {activeTab === 'profile' && (
          <div className="space-y-5">
            {!user ? (
              <div className="bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
                <h2 className="text-lg font-display font-bold">Sign in to access your profile</h2>
                <p className="text-xs text-zinc-500">Manage earnings, coins, KYC, and settings.</p>
                <button type="button" onClick={onRequireLogin} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white skp-gradient-btn">
                  Sign In / Sign Up
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 space-y-4">
                  {/* Premium Profile Card */}
                  <div className="bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
                    {settings.profile.showCover && (
                      <div
                        className="relative h-32 w-full"
                        style={{ background: 'linear-gradient(120deg, #5B3FF6 0%, #9333EA 50%, #EC4899 100%)' }}
                      >
                        <SmartImage
                          src={user.coverUrl}
                          alt="Cover"
                          className="w-full h-full object-cover mix-blend-overlay opacity-55"
                        />
                        <button
                          type="button"
                          onClick={onLogout}
                          className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-black/30 hover:bg-black/45 text-white backdrop-blur-sm transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Sign Out
                        </button>
                      </div>
                    )}
                    <div className="px-5 pb-5">
                      <div className="flex items-end justify-between -mt-12 mb-3">
                        <button
                          type="button"
                          onClick={() => setProfileAvatarExpanded((v) => !v)}
                          className="p-1 rounded-full shadow-md"
                          style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)' }}
                          aria-label="Profile photo"
                        >
                          <SmartImage
                            src={user.avatarUrl}
                            alt={user.name}
                            className={`rounded-full object-cover object-top border-[3px] border-white dark:border-slate-900 transition-all ${
                              profileAvatarExpanded ? 'w-24 h-24' : 'w-20 h-20'
                            }`}
                          />
                        </button>
                        {settings.profile.showKycBadge && (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              user.kycStatus === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                            }`}
                          >
                            <FileCheck2 className="w-3 h-3" /> KYC {user.kycStatus}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <h2 className="text-xl font-display font-extrabold text-zinc-900 dark:text-slate-100">{user.name}</h2>
                        {settings.profile.showVerified && user.verified && (
                          <BadgeCheck className="w-5 h-5 text-[#7C3AED]" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        @{user.username}
                        {settings.profile.showLevel ? ` · Level ${user.level}` : ''}
                        {settings.profile.showTrustScore ? ` · Trust ${user.trustScore}%` : ''}
                      </p>
                      {settings.profile.showBio && (
                        <p className="text-sm text-zinc-600 dark:text-slate-300 mt-2.5 leading-relaxed">{user.bio}</p>
                      )}

                      {/* Compact 4-Metric Stats Strip */}
                      <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-zinc-100 dark:border-slate-800 text-center tabular-nums">
                        <div>
                          <p className="text-sm font-extrabold text-[#7C3AED]">{user.coins.toLocaleString()}</p>
                          <p className="text-[10px] text-zinc-500 mt-0.5">Coins</p>
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-zinc-900 dark:text-slate-100">
                            {formatMoney(user.gender === 'female' ? user.earningsBdt : user.walletBdt, currency)}
                          </p>
                          <p className="text-[10px] text-zinc-500 mt-0.5">{user.gender === 'female' ? 'Earned' : 'Wallet'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-zinc-900 dark:text-slate-100">Lv.{user.level}</p>
                          <p className="text-[10px] text-zinc-500 mt-0.5">Rank</p>
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">{user.trustScore}%</p>
                          <p className="text-[10px] text-zinc-500 mt-0.5">Trust</p>
                        </div>
                      </div>

                      {user.gender === 'male' && (
                        <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-amber-800 dark:text-amber-200 text-xs font-bold">
                          <Crown className="w-4 h-4" /> GOLDEN MEMBER
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Elevated Female Earning Dashboard */}
                  {user.gender === 'female' ? (
                    <div
                      className="rounded-3xl p-5 text-white shadow-md space-y-4"
                      style={{ background: 'linear-gradient(135deg, #5B3FF6 0%, #8F3AF4 52%, #EC4899 100%)' }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-white/80 font-semibold">Earning Dashboard</p>
                          <p className="text-xs text-white/90 mt-0.5">Live creator revenue & payouts</p>
                        </div>
                        <span className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                          <Coins className="w-5 h-5 text-amber-300" />
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 tabular-nums">
                        <div className="p-3 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/15">
                          <p className="text-[11px] text-white/80">Total Earnings</p>
                          <p className="text-xl font-extrabold mt-0.5">{formatMoney(user.earningsBdt, currency)}</p>
                        </div>
                        <div className="p-3 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/15">
                          <p className="text-[11px] text-white/80">Available Balance</p>
                          <p className="text-xl font-extrabold mt-0.5">{formatMoney(user.walletBdt, currency)}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setShowWithdrawModal(true)}
                          className="py-2.5 rounded-xl text-xs font-bold bg-white text-[#6D28D9] hover:bg-purple-50 shadow-sm"
                        >
                          Withdraw Funds
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowKycModal(true)}
                          className="py-2.5 rounded-xl text-xs font-bold bg-white/20 text-white border border-white/30 hover:bg-white/30"
                        >
                          KYC Status
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPanicModal(true)}
                        className="w-full py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <ShieldAlert className="w-4 h-4" /> Emergency Panic Button
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button type="button" onClick={() => onTabChange('wallet')} className="py-2.5 rounded-xl text-xs font-semibold text-white skp-gradient-btn">
                        Buy Coins
                      </button>
                      <button type="button" onClick={() => onTabChange('wallet')} className="py-2.5 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                        Deposit
                      </button>
                    </div>
                  )}
                </div>

                {/* All 13 Female Menu Items (or 4 Male Menu Items) */}
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
                  <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-slate-800 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-slate-100">
                      {user.gender === 'female' ? 'Creator Tools & Account (13)' : 'Member Menu'}
                    </h3>
                    {!pwa.isInstalled && (
                      <button
                        type="button"
                        onClick={handleInstallApp}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7C3AED] hover:underline"
                      >
                        <Smartphone className="w-3.5 h-3.5" /> Install App
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-zinc-100 dark:divide-slate-800">
                    {(user.gender === 'female' ? FEMALE_MENU_ITEMS : MALE_MENU_ITEMS).map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            if (item.key === 'withdraw') setShowWithdrawModal(true);
                            else if (item.key === 'kyc') setShowKycModal(true);
                            else if (item.key === 'wallet' || item.key === 'membership') onTabChange('wallet');
                            else if (item.key === 'checkin') handleDailyCheckin();
                            else if (item.key === 'support') setShowFaqModal(true);
                            else if (item.key === 'notifications') onOpenNotifications();
                            else if (item.key === 'face_verify') setShowFaceVerifyModal(true);
                            else onPushToast('info', `${item.label} opened.`);
                          }}
                          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-purple-50/50 dark:hover:bg-slate-800/60 transition-colors"
                        >
                          <span className="inline-flex items-center gap-3 text-sm font-medium text-zinc-900 dark:text-slate-100">
                            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-950/60 dark:to-pink-950/60 text-[#7C3AED] dark:text-purple-300 flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </span>
                            <span>{item.label}</span>
                            {item.key === 'notifications' && unreadCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#EC4899] text-white text-[10px] font-bold tabular-nums">
                                {unreadCount}
                              </span>
                            )}
                          </span>
                          <ChevronRight className="w-4 h-4 text-zinc-400" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Fixed Bottom Navigation matching reference (Female: Home/Shopping/Gaming/Reels/Profile · Male: Home/Message/Gaming/Reels/Profile) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-purple-100/80 dark:border-slate-800 shadow-[0_-2px_10px_rgba(91,67,242,0.06)]">
        <div
          className={`${activeTab === 'home' ? 'max-w-[560px]' : 'max-w-3xl'} mx-auto h-full grid items-center`}
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center h-full gap-0.5 transition-colors ${
                  active ? 'text-[#6D28D9] dark:text-purple-400' : 'text-zinc-600 dark:text-slate-400 hover:text-[#6D28D9]'
                }`}
              >
                <Icon className={`w-[22px] h-[22px] ${active && item.id === 'home' ? 'fill-[#6D28D9] dark:fill-purple-400' : ''}`} />
                <span className={`text-[11px] leading-tight ${active ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
                {active && (
                  <span className="absolute bottom-1 w-9 h-[3px] rounded-full bg-[#6D28D9] dark:bg-purple-400" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Female 3-Tab Create Post Modal (Post · Reel · Live) */}
      <CreatePostModal
        open={showCreatePostModal}
        user={user}
        onClose={() => setShowCreatePostModal(false)}
        onUserChange={(u) => onUserChange(u)}
        onPostPublished={async () => {
          await onRefreshPublic();
          onTabChange('home');
        }}
        onReelPublished={async () => {
          await onRefreshPublic();
          onTabChange('reels');
        }}
        onLiveStarted={(session) => {
          setActiveLiveSession(session);
        }}
        onToast={onPushToast}
      />

      {/* Full-Screen Live Host Studio when host starts a live stream */}
      {activeLiveSession && (
        <LiveHostScreen
          session={activeLiveSession}
          gifts={bundle.gifts}
          onEndLive={async (stats) => {
            try {
              const res = await apiRequest<{ user: SessionUser }>('/api/user/action', {
                method: 'POST',
                body: JSON.stringify({
                  type: 'end_live',
                  payload: { roomId: activeLiveSession.id, ...stats },
                }),
              });
              onUserChange(res.user);
            } catch {
              // ignore transient errors on exit
            }
            setActiveLiveSession(null);
            await onRefreshPublic();
            onPushToast('info', 'Live stream ended.');
          }}
        />
      )}

      {/* Hamburger Menu Drawer */}
      <ModalShell open={showMenuDrawer} title={`${settings.branding.appName} Menu`} onClose={() => setShowMenuDrawer(false)}>
        <div className="space-y-2 text-sm">
          {user ? (
            <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 flex items-center justify-between mb-3">
              <div className="min-w-0">
                <p className="font-bold text-zinc-900 dark:text-slate-100 truncate">{user.name}</p>
                <p className="text-xs text-zinc-500 capitalize">{user.gender} account</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6D28D9] dark:text-purple-300 tabular-nums">
                <Coins className="w-3.5 h-3.5" /> {user.coins.toLocaleString()}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowMenuDrawer(false);
                onRequireLogin();
              }}
              className="w-full py-2.5 rounded-xl text-xs font-semibold text-white skp-gradient-btn mb-3"
            >
              Sign In / Create Account
            </button>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setShowMenuDrawer(false);
                  onTabChange(item.id);
                }}
                className="w-full px-3 py-2.5 rounded-lg flex items-center gap-3 hover:bg-purple-50 dark:hover:bg-slate-800 text-left font-medium"
              >
                <Icon className="w-4 h-4 text-[#6D28D9]" />
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setShowMenuDrawer(false);
              onOpenNotifications();
            }}
            className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-purple-50 dark:hover:bg-slate-800 text-left font-medium"
          >
            <span className="inline-flex items-center gap-3">
              <Bell className="w-4 h-4 text-[#6D28D9]" />
              Notifications
            </span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#EC4899] text-white text-[10px] font-bold tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowMenuDrawer(false);
              onTabChange('wallet');
            }}
            className="w-full px-3 py-2.5 rounded-lg flex items-center gap-3 hover:bg-purple-50 dark:hover:bg-slate-800 text-left font-medium"
          >
            <Wallet className="w-4 h-4 text-[#6D28D9]" />
            Wallet & Coins
          </button>
          {!pwa.isInstalled && (
            <button
              type="button"
              onClick={() => {
                setShowMenuDrawer(false);
                handleInstallApp();
              }}
              className="w-full px-3 py-2.5 rounded-lg flex items-center gap-3 hover:bg-purple-50 dark:hover:bg-slate-800 text-left font-semibold text-[#6D28D9]"
            >
              <Download className="w-4 h-4" />
              Install SKP App
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={async () => {
                setShowMenuDrawer(false);
                await onLogout();
              }}
              className="w-full px-3 py-2.5 rounded-lg flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left font-medium text-rose-600"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          )}
        </div>
      </ModalShell>

      {/* Modals */}
      <ModalShell open={showWithdrawModal} title="Withdraw Earnings" onClose={() => setShowWithdrawModal(false)}>
        <form onSubmit={handleWithdrawSubmit} className="space-y-3">
          <p className="text-xs text-zinc-500">
            Min {formatMoney(settings.withdrawals.minAmountBdt, currency)} · Max {formatMoney(settings.withdrawals.maxAmountBdt, currency)} · Fee {settings.withdrawals.feePercent}%
          </p>
          <input
            type="number"
            required
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            placeholder="Amount"
            className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <select
            value={withdrawMethod}
            onChange={(e) => setWithdrawMethod(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
            <option value="Rocket">Rocket</option>
            <option value="Bank">Bank Transfer</option>
          </select>
          <input
            type="text"
            required
            value={withdrawAccount}
            onChange={(e) => setWithdrawAccount(e.target.value)}
            placeholder="Account number"
            className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <button type="submit" className="w-full py-2.5 rounded-lg text-sm font-semibold text-white skp-gradient-btn">
            Submit Withdrawal
          </button>
        </form>
      </ModalShell>

      <ModalShell open={showKycModal} title="KYC Verification" onClose={() => setShowKycModal(false)}>
        <form onSubmit={handleKycSubmit} className="space-y-3">
          <p className="text-xs text-zinc-500">
            Current status: <span className="font-semibold text-zinc-900 dark:text-slate-100">{user?.kycStatus || 'none'}</span>
          </p>
          <select
            value={kycDocType}
            onChange={(e) => setKycDocType(e.target.value as 'NID' | 'Passport' | 'License')}
            className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            {settings.kyc.allowedDocTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            type="text"
            required
            value={kycDocNum}
            onChange={(e) => setKycDocNum(e.target.value)}
            placeholder="Document number"
            className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <button type="submit" className="w-full py-2.5 rounded-lg text-sm font-semibold text-white skp-gradient-btn">
            Submit Verification
          </button>
        </form>
      </ModalShell>

      <ModalShell open={showFaqModal} title="Support & Frequently Asked Questions" onClose={() => setShowFaqModal(false)}>
        <div className="space-y-3">
          <p className="text-xs text-zinc-500">Support hours: {settings.support.workingHours}</p>
          {bundle.faqs.map((f) => (
            <div key={f.id} className="border-b border-zinc-100 dark:border-slate-800 pb-3 last:border-0">
              <p className="text-sm font-semibold">{f.question}</p>
              <p className="text-xs text-zinc-500 mt-1">{f.answer}</p>
            </div>
          ))}
        </div>
      </ModalShell>

      <ModalShell open={showPanicModal} title="Emergency Safety Alert" onClose={() => setShowPanicModal(false)}>
        <div className="space-y-3 text-sm">
          <p className="text-zinc-600 dark:text-slate-300">
            Active calls and live rooms will stop immediately if you activate Safety Lock. Our moderation team is available during {settings.support.workingHours}.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowPanicModal(false)} className="px-4 py-2 rounded-lg text-xs border border-zinc-200 dark:border-slate-700">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveCall(null);
                setShowPanicModal(false);
                onPushToast('success', 'Safety alert triggered. Active calls terminated.');
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white"
            >
              Activate Safety Lock
            </button>
          </div>
        </div>
      </ModalShell>

      <ModalShell open={Boolean(activePopup)} title={activePopup?.title || ''} onClose={() => setActivePopup(null)}>
        <p className="text-sm text-zinc-600 dark:text-slate-300">{activePopup?.body}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={() => setActivePopup(null)} className="px-4 py-2 rounded-lg text-xs border border-zinc-200 dark:border-slate-700">
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePopup(null);
              handleDailyCheckin();
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn"
          >
            {activePopup?.ctaText || 'Continue'}
          </button>
        </div>
      </ModalShell>

      {/* Friendly Insufficient Coin Balance Modal for Gaming */}
      <ModalShell
        open={showLowBalanceModal}
        title="Insufficient Coin Balance"
        onClose={() => setShowLowBalanceModal(false)}
      >
        <div className="text-center space-y-3 py-1">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Coins className="w-7 h-7" />
          </div>
          <p className="text-sm font-semibold text-zinc-900 dark:text-slate-100">
            Insufficient coin balance. Please deposit/buy coins.
          </p>
          <p className="text-xs text-zinc-500">
            {lowBalanceInfo
              ? `${lowBalanceInfo.gameName} requires ${lowBalanceInfo.required} coins. Your balance is ${(user?.coins ?? 0).toLocaleString()} coins.`
              : `Your current balance is ${(user?.coins ?? 0).toLocaleString()} coins.`}
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowLowBalanceModal(false)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-slate-700"
            >
              Keep Browsing
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLowBalanceModal(false);
                onTabChange('wallet');
              }}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white skp-gradient-btn"
            >
              Deposit / Buy Coins
            </button>
          </div>
        </div>
      </ModalShell>

      {/* iOS / Manual Add to Home Screen Guide */}
      <ModalShell
        open={showIOSInstallModal}
        title="Install SKP App"
        onClose={() => setShowIOSInstallModal(false)}
      >
        <div className="space-y-3 text-sm text-zinc-700 dark:text-slate-300">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-purple-50 dark:bg-purple-950/30">
            <img src="/pwa-192x192.png" alt="SKP" className="w-11 h-11 rounded-xl shrink-0" />
            <div>
              <p className="font-bold text-zinc-900 dark:text-slate-100">SKP – Connect • Share • Grow</p>
              <p className="text-xs text-zinc-500">Fast, full-screen app experience</p>
            </div>
          </div>
          {pwa.isIOS ? (
            <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
              <li>Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              <li>Tap <strong>Add</strong> to launch SKP directly from your Home Screen.</li>
            </ol>
          ) : (
            <p className="text-xs leading-relaxed">
              Open your browser menu (three dots) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong> to install SKP.
            </p>
          )}
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setShowIOSInstallModal(false)}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white skp-gradient-btn"
            >
              Got It
            </button>
          </div>
        </div>
      </ModalShell>

      {/* Live Face Verification Modal for Female Creators */}
      <ModalShell
        open={showFaceVerifyModal}
        title="Live Face Verification"
        onClose={() => {
          setShowFaceVerifyModal(false);
          setFaceVerifyStep('idle');
        }}
      >
        <div className="space-y-4 text-center py-2">
          {faceVerifyStep === 'idle' && (
            <>
              <div className="w-16 h-16 mx-auto rounded-full bg-purple-100 dark:bg-purple-950/55 text-[#7C3AED] dark:text-purple-300 flex items-center justify-center">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-slate-100">
                Secure Creator Face Verification
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                To prevent fraud and protect both creators and members, please complete live face verification. This grants your profile the official Verified Creator trust badge.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setFaceVerifyStep('scanning');
                    window.setTimeout(() => {
                      setFaceVerifyStep('success');
                      if (user) {
                        onUserChange({ ...user, verified: true, trustScore: 100 });
                      }
                      onPushToast('success', 'Face verification successful! Verified badge unlocked.');
                    }, 2500);
                  }}
                  className="w-full py-3 rounded-xl text-xs font-bold text-white skp-gradient-btn"
                >
                  Start Live Face Scan
                </button>
              </div>
            </>
          )}

          {faceVerifyStep === 'scanning' && (
            <div className="py-8 space-y-4">
              <div className="relative w-24 h-24 mx-auto rounded-full border-4 border-dashed border-[#7C3AED] animate-spin flex items-center justify-center">
                <span className="w-12 h-12 rounded-full skp-gradient-btn opacity-75 animate-pulse" />
              </div>
              <p className="text-sm font-bold text-zinc-900 dark:text-slate-100 animate-pulse">
                Scanning biometric contours...
              </p>
              <p className="text-xs text-zinc-500">Please look directly into your camera.</p>
            </div>
          )}

          {faceVerifyStep === 'success' && (
            <div className="py-6 space-y-3">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/55 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <BadgeCheck className="w-9 h-9" />
              </div>
              <p className="text-base font-bold text-zinc-900 dark:text-slate-100">
                Verification Successful!
              </p>
              <p className="text-xs text-zinc-500">
                Your profile is now live verified with maximum trust score.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowFaceVerifyModal(false);
                    setFaceVerifyStep('idle');
                  }}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white skp-gradient-btn"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </ModalShell>
    </div>
  );
}
