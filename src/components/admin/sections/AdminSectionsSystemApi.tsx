import React, { useState } from 'react';
import { Save, Download, Upload, Shield, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest, formatDateTime } from '../../../lib/api.ts';
import {
  InputField,
  SectionCard,
  SelectField,
  StatusText,
  TextAreaField,
  ToggleSwitch,
} from '../../shared/UiPrimitives.tsx';
import type { SectionCommonProps } from '../adminTypes.ts';
import type { ApiConfigStatus } from '../../../types/skp.ts';

export function SecuritySection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.security);
  return (
    <SectionCard
      title="25. Security Controls"
      action={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await apiRequest('/api/admin/sessions/force-logout-all', { method: 'POST' });
              toast('success', 'All user and secondary admin sessions revoked.');
              await refresh();
            }}
            className="px-3 py-2 rounded-lg text-xs font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50"
          >
            Force Logout All
          </button>
          <button type="button" onClick={() => saveSettings('security', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save Security
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-4">
        <ToggleSwitch label="Admin 2FA Required" checked={cfg.admin2FA} onChange={(v) => setCfg({ ...cfg, admin2FA: v })} />
        <ToggleSwitch label="Suspicious Activity Alert" checked={cfg.suspiciousAlert} onChange={(v) => setCfg({ ...cfg, suspiciousAlert: v })} />
        <ToggleSwitch label="Auto-Suspend on 3 Warnings" checked={cfg.autoSuspendOn3Warnings} onChange={(v) => setCfg({ ...cfg, autoSuspendOn3Warnings: v })} />
        <ToggleSwitch label="Device Fingerprinting" checked={cfg.deviceFingerprint} onChange={(v) => setCfg({ ...cfg, deviceFingerprint: v })} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <InputField label="Login Attempt Limit" type="number" value={cfg.loginAttemptLimit} onChange={(v) => setCfg({ ...cfg, loginAttemptLimit: Number(v) })} />
        <InputField label="Lockout (min)" type="number" value={cfg.lockoutMinutes} onChange={(v) => setCfg({ ...cfg, lockoutMinutes: Number(v) })} />
        <InputField label="Session Timeout (min)" type="number" value={cfg.sessionTimeoutMinutes} onChange={(v) => setCfg({ ...cfg, sessionTimeoutMinutes: Number(v) })} />
        <InputField label="Suspension Duration (days)" type="number" value={cfg.suspensionDurationDays} onChange={(v) => setCfg({ ...cfg, suspensionDurationDays: Number(v) })} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InputField label="IP Whitelist (comma-separated)" value={cfg.ipWhitelist} onChange={(v) => setCfg({ ...cfg, ipWhitelist: v })} />
        <InputField label="Blocked IPs (comma-separated)" value={cfg.blockedIps} onChange={(v) => setCfg({ ...cfg, blockedIps: v })} />
      </div>
    </SectionCard>
  );
}

export function SessionAutoLogoutSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.session);
  return (
    <div className="space-y-5">
      <SectionCard
        title="26. Session & Auto Logout"
        subtitle="Applies to both User and Admin sessions immediately."
        action={
          <div className="flex gap-2">
            <button type="button" onClick={async () => { await apiRequest('/api/admin/sessions/clear-expired', { method: 'POST' }); toast('success', 'Expired sessions cleared.'); await refresh(); }} className="px-3 py-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-slate-700">Clear Expired</button>
            <button type="button" onClick={() => saveSettings('session', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
              <Save className="w-3.5 h-3.5" /> Save Session Rules
            </button>
          </div>
        }
      >
        <ToggleSwitch label="Auto Logout Enabled" checked={cfg.autoLogoutEnabled} onChange={(v) => setCfg({ ...cfg, autoLogoutEnabled: v })} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <SelectField
            label="Inactivity Timeout"
            value={String(cfg.inactivityTimeoutMinutes)}
            onChange={(v) => setCfg({ ...cfg, inactivityTimeoutMinutes: Number(v) as typeof cfg.inactivityTimeoutMinutes })}
            options={[
              { value: '15', label: '15 minutes' },
              { value: '30', label: '30 minutes' },
              { value: '60', label: '60 minutes (default)' },
              { value: '120', label: '120 minutes' },
              { value: '240', label: '240 minutes' },
            ]}
          />
          <InputField label="Background Timeout (min)" type="number" value={cfg.backgroundTimeoutMinutes} onChange={(v) => setCfg({ ...cfg, backgroundTimeoutMinutes: Number(v) })} />
          <InputField label="Remember Me (days)" type="number" value={cfg.rememberMeDays} onChange={(v) => setCfg({ ...cfg, rememberMeDays: Number(v) })} />
          <InputField label="Session Timeout (min)" type="number" value={cfg.sessionTimeoutMinutes} onChange={(v) => setCfg({ ...cfg, sessionTimeoutMinutes: Number(v) })} />
          <InputField label="Token Expiry (days)" type="number" value={cfg.tokenExpiryDays} onChange={(v) => setCfg({ ...cfg, tokenExpiryDays: Number(v) })} />
          <InputField label="Active Sessions Limit / User" type="number" value={cfg.activeSessionsLimit} onChange={(v) => setCfg({ ...cfg, activeSessionsLimit: Number(v) })} />
        </div>
      </SectionCard>

      <SectionCard
        title="Active Sessions"
        action={
          <button type="button" onClick={async () => { await apiRequest('/api/admin/sessions/force-logout-all', { method: 'POST' }); toast('success', 'Cleared all other sessions.'); await refresh(); }} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white">Force Logout All</button>
        }
      >
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.sessions.map((s) => (
            <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{s.actorName} ({s.role})</p>
                <p className="text-zinc-500">{s.ip} · Last active {formatDateTime(s.lastActivityAt)}</p>
              </div>
              <button type="button" onClick={async () => { await apiRequest('/api/admin/sessions/force-logout', { method: 'POST', body: JSON.stringify({ sessionId: s.id }) }); toast('success', 'Session terminated.'); await refresh(); }} className="text-rose-600 font-semibold hover:underline">Force Logout</button>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function LocalizationSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.localization);
  return (
    <SectionCard
      title="27. Language & Currency"
      action={
        <button type="button" onClick={() => saveSettings('localization', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Localization
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
        <SelectField label="Default Language" value={cfg.defaultLanguage} onChange={(v) => setCfg({ ...cfg, defaultLanguage: v as typeof cfg.defaultLanguage })} options={[{ value: 'English', label: 'English' }, { value: 'বাংলা', label: 'বাংলা' }, { value: 'हिन्दी', label: 'हिन्दी' }, { value: 'العربية', label: 'العربية' }]} />
        <InputField label="Currency Symbol" value={cfg.currencySymbol} onChange={(v) => setCfg({ ...cfg, currencySymbol: v })} />
        <InputField label="Currency Code" value={cfg.currencyCode} onChange={(v) => setCfg({ ...cfg, currencyCode: v })} />
        <InputField label="USD Rate (BDT per 1 USD)" type="number" value={cfg.usdRate} onChange={(v) => setCfg({ ...cfg, usdRate: Number(v) })} />
        <InputField label="EUR Rate (BDT per 1 EUR)" type="number" value={cfg.eurRate} onChange={(v) => setCfg({ ...cfg, eurRate: Number(v) })} />
      </div>
      <ToggleSwitch label="Auto-Detect User Language" checked={cfg.autoDetect} onChange={(v) => setCfg({ ...cfg, autoDetect: v })} />
    </SectionCard>
  );
}

export function ReferralSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.referral);
  return (
    <SectionCard
      title="28. Referral / Agent / Host Programs"
      action={
        <button type="button" onClick={() => saveSettings('referral', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Programs
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 mb-4">
        <ToggleSwitch label="Enable Referral" checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
        <ToggleSwitch label="Agent Program" checked={cfg.agentProgramEnabled} onChange={(v) => setCfg({ ...cfg, agentProgramEnabled: v })} />
        <ToggleSwitch label="Host Program" checked={cfg.hostProgramEnabled} onChange={(v) => setCfg({ ...cfg, hostProgramEnabled: v })} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <InputField label="Commission L1 (%)" type="number" value={cfg.commissionL1Percent} onChange={(v) => setCfg({ ...cfg, commissionL1Percent: Number(v) })} />
        <InputField label="Commission L2 (%)" type="number" value={cfg.commissionL2Percent} onChange={(v) => setCfg({ ...cfg, commissionL2Percent: Number(v) })} />
        <InputField label="Referral Bonus Coins" type="number" value={cfg.referralBonusCoins} onChange={(v) => setCfg({ ...cfg, referralBonusCoins: Number(v) })} />
        <InputField label="Min Referrals to Withdraw" type="number" value={cfg.minReferralsToWithdraw} onChange={(v) => setCfg({ ...cfg, minReferralsToWithdraw: Number(v) })} />
        <InputField label="Agent Commission (%)" type="number" value={cfg.agentCommissionPercent} onChange={(v) => setCfg({ ...cfg, agentCommissionPercent: Number(v) })} />
        <InputField label="Host Commission (%)" type="number" value={cfg.hostCommissionPercent} onChange={(v) => setCfg({ ...cfg, hostCommissionPercent: Number(v) })} />
      </div>
    </SectionCard>
  );
}

export function BoostSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.boost);
  return (
    <div className="space-y-5">
      <SectionCard
        title="29. Boost System"
        action={
          <button type="button" onClick={() => saveSettings('boost', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save Boost
          </button>
        }
      >
        <ToggleSwitch label="Enable Boost System" checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4 max-w-lg">
          <InputField label="Reach Multiplier" type="number" value={cfg.reachMultiplier} onChange={(v) => setCfg({ ...cfg, reachMultiplier: Number(v) })} />
          <InputField label="Max Budget Coins / Post" type="number" value={cfg.maxBudgetCoinsPerPost} onChange={(v) => setCfg({ ...cfg, maxBudgetCoinsPerPost: Number(v) })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {cfg.packages.map((p, i) => (
            <div key={p.id} className="border border-zinc-200 dark:border-slate-700 rounded-xl p-3 space-y-2">
              <InputField label="Coins" type="number" value={p.coins} onChange={(v) => setCfg({ ...cfg, packages: cfg.packages.map((x, idx) => (idx === i ? { ...x, coins: Number(v) } : x)) })} />
              <InputField label="Hours" type="number" value={p.hours} onChange={(v) => setCfg({ ...cfg, packages: cfg.packages.map((x, idx) => (idx === i ? { ...x, hours: Number(v) } : x)) })} />
            </div>
          ))}
        </div>
      </SectionCard>
      <SectionCard title="Boost History">
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.boostHistory.map((b) => (
            <div key={b.id} className="py-2 flex items-center justify-between">
              <span>{b.userName} · {b.postTitle}</span>
              <span className="font-mono tabular-nums">{b.coins} coins → {b.durationHours}h ({b.reachMultiplier}x)</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function MaintenanceSection({ data, saveSettings }: SectionCommonProps) {
  const [maint, setMaint] = useState(data.settings.maintenance);
  const [upd, setUpd] = useState(data.settings.forceUpdate);
  return (
    <div className="space-y-5">
      <SectionCard
        title="30. Maintenance Mode"
        subtitle="Blocks normal users from browsing while admins continue working."
        action={<button type="button" onClick={() => saveSettings('maintenance', maint)} className="px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">Save Maintenance</button>}
      >
        <ToggleSwitch label="Enable Maintenance Mode" checked={maint.enabled} onChange={(v) => setMaint({ ...maint, enabled: v })} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
          <InputField label="End Time" type="datetime-local" value={maint.endTime} onChange={(v) => setMaint({ ...maint, endTime: v })} />
          <InputField label="Whitelist IPs (comma-separated)" value={maint.whitelistIps} onChange={(v) => setMaint({ ...maint, whitelistIps: v })} />
        </div>
        <div className="mt-3"><TextAreaField label="Maintenance Message" value={maint.message} onChange={(v) => setMaint({ ...maint, message: v })} /></div>
      </SectionCard>

      <SectionCard
        title="Force Update"
        action={<button type="button" onClick={() => saveSettings('forceUpdate', upd)} className="px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">Save Force Update</button>}
      >
        <ToggleSwitch label="Enable Force Update Block" checked={upd.enabled} onChange={(v) => setUpd({ ...upd, enabled: v })} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
          <InputField label="Min Version" value={upd.minVersion} onChange={(v) => setUpd({ ...upd, minVersion: v })} />
          <InputField label="Latest Version" value={upd.latestVersion} onChange={(v) => setUpd({ ...upd, latestVersion: v })} />
          <InputField label="Update URL" value={upd.updateUrl} onChange={(v) => setUpd({ ...upd, updateUrl: v })} />
        </div>
        <div className="mt-3"><TextAreaField label="Changelog" value={upd.changelog} onChange={(v) => setUpd({ ...upd, changelog: v })} /></div>
      </SectionCard>
    </div>
  );
}

export function BulkActionsSection({ data, refresh, toast }: SectionCommonProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [bonusCoins, setBonusCoins] = useState('50');
  const [bulkMsg, setBulkMsg] = useState('');

  const toggleAll = () => {
    setSelected(selected.length === data.users.length ? [] : data.users.map((u) => u.id));
  };

  const runBulk = async (action: string) => {
    if (selected.length === 0) {
      toast('info', 'Select at least one user first.');
      return;
    }
    const res = await apiRequest<{ affected: number }>('/api/admin/users/bulk', {
      method: 'POST',
      body: JSON.stringify({ userIds: selected, action, bonusCoins: Number(bonusCoins), message: bulkMsg }),
    });
    toast('success', `Applied "${action}" to ${res.affected} user(s).`);
    setSelected([]);
    await refresh();
  };

  const recycleBin = data.users.filter((u) => u.status === 'deleted');

  return (
    <div className="space-y-5">
      <SectionCard title="31. Bulk Actions">
        <div className="flex flex-wrap gap-2 mb-4 items-center">
          <button type="button" onClick={toggleAll} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold">
            {selected.length === data.users.length ? 'Clear All' : 'Select All'}
          </button>
          <button type="button" onClick={() => runBulk('ban')} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold">Ban</button>
          <button type="button" onClick={() => runBulk('unban')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Unban</button>
          <button type="button" onClick={() => runBulk('soft_delete')} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold">Soft Delete</button>
          <input type="number" value={bonusCoins} onChange={(e) => setBonusCoins(e.target.value)} className="w-20 px-2 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700" />
          <button type="button" onClick={() => runBulk('bonus')} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold">Give Bonus</button>
        </div>
        <div className="flex gap-2 mb-4">
          <input type="text" value={bulkMsg} onChange={(e) => setBulkMsg(e.target.value)} placeholder="Bulk notification message..." className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="button" onClick={() => runBulk('notify')} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold">Send Notification</button>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.users.map((u) => (
            <label key={u.id} className="py-2 flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={selected.includes(u.id)} onChange={() => setSelected((s) => (s.includes(u.id) ? s.filter((x) => x !== u.id) : [...s, u.id]))} />
              <span className="font-semibold flex-1">{u.name} ({u.email})</span>
              <StatusText tone={u.status === 'active' ? 'green' : 'orange'}>{u.status}</StatusText>
            </label>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Recycle Bin (Soft-Deleted Users)">
        {recycleBin.length === 0 ? (
          <p className="text-xs text-zinc-500">Recycle bin is empty.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {recycleBin.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2 border-b border-zinc-100 dark:border-slate-800">
                <span>{u.name} · Deleted {formatDateTime(u.deletedAt || '')}</span>
                <div className="flex gap-2">
                  <button type="button" onClick={async () => { await apiRequest(`/api/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'active' }) }); await refresh(); }} className="text-emerald-700 font-semibold">Restore</button>
                  <button type="button" onClick={async () => { await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' }); await refresh(); }} className="text-rose-600 font-semibold">Permanent Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export function ExportImportSection({ refresh, toast }: SectionCommonProps) {
  const [importJson, setImportJson] = useState('');

  const triggerDownload = (type: string) => {
    const a = document.createElement('a');
    a.href = `/api/admin/export/${type}`;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleImport = async () => {
    try {
      const parsed = JSON.parse(importJson);
      await apiRequest('/api/admin/settings/import', { method: 'POST', body: JSON.stringify({ settings: parsed }) });
      setImportJson('');
      toast('success', 'Settings JSON imported and applied.');
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Invalid JSON.');
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard title="32. Export Data (CSV / JSON / Source ZIP)">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { id: 'users', label: 'Users CSV' },
            { id: 'transactions', label: 'Transactions CSV' },
            { id: 'orders', label: 'Orders CSV' },
            { id: 'audit', label: 'Audit Logs CSV' },
            { id: 'settings', label: 'Settings JSON' },
            { id: 'project-zip', label: 'Project ZIP' },
          ].map((ex) => (
            <button key={ex.id} type="button" onClick={() => triggerDownload(ex.id)} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold hover:bg-purple-50 dark:hover:bg-slate-800 whitespace-nowrap">
              <Download className="w-3.5 h-3.5" /> {ex.label}
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Import Settings JSON">
        <TextAreaField label="Paste adminSettings JSON" value={importJson} onChange={setImportJson} rows={6} placeholder='{"branding":{"appName":"SKP"}}' />
        <button type="button" onClick={handleImport} className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Upload className="w-3.5 h-3.5" /> Import Settings
        </button>
      </SectionCard>
    </div>
  );
}

export function BackupSystemSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.backup);
  const [label, setLabel] = useState('');

  return (
    <div className="space-y-5">
      <SectionCard
        title="33. System & Backup"
        action={<button type="button" onClick={() => saveSettings('backup', cfg)} className="px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">Save Schedule</button>}
      >
        <ToggleSwitch label="Auto Backup Enabled" checked={cfg.autoBackup} onChange={(v) => setCfg({ ...cfg, autoBackup: v })} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
          <SelectField label="Frequency" value={cfg.frequency} onChange={(v) => setCfg({ ...cfg, frequency: v as typeof cfg.frequency })} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />
          <InputField label="Backup Time" type="time" value={cfg.backupTime} onChange={(v) => setCfg({ ...cfg, backupTime: v })} />
          <InputField label="Retention (days)" type="number" value={cfg.retentionDays} onChange={(v) => setCfg({ ...cfg, retentionDays: Number(v) })} />
        </div>
        <div className="flex gap-2 mt-4 pt-4 border-t border-zinc-100 dark:border-slate-800">
          <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Snapshot label (optional)" className="flex-1 max-w-sm px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button
            type="button"
            onClick={async () => {
              await apiRequest('/api/admin/backups/create', { method: 'POST', body: JSON.stringify({ label }) });
              setLabel('');
              toast('success', 'Backup snapshot created.');
              await refresh();
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#7C3AED] text-white"
          >
            Create Backup Now
          </button>
        </div>
      </SectionCard>

      <SectionCard title="Saved Snapshots">
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.backups.map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{b.label}</p>
                <p className="text-zinc-500">{b.type} · {b.sizeKb} KB · {formatDateTime(b.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/backups/${b.id}/restore`, { method: 'POST' });
                  toast('success', `Restored snapshot "${b.label}".`);
                  await refresh();
                }}
                className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 font-semibold"
              >
                Restore
              </button>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function LogsSection({ data }: SectionCommonProps) {
  const [tab, setTab] = useState<'audit' | 'error' | 'login'>('audit');
  const [query, setQuery] = useState('');

  const filteredAudit = data.auditLogs.filter(
    (a) => !query || a.action.toLowerCase().includes(query.toLowerCase()) || a.actor.toLowerCase().includes(query.toLowerCase()) || a.target.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <SectionCard
      title="34. Audit, Error & Login History"
      action={
        <div className="flex gap-1 bg-zinc-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
          {(['audit', 'error', 'login'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={`px-3 py-1 rounded-md font-semibold capitalize ${tab === t ? 'bg-white dark:bg-slate-900 text-[#7C3AED] shadow-sm' : 'text-zinc-500'}`}>
              {t}
            </button>
          ))}
        </div>
      }
    >
      {tab === 'audit' && (
        <>
          <div className="flex justify-between gap-3 mb-3">
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter actor, action, target..." className="max-w-xs w-full px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <a href="/api/admin/export/audit" className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold">Export CSV</a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 dark:border-slate-800 text-zinc-500">
                <tr>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2 pr-3">Change</th>
                  <th className="py-2 pr-3">IP</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
                {filteredAudit.slice(0, 50).map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 pr-3 font-semibold">{a.actor}</td>
                    <td className="py-2 pr-3 font-mono">{a.action}</td>
                    <td className="py-2 pr-3">{a.target}</td>
                    <td className="py-2 pr-3 text-zinc-500 max-w-[200px] truncate">{a.newValue}</td>
                    <td className="py-2 pr-3 font-mono">{a.ip}</td>
                    <td className="py-2 whitespace-nowrap tabular-nums">{formatDateTime(a.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'error' && (
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.errorLogs.length === 0 ? (
            <p className="text-zinc-500 py-4">No error logs recorded.</p>
          ) : (
            data.errorLogs.map((e) => (
              <div key={e.id} className="py-2.5 flex items-start justify-between gap-3">
                <div><p className="font-semibold text-rose-600">{e.source}</p><p>{e.message}</p></div>
                <span className="text-zinc-500 whitespace-nowrap">{formatDateTime(e.timestamp)}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'login' && (
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.loginHistory.length === 0 ? (
            <p className="text-zinc-500 py-4">No login events recorded yet.</p>
          ) : (
            data.loginHistory.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{l.actor} ({l.role})</p>
                  <p className="text-zinc-500">{l.reason} · {l.ip}</p>
                </div>
                <div className="text-right">
                  <StatusText tone={l.status === 'success' ? 'green' : l.status === 'locked' ? 'red' : 'orange'}>{l.status}</StatusText>
                  <p className="text-[11px] text-zinc-500">{formatDateTime(l.timestamp)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </SectionCard>
  );
}

export function ApiConfigSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [apiBase, setApiBase] = useState(data.settings.apiBase);
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>({});
  const [testing, setTesting] = useState<string | null>(null);

  const setField = (service: string, key: string, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [service]: { ...(prev[service] || {}), [key]: value },
    }));
  };

  const saveService = async (service: ApiConfigStatus['service']) => {
    try {
      await apiRequest(`/api/admin/api-config/${service}`, {
        method: 'POST',
        body: JSON.stringify({ fields: drafts[service] || {} }),
      });
      setDrafts((prev) => ({ ...prev, [service]: {} }));
      toast('success', `Saved ${service} configuration (encrypted with AES-256-GCM).`);
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const testService = async (service: ApiConfigStatus['service']) => {
    setTesting(service);
    try {
      const res = await apiRequest<{ result: { status: string; message: string } }>(`/api/admin/api-config/${service}/test`, { method: 'POST' });
      toast(res.result.status === 'connected' ? 'success' : 'info', res.result.message);
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Test failed.');
    } finally {
      setTesting(null);
    }
  };

  const testAll = async () => {
    setTesting('all');
    try {
      await apiRequest('/api/admin/api-config/test-all', { method: 'POST' });
      toast('info', 'Completed live checks across all services.');
      await refresh();
    } finally {
      setTesting(null);
    }
  };

  const statusTone = (status: ApiConfigStatus['status']) => {
    if (status === 'connected') return 'green';
    if (status === 'error') return 'red';
    return 'orange';
  };

  const statusLabel = (status: ApiConfigStatus['status']) => {
    if (status === 'connected') return 'Connected';
    if (status === 'configured') return 'Configured';
    if (status === 'error') return 'Error';
    return 'Not Configured';
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="35. API Configuration (AES-256-GCM Encrypted)"
        subtitle="Missing keys honestly show Not Configured (orange). Firebase Storage is intentionally disabled; Cloudinary handles media."
        action={
          <button
            type="button"
            disabled={testing === 'all'}
            onClick={testAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing === 'all' ? 'animate-spin' : ''}`} /> Test All
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <InputField label="API Base URL" value={apiBase.apiBaseUrl} onChange={(v) => setApiBase({ ...apiBase, apiBaseUrl: v })} />
          <InputField label="Webhook URL" value={apiBase.webhookUrl} onChange={(v) => setApiBase({ ...apiBase, webhookUrl: v })} placeholder="https://..." />
        </div>
        <button type="button" onClick={() => saveSettings('apiBase', apiBase)} className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold">
          Save Base & Webhook URLs
        </button>
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {data.apiConfigs.map((cfg) => (
          <SectionCard
            key={cfg.service}
            title={cfg.label}
            subtitle={cfg.message}
            action={<StatusText tone={statusTone(cfg.status)}>{statusLabel(cfg.status)}</StatusText>}
          >
            <div className="space-y-3">
              {Object.entries(cfg.fields).map(([key, meta]) => (
                <InputField
                  key={key}
                  label={key}
                  type={meta.masked ? 'password' : 'text'}
                  value={drafts[cfg.service]?.[key] ?? (meta.masked ? '' : meta.value)}
                  onChange={(v) => setField(cfg.service, key, v)}
                  placeholder={meta.masked && meta.hasValue ? 'Saved encrypted (leave blank to keep)' : `Enter ${key}`}
                />
              ))}
              <div className="flex items-center gap-2 pt-2">
                <button type="button" onClick={() => saveService(cfg.service)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
                  <Shield className="w-3.5 h-3.5" /> Save Encrypted
                </button>
                <button
                  type="button"
                  disabled={testing === cfg.service}
                  onClick={() => testService(cfg.service)}
                  className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-slate-800"
                >
                  {testing === cfg.service ? 'Testing...' : 'Test Connection'}
                </button>
              </div>
              {cfg.lastTestedAt && (
                <p className="text-[11px] text-zinc-500">Last tested: {formatDateTime(cfg.lastTestedAt)}</p>
              )}
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
