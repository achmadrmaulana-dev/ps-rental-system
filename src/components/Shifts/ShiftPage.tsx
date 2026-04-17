import { useEffect, useState, useCallback } from 'react';
import { Clock, Play, Square } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Input, { Select } from '../ui/Input';
import type { Shift } from '../../types';

export default function ShiftPage() {
  const { tr } = useApp();
  const { user, profile } = useAuth();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [currentShift, setCurrentShift] = useState<Shift | null>(null);
  const [openModal, setOpenModal] = useState(false);
  const [closeModal, setCloseModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchShifts = useCallback(async () => {
    const [current, history] = await Promise.all([
      supabase.from('shifts').select('*, profiles(full_name, role)').eq('status', 'open').order('opened_at', { ascending: false }).limit(1),
      supabase.from('shifts').select('*, profiles(full_name, role)').eq('status', 'closed').order('opened_at', { ascending: false }).limit(20),
    ]);
    setCurrentShift(current.data?.[0] || null);
    setShifts(history.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchShifts(); }, [fetchShifts]);

  return (
    <div className="space-y-6">
      {currentShift ? (
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                <p className="text-emerald-100 text-sm">Shift Aktif</p>
              </div>
              <h3 className="text-2xl font-bold">{currentShift.shift_name}</h3>
              <p className="text-emerald-100 text-sm mt-1">Dibuka: {formatDateTime(currentShift.opened_at)}</p>
              {currentShift.profiles && (
                <p className="text-emerald-200 text-xs mt-0.5">Operator: {(currentShift.profiles as { full_name?: string }).full_name}</p>
              )}
            </div>
            <Button
              variant="secondary"
              onClick={() => setCloseModal(true)}
              icon={<Square size={16} />}
            >
              {tr('shifts.closeShift')}
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-white/20">
            <div>
              <p className="text-emerald-200 text-xs">Kas Awal</p>
              <p className="text-white font-bold text-lg">{formatCurrency(currentShift.opening_cash)}</p>
            </div>
            <div>
              <p className="text-emerald-200 text-xs">Total Pemasukan</p>
              <p className="text-white font-bold text-lg">{formatCurrency(currentShift.total_income)}</p>
            </div>
            <div>
              <p className="text-emerald-200 text-xs">Transaksi</p>
              <p className="text-white font-bold text-lg">{currentShift.total_transactions}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 border border-gray-100 dark:border-gray-700 shadow-sm text-center">
          <Clock size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-gray-500 dark:text-gray-400 mb-4">Tidak ada shift aktif saat ini</p>
          <Button icon={<Play size={16} />} onClick={() => setOpenModal(true)}>
            {tr('shifts.openShift')}
          </Button>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="font-semibold text-gray-800 dark:text-white">{tr('shifts.shiftHistory')}</h3>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-12"><div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" /></div>
        ) : shifts.length === 0 ? (
          <div className="text-center py-12 text-gray-400">{tr('common.noData')}</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                {['Shift', 'Operator', 'Dibuka', 'Ditutup', 'Kas Awal', 'Kas Akhir', 'Pemasukan', 'Pengeluaran', 'Transaksi', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {shifts.map(s => (
                <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{s.shift_name}</td>
                  <td className="px-4 py-3 text-gray-500">{(s.profiles as { full_name?: string } | undefined)?.full_name || '-'}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(s.opened_at)}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{s.closed_at ? formatDateTime(s.closed_at) : '-'}</td>
                  <td className="px-4 py-3 text-gray-600">{formatCurrency(s.opening_cash)}</td>
                  <td className="px-4 py-3 text-gray-600">{s.closing_cash != null ? formatCurrency(s.closing_cash) : '-'}</td>
                  <td className="px-4 py-3 text-emerald-600 font-medium">{formatCurrency(s.total_income)}</td>
                  <td className="px-4 py-3 text-red-500">{formatCurrency(s.total_expense)}</td>
                  <td className="px-4 py-3 text-gray-600">{s.total_transactions}</td>
                  <td className="px-4 py-3"><Badge variant={s.status === 'open' ? 'green' : 'gray'}>{s.status === 'open' ? 'Buka' : 'Tutup'}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <OpenShiftModal open={openModal} onClose={() => setOpenModal(false)} onSuccess={() => { setOpenModal(false); fetchShifts(); }} userId={user?.id} />
      {currentShift && <CloseShiftModal open={closeModal} shift={currentShift} onClose={() => setCloseModal(false)} onSuccess={() => { setCloseModal(false); fetchShifts(); }} />}
    </div>
  );
}

function OpenShiftModal({ open, onClose, onSuccess, userId }: { open: boolean; onClose: () => void; onSuccess: () => void; userId?: string }) {
  const { tr } = useApp();
  const [form, setForm] = useState({ shift_name: 'Shift Pagi', opening_cash: '' });
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setLoading(true);
    await supabase.from('shifts').insert({
      shift_name: form.shift_name,
      operator_id: userId || null,
      opening_cash: parseFloat(form.opening_cash) || 0,
      status: 'open',
      opened_at: new Date().toISOString(),
    });
    setLoading(false);
    onSuccess();
  }

  return (
    <Modal open={open} onClose={onClose} title={tr('shifts.openShift')} footer={<><Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button><Button loading={loading} variant="success" onClick={handleSubmit} icon={undefined}>{tr('shifts.openShift')}</Button></>}>
      <div className="space-y-4">
        <Select label={tr('shifts.shiftName')} value={form.shift_name} onChange={e => setForm(f => ({ ...f, shift_name: e.target.value }))}>
          <option value="Shift Pagi">{tr('shifts.morning')}</option>
          <option value="Shift Sore">Sore</option>
          <option value="Shift Malam">{tr('shifts.evening')}</option>
        </Select>
        <Input label={tr('shifts.openingCash')} type="number" value={form.opening_cash} onChange={e => setForm(f => ({ ...f, opening_cash: e.target.value }))} placeholder="0" />
      </div>
    </Modal>
  );
}

function CloseShiftModal({ open, shift, onClose, onSuccess }: { open: boolean; shift: Shift; onClose: () => void; onSuccess: () => void }) {
  const { tr } = useApp();
  const [closingCash, setClosingCash] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleClose() {
    setLoading(true);
    const now = new Date().toISOString();

    const { data: cashData } = await supabase.from('cash_transactions').select('amount, transaction_type').gte('created_at', shift.opened_at);
    const income = cashData?.filter(t => t.transaction_type === 'income').reduce((s, t) => s + Number(t.amount), 0) || 0;
    const expense = cashData?.filter(t => t.transaction_type === 'expense').reduce((s, t) => s + Number(t.amount), 0) || 0;
    const { data: txData } = await supabase.from('rental_sessions').select('id').gte('created_at', shift.opened_at);

    await supabase.from('shifts').update({
      status: 'closed',
      closed_at: now,
      closing_cash: parseFloat(closingCash) || 0,
      total_income: income,
      total_expense: expense,
      total_transactions: txData?.length || 0,
    }).eq('id', shift.id);

    setLoading(false);
    onSuccess();
  }

  return (
    <Modal open={open} onClose={onClose} title={tr('shifts.closeShift')} footer={<><Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button><Button loading={loading} variant="danger" onClick={handleClose} icon={undefined}>{tr('shifts.closeShift')}</Button></>}>
      <div className="space-y-4">
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 text-sm space-y-2">
          <div className="flex justify-between"><span className="text-gray-500">Shift:</span><span className="font-medium">{shift.shift_name}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Dibuka:</span><span>{formatDateTime(shift.opened_at)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Kas Awal:</span><span className="font-medium">{formatCurrency(shift.opening_cash)}</span></div>
        </div>
        <Input label={tr('shifts.closingCash')} type="number" value={closingCash} onChange={e => setClosingCash(e.target.value)} placeholder="Jumlah kas penutup" />
      </div>
    </Modal>
  );
}
