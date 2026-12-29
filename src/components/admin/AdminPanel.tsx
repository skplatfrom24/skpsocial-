import React, { useCallback, useEffect, useState } from 'react';
import { Menu, X, LogOut, ExternalLink, Search, RefreshCw, Database } from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';
import { syncAdminSettingsToFirestore } from '../../lib/firebase.ts';
import { useIdleLogout } from '../../hooks/useIdleLogout.ts';
import { ADMIN_SECTIONS, type AdminBootstrapData, type SectionCommonProps } from './adminTypes.ts';
import {
  AuthPagesSection,
  BrandingSection,
  DashboardSection,
  HomePageSection,
  InstallNotificationSection,
} from './sections/AdminSectionsCore.tsx';
import {
  DepositsSection,
  GamingSection,
  KycSection,
  UsersSection,
  WithdrawalsSection,
} from './sections/AdminSectionsUsersFinance.tsx';
import {
  CallControlSection,
  ChatControlSection,
  FinanceRulesSection,
  GiftsSection,
  LiveSection,
  PaymentMethodsSection,
  ProfileControlSection,
  ShoppingSection,
} from './sections/AdminSectionsCommerceMedia.tsx';
import {
  ContentDetectionSection,
  FaqTemplatesSection,
  FeatureTogglesSection,
  LanguageMediaFilterSection,
  NotificationsBannerSection,
  SupportReportsSection,
} from './sections/AdminSectionsSafetyComms.tsx';
import {
  ApiConfigSection,
  BackupSystemSection,
  BoostSection,
  BulkActionsSection,
  ExportImportSection,
  LocalizationSection,
  LogsSection,
  MaintenanceSection,
  ReferralSection,
  SecuritySection,
  SessionAutoLogoutSection,
} from './sections/AdminSectionsSystemApi.tsx';
import type { AdminSettings } from '../../types/skp.ts';

export function AdminPanel({
  initialSection,
  onSectionRoute,
  onSettingsUpdated,
  onLoggedOut,
  onOpenUserApp,
  toast,
}: {
  initialSection: string;
  onSectionRoute: (sectionId: string) => void;
  onSettingsUpdated: (settings: AdminSettings) => void;
  onLoggedOut: () => void;
  onOpenUserApp: () => void;
  toast: (tone: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [activeSection, setActiveSection] = useState(
    ADMIN_SECTIONS.some((s) => s.id === initialSection) ? initialSection : 'dashboard'
  );
  const [navQuery, setNavQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [data, setData] = useState<AdminBootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncingFs, setSyncingFs] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await apiRequest<AdminBootstrapData>('/api/admin/bootstrap');
      setData(res);
      onSettingsUpdated(res.settings);
    } catch (err) {
      if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 401) {
        onLoggedOut();
        return;
      }
      toast('error', err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [onLoggedOut, onSettingsUpdated, toast]);

  useEffect(() => {
    loadBootstrap();
  }, []);

  useEffect(() => {
    if (ADMIN_SECTIONS.some((s) => s.id === initialSection)) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  const handleLogout = async () => {
    try {
      await apiRequest('/api/admin/logout', { method: 'POST' });
    } finally {
      onLoggedOut();
    }
  };

  useIdleLogout({
    enabled: Boolean(data?.settings.session.autoLogoutEnabled),
    timeoutMinutes: data?.settings.session.inactivityTimeoutMinutes || 60,
    onTimeout: () => {
      toast('info', 'Admin session timed out due to inactivity.');
      handleLogout();
    },
  });

  const saveSettings = async (section: keyof AdminSettings, patch: Record<string, unknown>) => {
    try {
      const res = await apiRequest<{ settings: AdminSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ section, patch }),
      });
      setData((prev) => (prev ? { ...prev, settings: res.settings } : prev));
      onSettingsUpdated(res.settings);
      toast('success', `Saved ${section} settings.`);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    }
  };

  const handleSyncFirestore = async () => {
    if (!data) return;
    setSyncingFs(true);
    try {
      const synced = await syncAdminSettingsToFirestore({
        appName: data.settings.branding.appName,
        tagline: data.settings.branding.tagline,
        branding: data.settings.branding,
        features: data.settings.features,
        maintenance: data.settings.maintenance,
      });
      if (synced) toast('success', 'Synced public settings to Firestore adminSettings.');
      else toast('info', 'Sign in with Google on the User Panel first to write directly to Firestore.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Firestore sync skipped (check admin email auth).');
    } finally {
      setSyncingFs(false);
    }
  };

  const selectSection = (id: string) => {
    setActiveSection(id);
    setDrawerOpen(false);
    onSectionRoute(id);
  };

  const filteredSections = ADMIN_SECTIONS.filter((s) =>
    !navQuery.trim() || `${s.num}. ${s.label}`.toLowerCase().includes(navQuery.toLowerCase())
  );
  const currentDef = ADMIN_SECTIONS.find((s) => s.id === activeSection) || ADMIN_SECTIONS[0];

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDF2F8] dark:bg-slate-950 text-sm text-zinc-600 dark:text-slate-300">
        Loading SKP Admin Control Center...
      </div>
    );
  }

  const commonProps: SectionCommonProps = {
    data,
    saveSettings,
    refresh: loadBootstrap,
    toast,
    navigateSection: selectSection,
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard': return <DashboardSection {...commonProps} />;
      case 'branding': return <BrandingSection {...commonProps} />;
      case 'auth': return <AuthPagesSection {...commonProps} />;
      case 'home': return <HomePageSection {...commonProps} />;
      case 'install': return <InstallNotificationSection {...commonProps} />;
      case 'users': return <UsersSection {...commonProps} />;
      case 'deposits': return <DepositsSection {...commonProps} />;
      case 'withdrawals': return <WithdrawalsSection {...commonProps} />;
      case 'kyc': return <KycSection {...commonProps} />;
      case 'gaming': return <GamingSection {...commonProps} />;
      case 'shopping': return <ShoppingSection {...commonProps} />;
      case 'live': return <LiveSection {...commonProps} />;
      case 'profile': return <ProfileControlSection {...commonProps} />;
      case 'calls': return <CallControlSection {...commonProps} />;
      case 'chat': return <ChatControlSection {...commonProps} />;
      case 'gifts': return <GiftsSection {...commonProps} />;
      case 'payments': return <PaymentMethodsSection {...commonProps} />;
      case 'finance': return <FinanceRulesSection {...commonProps} />;
      case 'content-detection': return <ContentDetectionSection {...commonProps} />;
      case 'language-filter': return <LanguageMediaFilterSection {...commonProps} />;
      case 'support': return <SupportReportsSection {...commonProps} />;
      case 'faq-templates': return <FaqTemplatesSection {...commonProps} />;
      case 'notifications': return <NotificationsBannerSection {...commonProps} />;
      case 'features': return <FeatureTogglesSection {...commonProps} />;
      case 'security': return <SecuritySection {...commonProps} />;
      case 'session': return <SessionAutoLogoutSection {...commonProps} />;
      case 'localization': return <LocalizationSection {...commonProps} />;
      case 'referral': return <ReferralSection {...commonProps} />;
      case 'boost': return <BoostSection {...commonProps} />;
      case 'maintenance': return <MaintenanceSection {...commonProps} />;
      case 'bulk': return <BulkActionsSection {...commonProps} />;
      case 'export': return <ExportImportSection {...commonProps} />;
      case 'backup': return <BackupSystemSection {...commonProps} />;
      case 'logs': return <LogsSection {...commonProps} />;
      case 'api-config': return <ApiConfigSection {...commonProps} />;
      default: return <DashboardSection {...commonProps} />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-zinc-200 dark:border-slate-800">
      <div className="px-4 h-14 flex items-center justify-between border-b border-zinc-100 dark:border-slate-800 shrink-0">
        <button type="button" onClick={() => selectSection('dashboard')} className="text-base font-display font-extrabold skp-gradient-text whitespace-nowrap">
          {data.settings.branding.appName} Admin
        </button>
        <button type="button" onClick={() => setDrawerOpen(false)} className="lg:hidden p-1.5 text-zinc-500" aria-label="Close sidebar">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 border-b border-zinc-100 dark:border-slate-800 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={navQuery}
            onChange={(e) => setNavQuery(e.target.value)}
            placeholder="Find section (1–35)..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700 bg-zinc-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {filteredSections.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => selectSection(sec.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-purple-50 dark:bg-purple-950/50 text-[#7C3AED] dark:text-purple-300 font-semibold'
                  : 'text-zinc-600 dark:text-slate-400 hover:bg-zinc-50 dark:hover:bg-slate-800 hover:text-zinc-900 dark:hover:text-slate-100'
              }`}
            >
              <span className="font-mono text-[10px] opacity-60 w-5 shrink-0 tabular-nums">{String(sec.num).padStart(2, '0')}</span>
              <span className="truncate">{sec.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-zinc-100 dark:border-slate-800 space-y-1.5 shrink-0">
        <button type="button" onClick={onOpenUserApp} className="w-full px-3 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 flex items-center gap-2">
          <ExternalLink className="w-3.5 h-3.5" /> Open User Panel
        </button>
        <button type="button" onClick={handleLogout} className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2">
          <LogOut className="w-3.5 h-3.5" /> Admin Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FDF2F8] dark:bg-slate-950 text-zinc-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 h-full shadow-xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-zinc-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setDrawerOpen(true)} className="lg:hidden p-1.5 rounded-lg border border-zinc-200 dark:border-slate-700" aria-label="Open menu">
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm font-medium text-zinc-500 dark:text-slate-400 truncate">
              <span>{currentDef.group}</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-zinc-900 dark:text-slate-100">
                {currentDef.num}. {currentDef.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={syncingFs}
              onClick={handleSyncFirestore}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5 text-[#7C3AED]" /> {syncingFs ? 'Syncing...' : 'Sync Firestore'}
            </button>
            <button
              type="button"
              onClick={loadBootstrap}
              aria-label="Refresh admin data"
              className="p-2 rounded-lg border border-zinc-200 dark:border-slate-700 hover:bg-zinc-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto">{renderSection()}</main>
      </div>
    </div>
  );
}
