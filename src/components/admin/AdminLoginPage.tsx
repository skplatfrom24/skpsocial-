import React, { useState } from 'react';
import { ShieldCheck, Eye, EyeOff, Lock, User } from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';
import type { AdminSettings } from '../../types/skp.ts';

export function AdminLoginPage({
  settings,
  onSuccess,
  onBackToApp,
}: {
  settings: AdminSettings;
  onSuccess: () => void;
  onBackToApp: () => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FDF2F8] dark:bg-slate-950">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl shadow-sm p-7">
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto rounded-2xl skp-gradient-btn flex items-center justify-center text-white mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-display font-bold text-zinc-900 dark:text-slate-100">
            {settings.branding.appName} Admin
          </h1>
          <p className="text-xs text-zinc-500 dark:text-slate-400 mt-1">
            Restricted control center sign-in
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-username" className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                name="password"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full pl-9 pr-10 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-semibold text-white rounded-xl skp-gradient-btn disabled:opacity-60"
          >
            {loading ? 'Verifying...' : 'Sign In to Admin'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-slate-800 text-center">
          <button
            type="button"
            onClick={onBackToApp}
            className="text-xs text-zinc-500 dark:text-slate-400 hover:text-[#7C3AED]"
          >
            Return to {settings.branding.appName}
          </button>
        </div>
      </div>
    </div>
  );
}
