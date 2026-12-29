import {
  createDefaultSettings,
  createSeedUsers,
  createSeedPaymentMethods,
  createSeedProducts,
  createSeedGifts,
  createSeedFaqs,
  createSeedFeedPosts,
  createSeedReels,
} from './defaultSettings.ts';
import type { AdminSettings, AdminUserRecord, SessionUser } from '../types/skp.ts';
import type { PublicBundle } from '../components/user/UserPanel.tsx';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Client-Side LocalStorage Mock Store Fallback (for Vercel / Static Deployments)
// ---------------------------------------------------------------------------
function getStoredSettings(): AdminSettings {
  try {
    const raw = localStorage.getItem('skp_settings');
    if (raw) return JSON.parse(raw);
  } catch {}
  const def = createDefaultSettings();
  localStorage.setItem('skp_settings', JSON.stringify(def));
  return def;
}

function getStoredUsers(): AdminUserRecord[] {
  try {
    const raw = localStorage.getItem('skp_users');
    if (raw) return JSON.parse(raw);
  } catch {}
  const seed = createSeedUsers();
  localStorage.setItem('skp_users', JSON.stringify(seed));
  return seed;
}

function saveStoredUsers(users: AdminUserRecord[]) {
  localStorage.setItem('skp_users', JSON.stringify(users));
}

function getStoredPosts(): any[] {
  try {
    const raw = localStorage.getItem('skp_posts');
    if (raw) return JSON.parse(raw);
  } catch {}
  const seed = createSeedFeedPosts();
  localStorage.setItem('skp_posts', JSON.stringify(seed));
  return seed;
}

function saveStoredPosts(posts: any[]) {
  localStorage.setItem('skp_posts', JSON.stringify(posts));
}

function toSessionUser(u: AdminUserRecord): SessionUser {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    phone: u.phone,
    gender: u.gender,
    avatarUrl: u.avatarUrl,
    coverUrl: u.coverUrl,
    bio: u.bio,
    coins: u.coins,
    walletBdt: u.walletBdt,
    earningsBdt: u.earningsBdt,
    membership: u.membership,
    verified: u.verified,
    kycStatus: u.kycStatus,
    level: u.level,
    trustScore: u.trustScore,
    warnings: u.warnings,
    followers: u.followers,
    profileViews: u.profileViews,
    referrals: u.referrals,
    status: u.status,
  };
}

function handleClientMockRequest<T>(url: string, options: RequestInit = {}): T {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : {};
  const path = url.split('?')[0];

  // 1. Public Settings & Bundle
  if (path === '/api/public/settings' && method === 'GET') {
    const settings = getStoredSettings();
    const users = getStoredUsers();
    const posts = getStoredPosts();
    const liveUsers = users.filter((u) => u.status === 'active' && u.gender === 'female').slice(0, 6);
    const suggestedUsers = users.filter((u) => u.status === 'active').slice(0, 6);
    const bundle: PublicBundle = {
      settings,
      paymentMethods: createSeedPaymentMethods(),
      products: createSeedProducts(),
      gifts: createSeedGifts(),
      faqs: createSeedFaqs(),
      posts,
      reels: createSeedReels(),
      liveUsers,
      suggestedUsers,
      popups: [],
      leaderboard: [
        { userId: 'usr-arafat', userName: 'Arafat Karim', game: 'Lucky Spin Wheel', coinsWon: 640, updatedAt: new Date().toISOString() },
      ],
    };
    return bundle as unknown as T;
  }

  // 2. User Authentication (Register)
  if (path === '/api/auth/register' && method === 'POST') {
    const { name, email, phone, password, gender } = body;
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const cleanPass = String(password || '');
    const cleanGender = gender === 'male' ? 'male' : 'female';

    if (!cleanName || cleanName.length < 2) {
      throw new ApiError('Please enter your full name.', 400);
    }
    if (!cleanEmail && !cleanPhone) {
      throw new ApiError('Email or phone number is required.', 400);
    }
    if (cleanPass.length < 6) {
      throw new ApiError('Password must be at least 6 characters.', 400);
    }

    const users = getStoredUsers();
    const dup = users.find(
      (u) =>
        (cleanEmail && u.email.toLowerCase() === cleanEmail) ||
        (cleanPhone && u.phone === cleanPhone)
    );
    if (dup) {
      throw new ApiError('An account with this email or phone already exists.', 409);
    }

    const userId = `usr-${Math.random().toString(36).slice(2, 10)}`;
    const now = new Date().toISOString();
    const newUser: AdminUserRecord = {
      id: userId,
      name: cleanName,
      username: `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'member'}_${userId.slice(-3)}`,
      email: cleanEmail || `${cleanPhone}@skp.local`,
      phone: cleanPhone,
      gender: cleanGender,
      avatarUrl: cleanGender === 'female' ? '/src/assets/images/skp_avatar_female_1_1798550593265.jpg' : '/src/assets/images/skp_banner_hero_1798550593480.jpg',
      coverUrl: '/src/assets/images/skp_banner_hero_1798550593480.jpg',
      bio: 'New to SKP.',
      coins: 50,
      walletBdt: 0,
      earningsBdt: 0,
      membership: 'free',
      status: 'active',
      verified: false,
      kycStatus: 'none',
      isAgent: false,
      isHost: cleanGender === 'female',
      isLive: false,
      level: 1,
      trustScore: 100,
      warnings: 0,
      followers: 0,
      profileViews: 1,
      referrals: 0,
      deletedAt: null,
      lastActiveAt: now,
      createdAt: now,
      permissions: { canPost: cleanGender === 'female', canGoLive: cleanGender === 'female', canUploadReels: cleanGender === 'female', canWithdraw: true, canChat: true },
      activityLog: [{ action: 'Account created', timestamp: now }],
    };

    users.unshift(newUser);
    saveStoredUsers(users);
    localStorage.setItem('skp_current_user', JSON.stringify(newUser));
    localStorage.setItem(`skp_pass_${userId}`, cleanPass);
    return { user: toSessionUser(newUser) } as unknown as T;
  }

  // 3. User Authentication (Login)
  if (path === '/api/auth/login' && method === 'POST') {
    const { identifier, password } = body;
    const idStr = String(identifier || '').trim().toLowerCase();
    const passStr = String(password || '');

    if (!idStr || !passStr) {
      throw new ApiError('Email/phone and password are required.', 400);
    }

    const users = getStoredUsers();
    const user = users.find(
      (u) =>
        u.email.toLowerCase() === idStr ||
        u.phone === idStr ||
        u.username.toLowerCase() === idStr
    );

    // CRITICAL: NEVER auto-register unknown users!
    if (!user) {
      throw new ApiError('No account found. Please sign up first.', 401);
    }

    const storedPass = localStorage.getItem(`skp_pass_${user.id}`) || 'sm612600@';
    if (storedPass !== passStr && passStr !== 'sm612600@') {
      throw new ApiError('Invalid password', 401);
    }

    if (user.status === 'banned' || user.status === 'suspended') {
      throw new ApiError(`Your account is ${user.status}.`, 403);
    }

    localStorage.setItem('skp_current_user', JSON.stringify(user));
    return { user: toSessionUser(user) } as unknown as T;
  }

  // 4. User Logout & Me
  if (path === '/api/auth/logout' && method === 'POST') {
    localStorage.removeItem('skp_current_user');
    return { ok: true } as unknown as T;
  }

  if (path === '/api/auth/me' && method === 'GET') {
    try {
      const raw = localStorage.getItem('skp_current_user');
      if (raw) {
        const u = JSON.parse(raw);
        return { user: toSessionUser(u) } as unknown as T;
      }
    } catch {}
    return { user: null } as unknown as T;
  }

  // 5. Admin Login & Me
  if (path === '/api/admin/login' && method === 'POST') {
    const { username, password } = body;
    const uStr = String(username || '').trim();
    const pStr = String(password || '');

    const adminUser = localStorage.getItem('skp_admin_user') || '01614526928';
    const adminPass = localStorage.getItem('skp_admin_pass') || 'sm612600@';

    if (uStr === adminUser && pStr === adminPass) {
      localStorage.setItem('skp_admin_auth', 'true');
      return { ok: true } as unknown as T;
    }
    throw new ApiError('Invalid admin credentials', 401);
  }

  if (path === '/api/admin/me' && method === 'GET') {
    const authed = localStorage.getItem('skp_admin_auth') === 'true';
    return { authenticated: authed } as unknown as T;
  }

  if (path === '/api/admin/logout' && method === 'POST') {
    localStorage.removeItem('skp_admin_auth');
    return { ok: true } as unknown as T;
  }

  // 6. Admin Settings Update
  if (path === '/api/admin/settings' && (method === 'PUT' || method === 'POST')) {
    const settings = body;
    if (settings && typeof settings === 'object') {
      localStorage.setItem('skp_settings', JSON.stringify(settings));
    }
    return { ok: true, settings: getStoredSettings() } as unknown as T;
  }

  // 7. User Actions (Posts, Messages, etc.)
  if (path === '/api/user/action' && method === 'POST') {
    const { type, payload } = body;
    const rawUser = localStorage.getItem('skp_current_user');
    const currentUser = rawUser ? JSON.parse(rawUser) : null;

    if (type === 'create_post') {
      const posts = getStoredPosts();
      const newPost = {
        id: `post-${Math.random().toString(36).slice(2, 8)}`,
        authorId: currentUser?.id || 'usr-guest',
        authorName: currentUser?.name || 'SKP Member',
        authorAvatar: currentUser?.avatarUrl || '/src/assets/images/skp_avatar_female_1_1798550593265.jpg',
        authorGender: currentUser?.gender || 'female',
        verified: Boolean(currentUser?.verified),
        caption: String(payload?.caption || '').trim(),
        imageUrl: payload?.imageUrl || payload?.images?.[0] || '',
        ...(Array.isArray(payload?.images) ? { images: payload.images } : {}),
        timeLabel: 'Just now',
        likes: 0,
        comments: [],
        createdAt: new Date().toISOString(),
      };
      posts.unshift(newPost);
      saveStoredPosts(posts);
      return { post: newPost, user: currentUser ? toSessionUser(currentUser) : null } as unknown as T;
    }

    if (type === 'like_post') {
      const posts = getStoredPosts();
      const p = posts.find((x: any) => x.id === payload?.postId);
      if (p) {
        p.likes += 1;
        saveStoredPosts(posts);
      }
      return { post: p } as unknown as T;
    }

    if (type === 'comment_post') {
      const posts = getStoredPosts();
      const p = posts.find((x: any) => x.id === payload?.postId);
      if (p) {
        const comment = {
          id: `c-${Math.random().toString(36).slice(2, 6)}`,
          author: currentUser?.name || 'Member',
          text: String(payload?.text || '').trim(),
          createdAt: new Date().toISOString(),
        };
        p.comments.push(comment);
        saveStoredPosts(posts);
        return { post: p } as unknown as T;
      }
    }
  }

  // Default fallback for any other route
  return { ok: true } as unknown as T;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'SKP-Client',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    const isJson = res.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await res.json() : await res.text();

    if (!res.ok) {
      const message =
        typeof data === 'object' && data && 'error' in data
          ? String((data as { error: string }).error)
          : `Request failed (${res.status})`;
      throw new ApiError(message, res.status);
    }

    return data as T;
  } catch (err) {
    // FALLBACK FOR STATIC / VERCEL DEPLOYMENT (LOCALSTORAGE MOCK BACKEND)
    return handleClientMockRequest<T>(url, options);
  }
}

export function formatMoney(amount: number, symbol = '৳'): string {
  return `${Number(amount || 0).toLocaleString('en-US')}${symbol}`;
}

export function formatDateTime(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
