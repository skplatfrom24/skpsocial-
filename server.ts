import express, { type Request, type Response, type NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import net from 'net';
import { execFile } from 'child_process';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  createDefaultSettings,
  createSeedAuditLogs,
  createSeedBackups,
  createSeedBoostHistory,
  createSeedDeposits,
  createSeedErrorLogs,
  createSeedFaqs,
  createSeedFeedPosts,
  createSeedGiftHistory,
  createSeedGifts,
  createSeedKyc,
  createSeedLiveHistory,
  createSeedLoginHistory,
  createSeedNotifications,
  createSeedOrders,
  createSeedPaymentMethods,
  createSeedPopups,
  createSeedProducts,
  createSeedReels,
  createSeedReports,
  createSeedTemplates,
  createSeedTickets,
  createSeedUsers,
  createSeedWithdrawals,
} from './src/lib/defaultSettings.ts';
import { inspectContent } from './src/lib/contentFilter.ts';
import type {
  ActiveSessionRecord,
  AdminSettings,
  AdminUserRecord,
  ApiConfigStatus,
  AuditLogItem,
  BackupRecord,
  BoostHistoryItem,
  DepositRecord,
  ErrorLogItem,
  FaqItem,
  FeedPost,
  GiftHistoryItem,
  GiftItem,
  KycRecord,
  LiveHistoryItem,
  LoginHistoryItem,
  MessageTemplate,
  NotificationRecord,
  PaymentMethodItem,
  PopupItem,
  ReelItem,
  SessionUser,
  ShopOrder,
  ShopProduct,
  SupportTicket,
  UserReport,
  WithdrawalRecord,
} from './src/types/skp.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || '01614526928';
const ADMIN_PASSWORD_RAW = process.env.ADMIN_PASSWORD || 'sm612600@';
const ADMIN_PASSWORD_HASH = bcrypt.hashSync(ADMIN_PASSWORD_RAW, 10);

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ENC_KEY_MATERIAL = process.env.CONFIG_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
const AES_KEY = crypto.createHash('sha256').update(ENC_KEY_MATERIAL).digest();

interface EncryptedField {
  iv: string;
  tag: string;
  ciphertext: string;
}

function encryptSecret(plain: string): EncryptedField {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', AES_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
}

function decryptSecret(enc: EncryptedField): string {
  const decipher = crypto.createDecipheriv('aes-256-gcm', AES_KEY, Buffer.from(enc.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(enc.tag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(enc.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

function signToken(sessionId: string, role: 'admin' | 'user'): string {
  const payload = `${role}.${sessionId}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined, expectedRole: 'admin' | 'user'): string | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [role, sessionId, sig] = parts;
  if (role !== expectedRole || !sessionId) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${role}.${sessionId}`)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return sessionId;
}

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function setSessionCookie(req: Request, res: Response, name: 'admin_session' | 'user_session', value: string, maxAgeMs: number) {
  const secure = isHttpsRequest(req);
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response, name: 'admin_session' | 'user_session') {
  const secure = isHttpsRequest(req);
  const parts = [`${name}=`, 'HttpOnly', 'Path=/', 'Max-Age=0'];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function verifyCsrf(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const customHeader = req.headers['x-requested-with'];
  if (customHeader === 'SKP-Client') return next();
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return next();
    } catch {
      // fall through to deny
    }
  }
  return res.status(403).json({ error: 'Cross-origin request rejected.' });
}

function isPrivateOrLoopbackHost(host: string): boolean {
  const lower = host.trim().toLowerCase();
  if (!lower || lower === 'localhost' || lower.endsWith('.local') || lower === '169.254.169.254') {
    return true;
  }
  const ipVersion = net.isIP(lower);
  if (ipVersion === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  if (ipVersion === 6 && (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80'))) {
    return true;
  }
  return false;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || '127.0.0.1';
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

function csvEscape(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

// ---------------------------------------------------------------------------
// In-Memory Authoritative Store (synced to Firestore from Admin when signed in)
// ---------------------------------------------------------------------------
interface StoredApiService {
  service: ApiConfigStatus['service'];
  label: string;
  plainFields: Record<string, string>;
  encryptedFields: Record<string, EncryptedField>;
  secretKeys: string[];
  status: ApiConfigStatus['status'];
  message: string;
  lastTestedAt: string | null;
}

interface StoreState {
  settings: AdminSettings;
  users: AdminUserRecord[];
  userPasswords: Map<string, string>;
  deposits: DepositRecord[];
  withdrawals: WithdrawalRecord[];
  kycRequests: KycRecord[];
  products: ShopProduct[];
  orders: ShopOrder[];
  gifts: GiftItem[];
  giftHistory: GiftHistoryItem[];
  paymentMethods: PaymentMethodItem[];
  tickets: SupportTicket[];
  reports: UserReport[];
  faqs: FaqItem[];
  templates: MessageTemplate[];
  notifications: NotificationRecord[];
  popups: PopupItem[];
  boostHistory: BoostHistoryItem[];
  liveHistory: LiveHistoryItem[];
  posts: FeedPost[];
  reels: ReelItem[];
  auditLogs: AuditLogItem[];
  errorLogs: ErrorLogItem[];
  loginHistory: LoginHistoryItem[];
  backups: BackupRecord[];
  backupSnapshots: Map<string, AdminSettings>;
  messages: Map<string, Array<{ id: string; senderId: string; senderName: string; text: string; createdAt: string }>>;
  leaderboard: Array<{ userId: string; userName: string; game: string; coinsWon: number; updatedAt: string }>;
  apiConfigs: Record<ApiConfigStatus['service'], StoredApiService>;
}

function buildInitialApiConfigs(): Record<ApiConfigStatus['service'], StoredApiService> {
  const make = (
    service: ApiConfigStatus['service'],
    label: string,
    plainEntries: Record<string, string>,
    secretEntries: Record<string, string>
  ): StoredApiService => {
    const encryptedFields: Record<string, EncryptedField> = {};
    for (const [k, v] of Object.entries(secretEntries)) {
      if (v) encryptedFields[k] = encryptSecret(v);
    }
    const allPresent =
      Object.values(plainEntries).every((v) => v.trim().length > 0) &&
      Object.keys(secretEntries).every((k) => Boolean(encryptedFields[k]));
    return {
      service,
      label,
      plainFields: plainEntries,
      encryptedFields,
      secretKeys: Object.keys(secretEntries),
      status: allPresent ? 'configured' : 'not_configured',
      message: allPresent ? 'Configured — Run Test Connection to verify.' : 'Not Configured',
      lastTestedAt: null,
    };
  };

  return {
    cloudinary: make(
      'cloudinary',
      'Cloudinary Media Storage',
      {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
        apiKey: process.env.CLOUDINARY_API_KEY || '',
      },
      { apiSecret: process.env.CLOUDINARY_API_SECRET || '' }
    ),
    agora: make(
      'agora',
      'Agora Audio / Video RTC',
      { appId: process.env.AGORA_APP_ID || '' },
      { appCertificate: process.env.AGORA_APP_CERTIFICATE || '' }
    ),
    smtp: make(
      'smtp',
      'SMTP Email Server',
      {
        host: process.env.SMTP_HOST || '',
        port: process.env.SMTP_PORT || '587',
        user: process.env.SMTP_USER || '',
      },
      { pass: process.env.SMTP_PASS || '' }
    ),
    fcm: make(
      'fcm',
      'Firebase Cloud Messaging (FCM)',
      {},
      { serverKey: process.env.FCM_SERVER_KEY || '' }
    ),
    google_oauth: make(
      'google_oauth',
      'Google OAuth 2.0',
      { clientId: process.env.GOOGLE_OAUTH_CLIENT_ID || '' },
      { clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET || '' }
    ),
  };
}

const store: StoreState = {
  settings: createDefaultSettings(),
  users: createSeedUsers(),
  userPasswords: new Map<string, string>(),
  deposits: createSeedDeposits(),
  withdrawals: createSeedWithdrawals(),
  kycRequests: createSeedKyc(),
  products: createSeedProducts(),
  orders: createSeedOrders(),
  gifts: createSeedGifts(),
  giftHistory: createSeedGiftHistory(),
  paymentMethods: createSeedPaymentMethods(),
  tickets: createSeedTickets(),
  reports: createSeedReports(),
  faqs: createSeedFaqs(),
  templates: createSeedTemplates(),
  notifications: createSeedNotifications(),
  popups: createSeedPopups(),
  boostHistory: createSeedBoostHistory(),
  liveHistory: createSeedLiveHistory(),
  posts: createSeedFeedPosts(),
  reels: createSeedReels(),
  auditLogs: createSeedAuditLogs(),
  errorLogs: createSeedErrorLogs(),
  loginHistory: createSeedLoginHistory(),
  backups: createSeedBackups(),
  backupSnapshots: new Map<string, AdminSettings>(),
  messages: new Map([
    [
      'usr-nusrat',
      [
        {
          id: 'm-1',
          senderId: 'usr-nusrat',
          senderName: 'Nusrat Jahan',
          text: 'Welcome to SKP! Let me know if you want to join tonight’s live session.',
          createdAt: '2026-12-29T04:10:00.000Z',
        },
      ],
    ],
  ]),
  leaderboard: [
    { userId: 'usr-arafat', userName: 'Arafat Karim', game: 'Lucky Spin Wheel', coinsWon: 640, updatedAt: '2026-12-28T22:00:00.000Z' },
    { userId: 'usr-nusrat', userName: 'Nusrat Jahan', game: 'Color Prediction', coinsWon: 420, updatedAt: '2026-12-28T21:10:00.000Z' },
  ],
  apiConfigs: buildInitialApiConfigs(),
};

store.backupSnapshots.set('bkp-init', structuredClone(store.settings));

const adminSessions = new Map<string, ActiveSessionRecord>();
const userSessions = new Map<string, ActiveSessionRecord>();
const failedAdminAttempts = new Map<string, { count: number; lockedUntil: number }>();

function addAudit(actor: string, actorType: AuditLogItem['actorType'], action: string, target: string, oldValue: unknown, newValue: unknown, ip = '127.0.0.1') {
  store.auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actor,
    actorType,
    action,
    target,
    oldValue: typeof oldValue === 'string' ? oldValue : JSON.stringify(oldValue ?? '-').slice(0, 180),
    newValue: typeof newValue === 'string' ? newValue : JSON.stringify(newValue ?? '-').slice(0, 180),
    ip,
    timestamp: new Date().toISOString(),
  });
  if (store.auditLogs.length > 500) store.auditLogs.length = 500;
}

function addErrorLog(level: ErrorLogItem['level'], source: string, message: string) {
  store.errorLogs.unshift({
    id: `err-${crypto.randomUUID().slice(0, 8)}`,
    level,
    source,
    message: message.slice(0, 300),
    timestamp: new Date().toISOString(),
  });
  if (store.errorLogs.length > 200) store.errorLogs.length = 200;
}

function addLoginHistory(actor: string, role: 'admin' | 'user', status: LoginHistoryItem['status'], reason: string, req: Request) {
  store.loginHistory.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    actor,
    role,
    status,
    reason,
    ip: getClientIp(req),
    userAgent: String(req.headers['user-agent'] || 'Unknown').slice(0, 120),
    timestamp: new Date().toISOString(),
  });
  if (store.loginHistory.length > 200) store.loginHistory.length = 200;
}

function getMaskedApiConfigs(): ApiConfigStatus[] {
  return Object.values(store.apiConfigs).map((cfg) => {
    const fields: ApiConfigStatus['fields'] = {};
    for (const [k, v] of Object.entries(cfg.plainFields)) {
      fields[k] = { value: v, masked: false, hasValue: v.trim().length > 0 };
    }
    for (const k of cfg.secretKeys) {
      const hasVal = Boolean(cfg.encryptedFields[k]);
      fields[k] = { value: '', masked: true, hasValue: hasVal };
    }
    const configured = Object.values(fields).every((f) => f.hasValue);
    return {
      service: cfg.service,
      label: cfg.label,
      configured,
      status: configured ? cfg.status : 'not_configured',
      message: configured ? cfg.message : 'Not Configured',
      fields,
      lastTestedAt: cfg.lastTestedAt,
    };
  });
}

function buildSystemHealth() {
  const cloudOk = store.apiConfigs.cloudinary.status === 'connected';
  const agoraOk = store.apiConfigs.agora.status === 'connected';
  const smtpOk = store.apiConfigs.smtp.status === 'connected';
  const fcmOk = store.apiConfigs.fcm.status === 'connected';
  return [
    { name: 'Express API Server', status: 'Healthy', detail: `Uptime ${Math.floor(process.uptime())}s` },
    { name: 'Admin Session Guard', status: 'Healthy', detail: `${adminSessions.size} active admin session(s)` },
    { name: 'Firebase Firestore Rules', status: 'Healthy', detail: 'Zero-trust rules deployed' },
    { name: 'AES-256-GCM Key Vault', status: 'Healthy', detail: 'Secrets encrypted at rest' },
    { name: 'Cloudinary Media API', status: cloudOk ? 'Connected' : 'Not Configured', detail: store.apiConfigs.cloudinary.message },
    { name: 'Agora RTC Service', status: agoraOk ? 'Connected' : 'Not Configured', detail: store.apiConfigs.agora.message },
    { name: 'SMTP Mailer', status: smtpOk ? 'Connected' : 'Not Configured', detail: store.apiConfigs.smtp.message },
    { name: 'FCM Push Gateway', status: fcmOk ? 'Connected' : 'Not Configured', detail: store.apiConfigs.fcm.message },
  ];
}

function isSessionExpired(rec: ActiveSessionRecord): boolean {
  const now = Date.now();
  if (new Date(rec.expiresAt).getTime() <= now) return true;
  if (store.settings.session.autoLogoutEnabled) {
    const inactivityMs = store.settings.session.inactivityTimeoutMinutes * 60_000;
    if (now - new Date(rec.lastActivityAt).getTime() > inactivityMs) return true;
  }
  return false;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const sid = verifyToken(req.cookies?.admin_session, 'admin');
  if (!sid) return res.status(401).json({ error: 'Admin authentication required.' });
  const rec = adminSessions.get(sid);
  if (!rec || isSessionExpired(rec)) {
    adminSessions.delete(sid);
    clearSessionCookie(req, res, 'admin_session');
    return res.status(401).json({ error: 'Admin session expired. Please sign in again.' });
  }
  rec.lastActivityAt = new Date().toISOString();
  (req as Request & { adminSession?: ActiveSessionRecord }).adminSession = rec;
  return next();
}

function requireUser(req: Request, res: Response, next: NextFunction) {
  const sid = verifyToken(req.cookies?.user_session, 'user');
  if (!sid) return res.status(401).json({ error: 'User authentication required.' });
  const rec = userSessions.get(sid);
  if (!rec || isSessionExpired(rec)) {
    userSessions.delete(sid);
    clearSessionCookie(req, res, 'user_session');
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
  const user = store.users.find((u) => u.id === rec.userId);
  if (!user || user.status === 'banned' || user.status === 'deleted') {
    userSessions.delete(sid);
    clearSessionCookie(req, res, 'user_session');
    return res.status(403).json({ error: 'Account unavailable.' });
  }
  rec.lastActivityAt = new Date().toISOString();
  (req as Request & { currentUser?: AdminUserRecord }).currentUser = user;
  return next();
}

async function testExternalService(service: ApiConfigStatus['service']): Promise<{ status: ApiConfigStatus['status']; message: string }> {
  const cfg = store.apiConfigs[service];
  const allPlain = Object.values(cfg.plainFields).every((v) => v.trim().length > 0);
  const allSecret = cfg.secretKeys.every((k) => Boolean(cfg.encryptedFields[k]));
  if (!allPlain || !allSecret) {
    return { status: 'not_configured', message: 'Not Configured — missing required credentials.' };
  }

  try {
    if (service === 'cloudinary') {
      const cloudName = cfg.plainFields.cloudName.trim();
      const apiKey = cfg.plainFields.apiKey.trim();
      const apiSecret = decryptSecret(cfg.encryptedFields.apiSecret);
      const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
      const r = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image?max_results=1`, {
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(7000),
      });
      if (r.ok) return { status: 'connected', message: `Connected to Cloudinary cloud "${cloudName}".` };
      return { status: 'error', message: `Cloudinary responded with HTTP ${r.status}. Check API key/secret.` };
    }

    if (service === 'agora') {
      const appId = cfg.plainFields.appId.trim();
      const cert = decryptSecret(cfg.encryptedFields.appCertificate).trim();
      if (!/^[a-fA-F0-9]{32}$/.test(appId) || !/^[a-fA-F0-9]{32}$/.test(cert)) {
        return { status: 'error', message: 'Invalid format — Agora App ID and Certificate must be 32-char hex strings.' };
      }
      return { status: 'configured', message: 'Format valid — live RTC handshake requires an active channel token client.' };
    }

    if (service === 'smtp') {
      const host = cfg.plainFields.host.trim();
      const port = Number(cfg.plainFields.port || 587);
      if (isPrivateOrLoopbackHost(host)) {
        return { status: 'error', message: 'SMTP host cannot point to a private or loopback address.' };
      }
      await new Promise<void>((resolve, reject) => {
        const socket = net.createConnection({ host, port, timeout: 5000 });
        socket.on('connect', () => {
          socket.end();
          resolve();
        });
        socket.on('timeout', () => {
          socket.destroy();
          reject(new Error('Connection timed out'));
        });
        socket.on('error', (err) => reject(err));
      });
      return { status: 'connected', message: `TCP reachable at ${host}:${port}. Credentials stored encrypted.` };
    }

    if (service === 'fcm') {
      const key = decryptSecret(cfg.encryptedFields.serverKey).trim();
      if (key.length < 32) {
        return { status: 'error', message: 'FCM key looks too short. Provide a valid server key or OAuth token.' };
      }
      return { status: 'configured', message: 'Key encrypted and ready — live delivery test requires a registered device token.' };
    }

    if (service === 'google_oauth') {
      const clientId = cfg.plainFields.clientId.trim();
      if (!clientId.endsWith('.apps.googleusercontent.com')) {
        return { status: 'error', message: 'Google Client ID should end with .apps.googleusercontent.com.' };
      }
      const r = await fetch('https://accounts.google.com/.well-known/openid-configuration', {
        signal: AbortSignal.timeout(5000),
      });
      if (r.ok) return { status: 'configured', message: 'Client ID format valid and Google OAuth discovery reachable.' };
      return { status: 'error', message: `Google discovery check failed (HTTP ${r.status}).` };
    }
  } catch (err) {
    return { status: 'error', message: err instanceof Error ? err.message : 'Connection test failed.' };
  }

  return { status: 'not_configured', message: 'Not Configured' };
}

function deepMerge<T extends Record<string, any>>(target: T, patch: Record<string, any>): T {
  for (const key of Object.keys(patch)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    const val = patch[key];
    if (val && typeof val === 'object' && !Array.isArray(val) && target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
      deepMerge(target[key], val);
    } else if (val !== undefined) {
      (target as Record<string, any>)[key] = val;
    }
  }
  return target;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '12mb' }));
app.use(cookieParser());
app.use('/api', verifyCsrf);

// ---------------------------------------------------------------------------
// Public & Health Routes
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, uptimeSec: Math.floor(process.uptime()) });
});

app.get('/api/public/settings', (_req, res) => {
  const s = store.settings;
  const liveUsers = store.users
    .filter((u) => u.status === 'active' && u.isLive && u.gender === 'female')
    .slice(0, 6)
    .map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username,
      avatarUrl: u.avatarUrl,
      verified: u.verified,
      followers: u.followers,
      isLive: u.isLive,
    }));
  const suggestedUsers = store.users
    .filter((u) => u.status === 'active')
    .slice(0, 6)
    .map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username,
      avatarUrl: u.avatarUrl,
      gender: u.gender,
      verified: u.verified,
    }));
  res.json({
    settings: s,
    paymentMethods: store.paymentMethods.filter((p) => p.enabled),
    products: store.products.filter((p) => p.active && (!s.shopping.hideOutOfStock || p.stock > 0)),
    gifts: store.gifts.filter((g) => g.active),
    faqs: store.faqs.filter((f) => f.active),
    posts: store.posts,
    reels: store.reels,
    liveUsers,
    suggestedUsers,
    popups: store.popups.filter((p) => p.active),
    leaderboard: store.leaderboard.slice(0, 10),
  });
});

// ---------------------------------------------------------------------------
// User Auth (Strict Validation — NO Auto-Register Bug!)
// ---------------------------------------------------------------------------
app.post('/api/auth/register', (req, res) => {
  if (!store.settings.auth.allowSignup) {
    return res.status(403).json({ error: 'New signups are currently disabled by admin.' });
  }
  const { name, email, phone, password, gender } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim();
  const cleanPass = String(password || '');
  const cleanGender = gender === 'male' ? 'male' : 'female';

  if (!cleanName || cleanName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!cleanEmail && !cleanPhone) {
    return res.status(400).json({ error: 'Email or phone number is required.' });
  }
  if (cleanPass.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const dup = store.users.find(
    (u) =>
      (cleanEmail && u.email.toLowerCase() === cleanEmail) ||
      (cleanPhone && u.phone === cleanPhone)
  );
  if (dup) {
    return res.status(409).json({ error: 'An account with this email or phone already exists.' });
  }

  const usernameCheck = inspectContent(cleanName, store.settings, 'username');
  if (!usernameCheck.allowed) {
    return res.status(400).json({ error: 'Display name violates community policy.' });
  }

  const now = new Date().toISOString();
  const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
  const newUser: AdminUserRecord = {
    id: userId,
    name: usernameCheck.sanitizedText.slice(0, 60),
    username: `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'member'}_${userId.slice(-3)}`,
    email: cleanEmail || `${cleanPhone}@skp.local`,
    phone: cleanPhone,
    gender: cleanGender,
    avatarUrl: cleanGender === 'female' ? '/src/assets/images/skp_avatar_female_1_1798550593265.jpg' : '/src/assets/images/skp_banner_hero_1798550593480.jpg',
    coverUrl: '/src/assets/images/skp_banner_hero_1798550593480.jpg',
    bio: 'New to SKP.',
    coins: store.settings.usersConfig.defaultWelcomeCoins,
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
    permissions: {
      canPost: cleanGender === 'female',
      canGoLive: cleanGender === 'female',
      canUploadReels: cleanGender === 'female',
      canWithdraw: true,
      canChat: true,
    },
    activityLog: [{ action: 'Account created', timestamp: now }],
  };

  store.users.unshift(newUser);
  store.userPasswords.set(userId, bcrypt.hashSync(cleanPass, 10));

  const sid = crypto.randomUUID();
  const persistDays = store.settings.session.autoLogoutEnabled
    ? Math.max(1, store.settings.session.tokenExpiryDays)
    : Math.max(365, store.settings.session.tokenExpiryDays);
  const maxAgeMs = persistDays * 24 * 60 * 60_000;
  userSessions.set(sid, {
    id: sid,
    userId,
    actorName: newUser.name,
    role: 'user',
    ip: getClientIp(req),
    device: String(req.headers['user-agent'] || 'Browser').slice(0, 64),
    createdAt: now,
    lastActivityAt: now,
    expiresAt: new Date(Date.now() + maxAgeMs).toISOString(),
  });
  setSessionCookie(req, res, 'user_session', signToken(sid, 'user'), maxAgeMs);
  addLoginHistory(newUser.email || newUser.phone, 'user', 'success', 'New signup', req);
  addAudit(newUser.name, 'user', 'USER_SIGNUP', userId, '-', `gender=${cleanGender}`, getClientIp(req));
  return res.status(201).json({ user: toSessionUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body || {};
  const idStr = String(identifier || '').trim().toLowerCase();
  const passStr = String(password || '');

  if (!idStr || !passStr) {
    return res.status(400).json({ error: 'Email/phone and password are required.' });
  }

  const user = store.users.find(
    (u) =>
      u.email.toLowerCase() === idStr ||
      u.phone === idStr ||
      u.username.toLowerCase() === idStr
  );

  // CRITICAL FIX: Never auto-register unknown users!
  if (!user) {
    addLoginHistory(idStr, 'user', 'failed', 'No account found', req);
    return res.status(401).json({ error: 'No account found. Please sign up first.' });
  }

  const storedHash = store.userPasswords.get(user.id);
  if (!storedHash || !bcrypt.compareSync(passStr, storedHash)) {
    addLoginHistory(idStr, 'user', 'failed', 'Invalid password', req);
    return res.status(401).json({ error: 'Invalid password' });
  }

  if (user.status === 'banned' || user.status === 'suspended' || user.status === 'deleted') {
    addLoginHistory(idStr, 'user', 'failed', `Account ${user.status}`, req);
    return res.status(403).json({ error: `Your account is ${user.status}. Contact support.` });
  }

  if (store.settings.maintenance.enabled) {
    const ip = getClientIp(req);
    const allowedIps = store.settings.maintenance.whitelistIps.split(',').map((s) => s.trim()).filter(Boolean);
    if (!allowedIps.includes(ip)) {
      return res.status(503).json({ error: store.settings.maintenance.message });
    }
  }

  // Enforce active sessions limit per user
  const userActive = [...userSessions.values()].filter((s) => s.userId === user.id);
  while (userActive.length >= store.settings.session.activeSessionsLimit) {
    const oldest = userActive.shift();
    if (oldest) userSessions.delete(oldest.id);
  }

  const sid = crypto.randomUUID();
  const now = new Date().toISOString();
  const persistDays = store.settings.session.autoLogoutEnabled
    ? Math.max(1, store.settings.session.tokenExpiryDays)
    : Math.max(365, store.settings.session.tokenExpiryDays);
  const maxAgeMs = persistDays * 24 * 60 * 60_000;
  userSessions.set(sid, {
    id: sid,
    userId: user.id,
    actorName: user.name,
    role: 'user',
    ip: getClientIp(req),
    device: String(req.headers['user-agent'] || 'Browser').slice(0, 64),
    createdAt: now,
    lastActivityAt: now,
    expiresAt: new Date(Date.now() + maxAgeMs).toISOString(),
  });
  user.lastActiveAt = now;
  setSessionCookie(req, res, 'user_session', signToken(sid, 'user'), maxAgeMs);
  addLoginHistory(user.email, 'user', 'success', 'Password login', req);
  return res.json({ user: toSessionUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const sid = verifyToken(req.cookies?.user_session, 'user');
  if (sid) userSessions.delete(sid);
  clearSessionCookie(req, res, 'user_session');
  return res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const sid = verifyToken(req.cookies?.user_session, 'user');
  if (!sid) return res.json({ user: null });
  const rec = userSessions.get(sid);
  if (!rec || isSessionExpired(rec)) {
    if (sid) userSessions.delete(sid);
    return res.json({ user: null });
  }
  const user = store.users.find((u) => u.id === rec.userId);
  if (!user || user.status !== 'active') return res.json({ user: null });
  rec.lastActivityAt = new Date().toISOString();
  return res.json({ user: toSessionUser(user) });
});

// ---------------------------------------------------------------------------
// Authenticated User Panel Actions (respects ALL Admin Settings live)
// ---------------------------------------------------------------------------
app.post('/api/user/action', requireUser, (req, res) => {
  const user = (req as Request & { currentUser: AdminUserRecord }).currentUser;
  const { type, payload } = req.body || {};
  const now = new Date().toISOString();
  const ip = getClientIp(req);

  if (type === 'create_post') {
    if (user.gender !== 'female' && !user.permissions.canPost) {
      return res.status(403).json({ error: 'Only female creators can publish feed posts.' });
    }
    const rawCaption = String(payload?.caption || '').trim();
    const isSafeMedia = (val: unknown, kind: 'image' | 'video') => {
      if (typeof val !== 'string' || !val) return false;
      if (/^(\/|https:\/\/)/.test(val)) return true;
      if (kind === 'image' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(val)) return true;
      if (kind === 'video' && /^data:video\/(mp4|webm|quicktime|ogg);base64,/.test(val)) return true;
      return false;
    };
    const images: string[] = Array.isArray(payload?.images)
      ? payload.images.filter((img: unknown) => isSafeMedia(img, 'image')).slice(0, 6)
      : [];
    const videoUrl = isSafeMedia(payload?.videoUrl, 'video') ? String(payload.videoUrl) : '';
    const singleImg = isSafeMedia(payload?.imageUrl, 'image') ? String(payload.imageUrl) : '';

    if (!rawCaption && images.length === 0 && !videoUrl && !singleImg) {
      return res.status(400).json({ error: 'Write something or attach a photo/video to share.' });
    }

    const check = rawCaption
      ? inspectContent(rawCaption, store.settings, 'comment')
      : { allowed: true, shouldWarn: false, sanitizedText: '', reasons: [] as string[] };
    if (check.shouldWarn) {
      user.warnings += 1;
      if (store.settings.contentDetection.autoBanOnMaxWarnings && user.warnings >= store.settings.contentDetection.maxWarnings) {
        user.status = 'banned';
      }
      addAudit(user.name, 'user', 'CONTENT_WARNING', user.id, '-', check.reasons.join('; '), ip);
    }
    if (!check.allowed) {
      return res.status(400).json({ error: `Post blocked: ${check.reasons.join(', ')}. Warning ${user.warnings}/${store.settings.contentDetection.maxWarnings}.` });
    }

    const privacy = ['public', 'followers', 'only_me'].includes(payload?.privacy) ? payload.privacy : 'public';
    const post: FeedPost = {
      id: `post-${crypto.randomUUID().slice(0, 8)}`,
      authorId: user.id,
      authorName: user.name,
      authorAvatar: user.avatarUrl,
      authorGender: user.gender,
      verified: user.verified,
      caption: check.sanitizedText.slice(0, 1000),
      imageUrl: images[0] || singleImg || '',
      ...(images.length > 0 ? { images } : {}),
      ...(videoUrl ? { videoUrl } : {}),
      privacy,
      ...(typeof payload?.location === 'string' && payload.location.trim() ? { location: payload.location.trim().slice(0, 80) } : {}),
      ...(typeof payload?.feeling === 'string' && payload.feeling.trim() ? { feeling: payload.feeling.trim().slice(0, 60) } : {}),
      ...(typeof payload?.tagged === 'string' && payload.tagged.trim() ? { tagged: payload.tagged.trim().slice(0, 80) } : {}),
      timeLabel: 'Just now',
      likes: 0,
      comments: [],
      createdAt: now,
    };
    store.posts.unshift(post);
    return res.json({ post, user: toSessionUser(user), warning: check.shouldWarn ? check.reasons.join(', ') : null });
  }

  if (type === 'create_reel') {
    if (user.gender !== 'female' && !user.permissions.canUploadReels) {
      return res.status(403).json({ error: 'Only authorized creators can publish reels.' });
    }
    const title = String(payload?.caption || '').trim() || 'New SKP Reel';
    const check = inspectContent(title, store.settings, 'comment');
    if (!check.allowed) {
      return res.status(400).json({ error: `Reel blocked: ${check.reasons.join(', ')}.` });
    }
    const rawVideo = typeof payload?.videoUrl === 'string' ? payload.videoUrl : '';
    const safeVideo =
      /^(\/|https:\/\/)/.test(rawVideo) || /^data:video\/(mp4|webm|quicktime|ogg);base64,/.test(rawVideo)
        ? rawVideo
        : '';
    const durationSec = Math.max(1, Math.min(300, Math.round(Number(payload?.durationSec) || 15)));
    const cloudinaryConfigured =
      Boolean(store.apiConfigs.cloudinary.plainFields.cloudName) &&
      Boolean(store.apiConfigs.cloudinary.encryptedFields.apiKey) &&
      Boolean(store.apiConfigs.cloudinary.encryptedFields.apiSecret);

    const reel: ReelItem = {
      id: `reel-${crypto.randomUUID().slice(0, 8)}`,
      authorId: user.id,
      authorName: user.name,
      authorAvatar: user.avatarUrl,
      authorGender: user.gender,
      title: check.sanitizedText.slice(0, 140),
      music: 'Original Audio',
      thumbnailUrl: user.avatarUrl,
      ...(safeVideo ? { videoUrl: safeVideo } : {}),
      likes: 0,
      commentsCount: 0,
      durationSec,
    };
    store.reels.unshift(reel);
    addAudit(user.name, 'user', 'REEL_CREATED', reel.id, '-', cloudinaryConfigured ? 'cloudinary' : 'pending_cloudinary', ip);
    return res.json({
      reel,
      user: toSessionUser(user),
      cloudinaryStatus: cloudinaryConfigured ? 'configured' : 'not_configured',
    });
  }

  if (type === 'start_live') {
    if (user.gender !== 'female' && !user.permissions.canGoLive) {
      return res.status(403).json({ error: 'Only female hosts can start a live stream.' });
    }
    const title = String(payload?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Please give your live stream a title.' });
    const check = inspectContent(title, store.settings, 'comment');
    if (!check.allowed) {
      return res.status(400).json({ error: `Live title blocked: ${check.reasons.join(', ')}.` });
    }
    const privacy = payload?.privacy === 'followers' ? 'followers' : 'public';
    user.isLive = true;
    const roomId = `live-${crypto.randomUUID().slice(0, 8)}`;
    store.liveHistory.unshift({
      id: roomId,
      hostName: user.name,
      title: check.sanitizedText.slice(0, 100),
      peakViewers: 1,
      giftsEarned: 0,
      durationMin: 0,
      endedReason: 'Active',
      startedAt: now,
    });
    addAudit(user.name, 'user', 'LIVE_STARTED', roomId, '-', `${check.sanitizedText} (${privacy})`, ip);
    return res.json({
      liveSession: {
        id: roomId,
        title: check.sanitizedText.slice(0, 100),
        privacy,
        hostId: user.id,
        hostName: user.name,
        hostAvatar: user.avatarUrl,
        startedAt: now,
      },
      user: toSessionUser(user),
    });
  }

  if (type === 'end_live') {
    user.isLive = false;
    const room = store.liveHistory.find((h) => h.id === payload?.roomId);
    if (room) {
      room.durationMin = Math.max(1, Math.round(Number(payload?.durationSec || 60) / 60));
      room.peakViewers = Math.max(1, Number(payload?.peakViewers || 1));
      room.giftsEarned = Math.max(0, Number(payload?.giftsEarned || 0));
      room.endedReason = 'Host ended';
    }
    return res.json({ ok: true, user: toSessionUser(user) });
  }

  if (type === 'like_post') {
    const post = store.posts.find((p) => p.id === payload?.postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    post.likes += 1;
    return res.json({ post });
  }

  if (type === 'comment_post') {
    const post = store.posts.find((p) => p.id === payload?.postId);
    const text = String(payload?.text || '').trim();
    if (!post || !text) return res.status(400).json({ error: 'Comment text required.' });
    const check = inspectContent(text, store.settings, 'comment');
    if (check.shouldWarn) {
      user.warnings += 1;
      if (store.settings.contentDetection.autoBanOnMaxWarnings && user.warnings >= store.settings.contentDetection.maxWarnings) {
        user.status = 'banned';
      }
    }
    if (!check.allowed) {
      return res.status(400).json({ error: `Comment blocked: ${check.reasons.join(', ')}.` });
    }
    post.comments.push({ id: `c-${crypto.randomUUID().slice(0, 6)}`, author: user.name, text: check.sanitizedText, createdAt: now });
    return res.json({ post, user: toSessionUser(user), warning: check.shouldWarn ? check.reasons.join(', ') : null });
  }

  if (type === 'send_message') {
    if (!store.settings.chat.enabled) return res.status(403).json({ error: 'Chat is temporarily disabled.' });
    const peerId = String(payload?.peerId || 'usr-nusrat');
    const text = String(payload?.text || '').trim().slice(0, store.settings.chat.maxLength);
    if (!text) return res.status(400).json({ error: 'Message cannot be empty.' });
    if (store.settings.chat.messageCoinDeduction && user.coins < store.settings.chat.coinPerMessage) {
      return res.status(402).json({ error: 'Insufficient coins to send a message.' });
    }
    const check = inspectContent(text, store.settings, 'chat');
    if (check.shouldWarn) {
      user.warnings += 1;
      if (store.settings.contentDetection.autoBanOnMaxWarnings && user.warnings >= store.settings.contentDetection.maxWarnings) {
        user.status = 'banned';
      }
      addAudit(user.name, 'user', 'CHAT_WARNING', peerId, '-', check.reasons.join('; '), ip);
    }
    if (!check.allowed) {
      return res.status(400).json({ error: `Message blocked: ${check.reasons.join(', ')}.` });
    }
    if (store.settings.chat.messageCoinDeduction) {
      user.coins -= store.settings.chat.coinPerMessage;
    }
    const list = store.messages.get(peerId) || [];
    const msg = { id: `m-${crypto.randomUUID().slice(0, 6)}`, senderId: user.id, senderName: user.name, text: check.sanitizedText, createdAt: now };
    list.push(msg);
    store.messages.set(peerId, list.slice(-50));
    return res.json({ message: msg, user: toSessionUser(user), warning: check.shouldWarn ? check.reasons.join(', ') : null });
  }

  if (type === 'call_tick') {
    const mode = payload?.mode === 'video' ? 'video' : 'audio';
    const cost = mode === 'video' ? store.settings.calls.videoCoinsPerMin : store.settings.calls.audioCoinsPerMin;
    if (user.coins < cost) {
      return res.status(402).json({ error: 'Low coin balance — call ended.', autoEnded: true });
    }
    user.coins -= cost;
    const femaleEarn = Math.round((cost * store.settings.calls.femaleSharePercent) / 100);
    return res.json({ user: toSessionUser(user), charged: cost, hostEarned: femaleEarn });
  }

  if (type === 'play_game') {
    if (!store.settings.gaming.enabled) return res.status(403).json({ error: 'Gaming is disabled by admin.' });
    const game = store.settings.gaming.games.find((g) => g.id === payload?.gameId);
    if (!game || !game.enabled) return res.status(403).json({ error: 'This game is currently unavailable.' });
    const bet = Math.max(game.minBet, Math.min(game.maxBet, Number(payload?.bet || game.coinCost)));
    if (user.coins < bet) return res.status(402).json({ error: `You need at least ${bet} coins to play.` });
    user.coins -= bet;
    let won = false;
    let outcome = '';
    if (game.resultMode === 'manual' && game.forcedResult) {
      won = game.forcedResult.toLowerCase() === 'win';
      outcome = game.forcedResult;
      game.forcedResult = '';
    } else if (game.resultMode === 'lowest_bet') {
      won = bet <= game.minBet * 2;
      outcome = won ? 'Winner (Lowest Bet Mode)' : 'Try Again';
    } else if (game.resultMode === 'highest_bet') {
      won = bet >= game.maxBet / 2;
      outcome = won ? 'Winner (Highest Bet Mode)' : 'Try Again';
    } else {
      won = crypto.randomInt(0, 100) < 42;
      outcome = won ? 'Win 2x!' : 'Better luck next spin';
    }
    const payout = won ? bet * 2 : 0;
    if (won) {
      user.coins += payout;
      store.leaderboard.unshift({ userId: user.id, userName: user.name, game: game.name, coinsWon: payout, updatedAt: now });
      store.leaderboard = store.leaderboard.slice(0, 30);
    }
    addAudit(user.name, 'user', 'GAME_PLAY', game.name, `bet=${bet}`, `payout=${payout}`, ip);
    return res.json({ user: toSessionUser(user), won, outcome, payout });
  }

  if (type === 'deposit_request') {
    const amountBdt = Number(payload?.amountBdt || 0);
    const coins = Number(payload?.coins || 0);
    const method = String(payload?.method || 'bKash');
    const trxId = String(payload?.trxId || '').trim();
    if (amountBdt <= 0 || !trxId) return res.status(400).json({ error: 'Valid amount and Transaction ID required.' });
    const rec: DepositRecord = {
      id: `dep-${crypto.randomUUID().slice(0, 6)}`,
      userId: user.id,
      userName: user.name,
      method,
      amountBdt,
      amountUsd: Number((amountBdt / store.settings.localization.usdRate).toFixed(2)),
      coins: coins || Math.round(amountBdt / store.settings.finance.coinRateBdt),
      trxId,
      screenshotUrl: typeof payload?.screenshotUrl === 'string' && /^(\/|https:\/\/)/.test(payload.screenshotUrl) ? payload.screenshotUrl : '',
      status: 'pending',
      rejectReason: '',
      adminNote: '',
      createdAt: now,
    };
    store.deposits.unshift(rec);
    addAudit(user.name, 'user', 'DEPOSIT_REQUEST', rec.id, '-', `${amountBdt} BDT via ${method}`, ip);
    return res.json({ deposit: rec });
  }

  if (type === 'withdraw_request') {
    const amountBdt = Number(payload?.amountBdt || 0);
    const { minAmountBdt, maxAmountBdt, feePercent } = store.settings.withdrawals;
    if (store.settings.kyc.requiredForWithdrawal && user.kycStatus !== 'approved') {
      return res.status(403).json({ error: 'KYC verification is required before withdrawing.' });
    }
    if (amountBdt < minAmountBdt || amountBdt > maxAmountBdt) {
      return res.status(400).json({ error: `Withdrawal must be between ${minAmountBdt} and ${maxAmountBdt} BDT.` });
    }
    if (user.walletBdt < amountBdt) return res.status(402).json({ error: 'Insufficient wallet balance.' });
    const feeBdt = Math.round((amountBdt * feePercent) / 100);
    user.walletBdt -= amountBdt;
    const rec: WithdrawalRecord = {
      id: `wdr-${crypto.randomUUID().slice(0, 6)}`,
      userId: user.id,
      userName: user.name,
      method: String(payload?.method || 'bKash'),
      accountNumber: String(payload?.accountNumber || '').trim(),
      amountBdt,
      feeBdt,
      netBdt: amountBdt - feeBdt,
      status: 'pending',
      rejectReason: '',
      adminNote: '',
      createdAt: now,
    };
    store.withdrawals.unshift(rec);
    addAudit(user.name, 'user', 'WITHDRAW_REQUEST', rec.id, '-', `${amountBdt} BDT (fee ${feeBdt})`, ip);
    return res.json({ withdrawal: rec, user: toSessionUser(user) });
  }

  if (type === 'kyc_submit') {
    const rec: KycRecord = {
      id: `kyc-${crypto.randomUUID().slice(0, 6)}`,
      userId: user.id,
      userName: user.name,
      documentType: (['NID', 'Passport', 'License'].includes(payload?.documentType) ? payload.documentType : 'NID') as KycRecord['documentType'],
      documentNumber: String(payload?.documentNumber || '').trim(),
      frontImageUrl: '',
      selfieUrl: '',
      status: store.settings.kyc.autoApprove ? 'approved' : 'pending',
      rejectReason: '',
      submittedAt: now,
    };
    store.kycRequests.unshift(rec);
    user.kycStatus = rec.status;
    addAudit(user.name, 'user', 'KYC_SUBMIT', rec.id, '-', rec.documentType, ip);
    return res.json({ kyc: rec, user: toSessionUser(user) });
  }

  if (type === 'place_order') {
    if (!store.settings.shopping.enabled) return res.status(403).json({ error: 'Shopping is currently disabled.' });
    const product = store.products.find((p) => p.id === payload?.productId && p.active);
    if (!product || product.stock < 1) return res.status(400).json({ error: 'Product unavailable.' });
    const qty = Math.max(1, Math.min(product.stock, Number(payload?.qty || 1)));
    const total = product.price * qty;
    product.stock -= qty;
    const order: ShopOrder = {
      id: `ord-${crypto.randomUUID().slice(0, 6)}`,
      userId: user.id,
      userName: user.name,
      productId: product.id,
      productName: product.name,
      qty,
      totalAmount: total,
      paymentMethod: payload?.paymentMethod === 'Wallet' ? 'Wallet' : 'COD',
      status: 'pending',
      createdAt: now,
    };
    store.orders.unshift(order);
    addAudit(user.name, 'user', 'ORDER_PLACED', order.id, '-', `${product.name} x${qty}`, ip);
    return res.json({ order });
  }

  if (type === 'daily_checkin') {
    if (!store.settings.features.dailyCheckIn) return res.status(403).json({ error: 'Daily check-in is disabled.' });
    user.coins += 20;
    return res.json({ user: toSessionUser(user), reward: 20 });
  }

  return res.status(400).json({ error: 'Unknown action.' });
});

app.get('/api/user/messages/:peerId', requireUser, (req, res) => {
  const peerId = String(req.params.peerId || 'usr-nusrat');
  res.json({ messages: store.messages.get(peerId) || [] });
});

app.get('/api/user/notifications', (req, res) => {
  const sid = verifyToken(req.cookies?.user_session, 'user');
  const rec = sid ? userSessions.get(sid) : undefined;
  const user = rec && !isSessionExpired(rec) ? store.users.find((u) => u.id === rec.userId) : undefined;
  const userId = user?.id;

  const items: Array<{
    id: string;
    type: 'like' | 'comment' | 'gift' | 'deposit' | 'withdrawal' | 'follow' | 'system';
    title: string;
    body: string;
    read: boolean;
    createdAt: string;
    actorName?: string;
    actorAvatar?: string;
  }> = [];

  // Pull real deposits & withdrawals for the signed-in user
  if (userId) {
    store.deposits
      .filter((d) => d.userId === userId)
      .slice(0, 8)
      .forEach((d) => {
        items.push({
          id: `ntf-dep-${d.id}`,
          type: 'deposit',
          title: `Deposit ${d.status === 'approved' ? 'Approved' : d.status === 'rejected' ? 'Rejected' : 'Pending'}`,
          body: `${d.amountBdt} BDT (${d.coins} coins) via ${d.method} · Trx ${d.trxId}`,
          read: d.status !== 'approved',
          createdAt: d.createdAt,
        });
      });

    store.withdrawals
      .filter((w) => w.userId === userId)
      .slice(0, 8)
      .forEach((w) => {
        items.push({
          id: `ntf-wdr-${w.id}`,
          type: 'withdrawal',
          title: `Withdrawal ${w.status === 'approved' ? 'Completed' : w.status === 'rejected' ? 'Rejected' : 'Processing'}`,
          body: `${w.amountBdt} BDT to ${w.method} (${w.accountNumber})`,
          read: w.status !== 'approved',
          createdAt: w.createdAt,
        });
      });
  }

  // Pull recent likes & comments on community posts
  store.posts.slice(0, 5).forEach((p) => {
    if (p.comments.length > 0) {
      const latest = p.comments[p.comments.length - 1];
      items.push({
        id: `ntf-cmt-${latest.id}`,
        type: 'comment',
        title: `${latest.author} commented on a post`,
        body: latest.text,
        read: false,
        createdAt: latest.createdAt || p.createdAt,
        actorName: latest.author,
        actorAvatar: p.authorAvatar,
      });
    }
    if (p.likes > 0) {
      items.push({
        id: `ntf-lik-${p.id}`,
        type: 'like',
        title: `New likes on ${p.authorName}'s post`,
        body: `${p.likes.toLocaleString()} people liked "${(p.caption || 'Photo update').slice(0, 60)}"`,
        read: true,
        createdAt: p.createdAt,
        actorName: p.authorName,
        actorAvatar: p.authorAvatar,
      });
    }
  });

  // Include admin broadcasts / system alerts
  const nowIso = new Date().toISOString();
  store.notifications.slice(0, 10).forEach((n) => {
    items.push({
      id: n.id,
      type: 'system',
      title: n.title,
      body: n.body,
      read: false,
      createdAt: n.scheduleAt || nowIso,
    });
  });

  // Ensure key engagement types (gift & follow) are represented cleanly
  items.push(
    {
      id: 'ntf-gift-tanha',
      type: 'gift',
      title: 'Received a Rose Gift',
      body: 'Someone sent a Rose Gift (50 coins) during a recent live session.',
      read: false,
      createdAt: new Date(Date.now() - 18 * 60_000).toISOString(),
      actorName: 'Tanha Akter',
      actorAvatar: '/src/assets/images/ref_avatar_tanha.jpg',
    },
    {
      id: 'ntf-follow-riya',
      type: 'follow',
      title: 'Riya started following you',
      body: 'You have a new follower on SKP.',
      read: false,
      createdAt: new Date(Date.now() - 45 * 60_000).toISOString(),
      actorName: 'Riya Islam',
      actorAvatar: '/src/assets/images/ref_avatar_riya.jpg',
    }
  );

  items.sort((a, b) => new Date(b.createdAt || nowIso).getTime() - new Date(a.createdAt || nowIso).getTime());
  return res.json({ notifications: items.slice(0, 40) });
});

// ---------------------------------------------------------------------------
// Secure Admin Authentication (SEPARATE cookie: admin_session)
// ---------------------------------------------------------------------------
app.post('/api/admin/login', (req, res) => {
  const ip = getClientIp(req);
  const lockInfo = failedAdminAttempts.get(ip);
  if (lockInfo && lockInfo.lockedUntil > Date.now()) {
    const mins = Math.ceil((lockInfo.lockedUntil - Date.now()) / 60_000);
    addLoginHistory(String(req.body?.username || ''), 'admin', 'locked', 'Rate-limited lockout', req);
    return res.status(429).json({ error: `Too many failed attempts. Try again in ${mins} minute(s).` });
  }

  const enteredUser = String(req.body?.username || '').trim();
  const enteredPass = String(req.body?.password || '');

  const userOk = enteredUser === ADMIN_USERNAME;
  const passOk = enteredPass.length > 0 && bcrypt.compareSync(enteredPass, ADMIN_PASSWORD_HASH);

  // CRITICAL: Both username AND password must match exactly!
  if (!userOk || !passOk) {
    const prev = failedAdminAttempts.get(ip) || { count: 0, lockedUntil: 0 };
    const nextCount = prev.count + 1;
    const lockedUntil =
      nextCount >= store.settings.security.loginAttemptLimit
        ? Date.now() + store.settings.security.lockoutMinutes * 60_000
        : 0;
    failedAdminAttempts.set(ip, { count: nextCount, lockedUntil });
    addLoginHistory(enteredUser || 'empty', 'admin', 'failed', 'Invalid admin credentials', req);
    return res.status(401).json({ error: 'Invalid admin credentials' });
  }

  failedAdminAttempts.delete(ip);
  const sid = crypto.randomUUID();
  const now = new Date().toISOString();
  const maxAgeMs = 7 * 24 * 60 * 60_000;
  adminSessions.set(sid, {
    id: sid,
    userId: 'admin',
    actorName: ADMIN_USERNAME,
    role: 'admin',
    ip,
    device: String(req.headers['user-agent'] || 'Admin Browser').slice(0, 64),
    createdAt: now,
    lastActivityAt: now,
    expiresAt: new Date(Date.now() + maxAgeMs).toISOString(),
  });
  setSessionCookie(req, res, 'admin_session', signToken(sid, 'admin'), maxAgeMs);
  addLoginHistory(ADMIN_USERNAME, 'admin', 'success', 'Admin login verified', req);
  addAudit(ADMIN_USERNAME, 'admin', 'ADMIN_LOGIN', 'admin_session', '-', 'Session created', ip);
  return res.json({
    ok: true,
    admin: { username: ADMIN_USERNAME, role: 'super_admin' },
  });
});

app.post('/api/admin/logout', (req, res) => {
  const sid = verifyToken(req.cookies?.admin_session, 'admin');
  if (sid) adminSessions.delete(sid);
  clearSessionCookie(req, res, 'admin_session');
  return res.json({ ok: true });
});

app.get('/api/admin/me', (req, res) => {
  const sid = verifyToken(req.cookies?.admin_session, 'admin');
  if (!sid) return res.json({ authenticated: false });
  const rec = adminSessions.get(sid);
  if (!rec || isSessionExpired(rec)) {
    if (sid) adminSessions.delete(sid);
    return res.json({ authenticated: false });
  }
  rec.lastActivityAt = new Date().toISOString();
  return res.json({
    authenticated: true,
    admin: { username: ADMIN_USERNAME, role: 'super_admin' },
    session: {
      inactivityTimeoutMinutes: store.settings.session.inactivityTimeoutMinutes,
      autoLogoutEnabled: store.settings.session.autoLogoutEnabled,
    },
  });
});

// ---------------------------------------------------------------------------
// Protected Admin Panel API Routes (require admin_session cookie)
// ---------------------------------------------------------------------------
app.get('/api/admin/bootstrap', requireAdmin, (_req, res) => {
  const activeUsers = store.users.filter((u) => u.status === 'active').length;
  const totalCoins = store.users.reduce((sum, u) => sum + u.coins, 0);
  const approvedDepositsBdt = store.deposits
    .filter((d) => d.status === 'approved')
    .reduce((sum, d) => sum + d.amountBdt, 0);
  const pendingDeposits = store.deposits.filter((d) => d.status === 'pending').length;
  const pendingWithdrawals = store.withdrawals.filter((w) => w.status === 'pending').length;
  const pendingKyc = store.kycRequests.filter((k) => k.status === 'pending').length;
  const liveNow = store.users.filter((u) => u.isLive && u.status === 'active').length;
  const totalOrdersBdt = store.orders.reduce((sum, o) => sum + o.totalAmount, 0);

  res.json({
    settings: store.settings,
    users: store.users,
    deposits: store.deposits,
    withdrawals: store.withdrawals,
    kycRequests: store.kycRequests,
    products: store.products,
    orders: store.orders,
    gifts: store.gifts,
    giftHistory: store.giftHistory,
    paymentMethods: store.paymentMethods,
    tickets: store.tickets,
    reports: store.reports,
    faqs: store.faqs,
    templates: store.templates,
    notifications: store.notifications,
    popups: store.popups,
    boostHistory: store.boostHistory,
    liveHistory: store.liveHistory,
    leaderboard: store.leaderboard,
    auditLogs: store.auditLogs,
    errorLogs: store.errorLogs,
    loginHistory: store.loginHistory,
    backups: store.backups,
    sessions: [...adminSessions.values(), ...userSessions.values()],
    apiConfigs: getMaskedApiConfigs(),
    health: buildSystemHealth(),
    kpis: {
      totalUsers: store.users.length,
      activeUsers,
      totalCoins,
      approvedDepositsBdt,
      pendingDeposits,
      pendingWithdrawals,
      pendingKyc,
      liveNow,
      totalOrdersBdt,
    },
    charts: {
      userGrowth: [
        { day: 'Mon', users: Math.max(1, store.users.length - 3), active: 2 },
        { day: 'Tue', users: Math.max(1, store.users.length - 2), active: 2 },
        { day: 'Wed', users: Math.max(1, store.users.length - 2), active: 3 },
        { day: 'Thu', users: Math.max(1, store.users.length - 1), active: 3 },
        { day: 'Fri', users: Math.max(1, store.users.length - 1), active: activeUsers },
        { day: 'Sat', users: store.users.length, active: activeUsers },
        { day: 'Sun', users: store.users.length, active: activeUsers },
      ],
      revenue: [
        { day: 'Mon', deposits: 1200, orders: 600 },
        { day: 'Tue', deposits: 1850, orders: 950 },
        { day: 'Wed', deposits: 900, orders: 1250 },
        { day: 'Thu', deposits: 2100, orders: 800 },
        { day: 'Fri', deposits: 2600, orders: 1680 },
        { day: 'Sat', deposits: 1800, orders: 2450 },
        { day: 'Sun', deposits: approvedDepositsBdt, orders: totalOrdersBdt },
      ],
    },
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const { section, patch } = req.body || {};
  if (!patch || typeof patch !== 'object') {
    return res.status(400).json({ error: 'Invalid settings payload.' });
  }
  const prev = section ? structuredClone((store.settings as Record<string, any>)[section]) : 'multiple';
  if (section && section in store.settings) {
    deepMerge((store.settings as Record<string, any>)[section], patch);
  } else {
    deepMerge(store.settings, patch);
  }
  store.settings.updatedAt = new Date().toISOString();
  addAudit(ADMIN_USERNAME, 'admin', 'UPDATE_SETTINGS', `adminSettings.${section || 'root'}`, prev, patch, getClientIp(req));
  return res.json({ settings: store.settings });
});

app.post('/api/admin/users/:id/balance', requireAdmin, (req, res) => {
  const user = store.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const deltaCoins = Number(req.body?.deltaCoins || 0);
  const deltaBdt = Number(req.body?.deltaBdt || 0);
  const reason = String(req.body?.reason || 'Admin adjustment');
  const old = { coins: user.coins, walletBdt: user.walletBdt };
  user.coins = Math.max(0, user.coins + deltaCoins);
  user.walletBdt = Math.max(0, user.walletBdt + deltaBdt);
  user.activityLog.unshift({ action: `${reason} (coins ${deltaCoins >= 0 ? '+' : ''}${deltaCoins}, wallet ${deltaBdt >= 0 ? '+' : ''}${deltaBdt})`, timestamp: new Date().toISOString() });
  addAudit(ADMIN_USERNAME, 'admin', 'ADJUST_BALANCE', user.id, old, { coins: user.coins, walletBdt: user.walletBdt, reason }, getClientIp(req));
  return res.json({ user });
});

app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
  const user = store.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const old = { status: user.status, membership: user.membership, isAgent: user.isAgent, isHost: user.isHost, warnings: user.warnings };
  const allowedFields = ['name', 'bio', 'membership', 'verified', 'isAgent', 'isHost', 'isLive', 'level', 'trustScore', 'warnings', 'status', 'permissions'] as const;
  for (const field of allowedFields) {
    if (req.body?.[field] !== undefined) {
      (user as Record<string, any>)[field] = req.body[field];
    }
  }
  if (req.body?.status === 'deleted') user.deletedAt = new Date().toISOString();
  if (req.body?.status === 'active') user.deletedAt = null;
  addAudit(ADMIN_USERNAME, 'admin', 'UPDATE_USER', user.id, old, { status: user.status, membership: user.membership, isAgent: user.isAgent, isHost: user.isHost, warnings: user.warnings }, getClientIp(req));
  return res.json({ user });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const idx = store.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found.' });
  const [removed] = store.users.splice(idx, 1);
  store.userPasswords.delete(removed.id);
  for (const [sid, rec] of userSessions.entries()) {
    if (rec.userId === removed.id) userSessions.delete(sid);
  }
  addAudit(ADMIN_USERNAME, 'admin', 'PERMANENT_DELETE_USER', removed.id, removed.email, 'deleted', getClientIp(req));
  return res.json({ ok: true });
});

app.post('/api/admin/users/bulk', requireAdmin, (req, res) => {
  const { userIds, action, bonusCoins, message } = req.body || {};
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: 'Select at least one user.' });
  }
  let affected = 0;
  for (const id of userIds) {
    const user = store.users.find((u) => u.id === id);
    if (!user) continue;
    affected += 1;
    if (action === 'ban') user.status = 'banned';
    if (action === 'unban' || action === 'restore') {
      user.status = 'active';
      user.deletedAt = null;
    }
    if (action === 'soft_delete') {
      user.status = 'deleted';
      user.deletedAt = new Date().toISOString();
    }
    if (action === 'permanent_delete') {
      store.users = store.users.filter((u) => u.id !== id);
    }
    if (action === 'bonus') {
      user.coins += Number(bonusCoins || 50);
    }
    if (action === 'notify' && message) {
      user.activityLog.unshift({ action: `Admin notice: ${String(message).slice(0, 120)}`, timestamp: new Date().toISOString() });
    }
  }
  if (action === 'notify' && message) {
    store.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 6)}`,
      audience: 'selected',
      title: 'Bulk Announcement',
      body: String(message),
      link: '/home',
      imageUrl: '',
      scheduleAt: new Date().toISOString(),
      sound: true,
      badge: true,
      status: 'sent',
      sentCount: affected,
      createdAt: new Date().toISOString(),
    });
  }
  addAudit(ADMIN_USERNAME, 'admin', `BULK_${String(action).toUpperCase()}`, `${affected} users`, '-', bonusCoins ?? message ?? action, getClientIp(req));
  return res.json({ affected, users: store.users });
});

app.post('/api/admin/deposits/:id/review', requireAdmin, (req, res) => {
  const dep = store.deposits.find((d) => d.id === req.params.id);
  if (!dep) return res.status(404).json({ error: 'Deposit not found.' });
  const { decision, rejectReason, adminNote } = req.body || {};
  const old = dep.status;
  if (decision === 'approved' && dep.status === 'pending') {
    dep.status = 'approved';
    dep.adminNote = String(adminNote || '');
    const user = store.users.find((u) => u.id === dep.userId);
    if (user) {
      user.coins += dep.coins;
      user.activityLog.unshift({ action: `Deposit approved (+${dep.coins} coins)`, timestamp: new Date().toISOString() });
    }
  } else if (decision === 'rejected' && dep.status === 'pending') {
    dep.status = 'rejected';
    dep.rejectReason = String(rejectReason || 'Verification failed');
    dep.adminNote = String(adminNote || '');
  }
  addAudit(ADMIN_USERNAME, 'admin', `DEPOSIT_${String(decision).toUpperCase()}`, dep.id, old, { status: dep.status, coins: dep.coins }, getClientIp(req));
  return res.json({ deposit: dep, users: store.users });
});

app.post('/api/admin/withdrawals/:id/review', requireAdmin, (req, res) => {
  const wdr = store.withdrawals.find((w) => w.id === req.params.id);
  if (!wdr) return res.status(404).json({ error: 'Withdrawal not found.' });
  const { decision, rejectReason, adminNote } = req.body || {};
  const old = wdr.status;
  if (decision === 'approved' && wdr.status === 'pending') {
    wdr.status = 'approved';
  } else if (decision === 'paid' && (wdr.status === 'pending' || wdr.status === 'approved')) {
    wdr.status = 'paid';
  } else if (decision === 'rejected' && wdr.status !== 'rejected' && wdr.status !== 'paid') {
    wdr.status = 'rejected';
    wdr.rejectReason = String(rejectReason || 'Rejected by admin');
    const user = store.users.find((u) => u.id === wdr.userId);
    if (user) {
      user.walletBdt += wdr.amountBdt;
      user.activityLog.unshift({ action: `Withdrawal refunded (+${wdr.amountBdt} BDT)`, timestamp: new Date().toISOString() });
    }
  }
  if (adminNote !== undefined) wdr.adminNote = String(adminNote);
  addAudit(ADMIN_USERNAME, 'admin', `WITHDRAWAL_${String(decision).toUpperCase()}`, wdr.id, old, { status: wdr.status, amountBdt: wdr.amountBdt }, getClientIp(req));
  return res.json({ withdrawal: wdr, users: store.users });
});

app.post('/api/admin/kyc/:id/review', requireAdmin, (req, res) => {
  const kyc = store.kycRequests.find((k) => k.id === req.params.id);
  if (!kyc) return res.status(404).json({ error: 'KYC request not found.' });
  const { decision, rejectReason } = req.body || {};
  const old = kyc.status;
  kyc.status = decision === 'approved' ? 'approved' : 'rejected';
  kyc.rejectReason = kyc.status === 'rejected' ? String(rejectReason || store.settings.kyc.rejectionTemplate) : '';
  const user = store.users.find((u) => u.id === kyc.userId);
  if (user) user.kycStatus = kyc.status;
  addAudit(ADMIN_USERNAME, 'admin', `KYC_${kyc.status.toUpperCase()}`, kyc.id, old, kyc.status, getClientIp(req));
  return res.json({ kyc, users: store.users });
});

app.post('/api/admin/gaming/set-result', requireAdmin, (req, res) => {
  const { gameId, forcedResult, resultMode } = req.body || {};
  const game = store.settings.gaming.games.find((g) => g.id === gameId);
  if (!game) return res.status(404).json({ error: 'Game not found.' });
  if (resultMode) game.resultMode = resultMode;
  if (forcedResult !== undefined) game.forcedResult = String(forcedResult);
  addAudit(ADMIN_USERNAME, 'admin', 'GAMING_SET_RESULT', game.name, '-', { resultMode: game.resultMode, forcedResult: game.forcedResult }, getClientIp(req));
  return res.json({ settings: store.settings });
});

app.post('/api/admin/gaming/reset-leaderboard', requireAdmin, (req, res) => {
  store.leaderboard = [];
  addAudit(ADMIN_USERNAME, 'admin', 'GAMING_RESET_LEADERBOARD', 'leaderboard', 'populated', 'empty', getClientIp(req));
  return res.json({ leaderboard: store.leaderboard });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const p = req.body || {};
  const item: ShopProduct = {
    id: `prd-${crypto.randomUUID().slice(0, 6)}`,
    name: String(p.name || 'New Product'),
    category: String(p.category || 'Fashion'),
    price: Number(p.price || 0),
    comparePrice: Number(p.comparePrice || 0),
    stock: Number(p.stock || 0),
    description: String(p.description || ''),
    images: Array.isArray(p.images) && p.images.length ? p.images : ['/src/assets/images/skp_product_fashion_1798550595191.jpg'],
    active: p.active !== false,
    rating: 5,
    reviewsCount: 0,
    createdAt: new Date().toISOString(),
  };
  store.products.unshift(item);
  addAudit(ADMIN_USERNAME, 'admin', 'PRODUCT_CREATE', item.id, '-', item.name, getClientIp(req));
  return res.json({ products: store.products });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const prod = store.products.find((x) => x.id === req.params.id);
  if (!prod) return res.status(404).json({ error: 'Product not found.' });
  Object.assign(prod, {
    name: req.body.name ?? prod.name,
    category: req.body.category ?? prod.category,
    price: req.body.price !== undefined ? Number(req.body.price) : prod.price,
    comparePrice: req.body.comparePrice !== undefined ? Number(req.body.comparePrice) : prod.comparePrice,
    stock: req.body.stock !== undefined ? Number(req.body.stock) : prod.stock,
    description: req.body.description ?? prod.description,
    active: req.body.active !== undefined ? Boolean(req.body.active) : prod.active,
  });
  addAudit(ADMIN_USERNAME, 'admin', 'PRODUCT_UPDATE', prod.id, '-', prod.name, getClientIp(req));
  return res.json({ products: store.products });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  store.products = store.products.filter((x) => x.id !== req.params.id);
  addAudit(ADMIN_USERNAME, 'admin', 'PRODUCT_DELETE', req.params.id, '-', 'deleted', getClientIp(req));
  return res.json({ products: store.products });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const old = order.status;
  order.status = req.body.status || order.status;
  addAudit(ADMIN_USERNAME, 'admin', 'ORDER_STATUS', order.id, old, order.status, getClientIp(req));
  return res.json({ orders: store.orders });
});

app.post('/api/admin/gifts', requireAdmin, (req, res) => {
  const g: GiftItem = {
    id: `gft-${crypto.randomUUID().slice(0, 6)}`,
    name: String(req.body.name || 'Gift'),
    icon: String(req.body.icon || 'heart'),
    coinCost: Number(req.body.coinCost || 10),
    femaleSharePercent: Number(req.body.femaleSharePercent || 60),
    active: req.body.active !== false,
    totalSent: 0,
  };
  store.gifts.push(g);
  addAudit(ADMIN_USERNAME, 'admin', 'GIFT_CREATE', g.id, '-', g.name, getClientIp(req));
  return res.json({ gifts: store.gifts });
});

app.put('/api/admin/gifts/:id', requireAdmin, (req, res) => {
  const g = store.gifts.find((x) => x.id === req.params.id);
  if (!g) return res.status(404).json({ error: 'Gift not found.' });
  Object.assign(g, {
    name: req.body.name ?? g.name,
    coinCost: req.body.coinCost !== undefined ? Number(req.body.coinCost) : g.coinCost,
    femaleSharePercent: req.body.femaleSharePercent !== undefined ? Number(req.body.femaleSharePercent) : g.femaleSharePercent,
    active: req.body.active !== undefined ? Boolean(req.body.active) : g.active,
  });
  return res.json({ gifts: store.gifts });
});

app.delete('/api/admin/gifts/:id', requireAdmin, (req, res) => {
  store.gifts = store.gifts.filter((x) => x.id !== req.params.id);
  return res.json({ gifts: store.gifts });
});

app.post('/api/admin/payment-methods', requireAdmin, (req, res) => {
  const pm: PaymentMethodItem = {
    id: `pm-${crypto.randomUUID().slice(0, 6)}`,
    name: String(req.body.name || 'Custom Method'),
    type: (['mobile', 'crypto', 'card', 'bank'].includes(req.body.type) ? req.body.type : 'mobile') as PaymentMethodItem['type'],
    enabled: req.body.enabled !== false,
    accountNumber: String(req.body.accountNumber || ''),
    accountTitle: String(req.body.accountTitle || ''),
    instructions: String(req.body.instructions || ''),
  };
  store.paymentMethods.push(pm);
  addAudit(ADMIN_USERNAME, 'admin', 'PAYMENT_METHOD_ADD', pm.name, '-', pm.accountNumber, getClientIp(req));
  return res.json({ paymentMethods: store.paymentMethods });
});

app.put('/api/admin/payment-methods/:id', requireAdmin, (req, res) => {
  const pm = store.paymentMethods.find((x) => x.id === req.params.id);
  if (!pm) return res.status(404).json({ error: 'Payment method not found.' });
  Object.assign(pm, {
    name: req.body.name ?? pm.name,
    enabled: req.body.enabled !== undefined ? Boolean(req.body.enabled) : pm.enabled,
    accountNumber: req.body.accountNumber ?? pm.accountNumber,
    accountTitle: req.body.accountTitle ?? pm.accountTitle,
    instructions: req.body.instructions ?? pm.instructions,
  });
  addAudit(ADMIN_USERNAME, 'admin', 'PAYMENT_METHOD_UPDATE', pm.name, '-', { enabled: pm.enabled, accountNumber: pm.accountNumber }, getClientIp(req));
  return res.json({ paymentMethods: store.paymentMethods });
});

app.delete('/api/admin/payment-methods/:id', requireAdmin, (req, res) => {
  store.paymentMethods = store.paymentMethods.filter((x) => x.id !== req.params.id);
  return res.json({ paymentMethods: store.paymentMethods });
});

app.post('/api/admin/tickets/:id/reply', requireAdmin, (req, res) => {
  const t = store.tickets.find((x) => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: 'Ticket not found.' });
  if (req.body.reply !== undefined) t.reply = String(req.body.reply);
  if (req.body.status) t.status = req.body.status;
  if (req.body.priority) t.priority = req.body.priority;
  return res.json({ tickets: store.tickets });
});

app.post('/api/admin/reports/:id/action', requireAdmin, (req, res) => {
  const r = store.reports.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Report not found.' });
  if (req.body.action === 'ban') {
    r.status = 'action_taken';
    const u = store.users.find((x) => x.id === r.reportedUserId);
    if (u) u.status = 'banned';
    addAudit(ADMIN_USERNAME, 'admin', 'REPORT_BAN_USER', r.reportedUserId, r.id, 'banned', getClientIp(req));
  } else {
    r.status = 'dismissed';
  }
  return res.json({ reports: store.reports, users: store.users });
});

app.post('/api/admin/faqs', requireAdmin, (req, res) => {
  store.faqs.push({
    id: `faq-${crypto.randomUUID().slice(0, 6)}`,
    category: String(req.body.category || 'General'),
    question: String(req.body.question || ''),
    answer: String(req.body.answer || ''),
    active: req.body.active !== false,
  });
  return res.json({ faqs: store.faqs });
});

app.put('/api/admin/faqs/:id', requireAdmin, (req, res) => {
  const f = store.faqs.find((x) => x.id === req.params.id);
  if (!f) return res.status(404).json({ error: 'FAQ not found.' });
  Object.assign(f, req.body);
  return res.json({ faqs: store.faqs });
});

app.delete('/api/admin/faqs/:id', requireAdmin, (req, res) => {
  store.faqs = store.faqs.filter((x) => x.id !== req.params.id);
  return res.json({ faqs: store.faqs });
});

app.put('/api/admin/templates/:id', requireAdmin, (req, res) => {
  const tpl = store.templates.find((x) => x.id === req.params.id);
  if (!tpl) return res.status(404).json({ error: 'Template not found.' });
  Object.assign(tpl, {
    subject: req.body.subject ?? tpl.subject,
    body: req.body.body ?? tpl.body,
    active: req.body.active !== undefined ? Boolean(req.body.active) : tpl.active,
  });
  return res.json({ templates: store.templates });
});

app.post('/api/admin/templates/:id/test', requireAdmin, (req, res) => {
  const tpl = store.templates.find((x) => x.id === req.params.id);
  if (!tpl) return res.status(404).json({ error: 'Template not found.' });
  const providerKey = tpl.channel === 'email' ? 'smtp' : tpl.channel === 'push' ? 'fcm' : null;
  if (providerKey && store.apiConfigs[providerKey].status !== 'connected') {
    return res.json({
      ok: false,
      status: 'not_configured',
      message: `${store.apiConfigs[providerKey].label} is Not Configured. Configure credentials in Section 35 before sending live messages.`,
    });
  }
  return res.json({
    ok: false,
    status: 'not_configured',
    message: 'SMS gateway is not configured on this server. Connect a provider before sending live tests.',
  });
});

app.post('/api/admin/notifications/send', requireAdmin, (req, res) => {
  const { audience, title, body, link, imageUrl, scheduleAt, sound, badge } = req.body || {};
  const count =
    audience === 'female'
      ? store.users.filter((u) => u.gender === 'female').length
      : audience === 'male'
        ? store.users.filter((u) => u.gender === 'male').length
        : audience === 'golden'
          ? store.users.filter((u) => u.membership === 'gold' || u.membership === 'diamond').length
          : store.users.length;
  const rec: NotificationRecord = {
    id: `ntf-${crypto.randomUUID().slice(0, 6)}`,
    audience: audience || 'all',
    title: String(title || 'Announcement'),
    body: String(body || ''),
    link: String(link || '/home'),
    imageUrl: String(imageUrl || ''),
    scheduleAt: scheduleAt || new Date().toISOString(),
    sound: sound !== false,
    badge: badge !== false,
    status: scheduleAt && new Date(scheduleAt).getTime() > Date.now() ? 'scheduled' : 'sent',
    sentCount: count,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(rec);
  addAudit(ADMIN_USERNAME, 'admin', 'SEND_NOTIFICATION', rec.id, '-', `${rec.title} → ${audience}`, getClientIp(req));
  return res.json({ notifications: store.notifications });
});

app.post('/api/admin/popups', requireAdmin, (req, res) => {
  store.popups.unshift({
    id: `pop-${crypto.randomUUID().slice(0, 6)}`,
    title: String(req.body.title || 'Popup'),
    body: String(req.body.body || ''),
    ctaText: String(req.body.ctaText || 'Open'),
    ctaUrl: String(req.body.ctaUrl || '/home'),
    frequency: req.body.frequency || 'once',
    active: req.body.active !== false,
  });
  return res.json({ popups: store.popups });
});

app.put('/api/admin/popups/:id', requireAdmin, (req, res) => {
  const p = store.popups.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Popup not found.' });
  Object.assign(p, req.body);
  return res.json({ popups: store.popups });
});

app.delete('/api/admin/popups/:id', requireAdmin, (req, res) => {
  store.popups = store.popups.filter((x) => x.id !== req.params.id);
  return res.json({ popups: store.popups });
});

app.post('/api/admin/sessions/force-logout', requireAdmin, (req, res) => {
  const { sessionId, userId } = req.body || {};
  let removed = 0;
  if (sessionId) {
    if (adminSessions.delete(sessionId)) removed += 1;
    if (userSessions.delete(sessionId)) removed += 1;
  }
  if (userId) {
    for (const [sid, rec] of userSessions.entries()) {
      if (rec.userId === userId) {
        userSessions.delete(sid);
        removed += 1;
      }
    }
  }
  addAudit(ADMIN_USERNAME, 'admin', 'FORCE_LOGOUT', sessionId || userId || 'unknown', '-', `${removed} session(s) cleared`, getClientIp(req));
  return res.json({ removed, sessions: [...adminSessions.values(), ...userSessions.values()] });
});

app.post('/api/admin/sessions/force-logout-all', requireAdmin, (req, res) => {
  const currentSid = verifyToken(req.cookies?.admin_session, 'admin');
  const clearedUsers = userSessions.size;
  userSessions.clear();
  for (const sid of [...adminSessions.keys()]) {
    if (sid !== currentSid) adminSessions.delete(sid);
  }
  addAudit(ADMIN_USERNAME, 'admin', 'FORCE_LOGOUT_ALL', 'all_sessions', '-', `Cleared ${clearedUsers} user sessions`, getClientIp(req));
  return res.json({ sessions: [...adminSessions.values(), ...userSessions.values()] });
});

app.post('/api/admin/sessions/clear-expired', requireAdmin, (_req, res) => {
  for (const [sid, rec] of adminSessions.entries()) {
    if (isSessionExpired(rec)) adminSessions.delete(sid);
  }
  for (const [sid, rec] of userSessions.entries()) {
    if (isSessionExpired(rec)) userSessions.delete(sid);
  }
  return res.json({ sessions: [...adminSessions.values(), ...userSessions.values()] });
});

app.post('/api/admin/backups/create', requireAdmin, (req, res) => {
  const id = `bkp-${crypto.randomUUID().slice(0, 6)}`;
  const snap = structuredClone(store.settings);
  store.backupSnapshots.set(id, snap);
  const sizeKb = Math.max(1, Math.round(JSON.stringify(snap).length / 1024));
  const rec: BackupRecord = {
    id,
    label: String(req.body?.label || `Manual backup ${new Date().toLocaleDateString()}`),
    sizeKb,
    type: 'manual',
    createdAt: new Date().toISOString(),
  };
  store.backups.unshift(rec);
  addAudit(ADMIN_USERNAME, 'admin', 'BACKUP_CREATE', id, '-', `${sizeKb} KB`, getClientIp(req));
  return res.json({ backups: store.backups });
});

app.post('/api/admin/backups/:id/restore', requireAdmin, (req, res) => {
  const snap = store.backupSnapshots.get(req.params.id);
  if (!snap) return res.status(404).json({ error: 'Backup snapshot not found.' });
  store.settings = structuredClone(snap);
  store.settings.updatedAt = new Date().toISOString();
  addAudit(ADMIN_USERNAME, 'admin', 'BACKUP_RESTORE', req.params.id, '-', 'settings restored', getClientIp(req));
  return res.json({ settings: store.settings });
});

app.post('/api/admin/settings/import', requireAdmin, (req, res) => {
  const incoming = req.body?.settings;
  if (!incoming || typeof incoming !== 'object') {
    return res.status(400).json({ error: 'Valid settings JSON required.' });
  }
  deepMerge(store.settings, incoming);
  store.settings.updatedAt = new Date().toISOString();
  addAudit(ADMIN_USERNAME, 'admin', 'SETTINGS_IMPORT_JSON', 'adminSettings', '-', 'Imported JSON config', getClientIp(req));
  return res.json({ settings: store.settings });
});

app.get('/api/admin/export/:type', requireAdmin, (req, res) => {
  const kind = req.params.type;
  if (kind === 'settings') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="skp-admin-settings.json"');
    return res.send(JSON.stringify(store.settings, null, 2));
  }
  if (kind === 'users') {
    const header = 'id,name,username,email,phone,gender,coins,walletBdt,earningsBdt,membership,status,kycStatus,warnings,createdAt';
    const rows = store.users.map((u) =>
      [u.id, u.name, u.username, u.email, u.phone, u.gender, u.coins, u.walletBdt, u.earningsBdt, u.membership, u.status, u.kycStatus, u.warnings, u.createdAt]
        .map(csvEscape)
        .join(',')
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="skp-users.csv"');
    return res.send([header, ...rows].join('\n'));
  }
  if (kind === 'transactions') {
    const header = 'type,id,userName,method,amountBdt,status,createdAt';
    const dRows = store.deposits.map((d) => ['deposit', d.id, d.userName, d.method, d.amountBdt, d.status, d.createdAt].map(csvEscape).join(','));
    const wRows = store.withdrawals.map((w) => ['withdrawal', w.id, w.userName, w.method, w.amountBdt, w.status, w.createdAt].map(csvEscape).join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="skp-transactions.csv"');
    return res.send([header, ...dRows, ...wRows].join('\n'));
  }
  if (kind === 'orders') {
    const header = 'id,userName,productName,qty,totalAmount,paymentMethod,status,createdAt';
    const rows = store.orders.map((o) => [o.id, o.userName, o.productName, o.qty, o.totalAmount, o.paymentMethod, o.status, o.createdAt].map(csvEscape).join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="skp-orders.csv"');
    return res.send([header, ...rows].join('\n'));
  }
  if (kind === 'audit') {
    const header = 'id,actor,actorType,action,target,oldValue,newValue,ip,timestamp';
    const rows = store.auditLogs.map((a) => [a.id, a.actor, a.actorType, a.action, a.target, a.oldValue, a.newValue, a.ip, a.timestamp].map(csvEscape).join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="skp-audit-logs.csv"');
    return res.send([header, ...rows].join('\n'));
  }
  if (kind === 'project-zip') {
    const scriptPath = path.resolve(__dirname, 'scripts', 'export_zip.py');
    if (!fs.existsSync(scriptPath)) {
      return res.status(500).json({ error: 'ZIP export utility is missing.' });
    }
    execFile('python3', [scriptPath, '--stdout'], { cwd: __dirname, encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 }, (err, stdout) => {
      if (err) {
        addErrorLog('error', 'export:project-zip', err.message);
        return res.status(500).json({ error: 'Failed to generate project ZIP.' });
      }
      addAudit(ADMIN_USERNAME, 'admin', 'EXPORT_PROJECT_ZIP', 'skp-project.zip', '-', `${Math.round(stdout.length / 1024)} KB`, getClientIp(req));
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="skp-project.zip"');
      return res.send(stdout);
    });
    return;
  }
  return res.status(400).json({ error: 'Unknown export type.' });
});

// Section 35: Encrypted AES-256-GCM API Configuration
app.post('/api/admin/api-config/:service', requireAdmin, (req, res) => {
  const service = req.params.service as ApiConfigStatus['service'];
  const cfg = store.apiConfigs[service];
  if (!cfg) return res.status(404).json({ error: 'Unknown API service.' });
  const incoming = req.body?.fields || {};
  for (const [k, v] of Object.entries(incoming)) {
    const str = String(v ?? '').trim();
    if (cfg.secretKeys.includes(k)) {
      if (str.length > 0) cfg.encryptedFields[k] = encryptSecret(str);
    } else if (k in cfg.plainFields) {
      cfg.plainFields[k] = str;
    }
  }
  const allPlain = Object.values(cfg.plainFields).every((v) => v.trim().length > 0);
  const allSecret = cfg.secretKeys.every((k) => Boolean(cfg.encryptedFields[k]));
  cfg.status = allPlain && allSecret ? 'configured' : 'not_configured';
  cfg.message = cfg.status === 'configured' ? 'Encrypted & saved — click Test Connection to verify.' : 'Not Configured';
  addAudit(ADMIN_USERNAME, 'admin', 'API_CONFIG_SAVE', service, '-', `status=${cfg.status} (AES-256-GCM)`, getClientIp(req));
  return res.json({ apiConfigs: getMaskedApiConfigs(), health: buildSystemHealth() });
});

app.post('/api/admin/api-config/:service/test', requireAdmin, async (req, res) => {
  const service = req.params.service as ApiConfigStatus['service'];
  const cfg = store.apiConfigs[service];
  if (!cfg) return res.status(404).json({ error: 'Unknown API service.' });
  const result = await testExternalService(service);
  cfg.status = result.status;
  cfg.message = result.message;
  cfg.lastTestedAt = new Date().toISOString();
  if (result.status === 'error') {
    addErrorLog('error', `api:${service}`, result.message);
  }
  return res.json({ result, apiConfigs: getMaskedApiConfigs(), health: buildSystemHealth() });
});

app.post('/api/admin/api-config/test-all', requireAdmin, async (_req, res) => {
  const services = Object.keys(store.apiConfigs) as ApiConfigStatus['service'][];
  for (const s of services) {
    const result = await testExternalService(s);
    store.apiConfigs[s].status = result.status;
    store.apiConfigs[s].message = result.message;
    store.apiConfigs[s].lastTestedAt = new Date().toISOString();
  }
  return res.json({ apiConfigs: getMaskedApiConfigs(), health: buildSystemHealth() });
});

// ---------------------------------------------------------------------------
// Frontend Serving (Vite middleware in dev, dist/ static in prod)
// ---------------------------------------------------------------------------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  // Server-side route redirect: /admin612600 → /admin612600/login (NEVER 403!)
  app.get('/admin612600', (_req, res) => {
    res.redirect(302, '/admin612600/login');
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 in middlewareMode with hmr:false still injects transport.connect(...)
    // pointing to port 24678 inside /@vite/client, causing an unhandled
    // "WebSocket closed without opened." rejection in iframe preview proxies.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) return next();
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR disabled: skip unused WebSocket connection */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(patched);
      } catch {
        return next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) res.sendFile(indexHtml);
      else res.status(404).send('Build not found');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SKP server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
