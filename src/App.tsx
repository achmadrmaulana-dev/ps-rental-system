import { useAuth } from './contexts/AuthContext';
import { useApp } from './contexts/AppContext';
import LoginPage from './components/Auth/LoginPage';
import Layout from './components/Layout/Layout';
import DashboardPage from './components/Dashboard/DashboardPage';
import RentalPage from './components/Rental/RentalPage';
import FinancePage from './components/Finance/FinancePage';
import InventoryPage from './components/Inventory/InventoryPage';
import CustomerPage from './components/Customers/CustomerPage';
import DebtPage from './components/Debts/DebtPage';
import ReportsPage from './components/Reports/ReportsPage';
import MasterDataPage from './components/MasterData/MasterDataPage';
import UserManagementPage from './components/Users/UserManagementPage';
import ShiftPage from './components/Shifts/ShiftPage';
import BookingsPage from './components/Bookings/BookingsPage';
import NotificationsPage from './components/Notifications/NotificationsPage';
import BackupPage from './components/Backup/BackupPage';
import type { ActivePage } from './types';

function PageContent({ page }: { page: ActivePage }) {
  switch (page) {
    case 'dashboard': return <DashboardPage />;
    case 'rental': return <RentalPage />;
    case 'finance': return <FinancePage />;
    case 'inventory': return <InventoryPage />;
    case 'customers': return <CustomerPage />;
    case 'debts': return <DebtPage />;
    case 'reports': return <ReportsPage />;
    case 'masterdata': return <MasterDataPage />;
    case 'users': return <UserManagementPage />;
    case 'shifts': return <ShiftPage />;
    case 'bookings': return <BookingsPage />;
    case 'notifications': return <NotificationsPage />;
    case 'backup': return <BackupPage />;
    default: return <DashboardPage />;
  }
}

export default function App() {
  const { user, loading } = useAuth();
  const { activePage } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-400 text-sm">Memuat sistem...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  return (
    <Layout>
      <PageContent page={activePage} />
    </Layout>
  );
}
