import { Monitor, Smartphone, Sun, Moon, Bell, Database } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { generateDummyData } from '../../lib/dummyData';
import { useState } from 'react';

export default function Header() {
  const { tr, lang, setLang, viewMode, setViewMode, theme, setTheme, activePage } = useApp();
  const { profile } = useAuth();
  const [genLoading, setGenLoading] = useState(false);
  const [genMsg, setGenMsg] = useState('');

  const pageTitles: Record<string, string> = {
    dashboard: 'nav.dashboard',
    rental: 'nav.rental',
    finance: 'nav.finance',
    inventory: 'nav.inventory',
    customers: 'nav.customers',
    debts: 'nav.debts',
    reports: 'nav.reports',
    masterdata: 'nav.masterdata',
    users: 'nav.users',
    shifts: 'nav.shifts',
    bookings: 'nav.bookings',
    notifications: 'nav.notifications',
    backup: 'nav.backup',
  };

  async function handleGenerateDummy() {
    setGenLoading(true);
    setGenMsg('');
    try {
      await generateDummyData();
      setGenMsg(tr('common.dummyGenerated'));
      setTimeout(() => setGenMsg(''), 3000);
    } catch {
      setGenMsg('Error generating data');
    }
    setGenLoading(false);
  }

  return (
    <header className="h-14 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4 flex-shrink-0 shadow-sm">
      <div className="flex items-center gap-3">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white">
          {tr(pageTitles[activePage] || 'nav.dashboard')}
        </h2>
      </div>

      <div className="flex items-center gap-2">
        {genMsg && (
          <span className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 rounded-lg">
            {genMsg}
          </span>
        )}

        {(profile?.role === 'admin' || profile?.role === 'owner') && (
          <button
            onClick={handleGenerateDummy}
            disabled={genLoading}
            title={tr('common.generateDummy')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 text-xs font-medium rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors disabled:opacity-50"
          >
            <Database size={14} />
            <span className="hidden sm:inline">{genLoading ? tr('common.loading') : tr('common.generateDummy')}</span>
          </button>
        )}

        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-xl p-0.5">
          <button
            onClick={() => setLang('id')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${lang === 'id' ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
          >
            🇮🇩
          </button>
          <button
            onClick={() => setLang('en')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${lang === 'en' ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
          >
            🇺🇸
          </button>
        </div>

        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-xl p-0.5">
          <button
            onClick={() => setViewMode('web')}
            title={tr('common.webMode')}
            className={`p-1.5 rounded-lg transition-all ${viewMode === 'web' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-400'}`}
          >
            <Monitor size={14} />
          </button>
          <button
            onClick={() => setViewMode('mobile')}
            title={tr('common.mobileMode')}
            className={`p-1.5 rounded-lg transition-all ${viewMode === 'mobile' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-400'}`}
          >
            <Smartphone size={14} />
          </button>
        </div>

        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          title={theme === 'dark' ? tr('common.lightMode') : tr('common.darkMode')}
          className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button className="relative p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {profile && (
          <div className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-gray-600">
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center">
              <span className="text-white text-xs font-bold">
                {profile.full_name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-200 leading-none">{profile.full_name}</p>
              <p className="text-xs text-gray-400 capitalize">{profile.role}</p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
