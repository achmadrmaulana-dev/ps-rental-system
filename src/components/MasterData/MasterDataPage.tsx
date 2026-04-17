import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency } from '../../lib/utils';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Input, { Select } from '../ui/Input';
import type { PSUnit, RentalRate, MenuItem, Promotion } from '../../types';

type TabType = 'units' | 'rates' | 'menu' | 'promos';

export default function MasterDataPage() {
  const { tr } = useApp();
  const [tab, setTab] = useState<TabType>('units');
  const [units, setUnits] = useState<PSUnit[]>([]);
  const [rates, setRates] = useState<RentalRate[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<PSUnit | RentalRate | MenuItem | Promotion | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    const [u, r, m, p] = await Promise.all([
      supabase.from('ps_units').select('*').order('unit_code'),
      supabase.from('rental_rates').select('*').order('ps_type'),
      supabase.from('menu_items').select('*').order('category'),
      supabase.from('promotions').select('*').order('created_at', { ascending: false }),
    ]);
    setUnits(u.data || []);
    setRates(r.data || []);
    setMenuItems(m.data || []);
    setPromos(p.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const tabs = [
    { id: 'units', label: tr('masterdata.psUnits') },
    { id: 'rates', label: tr('masterdata.rentalRates') },
    { id: 'menu', label: tr('masterdata.menuItems') },
    { id: 'promos', label: tr('masterdata.promotions') },
  ];

  const addLabels: Record<TabType, string> = {
    units: tr('masterdata.addUnit'),
    rates: tr('masterdata.addRate'),
    menu: tr('masterdata.addMenu'),
    promos: tr('masterdata.addPromo'),
  };

  async function toggleUnitStatus(unit: PSUnit) {
    await supabase.from('ps_units').update({ is_active: !unit.is_active }).eq('id', unit.id);
    fetchAll();
  }

  async function toggleMenuStatus(item: MenuItem) {
    await supabase.from('menu_items').update({ is_active: !item.is_active }).eq('id', item.id);
    fetchAll();
  }

  async function toggleRateStatus(rate: RentalRate) {
    await supabase.from('rental_rates').update({ is_active: !rate.is_active }).eq('id', rate.id);
    fetchAll();
  }

  async function togglePromoStatus(promo: Promotion) {
    await supabase.from('promotions').update({ is_active: !promo.is_active }).eq('id', promo.id);
    fetchAll();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1 gap-1 flex-wrap">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id as TabType)} className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${tab === t.id ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <Button icon={<Plus size={16} />} onClick={() => { setEditItem(null); setModalOpen(true); }}>
          {addLabels[tab]}
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12"><div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" /></div>
      ) : (
        <>
          {tab === 'units' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {units.map(u => (
                <div key={u.id} className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-bold text-gray-800 dark:text-gray-200">{u.unit_code}</p>
                      <p className="text-xs text-gray-400">{u.ps_type}</p>
                    </div>
                    <Badge variant={u.status === 'available' ? 'green' : u.status === 'in_use' ? 'blue' : u.status === 'maintenance' ? 'yellow' : 'gray'}>
                      {u.status === 'available' ? 'Kosong' : u.status === 'in_use' ? 'Dipakai' : u.status === 'maintenance' ? 'Servis' : 'Nonaktif'}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 mb-3 truncate">{u.unit_name}</p>
                  <div className="flex gap-2">
                    <button onClick={() => { setEditItem(u); setModalOpen(true); }} className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors">
                      <Pencil size={12} />Edit
                    </button>
                    <button onClick={() => toggleUnitStatus(u)} className={`flex-1 py-1.5 text-xs rounded-xl transition-colors ${u.is_active ? 'bg-red-50 text-red-500 hover:bg-red-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}>
                      {u.is_active ? 'Nonaktif' : 'Aktifkan'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'rates' && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    {['Nama Tarif', 'Jenis', 'Tipe PS', 'Harga/Jam', 'Durasi Paket', 'Harga Paket', 'Status', 'Aksi'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {rates.map(r => (
                    <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{r.rate_name}</td>
                      <td className="px-4 py-3"><Badge variant={r.rate_type === 'hourly' ? 'blue' : 'teal'}>{r.rate_type === 'hourly' ? 'Per Jam' : 'Paket'}</Badge></td>
                      <td className="px-4 py-3 text-gray-500">{r.ps_type}</td>
                      <td className="px-4 py-3 text-gray-600">{r.price_per_hour > 0 ? formatCurrency(r.price_per_hour) : '-'}</td>
                      <td className="px-4 py-3 text-gray-500">{r.package_duration_minutes > 0 ? `${r.package_duration_minutes}m` : '-'}</td>
                      <td className="px-4 py-3 text-emerald-600">{r.package_price > 0 ? formatCurrency(r.package_price) : '-'}</td>
                      <td className="px-4 py-3"><Badge variant={r.is_active ? 'green' : 'gray'}>{r.is_active ? 'Aktif' : 'Nonaktif'}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => { setEditItem(r); setModalOpen(true); }} className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"><Pencil size={13} /></button>
                          <button onClick={() => toggleRateStatus(r)} className="p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-xs px-2">{r.is_active ? 'Off' : 'On'}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'menu' && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    {['Nama', 'Kategori', 'Harga Jual', 'Harga Beli', 'Stok', 'Min Stok', 'Satuan', 'Status', 'Aksi'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {menuItems.map(m => (
                    <tr key={m.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{m.name}</td>
                      <td className="px-4 py-3"><Badge variant="gray">{m.category}</Badge></td>
                      <td className="px-4 py-3 font-medium text-emerald-600">{formatCurrency(m.price)}</td>
                      <td className="px-4 py-3 text-gray-500">{formatCurrency(m.cost_price)}</td>
                      <td className={`px-4 py-3 font-semibold ${m.stock <= m.min_stock ? 'text-red-500' : 'text-gray-700 dark:text-gray-300'}`}>{m.stock}</td>
                      <td className="px-4 py-3 text-gray-400">{m.min_stock}</td>
                      <td className="px-4 py-3 text-gray-500">{m.unit}</td>
                      <td className="px-4 py-3"><Badge variant={m.is_active ? 'green' : 'gray'}>{m.is_active ? 'Aktif' : 'Nonaktif'}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => { setEditItem(m); setModalOpen(true); }} className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg"><Pencil size={13} /></button>
                          <button onClick={() => toggleMenuStatus(m)} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg text-xs px-2">{m.is_active ? 'Off' : 'On'}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'promos' && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    {['Nama Promo', 'Kode', 'Jenis Diskon', 'Nilai', 'Min Transaksi', 'Status', 'Aksi'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {promos.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{p.promo_name}</td>
                      <td className="px-4 py-3 font-mono text-blue-600">{p.promo_code || '-'}</td>
                      <td className="px-4 py-3"><Badge variant="teal">{p.discount_type === 'percentage' ? 'Persentase' : 'Nominal'}</Badge></td>
                      <td className="px-4 py-3 font-semibold text-emerald-600">{p.discount_type === 'percentage' ? `${p.discount_value}%` : formatCurrency(p.discount_value)}</td>
                      <td className="px-4 py-3 text-gray-500">{formatCurrency(p.min_transaction)}</td>
                      <td className="px-4 py-3"><Badge variant={p.is_active ? 'green' : 'gray'}>{p.is_active ? 'Aktif' : 'Nonaktif'}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => { setEditItem(p); setModalOpen(true); }} className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg"><Pencil size={13} /></button>
                          <button onClick={() => togglePromoStatus(p)} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg text-xs px-2">{p.is_active ? 'Off' : 'On'}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <MasterDataModal
          tab={tab}
          item={editItem}
          onClose={() => { setModalOpen(false); setEditItem(null); }}
          onSuccess={() => { setModalOpen(false); setEditItem(null); fetchAll(); }}
        />
      )}
    </div>
  );
}

function MasterDataModal({ tab, item, onClose, onSuccess }: { tab: TabType; item: PSUnit | RentalRate | MenuItem | Promotion | null; onClose: () => void; onSuccess: () => void }) {
  const { tr } = useApp();
  const [form, setForm] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tab === 'units') {
      const u = item as PSUnit | null;
      setForm({ unit_name: u?.unit_name || '', unit_code: u?.unit_code || '', ps_type: u?.ps_type || 'PS4', status: u?.status || 'available' });
    } else if (tab === 'rates') {
      const r = item as RentalRate | null;
      setForm({ rate_name: r?.rate_name || '', rate_type: r?.rate_type || 'hourly', ps_type: r?.ps_type || 'PS4', price_per_hour: String(r?.price_per_hour || 0), package_duration_minutes: String(r?.package_duration_minutes || 0), package_price: String(r?.package_price || 0) });
    } else if (tab === 'menu') {
      const m = item as MenuItem | null;
      setForm({ name: m?.name || '', category: m?.category || 'food', price: String(m?.price || 0), cost_price: String(m?.cost_price || 0), stock: String(m?.stock || 0), min_stock: String(m?.min_stock || 5), unit: m?.unit || 'pcs' });
    } else if (tab === 'promos') {
      const p = item as Promotion | null;
      setForm({ promo_name: p?.promo_name || '', promo_code: p?.promo_code || '', discount_type: p?.discount_type || 'percentage', discount_value: String(p?.discount_value || 0), min_transaction: String(p?.min_transaction || 0) });
    }
  }, [tab, item]);

  async function handleSubmit() {
    setLoading(true);
    const table = tab === 'units' ? 'ps_units' : tab === 'rates' ? 'rental_rates' : tab === 'menu' ? 'menu_items' : 'promotions';
    let payload: Record<string, unknown> = { ...form };
    if (tab === 'rates') { payload.price_per_hour = parseFloat(form.price_per_hour) || 0; payload.package_duration_minutes = parseInt(form.package_duration_minutes) || 0; payload.package_price = parseFloat(form.package_price) || 0; }
    if (tab === 'menu') { payload.price = parseFloat(form.price) || 0; payload.cost_price = parseFloat(form.cost_price) || 0; payload.stock = parseInt(form.stock) || 0; payload.min_stock = parseInt(form.min_stock) || 0; }
    if (tab === 'promos') { payload.discount_value = parseFloat(form.discount_value) || 0; payload.min_transaction = parseFloat(form.min_transaction) || 0; }
    if (item) await supabase.from(table).update(payload).eq('id', (item as { id: string }).id);
    else await supabase.from(table).insert(payload);
    setLoading(false);
    onSuccess();
  }

  const title = item ? tr('common.edit') : (tab === 'units' ? tr('masterdata.addUnit') : tab === 'rates' ? tr('masterdata.addRate') : tab === 'menu' ? tr('masterdata.addMenu') : tr('masterdata.addPromo'));

  return (
    <Modal open={true} onClose={onClose} title={title} footer={<><Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button><Button loading={loading} onClick={handleSubmit} icon={undefined}>{tr('common.save')}</Button></>}>
      <div className="space-y-3">
        {tab === 'units' && (
          <>
            <Input label={tr('masterdata.unitName')} value={form.unit_name || ''} onChange={e => setForm(f => ({ ...f, unit_name: e.target.value }))} />
            <Input label={tr('masterdata.unitCode')} value={form.unit_code || ''} onChange={e => setForm(f => ({ ...f, unit_code: e.target.value }))} />
            <Select label={tr('masterdata.psType')} value={form.ps_type || 'PS4'} onChange={e => setForm(f => ({ ...f, ps_type: e.target.value }))}>
              {['PS1','PS2','PS3','PS4','PS5'].map(t => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Select label="Status" value={form.status || 'available'} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              <option value="available">Tersedia</option>
              <option value="maintenance">Maintenance</option>
              <option value="inactive">Nonaktif</option>
            </Select>
          </>
        )}
        {tab === 'rates' && (
          <>
            <Input label={tr('masterdata.rateName')} value={form.rate_name || ''} onChange={e => setForm(f => ({ ...f, rate_name: e.target.value }))} />
            <Select label={tr('masterdata.rateType')} value={form.rate_type || 'hourly'} onChange={e => setForm(f => ({ ...f, rate_type: e.target.value }))}>
              <option value="hourly">{tr('masterdata.perHour')}</option>
              <option value="package">{tr('masterdata.package')}</option>
            </Select>
            <Select label={tr('masterdata.psType')} value={form.ps_type || 'PS4'} onChange={e => setForm(f => ({ ...f, ps_type: e.target.value }))}>
              <option value="all">Semua</option>
              {['PS1','PS2','PS3','PS4','PS5'].map(t => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Input label={tr('masterdata.pricePerHour')} type="number" value={form.price_per_hour || '0'} onChange={e => setForm(f => ({ ...f, price_per_hour: e.target.value }))} />
            <div className="grid grid-cols-2 gap-3">
              <Input label={`${tr('masterdata.packageDuration')} (menit)`} type="number" value={form.package_duration_minutes || '0'} onChange={e => setForm(f => ({ ...f, package_duration_minutes: e.target.value }))} />
              <Input label={tr('masterdata.packagePrice')} type="number" value={form.package_price || '0'} onChange={e => setForm(f => ({ ...f, package_price: e.target.value }))} />
            </div>
          </>
        )}
        {tab === 'menu' && (
          <>
            <Input label="Nama Item" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <Select label="Kategori" value={form.category || 'food'} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              <option value="food">Makanan</option><option value="drink">Minuman</option><option value="accessory">Aksesori</option><option value="other">Lainnya</option>
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Harga Jual" type="number" value={form.price || '0'} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
              <Input label="Harga Beli" type="number" value={form.cost_price || '0'} onChange={e => setForm(f => ({ ...f, cost_price: e.target.value }))} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Stok" type="number" value={form.stock || '0'} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} />
              <Input label="Min Stok" type="number" value={form.min_stock || '5'} onChange={e => setForm(f => ({ ...f, min_stock: e.target.value }))} />
              <Input label="Satuan" value={form.unit || 'pcs'} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} />
            </div>
          </>
        )}
        {tab === 'promos' && (
          <>
            <Input label={tr('masterdata.promoName')} value={form.promo_name || ''} onChange={e => setForm(f => ({ ...f, promo_name: e.target.value }))} />
            <Input label={tr('masterdata.promoCode')} value={form.promo_code || ''} onChange={e => setForm(f => ({ ...f, promo_code: e.target.value }))} />
            <Select label={tr('masterdata.discountType')} value={form.discount_type || 'percentage'} onChange={e => setForm(f => ({ ...f, discount_type: e.target.value }))}>
              <option value="percentage">{tr('masterdata.percentage')}</option>
              <option value="fixed">{tr('masterdata.fixed')}</option>
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input label={tr('masterdata.discountValue')} type="number" value={form.discount_value || '0'} onChange={e => setForm(f => ({ ...f, discount_value: e.target.value }))} />
              <Input label="Min Transaksi" type="number" value={form.min_transaction || '0'} onChange={e => setForm(f => ({ ...f, min_transaction: e.target.value }))} />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
