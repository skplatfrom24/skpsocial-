import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './lib/api.ts';
import { testFirestoreConnection } from './lib/firebase.ts';
import {
  createDefaultSettings,
  createSeedPaymentMethods,
  createSeedProducts,
  createSeedGifts,
  createSeedFaqs,
  createSeedFeedPosts,
  createSeedReels,
} from './lib/defaultSettings.ts';
import { AdminLoginPage } from './components/admin/AdminLoginPage.tsx';
import { AdminPanel } from './components/admin/AdminPanel.tsx';
import { UserAuthPage } from './components/user/UserAuthPage.tsx';
import { UserPanel, type PublicBundle } from './components/user/UserPanel.tsx';
import { ToastHost, type ToastItem } from './components/shared/UiPrimitives.tsx';
import type { AdminSettings, SessionUser } from './types/skp.ts';

function createInitialBundle(): PublicBundle {
  const settings = createDefaultSettings();
  return {
    settings,
    paymentMethods: createSeedPaymentMethods(),
    products: createSeedProducts(),
    gifts: createSeedGifts(),
    faqs: createSeedFaqs(),
    posts: createSeedFeedPosts(),
    reels: createSeedReels(),
    liveUsers: [
      { id: 'usr-nusrat', name: 'Nusrat Jahan', username: 'nusrat_live', avatarUrl: '/src/assets/images/ref_avatar_nusrat.jpg', verified: true, followers: 8420, isLive: true },
      { id: 'usr-tanha', name: 'Tanha Akter', username: 'tanha_akter', avatarUrl: '/src/assets/images/ref_avatar_tanha.jpg', verified: true, followers: 10200, isLive: true },
    ],
    suggestedUsers: [
      { id: 'usr-tanha', name: 'Tanha Akter', username: 'tanha_akter', avatarUrl: '/src/assets/images/ref_avatar_tanha.jpg', gender: 'female', verified: true },
      { id: 'usr-riya', name: 'Riya', username: 'riya_skp', avatarUrl: '/src/assets/images/ref_avatar_riya.jpg', gender: 'female', verified: true },
      { id: 'usr-ayesha', name: 'Ayesha', username: 'ayesha_skp', avatarUrl: '/src/assets/images/ref_avatar_ayesha.jpg', gender: 'female', verified: true },
    ],
    popups: [],
    leaderboard: [
      { userId: 'usr-arafat', userName: 'Arafat Karim', game: 'Lucky Spin Wheel', coinsWon: 640, updatedAt: new Date().toISOString() },
    ],
  };
}

function applyBrandingTheme(settings: AdminSettings) {
  const b = settings.branding;
  const root = document.documentElement;
  root.style.setProperty('--skp-purple', b.purpleColor || '#7C3AED');
  root.style.setProperty('--skp-pink', b.pinkColor || '#EC4899');
  root.style.setProperty('--skp-grad-start', b.gradientStart || '#7C3AED');
  root.style.setProperty('--skp-grad-end', b.gradientEnd || '#EC4899');
  root.style.setProperty('--skp-bg', b.darkMode ? '#0F172A' : b.backgroundColor || '#FDF2F8');
  root.style.setProperty('--skp-button', b.buttonColor || '#7C3AED');
  root.style.setProperty('--skp-text', b.darkMode ? '#F1F5F9' : b.textColor || '#18181B');
  root.style.setProperty('--skp-accent', b.accentColor || '#DB2777');
  root.classList.toggle('dark', Boolean(b.darkMode));
  document.title = `${b.appName} – ${b.tagline}`;
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const [bundle, setBundle] = useState<PublicBundle>(createInitialBundle);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [userChecked, setUserChecked] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);
  const [adminAuthed, setAdminAuthed] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((tone: ToastItem['tone'], text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const navigate = useCallback((nextPath: string, replace = false) => {
    if (replace) window.history.replaceState({}, '', nextPath);
    else window.history.pushState({}, '', nextPath);
    setPathname(nextPath);
    window.scrollTo({ top: 0 });
  }, []);

  const refreshPublic = useCallback(async () => {
    try {
      const data = await apiRequest<PublicBundle>('/api/public/settings');
      setBundle(data);
      applyBrandingTheme(data.settings);
    } catch {
      // Keep using default bundle if offline or static
    }
  }, []);

  const checkAdminSession = useCallback(async () => {
    try {
      const res = await apiRequest<{ authenticated: boolean }>('/api/admin/me');
      setAdminAuthed(Boolean(res.authenticated));
    } catch {
      setAdminAuthed(false);
    } finally {
      setAdminChecked(true);
    }
  }, []);

  const checkUserSession = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: SessionUser | null }>('/api/auth/me');
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setUserChecked(true);
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection().catch(() => {});
    refreshPublic();
    checkUserSession();
    checkAdminSession();

    const onPop = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [checkAdminSession, checkUserSession, refreshPublic]);

  // Critical Routing Rules:
  // - /admin6126 or /admin612600 → redirect to /admin612600/login
  // - If user is not logged in and trying to visit user panel routes, redirect to /login
  useEffect(() => {
    if (
      pathname === '/admin6126' ||
      pathname === '/admin6126/' ||
      pathname === '/admin612600' ||
      pathname === '/admin612600/'
    ) {
      navigate('/admin612600/login', true);
      return;
    }
    const isAdminArea = pathname.startsWith('/admin612600/') || pathname.startsWith('/admin6126/');
    const isAdminLogin = pathname === '/admin612600/login' || pathname === '/admin6126/login';
    if (isAdminArea && !isAdminLogin && adminChecked && !adminAuthed) {
      navigate('/admin612600/login', true);
      return;
    }

    const isAuthRoute = pathname === '/login' || pathname === '/signup';
    if (userChecked && !user && !isAdminArea && !isAdminLogin && !isAuthRoute) {
      navigate('/login', true);
    }
  }, [pathname, adminChecked, adminAuthed, userChecked, user, navigate]);

  const effectiveSettings = bundle.settings;

  // Admin Login (PUBLIC)
  if (pathname === '/admin612600/login' || pathname === '/admin6126/login') {
    return (
      <>
        <AdminLoginPage
          settings={effectiveSettings}
          onSuccess={() => {
            setAdminAuthed(true);
            navigate('/admin612600/dashboard', true);
            pushToast('success', 'Signed in to SKP Admin.');
          }}
          onBackToApp={() => navigate(user ? '/home' : '/login')}
        />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
      </>
    );
  }

  // Protected Admin Panel Routes (/admin612600/* or /admin6126/*)
  if (pathname.startsWith('/admin612600/') || pathname.startsWith('/admin6126/')) {
    if (!adminChecked || !adminAuthed) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FDF2F8] dark:bg-slate-950 text-sm text-zinc-600">
          Redirecting to admin login...
        </div>
      );
    }
    const section = pathname.replace('/admin612600/', '').replace('/admin6126/', '').split('/')[0] || 'dashboard';
    return (
      <>
        <AdminPanel
          initialSection={section}
          onSectionRoute={(id) => navigate(`/admin612600/${id}`, true)}
          onSettingsUpdated={(s) => {
            applyBrandingTheme(s);
            setBundle((prev) => ({ ...prev, settings: s }));
          }}
          onLoggedOut={() => {
            setAdminAuthed(false);
            navigate('/admin612600/login', true);
          }}
          onOpenUserApp={() => navigate(user ? '/home' : '/login')}
          toast={pushToast}
        />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
      </>
    );
  }

  // User Auth Route (/login or /signup) or unauthenticated landing
  if (pathname === '/login' || pathname === '/signup' || (!userChecked || !user)) {
    return (
      <>
        <UserAuthPage
          settings={effectiveSettings}
          onAuthenticated={(u) => {
            setUser(u);
            navigate('/home', true);
            pushToast('success', `Welcome back, ${u.name}.`);
          }}
          onNavigate={navigate}
        />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
      </>
    );
  }

  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const chatRoomMatch = cleanPath.match(/^\/chat\/([^/]+)$/);
  const chatPeerId = chatRoomMatch ? decodeURIComponent(chatRoomMatch[1]) : null;

  const tabFromPath = (() => {
    const clean = cleanPath.replace(/^\//, '');
    if (chatRoomMatch || clean === 'chat' || clean === 'message') return 'message' as const;
    if (clean === 'notifications') return 'notifications' as const;
    if (['shopping', 'gaming', 'reels', 'wallet', 'profile'].includes(clean)) {
      return clean as 'shopping' | 'gaming' | 'reels' | 'wallet' | 'profile';
    }
    return 'home' as const;
  })();

  return (
    <>
      <UserPanel
        bundle={bundle}
        user={user}
        activeTab={tabFromPath}
        chatPeerId={chatPeerId}
        onTabChange={(tab) => navigate(tab === 'home' ? '/home' : tab === 'message' ? '/chat' : `/${tab}`)}
        onOpenDirectChat={(peerId) => navigate(`/chat/${encodeURIComponent(peerId)}`)}
        onOpenNotifications={() => navigate('/notifications')}
        onUserChange={setUser}
        onRefreshPublic={refreshPublic}
        onLogout={async () => {
          await apiRequest('/api/auth/logout', { method: 'POST' });
          setUser(null);
          navigate('/login', true);
        }}
        onRequireLogin={() => navigate('/login')}
        onPushToast={pushToast}
      />
      <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
    </>
  );
}
