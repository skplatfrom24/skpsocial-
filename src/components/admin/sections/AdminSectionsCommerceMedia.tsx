import React, { useState } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import { apiRequest, formatDateTime, formatMoney } from '../../../lib/api.ts';
import {
  InputField,
  SectionCard,
  SelectField,
  StatusText,
  TextAreaField,
  ToggleSwitch,
} from '../../shared/UiPrimitives.tsx';
import type { SectionCommonProps } from '../adminTypes.ts';

export function ShoppingSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.shopping);
  const [newProd, setNewProd] = useState({ name: '', category: 'Fashion', price: '1200', comparePrice: '1500', stock: '10', description: '', imageUrl: '' });
  const [newCat, setNewCat] = useState('');
  const sym = data.settings.localization.currencySymbol;

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...newProd,
          price: Number(newProd.price),
          comparePrice: Number(newProd.comparePrice),
          stock: Number(newProd.stock),
          images: newProd.imageUrl ? [newProd.imageUrl] : undefined,
        }),
      });
      setNewProd({ name: '', category: 'Fashion', price: '1200', comparePrice: '1500', stock: '10', description: '', imageUrl: '' });
      toast('success', 'Product added to store.');
      await refresh();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to create product.');
    }
  };

  const deleteProduct = async (id: string) => {
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
    toast('success', 'Product deleted.');
    await refresh();
  };

  const updateOrderStatus = async (id: string, status: string) => {
    await apiRequest(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast('success', `Order marked ${status}.`);
    await refresh();
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="11. Shopping Rules & Categories"
        action={
          <button type="button" onClick={() => saveSettings('shopping', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save Shopping
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 divide-y md:divide-y-0 divide-zinc-100 dark:divide-slate-800 mb-4">
          <ToggleSwitch label="Enable Shopping Store" checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
          <ToggleSwitch label="Enable Product Reviews" checked={cfg.enableReviews} onChange={(v) => setCfg({ ...cfg, enableReviews: v })} />
          <ToggleSwitch label="Show Stock Count" checked={cfg.showStock} onChange={(v) => setCfg({ ...cfg, showStock: v })} />
          <ToggleSwitch label="Hide Out-of-Stock Items" checked={cfg.hideOutOfStock} onChange={(v) => setCfg({ ...cfg, hideOutOfStock: v })} />
          <ToggleSwitch label="Cash on Delivery (COD)" checked={cfg.codEnabled} onChange={(v) => setCfg({ ...cfg, codEnabled: v })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <InputField label={`Min Order (${sym})`} type="number" value={cfg.minOrderBdt} onChange={(v) => setCfg({ ...cfg, minOrderBdt: Number(v) })} />
          <InputField label={`Free Shipping Above (${sym})`} type="number" value={cfg.freeShippingAboveBdt} onChange={(v) => setCfg({ ...cfg, freeShippingAboveBdt: Number(v) })} />
          <InputField label="Return Policy" value={cfg.returnPolicy} onChange={(v) => setCfg({ ...cfg, returnPolicy: v })} />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-700 dark:text-slate-300">Categories ({cfg.categories.length})</p>
          <div className="flex flex-wrap gap-2">
            {cfg.categories.map((c) => (
              <div key={c.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-slate-700 text-xs">
                <span>{c.name}</span>
                <button type="button" onClick={() => setCfg({ ...cfg, categories: cfg.categories.filter((x) => x.id !== c.id) })} className="text-rose-500">×</button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 max-w-xs pt-1">
            <input type="text" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category" className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button
              type="button"
              onClick={() => {
                if (!newCat.trim()) return;
                setCfg({ ...cfg, categories: [...cfg.categories, { id: `cat-${Date.now()}`, name: newCat.trim(), slug: newCat.trim().toLowerCase(), active: true }] });
                setNewCat('');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#7C3AED] text-white"
            >
              Add
            </button>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Upload Product (Cloudinary URL)">
        <form onSubmit={createProduct} className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-5">
          <InputField label="Product Name" value={newProd.name} onChange={(v) => setNewProd({ ...newProd, name: v })} />
          <SelectField label="Category" value={newProd.category} onChange={(v) => setNewProd({ ...newProd, category: v })} options={cfg.categories.map((c) => ({ value: c.name, label: c.name }))} />
          <InputField label={`Price (${sym})`} type="number" value={newProd.price} onChange={(v) => setNewProd({ ...newProd, price: v })} />
          <InputField label={`Compare Price (${sym})`} type="number" value={newProd.comparePrice} onChange={(v) => setNewProd({ ...newProd, comparePrice: v })} />
          <InputField label="Stock" type="number" value={newProd.stock} onChange={(v) => setNewProd({ ...newProd, stock: v })} />
          <InputField label="Cloudinary Image URL" value={newProd.imageUrl} onChange={(v) => setNewProd({ ...newProd, imageUrl: v })} placeholder="https://res.cloudinary.com/..." />
          <div className="md:col-span-2">
            <InputField label="Description" value={newProd.description} onChange={(v) => setNewProd({ ...newProd, description: v })} />
          </div>
          <div className="md:col-span-4">
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
              <Plus className="w-3.5 h-3.5" /> Add Product
            </button>
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-slate-800 text-zinc-500">
              <tr>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3 text-right">Price</th>
                <th className="py-2 pr-3 text-right">Stock</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
              {data.products.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-3 font-semibold">{p.name}</td>
                  <td className="py-2.5 pr-3">{p.category}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{formatMoney(p.price, sym)}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{p.stock}</td>
                  <td className="py-2.5 text-right">
                    <button type="button" onClick={() => deleteProduct(p.id)} className="text-rose-600 font-semibold hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard title="Orders Management">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-slate-800 text-zinc-500">
              <tr>
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 pr-3">Buyer</th>
                <th className="py-2 pr-3 text-right">Total</th>
                <th className="py-2 pr-3">Payment</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-2.5 pr-3 font-semibold">{o.productName} ×{o.qty}</td>
                  <td className="py-2.5 pr-3">{o.userName}</td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{formatMoney(o.totalAmount, sym)}</td>
                  <td className="py-2.5 pr-3">{o.paymentMethod}</td>
                  <td className="py-2.5 text-right">
                    <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)} className="px-2 py-1 text-xs rounded border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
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

export function LiveSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.live);
  return (
    <div className="space-y-5">
      <SectionCard
        title="12. Live Control"
        action={
          <button type="button" onClick={() => saveSettings('live', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save Live Rules
          </button>
        }
      >
        <ToggleSwitch label="Enable Live Streaming" checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
        <ToggleSwitch label="Enable Gifts in Live Rooms" checked={cfg.giftEnabled} onChange={(v) => setCfg({ ...cfg, giftEnabled: v })} />
        <ToggleSwitch label="Require Host Approval" checked={cfg.requireHostApproval} onChange={(v) => setCfg({ ...cfg, requireHostApproval: v })} />
        <ToggleSwitch label="Manual Result Mode" checked={cfg.manualResultMode} onChange={(v) => setCfg({ ...cfg, manualResultMode: v })} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <InputField label="Max Viewers" type="number" value={cfg.maxViewers} onChange={(v) => setCfg({ ...cfg, maxViewers: Number(v) })} />
          <InputField label="Auto-End Idle (min)" type="number" value={cfg.autoEndIdleMin} onChange={(v) => setCfg({ ...cfg, autoEndIdleMin: Number(v) })} />
          <InputField label="Min Coins to Go Live" type="number" value={cfg.minCoinsToGoLive} onChange={(v) => setCfg({ ...cfg, minCoinsToGoLive: Number(v) })} />
        </div>
      </SectionCard>
      <SectionCard title="Live History">
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.liveHistory.map((h) => (
            <div key={h.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{h.title} — {h.hostName}</p>
                <p className="text-zinc-500">{formatDateTime(h.startedAt)} · {h.durationMin} min · {h.endedReason}</p>
              </div>
              <span className="font-mono tabular-nums">{h.peakViewers} peak · {h.giftsEarned} coins</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function ProfileControlSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.profile);
  return (
    <SectionCard
      title="13. Profile Control"
      action={
        <button type="button" onClick={() => saveSettings('profile', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Profile Control
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 divide-y md:divide-y-0 divide-zinc-100 dark:divide-slate-800 mb-4">
        <ToggleSwitch label="Show Cover Photo" checked={cfg.showCover} onChange={(v) => setCfg({ ...cfg, showCover: v })} />
        <ToggleSwitch label="Show Verified Badge" checked={cfg.showVerified} onChange={(v) => setCfg({ ...cfg, showVerified: v })} />
        <ToggleSwitch label="Show Level" checked={cfg.showLevel} onChange={(v) => setCfg({ ...cfg, showLevel: v })} />
        <ToggleSwitch label="Show Premium Badge" checked={cfg.showPremium} onChange={(v) => setCfg({ ...cfg, showPremium: v })} />
        <ToggleSwitch label="Show Bio" checked={cfg.showBio} onChange={(v) => setCfg({ ...cfg, showBio: v })} />
        <ToggleSwitch label="Show KYC Badge" checked={cfg.showKycBadge} onChange={(v) => setCfg({ ...cfg, showKycBadge: v })} />
        <ToggleSwitch label="Show Earnings" checked={cfg.showEarnings} onChange={(v) => setCfg({ ...cfg, showEarnings: v })} />
        <ToggleSwitch label="Allow Photo Change" checked={cfg.allowPhotoChange} onChange={(v) => setCfg({ ...cfg, allowPhotoChange: v })} />
        <ToggleSwitch label="Allow Cover Change" checked={cfg.allowCoverChange} onChange={(v) => setCfg({ ...cfg, allowCoverChange: v })} />
        <ToggleSwitch label="Block Outside Links" checked={cfg.blockOutsideLinks} onChange={(v) => setCfg({ ...cfg, blockOutsideLinks: v })} />
        <ToggleSwitch label="Profile Views Counter" checked={cfg.showViewsCounter} onChange={(v) => setCfg({ ...cfg, showViewsCounter: v })} />
        <ToggleSwitch label="Show Trust Score" checked={cfg.showTrustScore} onChange={(v) => setCfg({ ...cfg, showTrustScore: v })} />
      </div>
      <div className="max-w-xs">
        <InputField label="Bio Max Characters" type="number" value={cfg.bioMaxChars} onChange={(v) => setCfg({ ...cfg, bioMaxChars: Number(v) })} />
      </div>
    </SectionCard>
  );
}

export function CallControlSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.calls);
  return (
    <SectionCard
      title="14. Call Control"
      subtitle="Coin rates apply live to active call tickers."
      action={
        <button type="button" onClick={() => saveSettings('calls', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Call Rules
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-4">
        <ToggleSwitch label="Enable Audio Calls" checked={cfg.enableAudio} onChange={(v) => setCfg({ ...cfg, enableAudio: v })} />
        <ToggleSwitch label="Enable Video Calls" checked={cfg.enableVideo} onChange={(v) => setCfg({ ...cfg, enableVideo: v })} />
        <ToggleSwitch label="Auto-End on Low Balance" checked={cfg.autoEndLowBalance} onChange={(v) => setCfg({ ...cfg, autoEndLowBalance: v })} />
        <ToggleSwitch label="Call Recording Enabled" checked={cfg.callRecordingEnabled} onChange={(v) => setCfg({ ...cfg, callRecordingEnabled: v })} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <InputField label="Audio (coins/min)" type="number" value={cfg.audioCoinsPerMin} onChange={(v) => setCfg({ ...cfg, audioCoinsPerMin: Number(v) })} />
        <InputField label="Video (coins/min)" type="number" value={cfg.videoCoinsPerMin} onChange={(v) => setCfg({ ...cfg, videoCoinsPerMin: Number(v) })} />
        <InputField label="Max Duration (min)" type="number" value={cfg.maxDurationMin} onChange={(v) => setCfg({ ...cfg, maxDurationMin: Number(v) })} />
        <InputField label="Min Coins to Start" type="number" value={cfg.minCoinsToStart} onChange={(v) => setCfg({ ...cfg, minCoinsToStart: Number(v) })} />
        <InputField label="Female Share (%)" type="number" value={cfg.femaleSharePercent} onChange={(v) => setCfg({ ...cfg, femaleSharePercent: Number(v), platformSharePercent: 100 - Number(v) })} />
        <InputField label="Platform Share (%)" type="number" value={cfg.platformSharePercent} onChange={(v) => setCfg({ ...cfg, platformSharePercent: Number(v), femaleSharePercent: 100 - Number(v) })} />
      </div>
    </SectionCard>
  );
}

export function ChatControlSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.chat);
  return (
    <SectionCard
      title="15. Chat Control"
      action={
        <button type="button" onClick={() => saveSettings('chat', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Chat Rules
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-4">
        <ToggleSwitch label="Enable Chat" checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
        <ToggleSwitch label="Allow Text" checked={cfg.allowText} onChange={(v) => setCfg({ ...cfg, allowText: v })} />
        <ToggleSwitch label="Allow Images" checked={cfg.allowImage} onChange={(v) => setCfg({ ...cfg, allowImage: v })} />
        <ToggleSwitch label="Allow Voice Notes" checked={cfg.allowVoice} onChange={(v) => setCfg({ ...cfg, allowVoice: v })} />
        <ToggleSwitch label="Block Phone Numbers" checked={cfg.blockPhoneNumbers} onChange={(v) => setCfg({ ...cfg, blockPhoneNumbers: v })} />
        <ToggleSwitch label="Block External Links" checked={cfg.blockLinks} onChange={(v) => setCfg({ ...cfg, blockLinks: v })} />
        <ToggleSwitch label="Message Coin Deduction" checked={cfg.messageCoinDeduction} onChange={(v) => setCfg({ ...cfg, messageCoinDeduction: v })} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <InputField label="Max Length" type="number" value={cfg.maxLength} onChange={(v) => setCfg({ ...cfg, maxLength: Number(v) })} />
        <InputField label="Max Image (MB)" type="number" value={cfg.maxImageMb} onChange={(v) => setCfg({ ...cfg, maxImageMb: Number(v) })} />
        <InputField label="History Retention (days)" type="number" value={cfg.historyDays} onChange={(v) => setCfg({ ...cfg, historyDays: Number(v) })} />
        <InputField label="Coins per Message" type="number" value={cfg.coinPerMessage} onChange={(v) => setCfg({ ...cfg, coinPerMessage: Number(v) })} />
      </div>
      <TextAreaField label="Blocked Words (comma-separated)" value={cfg.blockedWords} onChange={(v) => setCfg({ ...cfg, blockedWords: v })} />
    </SectionCard>
  );
}

export function GiftsSection({ data, refresh, toast }: SectionCommonProps) {
  const [form, setForm] = useState({ name: '', icon: 'heart', coinCost: '25', femaleSharePercent: '60' });

  const addGift = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/gifts', {
      method: 'POST',
      body: JSON.stringify({ ...form, coinCost: Number(form.coinCost), femaleSharePercent: Number(form.femaleSharePercent) }),
    });
    setForm({ name: '', icon: 'heart', coinCost: '25', femaleSharePercent: '60' });
    toast('success', 'Gift added.');
    await refresh();
  };

  return (
    <div className="space-y-5">
      <SectionCard title="16. Gift Management">
        <form onSubmit={addGift} className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-5 items-end">
          <InputField label="Gift Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <InputField label="Icon Key" value={form.icon} onChange={(v) => setForm({ ...form, icon: v })} />
          <InputField label="Coin Cost" type="number" value={form.coinCost} onChange={(v) => setForm({ ...form, coinCost: v })} />
          <InputField label="Female Share (%)" type="number" value={form.femaleSharePercent} onChange={(v) => setForm({ ...form, femaleSharePercent: v })} />
          <button type="submit" className="py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">Add Gift</button>
        </form>
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.gifts.map((g) => (
            <div key={g.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm">{g.name}</p>
                <p className="text-zinc-500 tabular-nums">{g.coinCost} coins · Host share {g.femaleSharePercent}% · Sent {g.totalSent}</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/gifts/${g.id}`, { method: 'PUT', body: JSON.stringify({ active: !g.active }) });
                    await refresh();
                  }}
                  className="px-2.5 py-1 rounded border border-zinc-200 dark:border-slate-700 font-semibold"
                >
                  {g.active ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/gifts/${g.id}`, { method: 'DELETE' });
                    await refresh();
                  }}
                  aria-label="Delete gift"
                  className="text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
      <SectionCard title="Gift History">
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.giftHistory.map((h) => (
            <div key={h.id} className="py-2 flex items-center justify-between">
              <span>{h.senderName} → {h.receiverName} ({h.giftName})</span>
              <span className="font-mono tabular-nums">{h.coins} coins · Host {h.femaleEarning}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function PaymentMethodsSection({ data, refresh, toast }: SectionCommonProps) {
  const [newPm, setNewPm] = useState({ name: '', type: 'mobile', accountNumber: '', accountTitle: '', instructions: '' });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/payment-methods', { method: 'POST', body: JSON.stringify(newPm) });
    setNewPm({ name: '', type: 'mobile', accountNumber: '', accountTitle: '', instructions: '' });
    toast('success', 'Payment method added.');
    await refresh();
  };

  return (
    <div className="space-y-5">
      <SectionCard title="17. Payment Methods" subtitle="bKash, Nagad, Rocket, Binance, PayPal, Mastercard, Visa, Bank + custom methods.">
        <div className="space-y-3 mb-6">
          {data.paymentMethods.map((pm) => (
            <div key={pm.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pb-3 border-b border-zinc-100 dark:border-slate-800 last:border-0 text-xs">
              <div className="md:col-span-3">
                <p className="font-semibold text-sm">{pm.name}</p>
                <p className="text-zinc-500">{pm.type}</p>
              </div>
              <div className="md:col-span-5">
                <input
                  type="text"
                  defaultValue={pm.accountNumber}
                  onBlur={async (e) => {
                    if (e.target.value !== pm.accountNumber) {
                      await apiRequest(`/api/admin/payment-methods/${pm.id}`, { method: 'PUT', body: JSON.stringify({ accountNumber: e.target.value }) });
                      toast('success', `${pm.name} account updated.`);
                      await refresh();
                    }
                  }}
                  className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="md:col-span-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/payment-methods/${pm.id}`, { method: 'PUT', body: JSON.stringify({ enabled: !pm.enabled }) });
                    await refresh();
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${pm.enabled ? 'bg-emerald-600 text-white' : 'bg-zinc-200 dark:bg-slate-700 text-zinc-700 dark:text-slate-200'}`}
                >
                  {pm.enabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/api/admin/payment-methods/${pm.id}`, { method: 'DELETE' });
                    await refresh();
                  }}
                  aria-label="Delete method"
                  className="p-1.5 text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={add} className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-4 border-t border-zinc-100 dark:border-slate-800 items-end">
          <InputField label="Method Name" value={newPm.name} onChange={(v) => setNewPm({ ...newPm, name: v })} />
          <SelectField label="Type" value={newPm.type} onChange={(v) => setNewPm({ ...newPm, type: v })} options={[{ value: 'mobile', label: 'Mobile' }, { value: 'crypto', label: 'Crypto' }, { value: 'card', label: 'Card' }, { value: 'bank', label: 'Bank' }]} />
          <InputField label="Account Number" value={newPm.accountNumber} onChange={(v) => setNewPm({ ...newPm, accountNumber: v })} />
          <button type="submit" className="py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">Add Method</button>
        </form>
      </SectionCard>
    </div>
  );
}

export function FinanceRulesSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.finance);
  const sym = data.settings.localization.currencySymbol;
  return (
    <SectionCard
      title="18. Finance Rules"
      action={
        <button type="button" onClick={() => saveSettings('finance', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Finance
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <InputField label={`Coin Rate (${sym}/coin)`} type="number" value={cfg.coinRateBdt} onChange={(v) => setCfg({ ...cfg, coinRateBdt: Number(v) })} />
        <InputField label="Peak Rate Multiplier" type="number" value={cfg.peakRateMultiplier} onChange={(v) => setCfg({ ...cfg, peakRateMultiplier: Number(v) })} />
        <InputField label="Normal Rate Multiplier" type="number" value={cfg.normalRateMultiplier} onChange={(v) => setCfg({ ...cfg, normalRateMultiplier: Number(v) })} />
        <SelectField label="Upgrade Rule" value={cfg.upgradeRule} onChange={(v) => setCfg({ ...cfg, upgradeRule: v as typeof cfg.upgradeRule })} options={[{ value: 'immediate', label: 'Immediate' }, { value: 'end_of_cycle', label: 'End of Cycle' }, { value: 'prorated', label: 'Prorated' }]} />
        <InputField label="Grace Period (days)" type="number" value={cfg.gracePeriodDays} onChange={(v) => setCfg({ ...cfg, gracePeriodDays: Number(v) })} />
        <ToggleSwitch label="Auto-Renewal" checked={cfg.autoRenewal} onChange={(v) => setCfg({ ...cfg, autoRenewal: v })} />
      </div>

      <h4 className="text-xs font-semibold text-zinc-700 dark:text-slate-300 mt-5 mb-3">4 Membership Tiers</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {cfg.memberships.map((m, i) => (
          <div key={m.id} className="border border-zinc-200 dark:border-slate-700 rounded-xl p-3 space-y-2">
            <InputField label="Plan Name" value={m.name} onChange={(v) => setCfg({ ...cfg, memberships: cfg.memberships.map((x, idx) => (idx === i ? { ...x, name: v } : x)) })} />
            <InputField label={`Price (${sym})`} type="number" value={m.priceBdt} onChange={(v) => setCfg({ ...cfg, memberships: cfg.memberships.map((x, idx) => (idx === i ? { ...x, priceBdt: Number(v) } : x)) })} />
            <InputField label="Duration (days)" type="number" value={m.durationDays} onChange={(v) => setCfg({ ...cfg, memberships: cfg.memberships.map((x, idx) => (idx === i ? { ...x, durationDays: Number(v) } : x)) })} />
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
