import { ReactNode } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { useApp } from '../../contexts/AppContext';

export default function Layout({ children }: { children: ReactNode }) {
  const { viewMode } = useApp();

  if (viewMode === 'mobile') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col max-w-md mx-auto">
        <Header />
        <main className="flex-1 overflow-y-auto pb-20">
          {children}
        </main>
        <MobileNav />
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-900 flex overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function MobileNav() {
  const { activePage, setActivePage, tr } = useApp();
  const mobileNavItems = [
    { id: 'dashboard' as const, label: tr('nav.dashboard'), icon: '📊' },
    { id: 'rental' as const, label: tr('nav.rental'), icon: '🎮' },
    { id: 'finance' as const, label: tr('nav.finance'), icon: '💰' },
    { id: 'reports' as const, label: tr('nav.reports'), icon: '📈' },
    { id: 'masterdata' as const, label: tr('nav.masterdata'), icon: '⚙️' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex">
      {mobileNavItems.map(item => (
        <button
          key={item.id}
          onClick={() => setActivePage(item.id)}
          className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors ${
            activePage === item.id ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'
          }`}
        >
          <span className="text-base">{item.icon}</span>
          <span className="truncate w-full text-center px-1">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
