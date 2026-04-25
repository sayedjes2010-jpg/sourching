import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Eye, EyeOff, ArrowRight, Zap, Plus, Trash2, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const DEV_ACCOUNTS_KEY = 'psm_dev_accounts';

const loadDevAccounts = () => {
  try { return JSON.parse(localStorage.getItem(DEV_ACCOUNTS_KEY) || '[]'); }
  catch { return []; }
};
const saveDevAccounts = (accounts) => localStorage.setItem(DEV_ACCOUNTS_KEY, JSON.stringify(accounts));

const ENV_ADMIN = import.meta.env.DEV && import.meta.env.VITE_DEV_ADMIN_EMAIL && import.meta.env.VITE_DEV_ADMIN_PASSWORD
  ? { label: 'Admin', email: import.meta.env.VITE_DEV_ADMIN_EMAIL, password: import.meta.env.VITE_DEV_ADMIN_PASSWORD, role: 'admin' }
  : null;

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Dev quick-login state
  const isDev = import.meta.env.DEV;
  const [devAccounts, setDevAccounts] = useState(loadDevAccounts);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');

  // Auto-show save prompt when credentials are entered in dev mode
  useEffect(() => {
    if (isDev && form.email && form.password) {
      const exists = devAccounts.some(a => a.email === form.email);
      if (!exists) setShowSavePrompt(true);
      else setShowSavePrompt(false);
    } else {
      setShowSavePrompt(false);
    }
  }, [form.email, form.password]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form.email || !form.password) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    setError('');
    try {
      await signIn(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (account) => {
    setForm({ email: account.email, password: account.password });
    setError('');
    setLoading(true);
    try {
      await signIn(account.email, account.password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
      setLoading(false);
    }
  };

  const saveAccount = () => {
    if (!form.email || !form.password) return;
    const label = saveLabel.trim() || form.email.split('@')[0];
    const updated = [...devAccounts.filter(a => a.email !== form.email), { label, email: form.email, password: form.password }];
    setDevAccounts(updated);
    saveDevAccounts(updated);
    setSaveLabel('');
    setShowSavePrompt(false);
  };

  const removeAccount = (email) => {
    const updated = devAccounts.filter(a => a.email !== email);
    setDevAccounts(updated);
    saveDevAccounts(updated);
  };

  const roleColors = { admin: 'from-purple-500 to-indigo-600', manager: 'from-blue-500 to-cyan-600', default: 'from-slate-500 to-slate-600' };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary-900/30 via-transparent to-transparent pointer-events-none" />

      <div className="w-full max-w-sm relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary-600 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-primary-600/30">
            <Package size={22} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">PSM</h1>
          <p className="text-slate-400 text-sm mt-1">Product Sourcing Management</p>
        </div>

        {/* ── DEV QUICK LOGIN PANEL (only in development) ── */}
        {isDev && (
          <div className="mb-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Zap size={14} className="text-amber-400" />
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide">Dev Quick Login</p>
            </div>

            {/* ── Pinned ENV admin credential ── */}
            {ENV_ADMIN && (
              <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                <button
                  onClick={() => quickLogin(ENV_ADMIN)}
                  disabled={loading}
                  className="flex-1 flex items-center gap-2.5 px-3 py-2 bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 hover:border-purple-400/50 rounded-xl transition-all text-left group"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                    <User size={12} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-semibold text-white leading-none">Admin</p>
                      <span className="text-[9px] font-medium px-1.5 py-0.5 bg-purple-500/30 text-purple-300 rounded-full uppercase tracking-wide">.env</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">{ENV_ADMIN.email}</p>
                  </div>
                  <ArrowRight size={13} className="text-slate-500 group-hover:text-purple-400 transition-colors flex-shrink-0" />
                </button>
                <button
                  onClick={() => { setForm({ email: ENV_ADMIN.email, password: ENV_ADMIN.password }); setError(''); }}
                  title="Fill only"
                  className="p-2 text-slate-500 hover:text-purple-400 hover:bg-purple-500/10 rounded-lg transition-colors text-[10px] font-medium"
                >
                  Fill
                </button>
              </div>
            )}

            {devAccounts.length > 0 ? (
              <div className="space-y-2">
                {devAccounts.map((acc) => (
                  <div key={acc.email} className="flex items-center gap-2">
                    <button
                      onClick={() => quickLogin(acc)}
                      disabled={loading}
                      className="flex-1 flex items-center gap-2.5 px-3 py-2 bg-white/10 hover:bg-white/15 border border-white/10 hover:border-amber-500/40 rounded-xl transition-all text-left group"
                    >
                      <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${roleColors[acc.role] || roleColors.default} flex items-center justify-center flex-shrink-0`}>
                        <User size={12} className="text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white leading-none">{acc.label}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">{acc.email}</p>
                      </div>
                      <ArrowRight size={13} className="text-slate-500 group-hover:text-amber-400 transition-colors flex-shrink-0" />
                    </button>
                    <button
                      onClick={() => removeAccount(acc.email)}
                      className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ) : !ENV_ADMIN ? (
              <p className="text-xs text-slate-500 text-center py-1">
                Fill in credentials below and save them for quick access.
              </p>
            ) : null}

            {/* Save current credentials */}
            {showSavePrompt && (
              <div className="flex items-center gap-2 pt-1 border-t border-white/10">
                <input
                  type="text"
                  value={saveLabel}
                  onChange={e => setSaveLabel(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && saveAccount()}
                  placeholder={`Label (e.g. "Admin")`}
                  className="flex-1 bg-white/10 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500/50"
                />
                <button onClick={saveAccount} className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded-lg text-xs text-amber-400 font-medium transition-colors whitespace-nowrap">
                  <Plus size={11} /> Save
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── LOGIN CARD ── */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 shadow-2xl">
          <h2 className="text-base font-semibold text-white mb-5">Sign in to your account</h2>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2.5 mb-4">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="you@company.com"
                className="w-full px-3 py-2.5 bg-white/10 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">Password</label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 pr-10 bg-white/10 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-colors"
                  required
                />
                <button type="button" onClick={() => setShow(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors">
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 mt-2 shadow-lg shadow-primary-600/20"
            >
              {loading ? (
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <><span>Sign In</span><ArrowRight size={15} /></>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-500 mt-4">
          {isDev ? (
            <span className="text-amber-500/60">Development mode — quick login panel enabled</span>
          ) : (
            'Contact your administrator to get an account.'
          )}
        </p>
      </div>
    </div>
  );
}
