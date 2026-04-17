import { useEffect, useState } from 'react';
import { BarChart3, Download, TrendingUp, TrendingDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency, todayStr } from '../../lib/utils';
import Button from '../ui/Button';

interface DailyReport {
  date: string;
  income: number;
  expense: number;
  profit: number;
  transactions: number;
}

export default function ReportsPage() {
  const { tr } = useApp();
  const [tab, setTab] = useState<'daily' | 'monthly' | 'profitloss' | 'unit'>('daily');
  const [dailyData, setDailyData] = useState<DailyReport[]>([]);
  const [monthlyData, setMonthlyData] = useState<{ month: string; income: number; expense: number; profit: number }[]>([]);
  const [unitData, setUnitData] = useState<{ unit_code: string; ps_type: string; total_sessions: number; total_revenue: number; avg_duration: number }[]>([]);
  const [period, setPeriod] = useState(30);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchReports(); }, [tab, period]);

  async function fetchReports() {
    setLoading(true);
    const startDate = new Date(Date.now() - period * 86400000).toISOString().split('T')[0];

    if (tab === 'daily' || tab === 'profitloss') {
      const [incRes, expRes] = await Promise.all([
        supabase.from('cash_transactions').select('amount, transaction_date').eq('transaction_type', 'income').gte('transaction_date', startDate).order('transaction_date'),
        supabase.from('cash_transactions').select('amount, transaction_date').eq('transaction_type', 'expense').gte('transaction_date', startDate).order('transaction_date'),
      ]);

      const days: Record<string, { income: number; expense: number; transactions: number }> = {};
      for (let i = period - 1; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
        days[d] = { income: 0, expense: 0, transactions: 0 };
      }
      incRes.data?.forEach(t => { if (days[t.transaction_date]) days[t.transaction_date].income += Number(t.amount); });
      expRes.data?.forEach(t => { if (days[t.transaction_date]) days[t.transaction_date].expense += Number(t.amount); });

      setDailyData(Object.entries(days).map(([date, v]) => ({ date, ...v, profit: v.income - v.expense })));
    }

    if (tab === 'monthly') {
      const months: Record<string, { income: number; expense: number }> = {};
      for (let i = 11; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        months[key] = { income: 0, expense: 0 };
      }

      const [incRes, expRes] = await Promise.all([
        supabase.from('cash_transactions').select('amount, transaction_date').eq('transaction_type', 'income').gte('transaction_date', new Date(Date.now() - 365 * 86400000).toISOString().split('T')[0]),
        supabase.from('cash_transactions').select('amount, transaction_date').eq('transaction_type', 'expense').gte('transaction_date', new Date(Date.now() - 365 * 86400000).toISOString().split('T')[0]),
      ]);

      incRes.data?.forEach(t => {
        const k = t.transaction_date.slice(0, 7);
        if (months[k]) months[k].income += Number(t.amount);
      });
      expRes.data?.forEach(t => {
        const k = t.transaction_date.slice(0, 7);
        if (months[k]) months[k].expense += Number(t.amount);
      });

      setMonthlyData(Object.entries(months).map(([month, v]) => ({ month, ...v, profit: v.income - v.expense })));
    }

    if (tab === 'unit') {
      const { data: sessions } = await supabase.from('rental_sessions').select('ps_unit_id, total_amount, duration_minutes, ps_units(unit_code, ps_type)').eq('status', 'completed').gte('start_time', new Date(Date.now() - period * 86400000).toISOString());

      const units: Record<string, { unit_code: string; ps_type: string; total_sessions: number; total_revenue: number; total_duration: number }> = {};
      sessions?.forEach((s: { ps_unit_id: string; total_amount: number; duration_minutes: number; ps_units: { unit_code: string; ps_type: string } | null }) => {
        if (!s.ps_unit_id) return;
        if (!units[s.ps_unit_id]) units[s.ps_unit_id] = { unit_code: s.ps_units?.unit_code || '-', ps_type: s.ps_units?.ps_type || '-', total_sessions: 0, total_revenue: 0, total_duration: 0 };
        units[s.ps_unit_id].total_sessions++;
        units[s.ps_unit_id].total_revenue += Number(s.total_amount);
        units[s.ps_unit_id].total_duration += Number(s.duration_minutes);
      });

      setUnitData(Object.values(units).map(u => ({ ...u, avg_duration: u.total_sessions > 0 ? Math.round(u.total_duration / u.total_sessions) : 0 })).sort((a, b) => b.total_revenue - a.total_revenue));
    }

    setLoading(false);
  }

  const totalIncome = dailyData.reduce((s, d) => s + d.income, 0);
  const totalExpense = dailyData.reduce((s, d) => s + d.expense, 0);
  const netProfit = totalIncome - totalExpense;

  function exportCSV() {
    let csv = 'Tanggal,Pemasukan,Pengeluaran,Laba\n';
    dailyData.forEach(d => { csv += `${d.date},${d.income},${d.expense},${d.profit}\n`; });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `laporan-${todayStr()}.csv`; a.click();
  }

  const tabs = [
    { id: 'daily', label: tr('reports.daily') },
    { id: 'monthly', label: tr('reports.monthly') },
    { id: 'profitloss', label: tr('reports.profitLoss') },
    { id: 'unit', label: tr('reports.perUnit') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1 gap-1 flex-wrap">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id as typeof tab)} className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${tab === t.id ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <select value={period} onChange={e => setPeriod(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value={7}>7 hari</option>
            <option value={30}>30 hari</option>
            <option value={90}>90 hari</option>
          </select>
          <Button variant="secondary" icon={<Download size={16} />} onClick={exportCSV}>Export CSV</Button>
        </div>
      </div>

      {(tab === 'daily' || tab === 'profitloss') && (
        <>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm">
              <p className="text-sm text-gray-500 mb-1">{tr('reports.totalIncome')}</p>
              <p className="text-xl font-bold text-emerald-600">{formatCurrency(totalIncome)}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm">
              <p className="text-sm text-gray-500 mb-1">{tr('reports.totalExpense')}</p>
              <p className="text-xl font-bold text-red-500">{formatCurrency(totalExpense)}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm">
              <p className="text-sm text-gray-500 mb-1">{tr('reports.netProfit')}</p>
              <p className={`text-xl font-bold ${netProfit >= 0 ? 'text-blue-600' : 'text-red-500'}`}>{formatCurrency(netProfit)}</p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12"><div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" /></div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    {['Tanggal', 'Pemasukan', 'Pengeluaran', 'Laba/Rugi'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {[...dailyData].reverse().map(d => (
                    <tr key={d.date} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{d.date}</td>
                      <td className="px-4 py-3 font-medium text-emerald-600">{d.income > 0 ? formatCurrency(d.income) : '-'}</td>
                      <td className="px-4 py-3 font-medium text-red-500">{d.expense > 0 ? formatCurrency(d.expense) : '-'}</td>
                      <td className={`px-4 py-3 font-semibold flex items-center gap-1 ${d.profit >= 0 ? 'text-blue-600' : 'text-red-500'}`}>
                        {d.profit >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        {formatCurrency(d.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'monthly' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                {['Bulan', 'Pemasukan', 'Pengeluaran', 'Laba/Rugi'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {[...monthlyData].reverse().map(d => (
                <tr key={d.month} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{new Date(d.month + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</td>
                  <td className="px-4 py-3 font-medium text-emerald-600">{d.income > 0 ? formatCurrency(d.income) : '-'}</td>
                  <td className="px-4 py-3 font-medium text-red-500">{d.expense > 0 ? formatCurrency(d.expense) : '-'}</td>
                  <td className={`px-4 py-3 font-semibold ${d.profit >= 0 ? 'text-blue-600' : 'text-red-500'}`}>{formatCurrency(d.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'unit' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                {['Unit', 'Tipe', 'Sesi', 'Total Pendapatan', 'Rata-rata Durasi'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {unitData.map((u, i) => (
                <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{u.unit_code}</td>
                  <td className="px-4 py-3 text-gray-500">{u.ps_type}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{u.total_sessions}</td>
                  <td className="px-4 py-3 font-semibold text-emerald-600">{formatCurrency(u.total_revenue)}</td>
                  <td className="px-4 py-3 text-gray-500">{Math.floor(u.avg_duration / 60)}j {u.avg_duration % 60}m</td>
                </tr>
              ))}
              {unitData.length === 0 && (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">{tr('common.noData')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
