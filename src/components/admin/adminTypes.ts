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
  GiftHistoryItem,
  GiftItem,
  KycRecord,
  LiveHistoryItem,
  LoginHistoryItem,
  MessageTemplate,
  NotificationRecord,
  PaymentMethodItem,
  PopupItem,
  ShopOrder,
  ShopProduct,
  SupportTicket,
  UserReport,
  WithdrawalRecord,
} from '../../types/skp.ts';

export interface AdminBootstrapData {
  settings: AdminSettings;
  users: AdminUserRecord[];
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
  leaderboard: Array<{ userId: string; userName: string; game: string; coinsWon: number; updatedAt: string }>;
  auditLogs: AuditLogItem[];
  errorLogs: ErrorLogItem[];
  loginHistory: LoginHistoryItem[];
  backups: BackupRecord[];
  sessions: ActiveSessionRecord[];
  apiConfigs: ApiConfigStatus[];
  health: Array<{ name: string; status: string; detail: string }>;
  kpis: {
    totalUsers: number;
    activeUsers: number;
    totalCoins: number;
    approvedDepositsBdt: number;
    pendingDeposits: number;
    pendingWithdrawals: number;
    pendingKyc: number;
    liveNow: number;
    totalOrdersBdt: number;
  };
  charts: {
    userGrowth: Array<{ day: string; users: number; active: number }>;
    revenue: Array<{ day: string; deposits: number; orders: number }>;
  };
}

export interface AdminSectionDef {
  id: string;
  num: number;
  label: string;
  group: 'Overview' | 'Operations' | 'Experience' | 'Safety' | 'System';
}

export const ADMIN_SECTIONS: AdminSectionDef[] = [
  { id: 'dashboard', num: 1, label: 'Dashboard', group: 'Overview' },
  { id: 'branding', num: 2, label: 'Branding & Theme', group: 'Experience' },
  { id: 'auth', num: 3, label: 'Auth Pages', group: 'Experience' },
  { id: 'home', num: 4, label: 'Home Page', group: 'Experience' },
  { id: 'install', num: 5, label: 'Install Notification', group: 'Experience' },
  { id: 'users', num: 6, label: 'User Management', group: 'Operations' },
  { id: 'deposits', num: 7, label: 'Deposit Management', group: 'Operations' },
  { id: 'withdrawals', num: 8, label: 'Withdrawal Management', group: 'Operations' },
  { id: 'kyc', num: 9, label: 'KYC Management', group: 'Operations' },
  { id: 'gaming', num: 10, label: 'Gaming Control', group: 'Operations' },
  { id: 'shopping', num: 11, label: 'Shopping Control', group: 'Operations' },
  { id: 'live', num: 12, label: 'Live Control', group: 'Operations' },
  { id: 'profile', num: 13, label: 'Profile Control', group: 'Experience' },
  { id: 'calls', num: 14, label: 'Call Control', group: 'Operations' },
  { id: 'chat', num: 15, label: 'Chat Control', group: 'Operations' },
  { id: 'gifts', num: 16, label: 'Gift Management', group: 'Operations' },
  { id: 'payments', num: 17, label: 'Payment Methods', group: 'Operations' },
  { id: 'finance', num: 18, label: 'Finance Rules', group: 'Operations' },
  { id: 'content-detection', num: 19, label: 'Content Detection', group: 'Safety' },
  { id: 'language-filter', num: 20, label: 'Language & Media Filter', group: 'Safety' },
  { id: 'support', num: 21, label: 'Support & Reports', group: 'Safety' },
  { id: 'faq-templates', num: 22, label: 'FAQ & Templates', group: 'Experience' },
  { id: 'notifications', num: 23, label: 'Notification & Banner', group: 'Experience' },
  { id: 'features', num: 24, label: 'Feature Toggles', group: 'Experience' },
  { id: 'security', num: 25, label: 'Security', group: 'Safety' },
  { id: 'session', num: 26, label: 'Session & Auto Logout', group: 'Safety' },
  { id: 'localization', num: 27, label: 'Language & Currency', group: 'System' },
  { id: 'referral', num: 28, label: 'Referral / Agent / Host', group: 'System' },
  { id: 'boost', num: 29, label: 'Boost System', group: 'System' },
  { id: 'maintenance', num: 30, label: 'Maintenance & Force Update', group: 'System' },
  { id: 'bulk', num: 31, label: 'Bulk Actions & Soft Delete', group: 'Operations' },
  { id: 'export', num: 32, label: 'Export / Import', group: 'System' },
  { id: 'backup', num: 33, label: 'System & Backup', group: 'System' },
  { id: 'logs', num: 34, label: 'Audit & Error Logs', group: 'System' },
  { id: 'api-config', num: 35, label: 'API Configuration', group: 'System' },
];

export interface SectionCommonProps {
  data: AdminBootstrapData;
  saveSettings: (section: keyof AdminSettings, patch: Record<string, unknown>) => Promise<void>;
  refresh: () => Promise<void>;
  toast: (tone: 'success' | 'error' | 'info', text: string) => void;
  navigateSection: (sectionId: string) => void;
}
