import { useState, FormEvent } from 'react';
import { Monitor, Gamepad2, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApp } from '../../contexts/AppContext';
import Button from '../ui/Button';
import Input from '../ui/Input';

export default function LoginPage() {
  const { signIn } = useAuth();
  const { tr, lang, setLang } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await signIn(email, password);
    if (error) setError(error);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg shadow-blue-600/30">
              <Gamepad2 size={32} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">{tr('appName')}</h1>
            <p className="text-blue-200 text-sm mt-1">{tr('tagline')}</p>
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setLang('id')}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${lang === 'id' ? 'bg-blue-600 text-white' : 'bg-white/10 text-white/60 hover:bg-white/20'}`}
            >
              🇮🇩 Indonesia
            </button>
            <button
              onClick={() => setLang('en')}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${lang === 'en' ? 'bg-blue-600 text-white' : 'bg-white/10 text-white/60 hover:bg-white/20'}`}
            >
              🇺🇸 English
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-blue-200">{tr('email')}</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="admin@psrental.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-blue-200">{tr('password')}</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-3 text-red-300 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-600/30 mt-2"
            >
              {loading ? tr('loggingIn') : tr('loginBtn')}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10">
            <p className="text-center text-xs text-white/40 mb-3">Demo accounts</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { role: 'Admin', email: 'admin@psrental.com' },
                { role: 'Owner', email: 'owner@psrental.com' },
                { role: 'Kasir', email: 'kasir@psrental.com' },
                { role: 'Staff', email: 'staff@psrental.com' },
              ].map(acc => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => { setEmail(acc.email); setPassword('password123'); }}
                  className="text-left px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition"
                >
                  <p className="text-xs text-white/80 font-medium">{acc.role}</p>
                  <p className="text-xs text-white/40 truncate">{acc.email}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 mt-4 text-white/30 text-xs">
          <Monitor size={12} />
          <span>PS Rental Manager v2.0</span>
        </div>
      </div>
    </div>
  );
}
