import { useEffect, useState, useCallback } from 'react';
import { TrendingUp, Gamepad2, DollarSign, Users, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency, todayStr, monthStartStr, formatDateTime } from '../../lib/utils';
import StatsCard from '../ui/StatsCard';
import Badge from '../ui/Badge';
import type { RentalSession, PSUnit } from '../../types';

interface DashboardStats {
  todayRevenue: number;
  monthRevenue: number;
  activeRentals: number;
  totalUnits: number;
  availableUnits: number;
  todayExpense: number;
}

interface RecentSession {
  id: string;
  session_code: string;
  customer_name: string;
  total_amount: number;
  status: string;
  start_time: string;
  ps_units: { unit_code: string } | null;
}

export default function DashboardPage() {
  const { tr } = useApp();
  const [stats, setStats] = useState<DashboardStats>({
    todayRevenue: 0, monthRevenue: 0, activeRentals: 0,
    totalUnits: 0, availableUnits: 0, todayExpense: 0,
  });
  const [units, setUnits] = useState<PSUnit[]>([]);
  const [recent, setRecent] = useState<RecentSession[]>([]);
  const [topCustomers, setTopCustomers] = useState<{ name: string; total_spent: number; visit_count: number }[]>([]);
  const [weeklyData, setWeeklyData] = useState<{ day: string; income: number; expense: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    const today = todayStr();
    const monthStart = monthStartStr();

    const [unitsRes, todayIncRes, monthIncRes, todayExpRes, activeRes, recentRes, topRes, cashRes] = await Promise.all([
      supabase.from('ps_units').select('*').eq('is_active', true).order('unit_code'),
      supabase.from('cash_transactions').select('amount').eq('transaction_type', 'income').eq('transaction_date', today),
      supabase.from('cash_transactions').select('amount').eq('transaction_type', 'income').gte('transaction_date', monthStart),
      supabase.from('cash_transactions').select('amount').eq('transaction_type', 'expense').eq('transaction_date', today),
      supabase.from('rental_sessions').select('id').eq('status', 'active'),
      supabase.from('rental_sessions').select('id, session_code, customer_name, total_amount, status, start_time, ps_units(unit_code)').order('created_at', { ascending: false }).limit(8),
      supabase.from('customers').select('name, total_spent, visit_count').order('total_spent', { ascending: false }).limit(5),
      supabase.from('cash_transactions').select('amount, transaction_type, transaction_date').gte('transaction_date', new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]),
    ]);

    const totalUnits = unitsRes.data?.length || 0;
    const availableUnits = unitsRes.data?.filter(u => u.status === 'available').length || 0;
    const todayRevenue = todayIncRes.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
    const monthRevenue = monthIncRes.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
    const todayExpense = todayExpRes.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
    const activeRentals = activeRes.data?.length || 0;

    setStats({ todayRevenue, monthRevenue, activeRentals, totalUnits, availableUnits, todayExpense });
    setUnits(unitsRes.data || []);
    setRecent((recentRes.data || []) as unknown as RecentSession[]);
    setTopCustomers(topRes.data || []);

    const days: Record<string, { income: number; expense: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      days[d] = { income: 0, expense: 0 };
    }
    cashRes.data?.forEach(t => {
      if (days[t.transaction_date]) {
        if (t.transaction_type === 'income') days[t.transaction_date].income += Number(t.amount);
        else days[t.transaction_date].expense += Number(t.amount);
      }
    });
    setWeeklyData(Object.entries(days).map(([day, vals]) => ({
      day: new Date(day).toLocaleDateString('id-ID', { weekday: 'short' }),
      ...vals,
    })));

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const statusColor = (s: string) => {
    if (s === 'available') return 'bg-emerald-400';
    if (s === 'in_use') return 'bg-blue-500';
    if (s === 'maintenance') return 'bg-amber-400';
    return 'bg-gray-300';
  };

  const sessionBadge = (s: string) => {
    if (s === 'active') return <Badge variant="blue">Aktif</Badge>;
    if (s === 'completed') return <Badge variant="green">Selesai</Badge>;
    if (s === 'cancelled') return <Badge variant="red">Batal</Badge>;
    return <Badge variant="yellow">Pending</Badge>;
  };

  const maxIncome = Math.max(...weeklyData.map(d => d.income), 1);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard
          title={tr('dashboard.todayRevenue')}
          value={formatCurrency(stats.todayRevenue)}
          icon={<DollarSign size={20} />}
          color="green"
        />
        <StatsCard
          title={tr('dashboard.monthRevenue')}
          value={formatCurrency(stats.monthRevenue)}
          icon={<TrendingUp size={20} />}
          color="blue"
        />
        <StatsCard
          title={tr('dashboard.activeRentals')}
          value={String(stats.activeRentals)}
          icon={<Gamepad2 size={20} />}
          color="amber"
        />
        <StatsCard
          title={tr('dashboard.availableUnits')}
          value={`${stats.availableUnits}/${stats.totalUnits}`}
          icon={<CheckCircle size={20} />}
          color="teal"
        />
        <StatsCard
          title={tr('dashboard.grossProfit')}
          value={formatCurrency(stats.monthRevenue - stats.todayExpense * 30)}
          icon={<TrendingUp size={20} />}
          color="orange"
        />
        <StatsCard
          title="Pengeluaran Hari Ini"
          value={formatCurrency(stats.todayExpense)}
          icon={<AlertCircle size={20} />}
          color="red"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">{tr('dashboard.dailyChart')} (7 Hari)</h3>
          <div className="flex items-end justify-between gap-2 h-40">
            {weeklyData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex flex-col items-center gap-0.5 h-32 justify-end">
                  <div
                    className="w-full bg-blue-500 rounded-t-lg transition-all duration-500 opacity-80"
                    style={{ height: `${(d.income / maxIncome) * 100}%`, minHeight: d.income > 0 ? '4px' : '0' }}
                  />
                  <div
                    className="w-full bg-red-400 rounded-t-sm transition-all duration-500 opacity-60"
                    style={{ height: `${(d.expense / maxIncome) * 100}%`, minHeight: d.expense > 0 ? '2px' : '0' }}
                  />
                </div>
                <span className="text-xs text-gray-400">{d.day}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-4 mt-3">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-3 bg-blue-500 rounded-sm" />
              Pemasukan
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-3 bg-red-400 rounded-sm" />
              Pengeluaran
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">{tr('dashboard.unitStatus')}</h3>
          <div className="space-y-2">
            {units.map(unit => (
              <div key={unit.id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <div className="flex items-center gap-2.5">
                  <div className={`w-2.5 h-2.5 rounded-full ${statusColor(unit.status)} animate-pulse`} />
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{unit.unit_code}</p>
                    <p className="text-xs text-gray-400">{unit.ps_type}</p>
                  </div>
                </div>
                <Badge variant={unit.status === 'available' ? 'green' : unit.status === 'in_use' ? 'blue' : unit.status === 'maintenance' ? 'yellow' : 'gray'}>
                  {unit.status === 'available' ? 'Kosong' : unit.status === 'in_use' ? 'Dipakai' : unit.status === 'maintenance' ? 'Servis' : 'Nonaktif'}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">{tr('dashboard.recentTransactions')}</h3>
          {recent.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">{tr('dashboard.noData')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Kode</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Pelanggan</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Unit</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Total</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Status</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {recent.map(s => (
                    <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="py-2.5 font-mono text-xs text-blue-600 dark:text-blue-400">{s.session_code}</td>
                      <td className="py-2.5 text-gray-700 dark:text-gray-300">{s.customer_name}</td>
                      <td className="py-2.5 text-gray-500 dark:text-gray-400">{s.ps_units?.unit_code || '-'}</td>
                      <td className="py-2.5 font-semibold text-gray-800 dark:text-gray-200">{formatCurrency(s.total_amount)}</td>
                      <td className="py-2.5">{sessionBadge(s.status)}</td>
                      <td className="py-2.5 text-xs text-gray-400">{formatDateTime(s.start_time)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">{tr('dashboard.topCustomers')}</h3>
          {topCustomers.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">{tr('dashboard.noData')}</p>
          ) : (
            <div className="space-y-3">
              {topCustomers.map((c, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ${i === 0 ? 'bg-amber-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-orange-400' : 'bg-blue-400'}`}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{c.name}</p>
                    <p className="text-xs text-gray-400">{c.visit_count} kunjungan</p>
                  </div>
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(c.total_spent)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
