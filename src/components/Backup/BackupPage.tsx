import { useState } from 'react';
import { HardDrive, Download, Database, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { todayStr } from '../../lib/utils';
import Button from '../ui/Button';

export default function BackupPage() {
  const { tr } = useApp();
  const [loading, setLoading] = useState<string | null>(null);
  const [lastBackup] = useState(new Date().toLocaleDateString('id-ID', { dateStyle: 'full' }));

  async function exportTable(tableName: string, label: string) {
    setLoading(tableName);
    const { data } = await supabase.from(tableName).select('*').limit(10000);
    if (data) {
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tableName}-${todayStr()}.json`;
      a.click();
    }
    setLoading(null);
  }

  async function exportAllCSV() {
    setLoading('all');
    const tables = ['rental_sessions', 'cash_transactions', 'customers', 'inventory_items', 'debts'];
    for (const table of tables) {
      const { data } = await supabase.from(table).select('*').limit(10000);
      if (data && data.length > 0) {
        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(r => Object.values(r).map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
        const csv = [headers, ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `${table}-${todayStr()}.csv`; a.click();
        await new Promise(r => setTimeout(r, 300));
      }
    }
    setLoading(null);
  }

  const tables = [
    { name: 'rental_sessions', label: 'Data Rental', icon: '🎮' },
    { name: 'cash_transactions', label: 'Transaksi Kas', icon: '💰' },
    { name: 'customers', label: 'Data Customer', icon: '👤' },
    { name: 'inventory_items', label: 'Inventori', icon: '📦' },
    { name: 'debts', label: 'Hutang & Piutang', icon: '💳' },
    { name: 'ps_units', label: 'Unit PS', icon: '🕹️' },
    { name: 'rental_rates', label: 'Tarif Rental', icon: '🏷️' },
    { name: 'menu_items', label: 'Menu & Stok', icon: '🍔' },
    { name: 'shifts', label: 'Data Shift', icon: '⏰' },
    { name: 'bookings', label: 'Data Booking', icon: '📅' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-bold mb-1">Backup & Export Data</h3>
            <p className="text-blue-100 text-sm">Backup terakhir: {lastBackup}</p>
          </div>
          <div className="p-3 bg-white/20 rounded-xl">
            <HardDrive size={24} />
          </div>
        </div>
        <div className="mt-4 flex gap-3">
          <Button
            variant="secondary"
            loading={loading === 'all'}
            onClick={exportAllCSV}
            icon={<Download size={16} />}
          >
            Export Semua (CSV)
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map(t => (
          <div key={t.name} className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-2xl">{t.icon}</span>
              <div>
                <p className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{t.label}</p>
                <p className="text-xs text-gray-400 font-mono">{t.name}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                loading={loading === t.name}
                onClick={() => exportTable(t.name, t.label)}
                icon={<Download size={12} />}
                className="flex-1"
              >
                JSON
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm">
        <h4 className="font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
          <RefreshCw size={16} />
          Panduan Restore
        </h4>
        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <p>1. Download file JSON dari tabel yang ingin di-restore</p>
          <p>2. Buka Supabase Dashboard {'>'} Table Editor</p>
          <p>3. Pilih tabel yang sesuai dan gunakan fitur Import</p>
          <p>4. Upload file JSON yang sudah didownload</p>
          <p className="text-amber-600 dark:text-amber-400 text-xs mt-2">
            ⚠️ Pastikan untuk backup sebelum melakukan restore agar data tidak hilang
          </p>
        </div>
      </div>
    </div>
  );
}
