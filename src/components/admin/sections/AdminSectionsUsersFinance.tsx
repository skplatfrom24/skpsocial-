import React, { useMemo, useState } from 'react';
import { Save, RotateCcw } from 'lucide-react';
import { apiRequest, formatDateTime, formatMoney } from '../../../lib/api.ts';
import {
  InputField,
  ModalShell,
  PaginationBar,
  SectionCard,
  SelectField,
  StatusText,
  ToggleSwitch,
} from '../../shared/UiPrimitives.tsx';
import type { SectionCommonProps } from '../adminTypes.ts';
import type { AdminUserRecord } from '../../../types/skp.ts';

export function UsersSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminUserRecord | null>(null);
  const [balDelta, setBalDelta] = useState('100');
  const [bdtDelta, setBdtDelta] = useState('0');
  const [autoDeleteDays, setAutoDeleteDays] = useState(data.settings.usersConfig.autoDeleteDays);

  const filtered = useMemo(
    () =>
      data.users.filter((u) => {
        if (genderFilter !== 'all' && u.gender !== genderFilter) return false;
        if (statusFilter !== 'all' && u.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.phone.includes(q);
        }
        return true;
      }),
    [data.users, genderFilter, statusFilter, search]
  );

  const paged = filtered.slice((page - 1) * 20, page * 20);

  const mutateUser = async (id: string, body: Record<string, unknown>, msg: string) => {
    try {
      await apiRequest(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast('success', msg);
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const adjustBalance = async (id: string, coins: number, bdt: number, reason: string) => {
    try {
      await apiRequest(`/api/admin/users/${id}/balance`, {
        method: 'POST',
        body: JSON.stringify({ deltaCoins: coins, deltaBdt: bdt, reason }),
      });
      toast('success', `${reason} applied.`);
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Balance adjustment failed.');
    }
  };

  const deletePermanent = async (id: string) => {
    try {
      await apiRequest(`/api/admin/users/${id}`, { method: 'DELETE' });
      toast('success', 'User permanently deleted.');
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="6. User Management"
        subtitle="Filter, edit profile/wallet/permissions, ban, soft delete, restore, and adjust balances."
        action={
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={autoDeleteDays}
              onChange={(e) => setAutoDeleteDays(Number(e.target.value) || 30)}
              className="w-20 px-2 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              aria-label="Auto-delete days"
            />
            <button
              type="button"
              onClick={() => saveSettings('usersConfig', { autoDeleteDays })}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-slate-700 whitespace-nowrap"
            >
              Save Auto-Delete ({autoDeleteDays}d)
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search name, email, phone..."
            className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            <option value="all">All Genders</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="banned">Banned</option>
            <option value="suspended">Suspended</option>
            <option value="deleted">Soft Deleted</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-slate-800 text-zinc-500">
              <tr>
                <th className="py-2.5 pr-3">User</th>
                <th className="py-2.5 pr-3">Gender / Tier</th>
                <th className="py-2.5 pr-3 text-right">Coins</th>
                <th className="py-2.5 pr-3 text-right">Wallet</th>
                <th className="py-2.5 pr-3">Warnings</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
              {paged.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-zinc-900 dark:text-slate-100">{u.name}</p>
                    <p className="text-[11px] text-zinc-500">{u.email} · {u.phone || '—'}</p>
                  </td>
                  <td className="py-3 pr-3 text-zinc-600 dark:text-slate-300">
                    {u.gender} · {u.membership}
                    {u.isAgent ? ' · Agent' : ''}
                    {u.isHost ? ' · Host' : ''}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">{u.coins.toLocaleString()}</td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">{formatMoney(u.walletBdt, data.settings.localization.currencySymbol)}</td>
                  <td className="py-3 pr-3 tabular-nums">{u.warnings}/3</td>
                  <td className="py-3 pr-3">
                    <StatusText tone={u.status === 'active' ? 'green' : u.status === 'banned' ? 'red' : 'orange'}>
                      {u.status}
                    </StatusText>
                  </td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    <button type="button" onClick={() => setEditing(u)} className="text-[#7C3AED] font-semibold hover:underline">Edit</button>
                    <button type="button" onClick={() => adjustBalance(u.id, 50, 0, 'Quick bonus')} className="text-emerald-700 font-semibold hover:underline">+50</button>
                    {u.status === 'active' ? (
                      <button type="button" onClick={() => mutateUser(u.id, { status: 'banned' }, 'User banned.')} className="text-rose-600 font-semibold hover:underline">Ban</button>
                    ) : (
                      <button type="button" onClick={() => mutateUser(u.id, { status: 'active' }, 'User restored.')} className="text-emerald-700 font-semibold hover:underline">Restore</button>
                    )}
                    {u.status !== 'deleted' ? (
                      <button type="button" onClick={() => mutateUser(u.id, { status: 'deleted' }, 'Moved to Recycle Bin.')} className="text-zinc-500 hover:underline">Soft Del</button>
                    ) : (
                      <button type="button" onClick={() => deletePermanent(u.id)} className="text-rose-700 font-semibold hover:underline">Purge</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar page={page} total={filtered.length} pageSize={20} onChange={setPage} />
      </SectionCard>

      <ModalShell open={Boolean(editing)} title={`Edit ${editing?.name || ''}`} onClose={() => setEditing(null)} maxWidth="max-w-xl">
        {editing && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <InputField label="Display Name" value={editing.name} onChange={(v) => setEditing({ ...editing, name: v })} />
              <SelectField
                label="Membership"
                value={editing.membership}
                onChange={(v) => setEditing({ ...editing, membership: v as AdminUserRecord['membership'] })}
                options={[
                  { value: 'free', label: 'Free' },
                  { value: 'silver', label: 'Silver' },
                  { value: 'gold', label: 'Gold' },
                  { value: 'diamond', label: 'Diamond' },
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <ToggleSwitch label="Agent Role" checked={editing.isAgent} onChange={(v) => setEditing({ ...editing, isAgent: v })} />
              <ToggleSwitch label="Host Role" checked={editing.isHost} onChange={(v) => setEditing({ ...editing, isHost: v })} />
              <ToggleSwitch label="Verified Badge" checked={editing.verified} onChange={(v) => setEditing({ ...editing, verified: v })} />
              <ToggleSwitch label="Can Withdraw" checked={editing.permissions.canWithdraw} onChange={(v) => setEditing({ ...editing, permissions: { ...editing.permissions, canWithdraw: v } })} />
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-100 dark:border-slate-800">
              <input type="number" value={balDelta} onChange={(e) => setBalDelta(e.target.value)} className="w-24 px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700" placeholder="Coins" />
              <input type="number" value={bdtDelta} onChange={(e) => setBdtDelta(e.target.value)} className="w-24 px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700" placeholder="BDT" />
              <button type="button" onClick={() => adjustBalance(editing.id, Number(balDelta), Number(bdtDelta), 'Admin credit')} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white">+Add</button>
              <button type="button" onClick={() => adjustBalance(editing.id, -Math.abs(Number(balDelta)), -Math.abs(Number(bdtDelta)), 'Admin deduct')} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white">-Deduct</button>
              <button type="button" onClick={() => mutateUser(editing.id, { warnings: 0 }, 'Warnings reset.')} className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-slate-700">Reset Warnings</button>
            </div>
            <div className="text-xs text-zinc-500 pt-2 border-t border-zinc-100 dark:border-slate-800">
              <p className="font-semibold text-zinc-700 dark:text-slate-200 mb-1">Recent Activity</p>
              {editing.activityLog.slice(0, 4).map((a, i) => (
                <p key={i}>{a.action} · {formatDateTime(a.timestamp)}</p>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg text-xs border border-zinc-200 dark:border-slate-700">Cancel</button>
              <button
                type="button"
                onClick={async () => {
                  await mutateUser(editing.id, {
                    name: editing.name,
                    membership: editing.membership,
                    isAgent: editing.isAgent,
                    isHost: editing.isHost,
                    verified: editing.verified,
                    permissions: editing.permissions,
                  }, 'User profile updated.');
                  setEditing(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn"
              >
                Save Changes
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </div>
  );
}

export function DepositsSection({ data, refresh, toast }: SectionCommonProps) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const sym = data.settings.localization.currencySymbol;

  const review = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/api/admin/deposits/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          rejectReason: decision === 'rejected' ? notes[id] || 'Invalid transaction screenshot' : '',
          adminNote: notes[id] || '',
        }),
      });
      toast('success', decision === 'approved' ? 'Deposit approved and credited.' : 'Deposit rejected.');
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to review deposit.');
    }
  };

  return (
    <SectionCard title="7. Deposit Management" subtitle="Approve auto-credits coins via audit ledger. Inspect screenshots before approving.">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-200 dark:border-slate-800 text-zinc-500">
            <tr>
              <th className="py-2.5 pr-3">User / TrxID</th>
              <th className="py-2.5 pr-3">Method</th>
              <th className="py-2.5 pr-3 text-right">Amount</th>
              <th className="py-2.5 pr-3 text-right">Coins</th>
              <th className="py-2.5 pr-3">Status</th>
              <th className="py-2.5 pr-3">Admin Note / Reason</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
            {data.deposits.map((d) => (
              <tr key={d.id}>
                <td className="py-3 pr-3">
                  <p className="font-semibold">{d.userName}</p>
                  <p className="text-[11px] font-mono text-zinc-500">{d.trxId}</p>
                </td>
                <td className="py-3 pr-3">{d.method}</td>
                <td className="py-3 pr-3 text-right font-mono tabular-nums">{formatMoney(d.amountBdt, sym)} (${d.amountUsd})</td>
                <td className="py-3 pr-3 text-right font-mono tabular-nums">{d.coins}</td>
                <td className="py-3 pr-3"><StatusText tone={d.status === 'approved' ? 'green' : d.status === 'rejected' ? 'red' : 'orange'}>{d.status}</StatusText></td>
                <td className="py-3 pr-3">
                  <input
                    type="text"
                    value={notes[d.id] ?? d.adminNote}
                    onChange={(e) => setNotes((n) => ({ ...n, [d.id]: e.target.value }))}
                    placeholder="Optional note or reject reason"
                    className="w-44 px-2 py-1 text-xs rounded border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </td>
                <td className="py-3 text-right space-x-2 whitespace-nowrap">
                  {d.screenshotUrl && (
                    <button type="button" onClick={() => setPreviewUrl(d.screenshotUrl)} className="text-[#7C3AED] font-semibold hover:underline">Screenshot</button>
                  )}
                  {d.status === 'pending' && (
                    <>
                      <button type="button" onClick={() => review(d.id, 'approved')} className="text-emerald-700 font-semibold hover:underline">Approve</button>
                      <button type="button" onClick={() => review(d.id, 'rejected')} className="text-rose-600 font-semibold hover:underline">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ModalShell open={Boolean(previewUrl)} title="Deposit Screenshot" onClose={() => setPreviewUrl(null)}>
        {previewUrl && <img src={previewUrl} alt="Deposit receipt" referrerPolicy="no-referrer" className="w-full rounded-xl object-contain max-h-[60vh]" />}
      </ModalShell>
    </SectionCard>
  );
}

export function WithdrawalsSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [rules, setRules] = useState(data.settings.withdrawals);
  const sym = data.settings.localization.currencySymbol;

  const review = async (id: string, decision: 'approved' | 'paid' | 'rejected') => {
    try {
      await apiRequest(`/api/admin/withdrawals/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      toast('success', decision === 'rejected' ? 'Rejected and refunded to user wallet.' : `Marked ${decision}.`);
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Action failed.');
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="8. Withdrawal Rules"
        action={
          <button type="button" onClick={() => saveSettings('withdrawals', rules)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save Rules
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-3">
          <InputField label={`Min (${sym})`} type="number" value={rules.minAmountBdt} onChange={(v) => setRules({ ...rules, minAmountBdt: Number(v) })} />
          <InputField label={`Max (${sym})`} type="number" value={rules.maxAmountBdt} onChange={(v) => setRules({ ...rules, maxAmountBdt: Number(v) })} />
          <InputField label="Fee (%)" type="number" value={rules.feePercent} onChange={(v) => setRules({ ...rules, feePercent: Number(v) })} />
          <InputField label={`Auto-Approve Below (${sym})`} type="number" value={rules.autoApproveBelowBdt} onChange={(v) => setRules({ ...rules, autoApproveBelowBdt: Number(v) })} />
        </div>
        <ToggleSwitch label="Require 2FA for Payouts" checked={rules.require2FA} onChange={(v) => setRules({ ...rules, require2FA: v })} />
      </SectionCard>

      <SectionCard title="Withdrawal Queue">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-slate-800 text-zinc-500">
              <tr>
                <th className="py-2.5 pr-3">User</th>
                <th className="py-2.5 pr-3">Method / Account</th>
                <th className="py-2.5 pr-3 text-right">Amount</th>
                <th className="py-2.5 pr-3 text-right">Net Payout</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
              {data.withdrawals.map((w) => (
                <tr key={w.id}>
                  <td className="py-3 pr-3 font-semibold">{w.userName}</td>
                  <td className="py-3 pr-3">{w.method} · <span className="font-mono">{w.accountNumber}</span></td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">{formatMoney(w.amountBdt, sym)}</td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums">{formatMoney(w.netBdt, sym)}</td>
                  <td className="py-3 pr-3"><StatusText tone={w.status === 'paid' || w.status === 'approved' ? 'green' : w.status === 'rejected' ? 'red' : 'orange'}>{w.status}</StatusText></td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    {w.status === 'pending' && <button type="button" onClick={() => review(w.id, 'approved')} className="text-[#7C3AED] font-semibold hover:underline">Approve</button>}
                    {(w.status === 'pending' || w.status === 'approved') && (
                      <>
                        <button type="button" onClick={() => review(w.id, 'paid')} className="text-emerald-700 font-semibold hover:underline">Mark Paid</button>
                        <button type="button" onClick={() => review(w.id, 'rejected')} className="text-rose-600 font-semibold hover:underline">Reject + Refund</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

export function KycSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.kyc);
  const toggleDoc = (doc: 'NID' | 'Passport' | 'License') => {
    const exists = cfg.allowedDocTypes.includes(doc);
    setCfg({
      ...cfg,
      allowedDocTypes: exists ? cfg.allowedDocTypes.filter((d) => d !== doc) : [...cfg.allowedDocTypes, doc],
    });
  };

  const review = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/api/admin/kyc/${id}/review`, { method: 'POST', body: JSON.stringify({ decision }) });
      toast('success', `KYC ${decision}.`);
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'KYC update failed.');
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="9. KYC Settings"
        action={
          <button type="button" onClick={() => saveSettings('kyc', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save KYC Rules
          </button>
        }
      >
        <ToggleSwitch label="Enable KYC Module" checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
        <ToggleSwitch label="Required for Withdrawal" checked={cfg.requiredForWithdrawal} onChange={(v) => setCfg({ ...cfg, requiredForWithdrawal: v })} />
        <ToggleSwitch label="Auto-Approve Submissions" checked={cfg.autoApprove} onChange={(v) => setCfg({ ...cfg, autoApprove: v })} />
        <div className="flex flex-wrap gap-2 my-3">
          {(['NID', 'Passport', 'License'] as const).map((d) => (
            <button key={d} type="button" onClick={() => toggleDoc(d)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${cfg.allowedDocTypes.includes(d) ? 'bg-[#7C3AED] text-white border-[#7C3AED]' : 'border-zinc-200 dark:border-slate-700'}`}>
              {d}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Target Review Time (hours)" type="number" value={cfg.reviewTimeHours} onChange={(v) => setCfg({ ...cfg, reviewTimeHours: Number(v) })} />
          <InputField label="Rejection Template" value={cfg.rejectionTemplate} onChange={(v) => setCfg({ ...cfg, rejectionTemplate: v })} />
        </div>
      </SectionCard>

      <SectionCard title="Pending Verification Queue">
        <div className="space-y-3">
          {data.kycRequests.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-zinc-100 dark:border-slate-800 last:border-0 text-xs">
              <div>
                <p className="font-semibold text-sm">{k.userName}</p>
                <p className="text-zinc-500">{k.documentType} · <span className="font-mono">{k.documentNumber}</span></p>
              </div>
              <div className="flex items-center gap-3">
                <StatusText tone={k.status === 'approved' ? 'green' : k.status === 'rejected' ? 'red' : 'orange'}>{k.status}</StatusText>
                {k.status === 'pending' && (
                  <>
                    <button type="button" onClick={() => review(k.id, 'approved')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">Approve</button>
                    <button type="button" onClick={() => review(k.id, 'rejected')} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold">Reject</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function GamingSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.gaming);

  const setResultNow = async (gameId: string, forcedResult: string, resultMode: string) => {
    try {
      await apiRequest('/api/admin/gaming/set-result', {
        method: 'POST',
        body: JSON.stringify({ gameId, forcedResult, resultMode }),
      });
      toast('success', 'Game result mode updated.');
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const resetLeaderboard = async () => {
    try {
      await apiRequest('/api/admin/gaming/reset-leaderboard', { method: 'POST' });
      toast('success', 'Leaderboard reset.');
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Reset failed.');
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="10. Gaming Control"
        subtitle="Control 6 games, coin costs, manual/auto/lowest-bet/highest-bet result modes, and leaderboard."
        action={
          <div className="flex gap-2">
            <button type="button" onClick={resetLeaderboard} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs font-semibold">
              <RotateCcw className="w-3.5 h-3.5" /> Reset Board
            </button>
            <button type="button" onClick={() => saveSettings('gaming', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
              <Save className="w-3.5 h-3.5" /> Save Gaming
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <ToggleSwitch label="Enable Gaming Zone" checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
          <ToggleSwitch label="Global Manual Result Mode" checked={cfg.manualResultMode} onChange={(v) => setCfg({ ...cfg, manualResultMode: v })} />
        </div>
        <div className="max-w-xs mb-4">
          <InputField label="Daily Coin Limit Per User" type="number" value={cfg.dailyLimitPerUser} onChange={(v) => setCfg({ ...cfg, dailyLimitPerUser: Number(v) })} />
        </div>

        <div className="space-y-4">
          {cfg.games.map((g, idx) => (
            <div key={g.id} className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end pb-4 border-b border-zinc-100 dark:border-slate-800 last:border-0">
              <div className="lg:col-span-3">
                <ToggleSwitch
                  label={g.name}
                  checked={g.enabled}
                  onChange={(v) => setCfg({ ...cfg, games: cfg.games.map((x, i) => (i === idx ? { ...x, enabled: v } : x)) })}
                />
              </div>
              <div className="lg:col-span-1">
                <InputField label="Cost" type="number" value={g.coinCost} onChange={(v) => setCfg({ ...cfg, games: cfg.games.map((x, i) => (i === idx ? { ...x, coinCost: Number(v) } : x)) })} />
              </div>
              <div className="lg:col-span-2">
                <InputField label="Min/Max" value={`${g.minBet}/${g.maxBet}`} onChange={() => {}} disabled />
              </div>
              <div className="lg:col-span-2">
                <SelectField
                  label="Result Mode"
                  value={g.resultMode}
                  onChange={(v) => setCfg({ ...cfg, games: cfg.games.map((x, i) => (i === idx ? { ...x, resultMode: v as typeof g.resultMode } : x)) })}
                  options={[
                    { value: 'auto', label: 'Auto' },
                    { value: 'manual', label: 'Manual' },
                    { value: 'lowest_bet', label: 'Lowest Bet' },
                    { value: 'highest_bet', label: 'Highest Bet' },
                  ]}
                />
              </div>
              <div className="lg:col-span-2">
                <InputField label="Force Result" placeholder="win or lose" value={g.forcedResult} onChange={(v) => setCfg({ ...cfg, games: cfg.games.map((x, i) => (i === idx ? { ...x, forcedResult: v } : x)) })} />
              </div>
              <div className="lg:col-span-2">
                <button type="button" onClick={() => setResultNow(g.id, g.forcedResult || 'win', g.resultMode)} className="w-full py-2 rounded-lg text-xs font-semibold bg-[#7C3AED] text-white">
                  Set Result Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
