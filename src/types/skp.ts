export type Gender = 'female' | 'male';
export type MembershipTier = 'free' | 'silver' | 'gold' | 'diamond';
export type UserStatus = 'active' | 'banned' | 'suspended' | 'deleted';

export interface BannerSlide {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  active: boolean;
  startDate: string;
  endDate: string;
}

export interface AdBannerItem {
  id: string;
  label: string;
  imageUrl: string;
  targetUrl: string;
  active: boolean;
  startDate: string;
  endDate: string;
}

export interface GameConfig {
  id: string;
  name: string;
  enabled: boolean;
  coinCost: number;
  minBet: number;
  maxBet: number;
  dailyLimit: number;
  resultMode: 'auto' | 'manual' | 'lowest_bet' | 'highest_bet';
  forcedResult: string;
  description: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  active: boolean;
}

export interface ShopProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  comparePrice: number;
  stock: number;
  description: string;
  images: string[];
  active: boolean;
  rating: number;
  reviewsCount: number;
  createdAt: string;
}

export interface ShopOrder {
  id: string;
  userId: string;
  userName: string;
  productId: string;
  productName: string;
  qty: number;
  totalAmount: number;
  paymentMethod: 'COD' | 'Wallet' | 'bKash' | 'Nagad';
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
}

export interface GiftItem {
  id: string;
  name: string;
  icon: string;
  coinCost: number;
  femaleSharePercent: number;
  active: boolean;
  totalSent: number;
}

export interface GiftHistoryItem {
  id: string;
  giftName: string;
  senderName: string;
  receiverName: string;
  coins: number;
  femaleEarning: number;
  platformFee: number;
  createdAt: string;
}

export interface PaymentMethodItem {
  id: string;
  name: string;
  type: 'mobile' | 'crypto' | 'card' | 'bank';
  enabled: boolean;
  accountNumber: string;
  accountTitle: string;
  instructions: string;
}

export interface MembershipPlan {
  id: MembershipTier;
  name: string;
  priceBdt: number;
  durationDays: number;
  coinBonus: number;
  perks: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'replied' | 'resolved';
  reply: string;
  createdAt: string;
}

export interface UserReport {
  id: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  category: string;
  reason: string;
  status: 'pending' | 'dismissed' | 'action_taken';
  createdAt: string;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  active: boolean;
}

export interface MessageTemplate {
  id: string;
  channel: 'email' | 'sms' | 'push';
  name: string;
  subject: string;
  body: string;
  active: boolean;
}

export interface NotificationRecord {
  id: string;
  audience: 'all' | 'male' | 'female' | 'golden' | 'selected';
  title: string;
  body: string;
  link: string;
  imageUrl: string;
  scheduleAt: string;
  sound: boolean;
  badge: boolean;
  status: 'sent' | 'scheduled';
  sentCount: number;
  createdAt: string;
}

export interface PopupItem {
  id: string;
  title: string;
  body: string;
  ctaText: string;
  ctaUrl: string;
  frequency: 'once' | 'daily' | 'always';
  active: boolean;
}

export interface BoostPackage {
  id: string;
  coins: number;
  hours: number;
  label: string;
  active: boolean;
}

export interface BoostHistoryItem {
  id: string;
  userName: string;
  postTitle: string;
  coins: number;
  durationHours: number;
  reachMultiplier: number;
  status: 'active' | 'completed';
  createdAt: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  gender: Gender;
  avatarUrl: string;
  coverUrl: string;
  bio: string;
  coins: number;
  walletBdt: number;
  earningsBdt: number;
  membership: MembershipTier;
  status: UserStatus;
  verified: boolean;
  kycStatus: 'none' | 'pending' | 'approved' | 'rejected';
  isAgent: boolean;
  isHost: boolean;
  isLive: boolean;
  level: number;
  trustScore: number;
  warnings: number;
  followers: number;
  profileViews: number;
  referrals: number;
  deletedAt: string | null;
  lastActiveAt: string;
  createdAt: string;
  permissions: {
    canPost: boolean;
    canGoLive: boolean;
    canUploadReels: boolean;
    canWithdraw: boolean;
    canChat: boolean;
  };
  activityLog: { action: string; timestamp: string }[];
}

export interface DepositRecord {
  id: string;
  userId: string;
  userName: string;
  method: string;
  amountBdt: number;
  amountUsd: number;
  coins: number;
  trxId: string;
  screenshotUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectReason: string;
  adminNote: string;
  createdAt: string;
}

export interface WithdrawalRecord {
  id: string;
  userId: string;
  userName: string;
  method: string;
  accountNumber: string;
  amountBdt: number;
  feeBdt: number;
  netBdt: number;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  rejectReason: string;
  adminNote: string;
  createdAt: string;
}

export interface KycRecord {
  id: string;
  userId: string;
  userName: string;
  documentType: 'NID' | 'Passport' | 'License';
  documentNumber: string;
  frontImageUrl: string;
  selfieUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectReason: string;
  submittedAt: string;
}

export interface LiveHistoryItem {
  id: string;
  hostName: string;
  title: string;
  peakViewers: number;
  giftsEarned: number;
  durationMin: number;
  endedReason: string;
  startedAt: string;
}

export interface AuditLogItem {
  id: string;
  actor: string;
  actorType: 'admin' | 'system' | 'user';
  action: string;
  target: string;
  oldValue: string;
  newValue: string;
  ip: string;
  timestamp: string;
}

export interface ErrorLogItem {
  id: string;
  level: 'warn' | 'error' | 'critical';
  source: string;
  message: string;
  timestamp: string;
}

export interface LoginHistoryItem {
  id: string;
  actor: string;
  role: 'admin' | 'user';
  status: 'success' | 'failed' | 'locked';
  reason: string;
  ip: string;
  userAgent: string;
  timestamp: string;
}

export interface BackupRecord {
  id: string;
  label: string;
  sizeKb: number;
  type: 'manual' | 'auto';
  createdAt: string;
}

export interface ActiveSessionRecord {
  id: string;
  userId: string;
  actorName: string;
  role: 'admin' | 'user';
  ip: string;
  device: string;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorGender: Gender;
  verified: boolean;
  caption: string;
  imageUrl: string;
  images?: string[];
  videoUrl?: string;
  privacy?: 'public' | 'followers' | 'only_me';
  location?: string;
  feeling?: string;
  tagged?: string;
  timeLabel?: string;
  likes: number;
  comments: { id: string; author: string; text: string; createdAt: string }[];
  likedByMe?: boolean;
  boosted?: boolean;
  createdAt: string;
}

export interface ReelItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorGender: Gender;
  title: string;
  music: string;
  thumbnailUrl: string;
  videoUrl?: string;
  likes: number;
  commentsCount: number;
  likedByMe?: boolean;
  durationSec: number;
}

export interface AdminSettings {
  branding: {
    appName: string;
    tagline: string;
    logoUrl: string;
    faviconUrl: string;
    purpleColor: string;
    pinkColor: string;
    gradientStart: string;
    gradientEnd: string;
    backgroundColor: string;
    buttonColor: string;
    textColor: string;
    accentColor: string;
    darkMode: boolean;
  };
  auth: {
    showLogo: boolean;
    showAppName: boolean;
    googleLogin: boolean;
    emailPassword: boolean;
    allowSignup: boolean;
    requireEmailVerify: boolean;
    requireKycOnSignup: boolean;
    welcomeText: string;
    termsText: string;
  };
  home: {
    bannerSliderEnabled: boolean;
    rotationIntervalSec: number;
    homeLogoUrl: string;
    headerColor: string;
    showSuggestedUsers: boolean;
    showLiveAvatars: boolean;
    showPromoCard: boolean;
    promoCardTitle: string;
    promoCardSubtitle: string;
    banners: BannerSlide[];
    adBanners: AdBannerItem[];
  };
  installNotification: {
    enabled: boolean;
    bonusCoins: number;
    dismissSeconds: number;
    title: string;
    subtitle: string;
    buttonText: string;
    logoUrl: string;
    downloadUrl: string;
    frequency: 'once' | 'daily' | 'always';
  };
  usersConfig: {
    autoDeleteDays: number;
    defaultWelcomeCoins: number;
    defaultMaxWarnings: number;
  };
  withdrawals: {
    minAmountBdt: number;
    maxAmountBdt: number;
    feePercent: number;
    autoApproveBelowBdt: number;
    require2FA: boolean;
  };
  kyc: {
    enabled: boolean;
    requiredForWithdrawal: boolean;
    allowedDocTypes: ('NID' | 'Passport' | 'License')[];
    autoApprove: boolean;
    reviewTimeHours: number;
    rejectionTemplate: string;
  };
  gaming: {
    enabled: boolean;
    manualResultMode: boolean;
    defaultResultStrategy: 'auto' | 'manual' | 'lowest_bet' | 'highest_bet';
    dailyLimitPerUser: number;
    games: GameConfig[];
  };
  shopping: {
    enabled: boolean;
    enableReviews: boolean;
    showStock: boolean;
    hideOutOfStock: boolean;
    minOrderBdt: number;
    freeShippingAboveBdt: number;
    codEnabled: boolean;
    returnPolicy: string;
    categories: ProductCategory[];
  };
  live: {
    enabled: boolean;
    maxViewers: number;
    giftEnabled: boolean;
    autoEndIdleMin: number;
    minCoinsToGoLive: number;
    requireHostApproval: boolean;
    manualResultMode: boolean;
  };
  profile: {
    showCover: boolean;
    showVerified: boolean;
    showLevel: boolean;
    showPremium: boolean;
    showBio: boolean;
    showKycBadge: boolean;
    showEarnings: boolean;
    bioMaxChars: number;
    allowPhotoChange: boolean;
    allowCoverChange: boolean;
    blockOutsideLinks: boolean;
    showViewsCounter: boolean;
    showTrustScore: boolean;
  };
  calls: {
    enableAudio: boolean;
    enableVideo: boolean;
    maxDurationMin: number;
    minCoinsToStart: number;
    audioCoinsPerMin: number;
    videoCoinsPerMin: number;
    femaleSharePercent: number;
    platformSharePercent: number;
    autoEndLowBalance: boolean;
    callRecordingEnabled: boolean;
  };
  chat: {
    enabled: boolean;
    allowText: boolean;
    allowImage: boolean;
    allowVoice: boolean;
    maxLength: number;
    maxImageMb: number;
    blockPhoneNumbers: boolean;
    blockLinks: boolean;
    historyDays: number;
    messageCoinDeduction: boolean;
    coinPerMessage: number;
    blockedWords: string;
  };
  finance: {
    coinRateBdt: number;
    peakRateMultiplier: number;
    normalRateMultiplier: number;
    autoRenewal: boolean;
    upgradeRule: 'immediate' | 'end_of_cycle' | 'prorated';
    gracePeriodDays: number;
    memberships: MembershipPlan[];
    coinPackages: { id: string; coins: number; bdt: number; label: string }[];
  };
  contentDetection: {
    enabled: boolean;
    detectLinks: boolean;
    detectPhone: boolean;
    detectEmail: boolean;
    detectBannedWords: boolean;
    detectAdult: boolean;
    detectSpam: boolean;
    sensitivity: 'low' | 'medium' | 'high';
    blockedWords: string;
    autoBlock: boolean;
    replaceWithMask: boolean;
    maxWarnings: number;
    autoBanOnMaxWarnings: boolean;
    warningTemplate: string;
  };
  languageMediaFilter: {
    blockedLanguages: ('English' | 'বাংলা' | 'हिन्दी' | 'العربية')[];
    allowedLanguages: ('English' | 'বাংলা' | 'हिन्दी' | 'العربية')[];
    detectForeignLanguage: boolean;
    audioFilter: boolean;
    videoFilter: boolean;
    liveChatFilter: boolean;
    commentFilter: boolean;
    bioFilter: boolean;
    usernameFilter: boolean;
    autoReplaceMask: boolean;
    warningResetDays: number;
    maxWarnings: number;
    banDurationDays: number;
    autoBan: boolean;
  };
  support: {
    liveChatEnabled: boolean;
    workingHours: string;
    offlineAutoReply: string;
    reportCategories: string[];
  };
  notifications: {
    legalPrivacyUrl: string;
    legalTermsUrl: string;
    legalRefundUrl: string;
    legalSupportUrl: string;
    defaultPopupFrequency: 'once' | 'daily' | 'always';
  };
  features: {
    reels: boolean;
    reelsUploadFemale: boolean;
    reelsUploadMaleGolden: boolean;
    maxReelDurationSec: number;
    maxReelSizeMb: number;
    allowMusic: boolean;
    live: boolean;
    gaming: boolean;
    shopping: boolean;
    call: boolean;
    gift: boolean;
    referral: boolean;
    dailyCheckIn: boolean;
    freeSpin: boolean;
    boost: boolean;
    story: boolean;
  };
  security: {
    admin2FA: boolean;
    loginAttemptLimit: number;
    lockoutMinutes: number;
    sessionTimeoutMinutes: number;
    ipWhitelist: string;
    blockedIps: string;
    suspiciousAlert: boolean;
    suspensionDurationDays: number;
    autoSuspendOn3Warnings: boolean;
    deviceFingerprint: boolean;
  };
  session: {
    autoLogoutEnabled: boolean;
    inactivityTimeoutMinutes: 15 | 30 | 60 | 120 | 240;
    backgroundTimeoutMinutes: number;
    rememberMeDays: number;
    sessionTimeoutMinutes: number;
    tokenExpiryDays: number;
    activeSessionsLimit: number;
  };
  localization: {
    defaultLanguage: 'English' | 'বাংলা' | 'हिन्दी' | 'العربية';
    availableLanguages: ('English' | 'বাংলা' | 'हिन्दी' | 'العربية')[];
    currencySymbol: string;
    currencyCode: string;
    usdRate: number;
    eurRate: number;
    autoDetect: boolean;
  };
  referral: {
    enabled: boolean;
    commissionL1Percent: number;
    commissionL2Percent: number;
    referralBonusCoins: number;
    minReferralsToWithdraw: number;
    agentProgramEnabled: boolean;
    agentCommissionPercent: number;
    hostProgramEnabled: boolean;
    hostCommissionPercent: number;
  };
  boost: {
    enabled: boolean;
    reachMultiplier: number;
    maxBudgetCoinsPerPost: number;
    packages: BoostPackage[];
  };
  maintenance: {
    enabled: boolean;
    message: string;
    endTime: string;
    whitelistIps: string;
  };
  forceUpdate: {
    enabled: boolean;
    minVersion: string;
    latestVersion: string;
    updateUrl: string;
    changelog: string;
  };
  backup: {
    autoBackup: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    backupTime: string;
    retentionDays: number;
  };
  apiBase: {
    apiBaseUrl: string;
    webhookUrl: string;
  };
  updatedAt: string;
}

export interface ApiConfigStatus {
  service: 'cloudinary' | 'agora' | 'smtp' | 'fcm' | 'google_oauth';
  label: string;
  configured: boolean;
  status: 'not_configured' | 'configured' | 'connected' | 'error';
  message: string;
  fields: Record<string, { value: string; masked: boolean; hasValue: boolean }>;
  lastTestedAt: string | null;
}

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  gender: Gender;
  avatarUrl: string;
  coverUrl: string;
  bio: string;
  coins: number;
  walletBdt: number;
  earningsBdt: number;
  membership: MembershipTier;
  verified: boolean;
  kycStatus: 'none' | 'pending' | 'approved' | 'rejected';
  level: number;
  trustScore: number;
  warnings: number;
  followers: number;
  profileViews: number;
  referrals: number;
  status: UserStatus;
}
