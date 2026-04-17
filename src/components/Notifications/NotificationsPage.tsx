import { useEffect, useState } from 'react';
import { Bell, AlertTriangle, Package, CreditCard, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency, formatDate, elapsedMinutes } from '../../lib/utils';
import Badge from '../ui/Badge';

interface Notification {
  id: string;
  type: 'low_stock' | 'overdue_debt' | 'long_rental' | 'booking_reminder';
  title: string;
  message: string;
  severity: 'warning' | 'error' | 'info';
  createdAt: string;
}

export default function NotificationsPage() {
  const { tr } = useApp();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function buildNotifications() {
      const notifs: Notification[] = [];

      const [lowStock, overdueDebts, longRentals, upcomingBookings] = await Promise.all([
        supabase.from('menu_items').select('name, stock, min_stock').lt('stock', 5).eq('is_active', true),
        supabase.from('debts').select('party_name, remaining_amount, due_date').neq('status', 'paid').lt('due_date', new Date().toISOString().split('T')[0]),
        supabase.from('rental_sessions').select('session_code, customer_name, start_time, ps_units(unit_code)').eq('status', 'active'),
        supabase.from('bookings').select('customer_name, booking_date, start_time, ps_units(unit_code)').eq('status', 'confirmed').eq('booking_date', new Date(Date.now() + 86400000).toISOString().split('T')[0]),
      ]);

      lowStock.data?.forEach((item: { name: string; stock: number; min_stock: number }) => {
        notifs.push({
          id: `low-${item.name}`,
          type: 'low_stock',
          title: tr('inventory.lowStockAlert'),
          message: `${item.name}: Stok tersisa ${item.stock} (min: ${item.min_stock})`,
          severity: item.stock === 0 ? 'error' : 'warning',
          createdAt: new Date().toISOString(),
        });
      });

      overdueDebts.data?.forEach((debt: { party_name: string; remaining_amount: number; due_date: string }) => {
        notifs.push({
          id: `debt-${debt.party_name}`,
          type: 'overdue_debt',
          title: 'Hutang Jatuh Tempo!',
          message: `${debt.party_name} - Sisa: ${formatCurrency(debt.remaining_amount)} (Jatuh tempo: ${formatDate(debt.due_date)})`,
          severity: 'error',
          createdAt: new Date().toISOString(),
        });
      });

      longRentals.data?.forEach((session: { session_code: string; customer_name: string; start_time: string; ps_units: { unit_code: string } | null }) => {
        const elapsed = elapsedMinutes(session.start_time);
        if (elapsed > 180) {
          notifs.push({
            id: `rental-${session.session_code}`,
            type: 'long_rental',
            title: 'Rental Lama Berjalan',
            message: `${session.ps_units?.unit_code} - ${session.customer_name}: ${Math.floor(elapsed / 60)}j ${elapsed % 60}m berlangsung`,
            severity: elapsed > 300 ? 'error' : 'warning',
            createdAt: session.start_time,
          });
        }
      });

      upcomingBookings.data?.forEach((b: { customer_name: string; booking_date: string; start_time: string; ps_units: { unit_code: string } | null }) => {
        notifs.push({
          id: `booking-${b.customer_name}-${b.booking_date}`,
          type: 'booking_reminder',
          title: 'Booking Besok',
          message: `${b.customer_name} - ${b.ps_units?.unit_code} pukul ${b.start_time}`,
          severity: 'info',
          createdAt: new Date().toISOString(),
        });
      });

      setNotifications(notifs);
      setLoading(false);
    }

    buildNotifications();
  }, [tr]);

  const icons = {
    low_stock: <Package size={18} />,
    overdue_debt: <CreditCard size={18} />,
    long_rental: <Clock size={18} />,
    booking_reminder: <Bell size={18} />,
  };

  const severityColors = {
    error: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700 text-red-700 dark:text-red-400',
    warning: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700 text-amber-700 dark:text-amber-400',
    info: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-400',
  };

  const iconColors = {
    error: 'text-red-500',
    warning: 'text-amber-500',
    info: 'text-blue-500',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Bell size={20} className="text-gray-500" />
        <div>
          <h3 className="font-semibold text-gray-800 dark:text-white">Pusat Notifikasi</h3>
          <p className="text-sm text-gray-400">{notifications.length} notifikasi aktif</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12"><div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" /></div>
      ) : notifications.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-700">
          <Bell size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-400">Tidak ada notifikasi saat ini</p>
          <p className="text-xs text-gray-300 mt-1">Semua sistem berjalan normal</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map(n => (
            <div key={n.id} className={`flex items-start gap-4 p-4 rounded-2xl border ${severityColors[n.severity]}`}>
              <div className={`p-2 rounded-xl bg-white/50 dark:bg-black/20 ${iconColors[n.severity]}`}>
                {icons[n.type]}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="font-semibold text-sm">{n.title}</p>
                  <Badge variant={n.severity === 'error' ? 'red' : n.severity === 'warning' ? 'yellow' : 'blue'}>
                    {n.severity === 'error' ? 'Kritis' : n.severity === 'warning' ? 'Peringatan' : 'Info'}
                  </Badge>
                </div>
                <p className="text-sm opacity-80">{n.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
