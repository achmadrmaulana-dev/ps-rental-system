import { useEffect, useState, useCallback } from 'react';
import { Plus, TrendingUp, TrendingDown, DollarSign, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency, formatDate, todayStr } from '../../lib/utils';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Input, { Select, Textarea } from '../ui/Input';
import type { CashTransaction } from '../../types';

const INCOME_CATEGORIES = ['Rental PS', 'Makanan & Minuman', 'Sewa Stik', 'Lainnya'];
const EXPENSE_CATEGORIES = ['Listrik / Token', 'Gaji Karyawan', 'Maintenance PS', 'Pembelian Stok', 'Sewa Tempat', 'Transportasi', 'Lainnya'];

export default function FinancePage() {
  const { tr } = useApp();
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<CashTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'today' | 'month'>('today');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');

  const fetchData = useCallback(async () => {
    let q = supabase.from('cash_transactions').select('*').order('transaction_date', { ascending: false }).order('created_at', { ascending: false });
    const today = todayStr();
    if (filter === 'today') q = q.eq('transaction_date', today);
    else if (filter === 'month') q = q.gte('transaction_date', today.slice(0, 7) + '-01');
    if (typeFilter !== 'all') q = q.eq('transaction_type', typeFilter);
    const { data } = await q.limit(100);
    setTransactions(data || []);
    setLoading(false);
  }, [filter, typeFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalIncome = transactions.filter(t => t.transaction_type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = transactions.filter(t => t.transaction_type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const balance = totalIncome - totalExpense;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl"><TrendingUp size={18} className="text-emerald-600" /></div>
            <p className="text-sm text-gray-500">{tr('finance.cashIn')}</p>
          </div>
          <p className="text-xl font-bold text-emerald-600">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-red-50 dark:bg-red-900/20 rounded-xl"><TrendingDown size={18} className="text-red-500" /></div>
            <p className="text-sm text-gray-500">{tr('finance.cashOut')}</p>
          </div>
          <p className="text-xl font-bold text-red-500">{formatCurrency(totalExpense)}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-900/20 rounded-xl"><DollarSign size={18} className="text-blue-600" /></div>
            <p className="text-sm text-gray-500">{tr('finance.balance')}</p>
          </div>
          <p className={`text-xl font-bold ${balance >= 0 ? 'text-blue-600' : 'text-red-500'}`}>{formatCurrency(balance)}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={16} className="text-gray-400" />
            <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-0.5 gap-0.5">
              {(['all', 'today', 'month'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
                  {f === 'all' ? tr('finance.allTime') : f === 'today' ? tr('finance.today') : tr('finance.thisMonth')}
                </button>
              ))}
            </div>
            <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-0.5 gap-0.5">
              {(['all', 'income', 'expense'] as const).map(f => (
                <button key={f} onClick={() => setTypeFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${typeFilter === f ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
                  {f === 'all' ? tr('common.all') : f === 'income' ? tr('finance.cashIn') : tr('finance.cashOut')}
                </button>
              ))}
            </div>
          </div>
          <Button icon={<Plus size={16} />} onClick={() => setAddOpen(true)}>{tr('finance.addEntry')}</Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-12 text-gray-400">{tr('common.noData')}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  {['Tanggal', 'Tipe', 'Kategori', 'Keterangan', 'Metode', 'Jumlah'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {transactions.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3 text-xs text-gray-400">{formatDate(t.transaction_date)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={t.transaction_type === 'income' ? 'green' : 'red'}>
                        {t.transaction_type === 'income' ? '↑ Masuk' : '↓ Keluar'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{t.category}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300 max-w-xs truncate">{t.description}</td>
                    <td className="px-4 py-3 text-gray-500 capitalize">{t.payment_method}</td>
                    <td className={`px-4 py-3 font-semibold ${t.transaction_type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                      {t.transaction_type === 'income' ? '+' : '-'}{formatCurrency(Number(t.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddCashModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSuccess={() => { setAddOpen(false); fetchData(); }}
        userId={user?.id}
      />
    </div>
  );
}

function AddCashModal({ open, onClose, onSuccess, userId }: { open: boolean; onClose: () => void; onSuccess: () => void; userId?: string }) {
  const { tr } = useApp();
  const [type, setType] = useState<'income' | 'expense'>('income');
  const [form, setForm] = useState({ category: '', description: '', amount: '', payment_method: 'cash', transaction_date: todayStr(), notes: '' });
  const [loading, setLoading] = useState(false);

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  async function handleSubmit() {
    if (!form.category || !form.description || !form.amount) return;
    setLoading(true);
    await supabase.from('cash_transactions').insert({
      transaction_type: type,
      category: form.category,
      description: form.description,
      amount: parseFloat(form.amount),
      payment_method: form.payment_method,
      transaction_date: form.transaction_date,
      notes: form.notes,
      operator_id: userId || null,
    });
    setLoading(false);
    setForm({ category: '', description: '', amount: '', payment_method: 'cash', transaction_date: todayStr(), notes: '' });
    onSuccess();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tr('finance.addEntry')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button>
          <Button loading={loading} onClick={handleSubmit} icon={undefined}>{tr('common.save')}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1 gap-1">
          <button onClick={() => setType('income')} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${type === 'income' ? 'bg-emerald-600 text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
            ↑ {tr('finance.cashIn')}
          </button>
          <button onClick={() => setType('expense')} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${type === 'expense' ? 'bg-red-500 text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
            ↓ {tr('finance.cashOut')}
          </button>
        </div>
        <Select label={tr('finance.category')} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
          <option value="">-- Pilih Kategori --</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Input label={tr('finance.description')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Keterangan transaksi" />
        <Input label={tr('finance.amount')} type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" />
        <Select label={tr('rental.paymentMethod')} value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value }))}>
          <option value="cash">{tr('common.cash')}</option>
          <option value="transfer">{tr('common.transfer')}</option>
          <option value="qris">{tr('common.qris')}</option>
        </Select>
        <Input label={tr('finance.date')} type="date" value={form.transaction_date} onChange={e => setForm(f => ({ ...f, transaction_date: e.target.value }))} />
        <Textarea label={tr('common.notes')} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Catatan..." rows={2} />
      </div>
    </Modal>
  );
}
