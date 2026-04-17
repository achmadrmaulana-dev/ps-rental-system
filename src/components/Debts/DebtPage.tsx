import { useEffect, useState, useCallback } from 'react';
import { Plus, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency, formatDate } from '../../lib/utils';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Input, { Select, Textarea } from '../ui/Input';
import type { Debt } from '../../types';

export default function DebtPage() {
  const { tr } = useApp();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'receivable' | 'payable'>('receivable');
  const [addOpen, setAddOpen] = useState(false);
  const [editDebt, setEditDebt] = useState<Debt | null>(null);
  const [payOpen, setPayOpen] = useState<Debt | null>(null);

  const fetchDebts = useCallback(async () => {
    const { data } = await supabase.from('debts').select('*').order('created_at', { ascending: false });
    setDebts(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchDebts(); }, [fetchDebts]);

  const filtered = debts.filter(d => d.debt_type === tab);
  const totalUnpaid = filtered.filter(d => d.status !== 'paid').reduce((s, d) => s + Number(d.remaining_amount), 0);
  const overdue = filtered.filter(d => d.due_date && new Date(d.due_date) < new Date() && d.status !== 'paid');

  const statusVariant = (s: string) => s === 'paid' ? 'green' : s === 'partial' ? 'yellow' : 'red';

  return (
    <div className="space-y-6">
      {overdue.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-700 dark:text-red-400 font-semibold text-sm">
              {overdue.length} hutang sudah melewati jatuh tempo!
            </p>
            <p className="text-red-500 dark:text-red-500 text-xs mt-1">
              {overdue.map(d => d.party_name).join(', ')}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1 gap-1">
          <button onClick={() => setTab('receivable')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'receivable' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
            ↓ {tr('debts.receivable')}
          </button>
          <button onClick={() => setTab('payable')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'payable' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
            ↑ {tr('debts.payable')}
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-500">
            Total Belum Lunas: <span className="font-bold text-red-500">{formatCurrency(totalUnpaid)}</span>
          </div>
          <Button icon={<Plus size={16} />} onClick={() => setAddOpen(true)}>
            {tab === 'receivable' ? tr('debts.addReceivable') : tr('debts.addDebt')}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                {['Nama', 'No. HP', 'Keterangan', 'Jumlah Awal', 'Dibayar', 'Sisa', 'Jatuh Tempo', 'Status', 'Aksi'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.map(d => (
                <tr key={d.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/30 ${d.due_date && new Date(d.due_date) < new Date() && d.status !== 'paid' ? 'bg-red-50/30 dark:bg-red-900/10' : ''}`}>
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{d.party_name}</td>
                  <td className="px-4 py-3 text-gray-500">{d.party_phone || '-'}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400 max-w-xs truncate">{d.description}</td>
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{formatCurrency(d.original_amount)}</td>
                  <td className="px-4 py-3 text-emerald-600">{formatCurrency(d.paid_amount)}</td>
                  <td className="px-4 py-3 font-semibold text-red-500">{formatCurrency(d.remaining_amount)}</td>
                  <td className={`px-4 py-3 text-xs ${d.due_date && new Date(d.due_date) < new Date() && d.status !== 'paid' ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
                    {d.due_date ? formatDate(d.due_date) : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant(d.status)}>
                      {d.status === 'paid' ? tr('debts.statusPaid') : d.status === 'partial' ? tr('debts.statusPartial') : tr('debts.statusUnpaid')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      {d.status !== 'paid' && (
                        <button onClick={() => setPayOpen(d)} className="text-xs text-emerald-500 hover:text-emerald-600 px-2 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                          Bayar
                        </button>
                      )}
                      <button onClick={() => setEditDebt(d)} className="text-xs text-blue-500 hover:text-blue-600 px-2 py-1 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="text-center py-8 text-gray-400">{tr('common.noData')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <DebtModal
        open={addOpen || !!editDebt}
        debt={editDebt}
        debtType={tab}
        onClose={() => { setAddOpen(false); setEditDebt(null); }}
        onSuccess={() => { setAddOpen(false); setEditDebt(null); fetchDebts(); }}
      />

      {payOpen && (
        <RecordPaymentModal
          debt={payOpen}
          onClose={() => setPayOpen(null)}
          onSuccess={() => { setPayOpen(null); fetchDebts(); }}
        />
      )}
    </div>
  );
}

function DebtModal({ open, debt, debtType, onClose, onSuccess }: { open: boolean; debt: Debt | null; debtType: 'receivable' | 'payable'; onClose: () => void; onSuccess: () => void }) {
  const { tr } = useApp();
  const [form, setForm] = useState({ party_name: '', party_phone: '', description: '', original_amount: '', due_date: '', notes: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (debt) setForm({ party_name: debt.party_name, party_phone: debt.party_phone, description: debt.description, original_amount: String(debt.original_amount), due_date: debt.due_date || '', notes: debt.notes });
    else setForm({ party_name: '', party_phone: '', description: '', original_amount: '', due_date: '', notes: '' });
  }, [debt, open]);

  async function handleSubmit() {
    if (!form.party_name || !form.original_amount) return;
    setLoading(true);
    const amt = parseFloat(form.original_amount) || 0;
    const payload = { party_name: form.party_name, party_phone: form.party_phone, description: form.description, original_amount: amt, remaining_amount: debt ? debt.remaining_amount : amt, due_date: form.due_date || null, notes: form.notes, debt_type: debtType, updated_at: new Date().toISOString() };
    if (debt) await supabase.from('debts').update(payload).eq('id', debt.id);
    else await supabase.from('debts').insert({ ...payload, paid_amount: 0, status: 'unpaid' });
    setLoading(false);
    onSuccess();
  }

  return (
    <Modal open={open} onClose={onClose} title={debt ? 'Edit Data' : debtType === 'receivable' ? tr('debts.addReceivable') : tr('debts.addDebt')} footer={<><Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button><Button loading={loading} onClick={handleSubmit} icon={undefined}>{tr('common.save')}</Button></>}>
      <div className="space-y-3">
        <Input label={tr('debts.partyName')} value={form.party_name} onChange={e => setForm(f => ({ ...f, party_name: e.target.value }))} />
        <Input label={tr('debts.partyPhone')} value={form.party_phone} onChange={e => setForm(f => ({ ...f, party_phone: e.target.value }))} />
        <Input label={tr('debts.description')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
        <Input label={tr('debts.originalAmount')} type="number" value={form.original_amount} onChange={e => setForm(f => ({ ...f, original_amount: e.target.value }))} />
        <Input label={tr('debts.dueDate')} type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
        <Textarea label={tr('common.notes')} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
      </div>
    </Modal>
  );
}

function RecordPaymentModal({ debt, onClose, onSuccess }: { debt: Debt; onClose: () => void; onSuccess: () => void }) {
  const { tr } = useApp();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const pay = parseFloat(amount) || 0;
    if (pay <= 0) return;
    setLoading(true);
    const newPaid = Number(debt.paid_amount) + pay;
    const newRemaining = Math.max(0, Number(debt.remaining_amount) - pay);
    const newStatus = newRemaining === 0 ? 'paid' : 'partial';
    await supabase.from('debts').update({ paid_amount: newPaid, remaining_amount: newRemaining, status: newStatus, updated_at: new Date().toISOString() }).eq('id', debt.id);
    setLoading(false);
    onSuccess();
  }

  return (
    <Modal open={true} onClose={onClose} title={tr('debts.recordPayment')} footer={<><Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button><Button loading={loading} variant="success" onClick={handleSubmit} icon={undefined}>Simpan Pembayaran</Button></>}>
      <div className="space-y-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 text-sm space-y-2">
          <div className="flex justify-between"><span className="text-gray-500">Pihak:</span><span className="font-medium">{debt.party_name}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Sisa Hutang:</span><span className="font-bold text-red-500">{formatCurrency(debt.remaining_amount)}</span></div>
        </div>
        <Input label="Jumlah Pembayaran" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder={String(debt.remaining_amount)} />
      </div>
    </Modal>
  );
}
