import {
  LayoutDashboard, Gamepad2, Wallet, Package, Users, CreditCard,
  BarChart3, Database, UserCog, Clock, CalendarDays, Bell, HardDrive,
  ChevronLeft, ChevronRight, LogOut
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import type { ActivePage } from '../../types';

interface NavItem {
  id: ActivePage;
  icon: React.ReactNode;
  labelKey: string;
  roles?: string[];
}

const navItems: NavItem[] = [
  { id: 'dashboard', icon: <LayoutDashboard size={20} />, labelKey: 'nav.dashboard' },
  { id: 'rental', icon: <Gamepad2 size={20} />, labelKey: 'nav.rental' },
  { id: 'finance', icon: <Wallet size={20} />, labelKey: 'nav.finance' },
  { id: 'inventory', icon: <Package size={20} />, labelKey: 'nav.inventory' },
  { id: 'customers', icon: <Users size={20} />, labelKey: 'nav.customers' },
  { id: 'debts', icon: <CreditCard size={20} />, labelKey: 'nav.debts' },
  { id: 'reports', icon: <BarChart3 size={20} />, labelKey: 'nav.reports' },
  { id: 'masterdata', icon: <Database size={20} />, labelKey: 'nav.masterdata', roles: ['admin', 'owner'] },
  { id: 'users', icon: <UserCog size={20} />, labelKey: 'nav.users', roles: ['admin', 'owner'] },
  { id: 'shifts', icon: <Clock size={20} />, labelKey: 'nav.shifts' },
  { id: 'bookings', icon: <CalendarDays size={20} />, labelKey: 'nav.bookings' },
  { id: 'notifications', icon: <Bell size={20} />, labelKey: 'nav.notifications' },
  { id: 'backup', icon: <HardDrive size={20} />, labelKey: 'nav.backup', roles: ['admin', 'owner'] },
];

export default function Sidebar() {
  const { activePage, setActivePage, sidebarOpen, setSidebarOpen, tr } = useApp();
  const { profile, signOut } = useAuth();

  const filteredNav = navItems.filter(item =>
    !item.roles || !profile || item.roles.includes(profile.role)
  );

  return (
    <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} flex-shrink-0 bg-gray-900 dark:bg-gray-950 flex flex-col transition-all duration-300 ease-in-out`}>
      <div className={`flex items-center ${sidebarOpen ? 'px-5 justify-between' : 'justify-center'} py-5 border-b border-gray-700/50`}>
        {sidebarOpen && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Gamepad2 size={16} className="text-white" />
            </div>
            <div>
              <p className="text-white text-sm font-bold leading-tight">PS Rental</p>
              <p className="text-gray-400 text-xs">Manager</p>
            </div>
          </div>
        )}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
        >
          {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {sidebarOpen && profile && (
        <div className="px-4 py-3 border-b border-gray-700/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-bold">
                {profile.full_name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">{profile.full_name}</p>
              <p className="text-blue-400 text-xs capitalize">{profile.role}</p>
            </div>
          </div>
        </div>
      )}

      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-0.5 px-2">
          {filteredNav.map(item => {
            const isActive = activePage === item.id;
            return (
              <li key={item.id}>
                <button
                  onClick={() => setActivePage(item.id)}
                  title={!sidebarOpen ? tr(item.labelKey) : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                      : 'text-gray-400 hover:text-white hover:bg-gray-700/60'
                  } ${!sidebarOpen ? 'justify-center' : ''}`}
                >
                  <span className={`flex-shrink-0 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}>
                    {item.icon}
                  </span>
                  {sidebarOpen && (
                    <span className="text-sm font-medium truncate">{tr(item.labelKey)}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-2 border-t border-gray-700/50">
        <button
          onClick={signOut}
          title={!sidebarOpen ? tr('logout') : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-red-600/20 hover:text-red-400 transition-colors ${!sidebarOpen ? 'justify-center' : ''}`}
        >
          <LogOut size={20} />
          {sidebarOpen && <span className="text-sm font-medium">{tr('logout')}</span>}
        </button>
      </div>
    </aside>
  );
}
