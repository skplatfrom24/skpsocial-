import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Eye, EyeOff, Lock, Mail, User, Phone } from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase.ts';
import { apiRequest } from '../../lib/api.ts';
import type { AdminSettings, Gender, SessionUser } from '../../types/skp.ts';

export function UserAuthPage({
  settings,
  onAuthenticated,
  onNavigate,
}: {
  settings: AdminSettings;
  onAuthenticated: (user: SessionUser) => void;
  onNavigate: (path: string) => void;
}) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender>('female');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const data = await apiRequest<{ user: SessionUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier: identifier.trim(), password }),
        });
        onAuthenticated(data.user);
      } else {
        const data = await apiRequest<{ user: SessionUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name: name.trim(), email: email.trim(), phone: phone.trim(), password, gender }),
        });
        onAuthenticated(data.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user?.email) {
        setEmail(cred.user.email);
        setName(cred.user.displayName || '');
        setMode('signup');
        setError('Google account verified. Set a password below to complete your SKP profile.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FDF2F8] dark:bg-slate-950">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 rounded-2xl shadow-sm p-7">
        <div className="text-center mb-6">
          {settings.auth.showLogo && (
            <div className="w-12 h-12 mx-auto rounded-2xl skp-gradient-btn flex items-center justify-center text-white font-display font-bold text-lg mb-3">
              {settings.branding.appName.slice(0, 3).toUpperCase()}
            </div>
          )}
          {settings.auth.showAppName && (
            <h1 className="text-2xl font-display font-bold text-zinc-900 dark:text-slate-100">
              {settings.branding.appName}
            </h1>
          )}
          <p className="text-xs text-zinc-500 dark:text-slate-400 mt-1">{settings.branding.tagline}</p>
          <p className="text-sm text-zinc-600 dark:text-slate-300 mt-3">{settings.auth.welcomeText}</p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-pink-50 dark:bg-slate-800 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-900 text-[#7C3AED] shadow-sm'
                : 'text-zinc-600 dark:text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            disabled={!settings.auth.allowSignup}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-40 ${
              mode === 'signup'
                ? 'bg-white dark:bg-slate-900 text-[#7C3AED] shadow-sm'
                : 'text-zinc-600 dark:text-slate-400'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {settings.auth.emailPassword && (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'login' ? (
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">
                  Email, Phone, or Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="you@example.com or 017..."
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">Phone</label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="017..."
                        className="w-full pl-8 pr-3 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">Profile Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender('female')}
                      className={`py-2 text-xs font-medium rounded-xl border transition-colors ${
                        gender === 'female'
                          ? 'border-[#EC4899] bg-pink-50 dark:bg-pink-950/30 text-[#DB2777]'
                          : 'border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-400'
                      }`}
                    >
                      Female (Creator)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender('male')}
                      className={`py-2 text-xs font-medium rounded-xl border transition-colors ${
                        gender === 'male'
                          ? 'border-[#7C3AED] bg-purple-50 dark:bg-purple-950/30 text-[#7C3AED]'
                          : 'border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-400'
                      }`}
                    >
                      Male (Member)
                    </button>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-slate-300 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-9 pr-10 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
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
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        )}

        {settings.auth.googleLogin && (
          <div className="mt-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-2.5 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-slate-700 text-zinc-800 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors"
            >
              Continue with Google
            </button>
          </div>
        )}

        <p className="text-[11px] text-center text-zinc-500 dark:text-slate-400 mt-5">
          {settings.auth.termsText}
        </p>

        <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-slate-800 text-center text-xs text-zinc-500">
          <button type="button" onClick={() => onNavigate('/home')} className="hover:text-[#7C3AED]">
            Explore Community Feed
          </button>
        </div>
      </div>
    </div>
  );
}
