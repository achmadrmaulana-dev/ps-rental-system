import { useEffect, useState, useCallback } from 'react';
import { Plus, CalendarDays } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency, generateCode, todayStr } from '../../lib/utils';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Input, { Select, Textarea } from '../ui/Input';
import type { Booking, PSUnit } from '../../types';

interface BookingWithUnit extends Booking {
  ps_units?: PSUnit;
}

export default function BookingsPage() {
  const { tr } = useApp();
  const [bookings, setBookings] = useState<BookingWithUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'today'>('upcoming');

  const fetchBookings = useCallback(async () => {
    let q = supabase.from('bookings').select('*, ps_units(*)').order('booking_date').order('start_time');
    if (filter === 'today') q = q.eq('booking_date', todayStr());
    else if (filter === 'upcoming') q = q.gte('booking_date', todayStr()).eq('status', 'confirmed');
    const { data } = await q.limit(50);
    setBookings((data || []) as BookingWithUnit[]);
    setLoading(false);
  }, [filter]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  const statusBadge = (s: string) => {
    if (s === 'confirmed') return <Badge variant="blue">Terkonfirmasi</Badge>;
    if (s === 'cancelled') return <Badge variant="red">Dibatalkan</Badge>;
    if (s === 'completed') return <Badge variant="green">Selesai</Badge>;
    return <Badge variant="gray">Tidak Hadir</Badge>;
  };

  async function updateStatus(id: string, status: string) {
    await supabase.from('bookings').update({ status }).eq('id', id);
    fetchBookings();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1 gap-1">
          {(['all', 'upcoming', 'today'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${filter === f ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
              {f === 'all' ? tr('common.all') : f === 'upcoming' ? 'Mendatang' : 'Hari Ini'}
            </button>
          ))}
        </div>
        <Button icon={<Plus size={16} />} onClick={() => setAddOpen(true)}>{tr('bookings.addBooking')}</Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12"><div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" /></div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <CalendarDays size={40} className="mx-auto mb-2 opacity-40" />
          <p>{tr('common.noData')}</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                {['Kode', 'Pelanggan', 'HP', 'Unit', 'Tanggal', 'Jam', 'Durasi', 'DP', 'Status', 'Aksi'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {bookings.map(b => (
                <tr key={b.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="px-4 py-3 font-mono text-xs text-blue-600">{b.booking_code}</td>
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{b.customer_name}</td>
                  <td className="px-4 py-3 text-gray-500">{b.customer_phone || '-'}</td>
                  <td className="px-4 py-3 text-gray-500">{b.ps_units?.unit_code || 'Belum dipilih'}</td>
                  <td className="px-4 py-3 text-gray-600">{new Date(b.booking_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td className="px-4 py-3 text-gray-600">{b.start_time} - {b.end_time}</td>
                  <td className="px-4 py-3 text-gray-500">{b.duration_minutes}m</td>
                  <td className="px-4 py-3 text-emerald-600">{formatCurrency(b.deposit_amount)}</td>
                  <td className="px-4 py-3">{statusBadge(b.status)}</td>
                  <td className="px-4 py-3">
                    {b.status === 'confirmed' && (
                      <div className="flex gap-1">
                        <button onClick={() => updateStatus(b.id, 'completed')} className="text-xs text-emerald-500 hover:bg-emerald-50 px-2 py-1 rounded-lg transition-colors">Selesai</button>
                        <button onClick={() => updateStatus(b.id, 'cancelled')} className="text-xs text-red-500 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors">Batal</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AddBookingModal open={addOpen} onClose={() => setAddOpen(false)} onSuccess={() => { setAddOpen(false); fetchBookings(); }} />
    </div>
  );
}

function AddBookingModal({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const { tr } = useApp();
  const [units, setUnits] = useState<PSUnit[]>([]);
  const [form, setForm] = useState({ customer_name: '', customer_phone: '', ps_unit_id: '', booking_date: todayStr(), start_time: '10:00', end_time: '12:00', deposit_amount: '', notes: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) supabase.from('ps_units').select('*').eq('is_active', true).order('unit_code').then(({ data }) => setUnits(data || []));
  }, [open]);

  const durationMin = () => {
    const [sh, sm] = form.start_time.split(':').map(Number);
    const [eh, em] = form.end_time.split(':').map(Number);
    return Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
  };

  async function handleSubmit() {
    if (!form.customer_name) return;
    setLoading(true);
    await supabase.from('bookings').insert({
      booking_code: generateCode('BK'),
      customer_name: form.customer_name,
      customer_phone: form.customer_phone,
      ps_unit_id: form.ps_unit_id || null,
      booking_date: form.booking_date,
      start_time: form.start_time,
      end_time: form.end_time,
      duration_minutes: durationMin(),
      deposit_amount: parseFloat(form.deposit_amount) || 0,
      status: 'confirmed',
    });
    setLoading(false);
    onSuccess();
  }

  return (
    <Modal open={open} onClose={onClose} title={tr('bookings.addBooking')} footer={<><Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button><Button loading={loading} onClick={handleSubmit} icon={undefined}>{tr('common.save')}</Button></>}>
      <div className="space-y-3">
        <Input label={tr('bookings.customerName')} value={form.customer_name} onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} />
        <Input label="No. HP" value={form.customer_phone} onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))} />
        <Select label="Unit PS" value={form.ps_unit_id} onChange={e => setForm(f => ({ ...f, ps_unit_id: e.target.value }))}>
          <option value="">-- Pilih Unit (Opsional) --</option>
          {units.map(u => <option key={u.id} value={u.id}>{u.unit_code} ({u.ps_type})</option>)}
        </Select>
        <Input label={tr('bookings.bookingDate')} type="date" value={form.booking_date} onChange={e => setForm(f => ({ ...f, booking_date: e.target.value }))} />
        <div className="grid grid-cols-2 gap-3">
          <Input label={tr('bookings.startTime')} type="time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} />
          <Input label={tr('bookings.endTime')} type="time" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} />
        </div>
        <Input label={tr('bookings.deposit')} type="number" value={form.deposit_amount} onChange={e => setForm(f => ({ ...f, deposit_amount: e.target.value }))} placeholder="0" />
      </div>
    </Modal>
  );
}
