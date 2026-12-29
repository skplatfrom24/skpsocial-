import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Trash2, Plus, Save } from 'lucide-react';
import { formatMoney } from '../../../lib/api.ts';
import {
  InputField,
  SectionCard,
  SelectField,
  StatusText,
  TextAreaField,
  ToggleSwitch,
} from '../../shared/UiPrimitives.tsx';
import type { SectionCommonProps } from '../adminTypes.ts';
import type { AdBannerItem, BannerSlide } from '../../../types/skp.ts';

export function DashboardSection({ data, navigateSection }: SectionCommonProps) {
  const sym = data.settings.localization.currencySymbol || '৳';
  const kpiCards = [
    { label: 'Total Users', value: data.kpis.totalUsers.toLocaleString(), sub: `${data.kpis.activeUsers} active` },
    { label: 'Total Coins Circulating', value: data.kpis.totalCoins.toLocaleString(), sub: 'All wallets' },
    { label: 'Approved Deposits', value: formatMoney(data.kpis.approvedDepositsBdt, sym), sub: `${data.kpis.pendingDeposits} pending` },
    { label: 'Pending Withdrawals', value: String(data.kpis.pendingWithdrawals), sub: 'Needs review' },
    { label: 'Pending KYC', value: String(data.kpis.pendingKyc), sub: 'Verification queue' },
    { label: 'Live Hosts Now', value: String(data.kpis.liveNow), sub: 'Streaming' },
    { label: 'Store Order Volume', value: formatMoney(data.kpis.totalOrdersBdt, sym), sub: `${data.orders.length} orders` },
    { label: 'Active Sessions', value: String(data.sessions.length), sub: 'Admin + users' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((k) => (
          <div key={k.label} className="bg-white dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-zinc-500 dark:text-slate-400">{k.label}</p>
            <p className="text-2xl font-display font-bold mt-1 text-zinc-900 dark:text-slate-100 tabular-nums">{k.value}</p>
            <p className="text-[11px] text-zinc-500 mt-1">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard title="User Growth" subtitle="7-day total vs active members">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.charts.userGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="users" stroke="#7C3AED" fill="#7C3AED" fillOpacity={0.18} />
                <Area type="monotone" dataKey="active" stroke="#EC4899" fill="#EC4899" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Revenue Breakdown" subtitle={`Deposits vs store orders (${sym})`}>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="deposits" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                <Bar dataKey="orders" fill="#EC4899" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <SectionCard title="System Health" subtitle="8 real-time runtime checks">
            <div className="divide-y divide-zinc-100 dark:divide-slate-800">
              {data.health.map((h) => (
                <div key={h.name} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-slate-100">{h.name}</p>
                    <p className="text-xs text-zinc-500">{h.detail}</p>
                  </div>
                  <StatusText tone={h.status === 'Healthy' || h.status === 'Connected' ? 'green' : 'orange'}>
                    {h.status}
                  </StatusText>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        <div className="lg:col-span-4">
          <SectionCard title="Quick Actions" subtitle="Jump straight into daily queues">
            <div className="grid grid-cols-1 gap-2">
              {[
                { id: 'deposits', label: `Review Deposits (${data.kpis.pendingDeposits})` },
                { id: 'withdrawals', label: `Process Withdrawals (${data.kpis.pendingWithdrawals})` },
                { id: 'kyc', label: `Verify KYC (${data.kpis.pendingKyc})` },
                { id: 'gaming', label: 'Gaming Manual Result' },
                { id: 'notifications', label: 'Send Broadcast Notification' },
                { id: 'api-config', label: 'Configure External APIs' },
              ].map((qa) => (
                <button
                  key={qa.id}
                  type="button"
                  onClick={() => navigateSection(qa.id)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-left text-xs font-semibold hover:bg-purple-50 dark:hover:bg-slate-800 transition-colors"
                >
                  {qa.label}
                </button>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function BrandingSection({ data, saveSettings }: SectionCommonProps) {
  const [form, setForm] = useState(data.settings.branding);
  const colors: Array<{ key: keyof typeof form; label: string }> = [
    { key: 'purpleColor', label: 'Purple Primary' },
    { key: 'pinkColor', label: 'Pink Secondary' },
    { key: 'gradientStart', label: 'Gradient Start' },
    { key: 'gradientEnd', label: 'Gradient End' },
    { key: 'backgroundColor', label: 'Background Color' },
    { key: 'buttonColor', label: 'Button Color' },
    { key: 'textColor', label: 'Text Color' },
    { key: 'accentColor', label: 'Accent Color' },
  ];

  return (
    <SectionCard
      title="2. Branding & Theme"
      subtitle="Changes apply immediately to both User and Admin panels."
      action={
        <button
          type="button"
          onClick={() => saveSettings('branding', form)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn"
        >
          <Save className="w-3.5 h-3.5" /> Save Branding
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <InputField label="App Name" value={form.appName} onChange={(v) => setForm({ ...form, appName: v })} />
        <InputField label="Tagline" value={form.tagline} onChange={(v) => setForm({ ...form, tagline: v })} />
        <InputField label="Logo URL (Cloudinary)" value={form.logoUrl} onChange={(v) => setForm({ ...form, logoUrl: v })} placeholder="https://res.cloudinary.com/..." />
        <InputField label="Favicon URL" value={form.faviconUrl} onChange={(v) => setForm({ ...form, faviconUrl: v })} placeholder="https://..." />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        {colors.map((c) => (
          <div key={c.key} className="space-y-1">
            <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300">{c.label}</label>
            <div className="flex items-center gap-2 border border-zinc-200 dark:border-slate-700 rounded-lg px-2 py-1.5">
              <input
                type="color"
                value={String(form[c.key])}
                onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
              />
              <input
                type="text"
                value={String(form[c.key])}
                onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                className="w-full text-xs font-mono bg-transparent focus:outline-none"
              />
            </div>
          </div>
        ))}
      </div>

      <ToggleSwitch
        label="Dark Mode Default"
        description="Toggle dark surface theme across the platform."
        checked={form.darkMode}
        onChange={(v) => setForm({ ...form, darkMode: v })}
      />
    </SectionCard>
  );
}

export function AuthPagesSection({ data, saveSettings }: SectionCommonProps) {
  const [form, setForm] = useState(data.settings.auth);
  return (
    <SectionCard
      title="3. Auth Pages"
      subtitle="Control sign-in providers, registration rules, and legal copy."
      action={
        <button type="button" onClick={() => saveSettings('auth', form)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Auth Settings
        </button>
      }
    >
      <div className="divide-y divide-zinc-100 dark:divide-slate-800 mb-4">
        <ToggleSwitch label="Show Logo" checked={form.showLogo} onChange={(v) => setForm({ ...form, showLogo: v })} />
        <ToggleSwitch label="Show App Name" checked={form.showAppName} onChange={(v) => setForm({ ...form, showAppName: v })} />
        <ToggleSwitch label="Google Login" checked={form.googleLogin} onChange={(v) => setForm({ ...form, googleLogin: v })} />
        <ToggleSwitch label="Email / Password Login" checked={form.emailPassword} onChange={(v) => setForm({ ...form, emailPassword: v })} />
        <ToggleSwitch label="Allow New Signups" checked={form.allowSignup} onChange={(v) => setForm({ ...form, allowSignup: v })} />
        <ToggleSwitch label="Require Email Verification" checked={form.requireEmailVerify} onChange={(v) => setForm({ ...form, requireEmailVerify: v })} />
        <ToggleSwitch label="Require KYC on Signup" checked={form.requireKycOnSignup} onChange={(v) => setForm({ ...form, requireKycOnSignup: v })} />
      </div>
      <div className="grid grid-cols-1 gap-4">
        <InputField label="Welcome Text" value={form.welcomeText} onChange={(v) => setForm({ ...form, welcomeText: v })} />
        <TextAreaField label="Terms & Conditions Notice" value={form.termsText} onChange={(v) => setForm({ ...form, termsText: v })} />
      </div>
    </SectionCard>
  );
}

export function HomePageSection({ data, saveSettings }: SectionCommonProps) {
  const [form, setForm] = useState(data.settings.home);

  const addBanner = () => {
    const next: BannerSlide = {
      id: `bn-${Date.now()}`,
      title: 'New Promotional Slide',
      subtitle: 'Update copy and date window below.',
      imageUrl: '',
      linkUrl: '/home',
      active: true,
      startDate: '2026-01-01',
      endDate: '2027-12-31',
    };
    setForm({ ...form, banners: [...form.banners, next] });
  };

  const addAd = () => {
    const next: AdBannerItem = {
      id: `ad-${Date.now()}`,
      label: 'New Ad Banner',
      imageUrl: '',
      targetUrl: '/home',
      active: true,
      startDate: '2026-01-01',
      endDate: '2027-12-31',
    };
    setForm({ ...form, adBanners: [...form.adBanners, next] });
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="4. Home Page Controls"
        subtitle="Manage slider timing, suggested users, live avatars, promo card, and ad banners."
        action={
          <button type="button" onClick={() => saveSettings('home', form)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save Home Page
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <InputField label="Rotation Interval (sec)" type="number" value={form.rotationIntervalSec} onChange={(v) => setForm({ ...form, rotationIntervalSec: Number(v) || 5 })} />
          <InputField label="Home Logo URL" value={form.homeLogoUrl} onChange={(v) => setForm({ ...form, homeLogoUrl: v })} />
          <InputField label="Header Color" value={form.headerColor} onChange={(v) => setForm({ ...form, headerColor: v })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <InputField label="Promo Card Title" value={form.promoCardTitle} onChange={(v) => setForm({ ...form, promoCardTitle: v })} />
          <InputField label="Promo Card Subtitle" value={form.promoCardSubtitle} onChange={(v) => setForm({ ...form, promoCardSubtitle: v })} />
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-slate-800">
          <ToggleSwitch label="Banner Slider Enabled" checked={form.bannerSliderEnabled} onChange={(v) => setForm({ ...form, bannerSliderEnabled: v })} />
          <ToggleSwitch label="Show Suggested Users" checked={form.showSuggestedUsers} onChange={(v) => setForm({ ...form, showSuggestedUsers: v })} />
          <ToggleSwitch label="Show Live Avatars" checked={form.showLiveAvatars} onChange={(v) => setForm({ ...form, showLiveAvatars: v })} />
          <ToggleSwitch label="Show Promo Card" checked={form.showPromoCard} onChange={(v) => setForm({ ...form, showPromoCard: v })} />
        </div>
      </SectionCard>

      <SectionCard
        title="Banner Slider List"
        action={
          <button type="button" onClick={addBanner} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold">
            <Plus className="w-3.5 h-3.5" /> Add Slide
          </button>
        }
      >
        <div className="space-y-4">
          {form.banners.map((b, idx) => (
            <div key={b.id} className="grid grid-cols-1 md:grid-cols-6 gap-3 pb-4 border-b border-zinc-100 dark:border-slate-800 last:border-0">
              <InputField label="Title" value={b.title} onChange={(v) => setForm({ ...form, banners: form.banners.map((x, i) => (i === idx ? { ...x, title: v } : x)) })} />
              <InputField label="Subtitle" value={b.subtitle} onChange={(v) => setForm({ ...form, banners: form.banners.map((x, i) => (i === idx ? { ...x, subtitle: v } : x)) })} />
              <InputField label="Image URL" value={b.imageUrl} onChange={(v) => setForm({ ...form, banners: form.banners.map((x, i) => (i === idx ? { ...x, imageUrl: v } : x)) })} />
              <InputField label="Start Date" type="date" value={b.startDate} onChange={(v) => setForm({ ...form, banners: form.banners.map((x, i) => (i === idx ? { ...x, startDate: v } : x)) })} />
              <InputField label="End Date" type="date" value={b.endDate} onChange={(v) => setForm({ ...form, banners: form.banners.map((x, i) => (i === idx ? { ...x, endDate: v } : x)) })} />
              <div className="flex items-end gap-2">
                <button type="button" onClick={() => setForm({ ...form, banners: form.banners.map((x, i) => (i === idx ? { ...x, active: !x.active } : x)) })} className="px-3 py-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-slate-700">
                  {b.active ? 'ON' : 'OFF'}
                </button>
                <button type="button" onClick={() => setForm({ ...form, banners: form.banners.filter((_, i) => i !== idx) })} aria-label="Remove banner" className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Ad Banner List"
        action={
          <button type="button" onClick={addAd} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold">
            <Plus className="w-3.5 h-3.5" /> Add Ad Banner
          </button>
        }
      >
        <div className="space-y-4">
          {form.adBanners.map((ad, idx) => (
            <div key={ad.id} className="grid grid-cols-1 md:grid-cols-5 gap-3 pb-3 border-b border-zinc-100 dark:border-slate-800 last:border-0">
              <InputField label="Label" value={ad.label} onChange={(v) => setForm({ ...form, adBanners: form.adBanners.map((x, i) => (i === idx ? { ...x, label: v } : x)) })} />
              <InputField label="Image URL" value={ad.imageUrl} onChange={(v) => setForm({ ...form, adBanners: form.adBanners.map((x, i) => (i === idx ? { ...x, imageUrl: v } : x)) })} />
              <InputField label="Start Date" type="date" value={ad.startDate} onChange={(v) => setForm({ ...form, adBanners: form.adBanners.map((x, i) => (i === idx ? { ...x, startDate: v } : x)) })} />
              <InputField label="End Date" type="date" value={ad.endDate} onChange={(v) => setForm({ ...form, adBanners: form.adBanners.map((x, i) => (i === idx ? { ...x, endDate: v } : x)) })} />
              <div className="flex items-end gap-2">
                <button type="button" onClick={() => setForm({ ...form, adBanners: form.adBanners.map((x, i) => (i === idx ? { ...x, active: !x.active } : x)) })} className="px-3 py-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-slate-700">
                  {ad.active ? 'ON' : 'OFF'}
                </button>
                <button type="button" onClick={() => setForm({ ...form, adBanners: form.adBanners.filter((_, i) => i !== idx) })} aria-label="Delete ad" className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function InstallNotificationSection({ data, saveSettings }: SectionCommonProps) {
  const [form, setForm] = useState(data.settings.installNotification);
  return (
    <SectionCard
      title="5. Install Notification"
      subtitle="Configure the mobile install banner, bonus coins, and auto-dismiss delay."
      action={
        <button type="button" onClick={() => saveSettings('installNotification', form)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Install Banner
        </button>
      }
    >
      <ToggleSwitch label="Enable Install Banner" checked={form.enabled} onChange={(v) => setForm({ ...form, enabled: v })} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <InputField label="Bonus Coins" type="number" value={form.bonusCoins} onChange={(v) => setForm({ ...form, bonusCoins: Number(v) || 0 })} />
        <InputField label="Dismiss Seconds (2–5)" type="number" value={form.dismissSeconds} onChange={(v) => setForm({ ...form, dismissSeconds: Math.min(5, Math.max(2, Number(v) || 4)) })} />
        <SelectField
          label="Frequency"
          value={form.frequency}
          onChange={(v) => setForm({ ...form, frequency: v as typeof form.frequency })}
          options={[
            { value: 'once', label: 'Once' },
            { value: 'daily', label: 'Daily' },
            { value: 'always', label: 'Always' },
          ]}
        />
        <InputField label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
        <InputField label="Subtitle" value={form.subtitle} onChange={(v) => setForm({ ...form, subtitle: v })} />
        <InputField label="Button Text" value={form.buttonText} onChange={(v) => setForm({ ...form, buttonText: v })} />
        <InputField label="Logo URL" value={form.logoUrl} onChange={(v) => setForm({ ...form, logoUrl: v })} />
        <InputField label="Download URL" value={form.downloadUrl} onChange={(v) => setForm({ ...form, downloadUrl: v })} />
      </div>
    </SectionCard>
  );
}
