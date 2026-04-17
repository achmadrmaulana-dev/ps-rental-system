import { useEffect, useState, useCallback } from 'react';
import { Plus, Timer, ShoppingCart, CheckCircle, XCircle, Printer } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency, formatDateTime, elapsedMinutes, formatDuration } from '../../lib/utils';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import NewRentalModal from './NewRentalModal';
import CheckoutModal from './CheckoutModal';
import AddItemModal from './AddItemModal';
import type { RentalSession, PSUnit } from '../../types';

interface SessionWithUnit extends RentalSession {
  ps_units: PSUnit;
}

export default function RentalPage() {
  const { tr } = useApp();
  const { profile } = useAuth();
  const [sessions, setSessions] = useState<SessionWithUnit[]>([]);
  const [completedSessions, setCompletedSessions] = useState<SessionWithUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'active' | 'completed'>('active');
  const [newRentalOpen, setNewRentalOpen] = useState(false);
  const [checkoutSession, setCheckoutSession] = useState<SessionWithUnit | null>(null);
  const [addItemSession, setAddItemSession] = useState<SessionWithUnit | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchSessions = useCallback(async () => {
    const [activeRes, completedRes] = await Promise.all([
      supabase.from('rental_sessions').select('*, ps_units(*)').eq('status', 'active').order('start_time', { ascending: false }),
      supabase.from('rental_sessions').select('*, ps_units(*)').in('status', ['completed', 'cancelled']).order('end_time', { ascending: false }).limit(30),
    ]);
    setSessions((activeRes.data || []) as unknown as SessionWithUnit[]);
    setCompletedSessions((completedRes.data || []) as unknown as SessionWithUnit[]);
    setLoading(false);
  }, []);

  useEffect(() => { fetchSessions(); }, [fetchSessions, tick]);

  async function handleCancelSession(session: SessionWithUnit) {
    if (!confirm('Batalkan sesi rental ini?')) return;
    await supabase.from('rental_sessions').update({ status: 'cancelled', end_time: new Date().toISOString() }).eq('id', session.id);
    await supabase.from('ps_units').update({ status: 'available' }).eq('id', session.ps_unit_id);
    fetchSessions();
  }

  function printReceipt(session: SessionWithUnit) {
    const w = window.open('', '_blank', 'width=300,height=600');
    if (!w) return;
    w.document.write(`
      <html><head><title>Struk</title><style>
        body{font-family:monospace;font-size:12px;padding:10px;width:270px}
        h2{text-align:center;font-size:14px}
        .center{text-align:center}
        .row{display:flex;justify-content:space-between;margin:2px 0}
        hr{border:1px dashed #000}
      </style></head><body>
        <h2>PS RENTAL MANAGER</h2>
        <p class="center">Struk Pembayaran</p>
        <hr/>
        <div class="row"><span>Kode:</span><span>${session.session_code}</span></div>
        <div class="row"><span>Unit:</span><span>${session.ps_units?.unit_code || '-'}</span></div>
        <div class="row"><span>Pelanggan:</span><span>${session.customer_name}</span></div>
        <div class="row"><span>Mulai:</span><span>${new Date(session.start_time).toLocaleTimeString('id-ID')}</span></div>
        <div class="row"><span>Selesai:</span><span>${session.end_time ? new Date(session.end_time).toLocaleTimeString('id-ID') : '-'}</span></div>
        <div class="row"><span>Durasi:</span><span>${formatDuration(session.duration_minutes)}</span></div>
        <hr/>
        <div class="row"><span>Biaya Rental:</span><span>${formatCurrency(session.base_amount)}</span></div>
        <div class="row"><span>Item Tambahan:</span><span>${formatCurrency(session.items_amount)}</span></div>
        <div class="row"><span>Diskon:</span><span>-${formatCurrency(session.discount_amount)}</span></div>
        <hr/>
        <div class="row"><b>TOTAL:</b><b>${formatCurrency(session.total_amount)}</b></div>
        <div class="row"><span>Bayar:</span><span>${formatCurrency(session.paid_amount)}</span></div>
        <div class="row"><span>Kembali:</span><span>${formatCurrency(session.paid_amount - session.total_amount)}</span></div>
        <hr/>
        <p class="center">Terima kasih sudah bermain!</p>
        <p class="center">=======================</p>
      </body></html>
    `);
    w.print();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1 gap-1">
          <button
            onClick={() => setTab('active')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'active' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
          >
            {tr('rental.activeRentals')}
            {sessions.length > 0 && (
              <span className="ml-2 bg-blue-100 text-blue-600 text-xs px-1.5 py-0.5 rounded-full">{sessions.length}</span>
            )}
          </button>
          <button
            onClick={() => setTab('completed')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'completed' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}
          >
            {tr('rental.completedRentals')}
          </button>
        </div>
        <Button icon={<Plus size={16} />} onClick={() => setNewRentalOpen(true)}>
          {tr('rental.newRental')}
        </Button>
      </div>

      {tab === 'active' && (
        <>
          {sessions.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-700">
              <Gamepad2 size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-gray-400 dark:text-gray-500">{tr('common.noData')}</p>
              <Button className="mt-4" onClick={() => setNewRentalOpen(true)} icon={<Plus size={16} />}>
                {tr('rental.newRental')}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {sessions.map(session => (
                <ActiveRentalCard
                  key={session.id}
                  session={session}
                  onCheckout={() => setCheckoutSession(session)}
                  onAddItem={() => setAddItemSession(session)}
                  onCancel={() => handleCancelSession(session)}
                  onPrint={() => printReceipt(session)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'completed' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  {['Kode', 'Pelanggan', 'Unit', 'Mulai', 'Selesai', 'Durasi', 'Total', 'Status', 'Aksi'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {completedSessions.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3 font-mono text-xs text-blue-600 dark:text-blue-400">{s.session_code}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{s.customer_name}</td>
                    <td className="px-4 py-3 text-gray-500">{s.ps_units?.unit_code || '-'}</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(s.start_time)}</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{s.end_time ? formatDateTime(s.end_time) : '-'}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDuration(s.duration_minutes)}</td>
                    <td className="px-4 py-3 font-semibold text-gray-800 dark:text-gray-200">{formatCurrency(s.total_amount)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={s.status === 'completed' ? 'green' : s.status === 'cancelled' ? 'red' : 'yellow'}>
                        {s.status === 'completed' ? 'Selesai' : s.status === 'cancelled' ? 'Batal' : 'Pending'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => printReceipt(s)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors">
                        <Printer size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <NewRentalModal open={newRentalOpen} onClose={() => setNewRentalOpen(false)} onSuccess={fetchSessions} />
      {checkoutSession && (
        <CheckoutModal session={checkoutSession} onClose={() => setCheckoutSession(null)} onSuccess={() => { setCheckoutSession(null); fetchSessions(); }} />
      )}
      {addItemSession && (
        <AddItemModal session={addItemSession} onClose={() => setAddItemSession(null)} onSuccess={() => { setAddItemSession(null); fetchSessions(); }} />
      )}
    </div>
  );
}

function ActiveRentalCard({ session, onCheckout, onAddItem, onCancel, onPrint }: {
  session: SessionWithUnit;
  onCheckout: () => void;
  onAddItem: () => void;
  onCancel: () => void;
  onPrint: () => void;
}) {
  const [elapsed, setElapsed] = useState(elapsedMinutes(session.start_time));

  useEffect(() => {
    const iv = setInterval(() => setElapsed(elapsedMinutes(session.start_time)), 60000);
    return () => clearInterval(iv);
  }, [session.start_time]);

  const hours = Math.floor(elapsed / 60);
  const mins = elapsed % 60;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-white font-bold text-sm">{session.ps_units?.unit_code}</p>
          <p className="text-blue-100 text-xs">{session.ps_units?.ps_type}</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1.5 bg-white/20 rounded-lg px-2.5 py-1">
            <Timer size={14} className="text-white" />
            <span className="text-white font-mono font-bold text-sm">
              {String(hours).padStart(2, '0')}:{String(mins).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{session.customer_name}</p>
            <p className="text-xs text-gray-400 font-mono">{session.session_code}</p>
          </div>
          <Badge variant="blue">Aktif</Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
          <div>
            <p className="text-gray-400">Mulai</p>
            <p className="text-gray-700 dark:text-gray-300 font-medium">{formatDateTime(session.start_time)}</p>
          </div>
          <div>
            <p className="text-gray-400">Est. Biaya</p>
            <p className="text-emerald-600 dark:text-emerald-400 font-semibold">{formatCurrency(session.base_amount + session.items_amount)}</p>
          </div>
        </div>

        {session.items_amount > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg px-3 py-2">
            <ShoppingCart size={12} />
            <span>Item tambahan: {formatCurrency(session.items_amount)}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={onAddItem}
            className="flex flex-col items-center gap-1 py-2 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-xl text-xs font-medium hover:bg-amber-100 transition-colors"
          >
            <ShoppingCart size={14} />
            Tambah
          </button>
          <button
            onClick={onCheckout}
            className="flex flex-col items-center gap-1 py-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-medium hover:bg-emerald-100 transition-colors"
          >
            <CheckCircle size={14} />
            Checkout
          </button>
          <button
            onClick={onCancel}
            className="flex flex-col items-center gap-1 py-2 bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 rounded-xl text-xs font-medium hover:bg-red-100 transition-colors"
          >
            <XCircle size={14} />
            Batal
          </button>
        </div>

        <button
          onClick={onPrint}
          className="w-full flex items-center justify-center gap-2 py-2 border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 rounded-xl text-xs hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <Printer size={12} />
          Cetak Struk Sementara
        </button>
      </div>
    </div>
  );
}
