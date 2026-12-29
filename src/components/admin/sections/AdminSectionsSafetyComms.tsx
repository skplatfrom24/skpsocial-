import React, { useState } from 'react';
import { Save, Send, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api.ts';
import { inspectContent } from '../../../lib/contentFilter.ts';
import {
  InputField,
  SectionCard,
  SelectField,
  StatusText,
  TextAreaField,
  ToggleSwitch,
} from '../../shared/UiPrimitives.tsx';
import type { SectionCommonProps } from '../adminTypes.ts';

export function ContentDetectionSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.contentDetection);
  const [sample, setSample] = useState('');
  const result = sample ? inspectContent(sample, { ...data.settings, contentDetection: cfg }, 'chat') : null;

  return (
    <div className="space-y-5">
      <SectionCard
        title="19. Content Detection"
        subtitle="Auto-detect links, phones, emails, banned words, adult terms, spam, and apply 3-warning auto-ban."
        action={
          <button type="button" onClick={() => saveSettings('contentDetection', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save Detection
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-4">
          <ToggleSwitch label="Enable Content Detection" checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
          <ToggleSwitch label="Detect External Links" checked={cfg.detectLinks} onChange={(v) => setCfg({ ...cfg, detectLinks: v })} />
          <ToggleSwitch label="Detect Phone Numbers" checked={cfg.detectPhone} onChange={(v) => setCfg({ ...cfg, detectPhone: v })} />
          <ToggleSwitch label="Detect Email Addresses" checked={cfg.detectEmail} onChange={(v) => setCfg({ ...cfg, detectEmail: v })} />
          <ToggleSwitch label="Detect Banned Words" checked={cfg.detectBannedWords} onChange={(v) => setCfg({ ...cfg, detectBannedWords: v })} />
          <ToggleSwitch label="Detect Adult Terms" checked={cfg.detectAdult} onChange={(v) => setCfg({ ...cfg, detectAdult: v })} />
          <ToggleSwitch label="Detect Spam Repetition" checked={cfg.detectSpam} onChange={(v) => setCfg({ ...cfg, detectSpam: v })} />
          <ToggleSwitch label="Auto-Block Violations" checked={cfg.autoBlock} onChange={(v) => setCfg({ ...cfg, autoBlock: v })} />
          <ToggleSwitch label="Replace Matched Text with ***" checked={cfg.replaceWithMask} onChange={(v) => setCfg({ ...cfg, replaceWithMask: v })} />
          <ToggleSwitch label="Auto-Ban on Max Warnings" checked={cfg.autoBanOnMaxWarnings} onChange={(v) => setCfg({ ...cfg, autoBanOnMaxWarnings: v })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <SelectField label="Sensitivity" value={cfg.sensitivity} onChange={(v) => setCfg({ ...cfg, sensitivity: v as typeof cfg.sensitivity })} options={[{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]} />
          <InputField label="Max Warnings" type="number" value={cfg.maxWarnings} onChange={(v) => setCfg({ ...cfg, maxWarnings: Number(v) })} />
          <InputField label="Warning Template" value={cfg.warningTemplate} onChange={(v) => setCfg({ ...cfg, warningTemplate: v })} />
        </div>
        <TextAreaField label="Blocked Words (comma-separated)" value={cfg.blockedWords} onChange={(v) => setCfg({ ...cfg, blockedWords: v })} />
      </SectionCard>

      <SectionCard title="Live Filter Tester">
        <InputField label="Test Message" value={sample} onChange={setSample} placeholder="Try: call me at 01712345678 or visit example.com" />
        {result && (
          <div className="mt-3 text-xs space-y-1">
            <p>Allowed: <StatusText tone={result.allowed ? 'green' : 'red'}>{result.allowed ? 'Yes' : 'Blocked'}</StatusText> · Language: {result.detectedLanguage}</p>
            <p>Sanitized: <span className="font-mono">{result.sanitizedText}</span></p>
            {result.reasons.length > 0 && <p className="text-amber-700">Triggers: {result.reasons.join(', ')}</p>}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export function LanguageMediaFilterSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.languageMediaFilter);
  const langs: Array<'English' | 'বাংলা' | 'हिन्दी' | 'العربية'> = ['English', 'বাংলা', 'हिन्दी', 'العربية'];

  const toggleBlocked = (l: typeof langs[number]) => {
    const has = cfg.blockedLanguages.includes(l);
    setCfg({
      ...cfg,
      blockedLanguages: has ? cfg.blockedLanguages.filter((x) => x !== l) : [...cfg.blockedLanguages, l],
    });
  };

  return (
    <SectionCard
      title="20. Language & Media Filter"
      action={
        <button type="button" onClick={() => saveSettings('languageMediaFilter', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Filter
        </button>
      }
    >
      <div className="mb-4">
        <p className="text-xs font-semibold mb-2">Blocked Languages (click to toggle)</p>
        <div className="flex flex-wrap gap-2">
          {langs.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => toggleBlocked(l)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                cfg.blockedLanguages.includes(l) ? 'bg-rose-600 text-white border-rose-600' : 'border-zinc-200 dark:border-slate-700'
              }`}
            >
              {l} {cfg.blockedLanguages.includes(l) ? '(Blocked)' : '(Allowed)'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-4">
        <ToggleSwitch label="Detect Foreign Language" checked={cfg.detectForeignLanguage} onChange={(v) => setCfg({ ...cfg, detectForeignLanguage: v })} />
        <ToggleSwitch label="Audio Filter" checked={cfg.audioFilter} onChange={(v) => setCfg({ ...cfg, audioFilter: v })} />
        <ToggleSwitch label="Video Filter" checked={cfg.videoFilter} onChange={(v) => setCfg({ ...cfg, videoFilter: v })} />
        <ToggleSwitch label="Live Chat Filter" checked={cfg.liveChatFilter} onChange={(v) => setCfg({ ...cfg, liveChatFilter: v })} />
        <ToggleSwitch label="Comment Filter" checked={cfg.commentFilter} onChange={(v) => setCfg({ ...cfg, commentFilter: v })} />
        <ToggleSwitch label="Bio Filter" checked={cfg.bioFilter} onChange={(v) => setCfg({ ...cfg, bioFilter: v })} />
        <ToggleSwitch label="Username Filter" checked={cfg.usernameFilter} onChange={(v) => setCfg({ ...cfg, usernameFilter: v })} />
        <ToggleSwitch label="Auto-Replace with ***" checked={cfg.autoReplaceMask} onChange={(v) => setCfg({ ...cfg, autoReplaceMask: v })} />
        <ToggleSwitch label="Auto-Ban on Max Warnings" checked={cfg.autoBan} onChange={(v) => setCfg({ ...cfg, autoBan: v })} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <InputField label="Warning Reset Days" type="number" value={cfg.warningResetDays} onChange={(v) => setCfg({ ...cfg, warningResetDays: Number(v) })} />
        <InputField label="Max Warnings" type="number" value={cfg.maxWarnings} onChange={(v) => setCfg({ ...cfg, maxWarnings: Number(v) })} />
        <InputField label="Ban Duration (days)" type="number" value={cfg.banDurationDays} onChange={(v) => setCfg({ ...cfg, banDurationDays: Number(v) })} />
      </div>
    </SectionCard>
  );
}

export function SupportReportsSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.support);
  const [replies, setReplies] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <SectionCard
        title="21. Support Settings"
        action={
          <button type="button" onClick={() => saveSettings('support', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
            <Save className="w-3.5 h-3.5" /> Save Support
          </button>
        }
      >
        <ToggleSwitch label="Enable Live Chat Support" checked={cfg.liveChatEnabled} onChange={(v) => setCfg({ ...cfg, liveChatEnabled: v })} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
          <InputField label="Working Hours" value={cfg.workingHours} onChange={(v) => setCfg({ ...cfg, workingHours: v })} />
          <InputField label="Offline Auto-Reply" value={cfg.offlineAutoReply} onChange={(v) => setCfg({ ...cfg, offlineAutoReply: v })} />
        </div>
      </SectionCard>

      <SectionCard title="Support Tickets">
        <div className="space-y-4">
          {data.tickets.map((t) => (
            <div key={t.id} className="pb-4 border-b border-zinc-100 dark:border-slate-800 last:border-0 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm">{t.subject} — {t.userName}</p>
                <StatusText tone={t.status === 'resolved' ? 'green' : t.status === 'replied' ? 'purple' : 'orange'}>{t.status} · {t.priority}</StatusText>
              </div>
              <p className="text-zinc-600 dark:text-slate-300">{t.message}</p>
              <div className="flex gap-2">
                <input type="text" value={replies[t.id] ?? t.reply} onChange={(e) => setReplies((r) => ({ ...r, [t.id]: e.target.value }))} placeholder="Write reply..." className="flex-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <button type="button" onClick={async () => { await apiRequest(`/api/admin/tickets/${t.id}/reply`, { method: 'POST', body: JSON.stringify({ reply: replies[t.id] || t.reply, status: 'replied' }) }); toast('success', 'Reply saved.'); await refresh(); }} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white font-semibold">Reply</button>
                <button type="button" onClick={async () => { await apiRequest(`/api/admin/tickets/${t.id}/reply`, { method: 'POST', body: JSON.stringify({ status: 'resolved' }) }); toast('success', 'Marked resolved.'); await refresh(); }} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-slate-700 font-semibold">Resolve</button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="User Reports">
        <div className="space-y-3 text-xs">
          {data.reports.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-zinc-100 dark:border-slate-800 last:border-0">
              <div>
                <p className="font-semibold text-sm">{r.reportedUserName} ({r.category})</p>
                <p className="text-zinc-500">By {r.reporterName}: {r.reason}</p>
              </div>
              <div className="flex gap-2 items-center">
                <StatusText tone={r.status === 'pending' ? 'orange' : 'green'}>{r.status}</StatusText>
                {r.status === 'pending' && (
                  <>
                    <button type="button" onClick={async () => { await apiRequest(`/api/admin/reports/${r.id}/action`, { method: 'POST', body: JSON.stringify({ action: 'dismiss' }) }); await refresh(); }} className="px-2.5 py-1 rounded border border-zinc-200 dark:border-slate-700">Dismiss</button>
                    <button type="button" onClick={async () => { await apiRequest(`/api/admin/reports/${r.id}/action`, { method: 'POST', body: JSON.stringify({ action: 'ban' }) }); toast('success', 'Reported user banned.'); await refresh(); }} className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold">Ban User</button>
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

export function FaqTemplatesSection({ data, refresh, toast }: SectionCommonProps) {
  const [newFaq, setNewFaq] = useState({ category: 'General', question: '', answer: '' });
  const [selectedTplId, setSelectedTplId] = useState(data.templates[0]?.id || '');
  const selectedTpl = data.templates.find((t) => t.id === selectedTplId);
  const [draftBody, setDraftBody] = useState(selectedTpl?.body || '');
  const [draftSubject, setDraftSubject] = useState(selectedTpl?.subject || '');

  const selectTpl = (id: string) => {
    setSelectedTplId(id);
    const t = data.templates.find((x) => x.id === id);
    if (t) {
      setDraftBody(t.body);
      setDraftSubject(t.subject);
    }
  };

  const previewText = draftBody
    .replaceAll('{{name}}', 'Nusrat Jahan')
    .replaceAll('{{amount}}', '1,200৳')
    .replaceAll('{{coins}}', '300')
    .replaceAll('{{date}}', new Date().toLocaleDateString());

  return (
    <div className="space-y-5">
      <SectionCard title="22. FAQ Manager">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4 items-end">
          <InputField label="Category" value={newFaq.category} onChange={(v) => setNewFaq({ ...newFaq, category: v })} />
          <InputField label="Question" value={newFaq.question} onChange={(v) => setNewFaq({ ...newFaq, question: v })} />
          <InputField label="Answer" value={newFaq.answer} onChange={(v) => setNewFaq({ ...newFaq, answer: v })} />
          <button
            type="button"
            onClick={async () => {
              if (!newFaq.question.trim()) return;
              await apiRequest('/api/admin/faqs', { method: 'POST', body: JSON.stringify(newFaq) });
              setNewFaq({ category: 'General', question: '', answer: '' });
              toast('success', 'FAQ added.');
              await refresh();
            }}
            className="py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn"
          >
            Add FAQ
          </button>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.faqs.map((f) => (
            <div key={f.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm">{f.question}</p>
                <p className="text-zinc-500">{f.category} · {f.answer}</p>
              </div>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/faqs/${f.id}`, { method: 'DELETE' }); await refresh(); }} className="text-rose-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Email (6) · SMS (3) · Push (3) Templates">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1 max-h-80 overflow-y-auto">
            {data.templates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTpl(t.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                  selectedTplId === t.id ? 'bg-purple-50 dark:bg-purple-950/40 text-[#7C3AED] font-semibold' : 'hover:bg-zinc-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="uppercase text-[10px] mr-1.5 opacity-60">{t.channel}</span>
                {t.name}
              </button>
            ))}
          </div>
          <div className="lg:col-span-8 space-y-3">
            <InputField label="Subject (Email / Push)" value={draftSubject} onChange={setDraftSubject} />
            <TextAreaField label="Template Body" value={draftBody} onChange={setDraftBody} rows={4} />
            <div className="flex flex-wrap gap-2">
              {['{{name}}', '{{amount}}', '{{coins}}', '{{date}}'].map((chip) => (
                <button key={chip} type="button" onClick={() => setDraftBody((b) => `${b} ${chip}`)} className="px-2.5 py-1 rounded border border-zinc-200 dark:border-slate-700 text-xs font-mono hover:bg-zinc-50 dark:hover:bg-slate-800">
                  {chip}
                </button>
              ))}
            </div>
            <div className="p-3 rounded-lg bg-zinc-50 dark:bg-slate-800 text-xs">
              <p className="text-zinc-500 mb-1">Live Preview</p>
              <p className="text-zinc-900 dark:text-slate-100">{previewText}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/templates/${selectedTplId}`, { method: 'PUT', body: JSON.stringify({ subject: draftSubject, body: draftBody }) });
                  toast('success', 'Template saved.');
                  await refresh();
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn"
              >
                Save Template
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await apiRequest<{ message: string; ok: boolean }>(`/api/admin/templates/${selectedTplId}/test`, { method: 'POST' });
                  toast(res.ok ? 'success' : 'info', res.message);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-slate-700"
              >
                Send Test
              </button>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

export function NotificationsBannerSection({ data, saveSettings, refresh, toast }: SectionCommonProps) {
  const [legal, setLegal] = useState(data.settings.notifications);
  const [note, setNote] = useState({ audience: 'all', title: '', body: '', link: '/home', imageUrl: '', scheduleAt: '', sound: true, badge: true });
  const [popup, setPopup] = useState({ title: '', body: '', ctaText: 'Open', ctaUrl: '/home', frequency: 'once' });

  const sendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/notifications/send', { method: 'POST', body: JSON.stringify(note) });
    setNote({ audience: 'all', title: '', body: '', link: '/home', imageUrl: '', scheduleAt: '', sound: true, badge: true });
    toast('success', 'Notification queued/sent.');
    await refresh();
  };

  return (
    <div className="space-y-5">
      <SectionCard title="23. Send Notification">
        <form onSubmit={sendNote} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <SelectField label="Audience" value={note.audience} onChange={(v) => setNote({ ...note, audience: v })} options={[{ value: 'all', label: 'All Users' }, { value: 'male', label: 'Male Only' }, { value: 'female', label: 'Female Only' }, { value: 'golden', label: 'Golden Members' }, { value: 'selected', label: 'Selected' }]} />
          <InputField label="Title" value={note.title} onChange={(v) => setNote({ ...note, title: v })} />
          <InputField label="Schedule (optional)" type="datetime-local" value={note.scheduleAt} onChange={(v) => setNote({ ...note, scheduleAt: v })} />
          <div className="md:col-span-2"><InputField label="Body" value={note.body} onChange={(v) => setNote({ ...note, body: v })} /></div>
          <InputField label="Link URL" value={note.link} onChange={(v) => setNote({ ...note, link: v })} />
          <div className="md:col-span-3 flex flex-wrap items-center gap-6">
            <ToggleSwitch label="Sound" checked={note.sound} onChange={(v) => setNote({ ...note, sound: v })} />
            <ToggleSwitch label="Badge" checked={note.badge} onChange={(v) => setNote({ ...note, badge: v })} />
            <button type="submit" className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
              <Send className="w-3.5 h-3.5" /> Send Notification
            </button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title="Popup Management">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4 items-end">
          <InputField label="Popup Title" value={popup.title} onChange={(v) => setPopup({ ...popup, title: v })} />
          <InputField label="Message" value={popup.body} onChange={(v) => setPopup({ ...popup, body: v })} />
          <SelectField label="Frequency" value={popup.frequency} onChange={(v) => setPopup({ ...popup, frequency: v })} options={[{ value: 'once', label: 'Once' }, { value: 'daily', label: 'Daily' }, { value: 'always', label: 'Always' }]} />
          <button type="button" onClick={async () => { await apiRequest('/api/admin/popups', { method: 'POST', body: JSON.stringify(popup) }); toast('success', 'Popup created.'); await refresh(); }} className="inline-flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold bg-[#7C3AED] text-white">
            <Plus className="w-3.5 h-3.5" /> Create Popup
          </button>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-slate-800 text-xs">
          {data.popups.map((p) => (
            <div key={p.id} className="py-2 flex items-center justify-between gap-3">
              <div><p className="font-semibold">{p.title}</p><p className="text-zinc-500">{p.body} · {p.frequency}</p></div>
              <button type="button" onClick={async () => { await apiRequest(`/api/admin/popups/${p.id}`, { method: 'PUT', body: JSON.stringify({ active: !p.active }) }); await refresh(); }} className="px-2.5 py-1 rounded border border-zinc-200 dark:border-slate-700 font-semibold">{p.active ? 'ON' : 'OFF'}</button>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Legal URLs"
        action={<button type="button" onClick={() => saveSettings('notifications', legal)} className="px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">Save URLs</button>}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Privacy Policy URL" value={legal.legalPrivacyUrl} onChange={(v) => setLegal({ ...legal, legalPrivacyUrl: v })} />
          <InputField label="Terms URL" value={legal.legalTermsUrl} onChange={(v) => setLegal({ ...legal, legalTermsUrl: v })} />
          <InputField label="Refund Policy URL" value={legal.legalRefundUrl} onChange={(v) => setLegal({ ...legal, legalRefundUrl: v })} />
          <InputField label="Support URL" value={legal.legalSupportUrl} onChange={(v) => setLegal({ ...legal, legalSupportUrl: v })} />
        </div>
      </SectionCard>
    </div>
  );
}

export function FeatureTogglesSection({ data, saveSettings }: SectionCommonProps) {
  const [cfg, setCfg] = useState(data.settings.features);
  return (
    <SectionCard
      title="24. Feature Toggles"
      subtitle="Story defaults to OFF. Every toggle updates the User Panel navigation immediately."
      action={
        <button type="button" onClick={() => saveSettings('features', cfg)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white skp-gradient-btn">
          <Save className="w-3.5 h-3.5" /> Save Toggles
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-4">
        <ToggleSwitch label="Reels" checked={cfg.reels} onChange={(v) => setCfg({ ...cfg, reels: v })} />
        <ToggleSwitch label="Reels Upload (Female)" checked={cfg.reelsUploadFemale} onChange={(v) => setCfg({ ...cfg, reelsUploadFemale: v })} />
        <ToggleSwitch label="Reels Upload (Male Golden)" checked={cfg.reelsUploadMaleGolden} onChange={(v) => setCfg({ ...cfg, reelsUploadMaleGolden: v })} />
        <ToggleSwitch label="Allow Music" checked={cfg.allowMusic} onChange={(v) => setCfg({ ...cfg, allowMusic: v })} />
        <ToggleSwitch label="Live Streaming" checked={cfg.live} onChange={(v) => setCfg({ ...cfg, live: v })} />
        <ToggleSwitch label="Gaming" checked={cfg.gaming} onChange={(v) => setCfg({ ...cfg, gaming: v })} />
        <ToggleSwitch label="Shopping" checked={cfg.shopping} onChange={(v) => setCfg({ ...cfg, shopping: v })} />
        <ToggleSwitch label="Audio & Video Calls" checked={cfg.call} onChange={(v) => setCfg({ ...cfg, call: v })} />
        <ToggleSwitch label="Gifts" checked={cfg.gift} onChange={(v) => setCfg({ ...cfg, gift: v })} />
        <ToggleSwitch label="Referral" checked={cfg.referral} onChange={(v) => setCfg({ ...cfg, referral: v })} />
        <ToggleSwitch label="Daily Check-In" checked={cfg.dailyCheckIn} onChange={(v) => setCfg({ ...cfg, dailyCheckIn: v })} />
        <ToggleSwitch label="Free Spin" checked={cfg.freeSpin} onChange={(v) => setCfg({ ...cfg, freeSpin: v })} />
        <ToggleSwitch label="Boost" checked={cfg.boost} onChange={(v) => setCfg({ ...cfg, boost: v })} />
        <ToggleSwitch label="Story (OFF default)" checked={cfg.story} onChange={(v) => setCfg({ ...cfg, story: v })} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-md">
        <InputField label="Max Reel Duration (sec)" type="number" value={cfg.maxReelDurationSec} onChange={(v) => setCfg({ ...cfg, maxReelDurationSec: Number(v) })} />
        <InputField label="Max Reel Size (MB)" type="number" value={cfg.maxReelSizeMb} onChange={(v) => setCfg({ ...cfg, maxReelSizeMb: Number(v) })} />
      </div>
    </SectionCard>
  );
}
