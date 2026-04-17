import { useEffect, useState, useCallback } from 'react';
import { Plus, AlertTriangle, Package } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency, formatDate } from '../../lib/utils';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Input, { Select, Textarea } from '../ui/Input';
import type { InventoryItem } from '../../types';

export default function InventoryPage() {
  const { tr } = useApp();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [search, setSearch] = useState('');

  const fetchItems = useCallback(async () => {
    const { data } = await supabase.from('inventory_items').select('*').order('category').order('name');
    setItems(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const filtered = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase()));
  const lowStock = items.filter(i => i.stock <= i.min_stock);

  return (
    <div className="space-y-6">
      {lowStock.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-800 dark:text-amber-400 font-semibold text-sm">{tr('inventory.lowStockAlert')}</p>
            <p className="text-amber-600 dark:text-amber-500 text-xs mt-1">
              {lowStock.map(i => i.name).join(', ')}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={tr('common.search')}
          className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
        />
        <Button icon={<Plus size={16} />} onClick={() => setAddOpen(true)}>{tr('inventory.addItem')}</Button>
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
                {['Nama', 'Kategori', 'Stok', 'Min Stok', 'Satuan', 'Harga Beli', 'Harga Jual', 'Supplier', 'Update', 'Aksi'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.map(item => (
                <tr key={item.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/30 ${item.stock <= item.min_stock ? 'bg-amber-50/30 dark:bg-amber-900/10' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {item.stock <= item.min_stock && <AlertTriangle size={14} className="text-amber-500" />}
                      <span className="font-medium text-gray-800 dark:text-gray-200">{item.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 capitalize">{item.category}</td>
                  <td className="px-4 py-3">
                    <span className={`font-semibold ${item.stock <= item.min_stock ? 'text-red-500' : 'text-gray-800 dark:text-gray-200'}`}>
                      {item.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{item.min_stock}</td>
                  <td className="px-4 py-3 text-gray-500">{item.unit}</td>
                  <td className="px-4 py-3 text-gray-600">{formatCurrency(item.buy_price)}</td>
                  <td className="px-4 py-3 text-emerald-600">{formatCurrency(item.sell_price)}</td>
                  <td className="px-4 py-3 text-gray-500">{item.supplier || '-'}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDate(item.updated_at)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => setEditItem(item)} className="text-xs text-blue-500 hover:text-blue-600 px-2 py-1 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                      {tr('common.edit')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <InventoryModal
        open={addOpen || !!editItem}
        item={editItem}
        onClose={() => { setAddOpen(false); setEditItem(null); }}
        onSuccess={() => { setAddOpen(false); setEditItem(null); fetchItems(); }}
      />
    </div>
  );
}

function InventoryModal({ open, item, onClose, onSuccess }: { open: boolean; item: InventoryItem | null; onClose: () => void; onSuccess: () => void }) {
  const { tr } = useApp();
  const [form, setForm] = useState({ name: '', category: 'other', unit: 'pcs', stock: '', min_stock: '', buy_price: '', sell_price: '', supplier: '', notes: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (item) setForm({ name: item.name, category: item.category, unit: item.unit, stock: String(item.stock), min_stock: String(item.min_stock), buy_price: String(item.buy_price), sell_price: String(item.sell_price), supplier: item.supplier, notes: item.notes });
    else setForm({ name: '', category: 'other', unit: 'pcs', stock: '', min_stock: '', buy_price: '', sell_price: '', supplier: '', notes: '' });
  }, [item, open]);

  async function handleSubmit() {
    setLoading(true);
    const payload = { name: form.name, category: form.category, unit: form.unit, stock: parseInt(form.stock) || 0, min_stock: parseInt(form.min_stock) || 0, buy_price: parseFloat(form.buy_price) || 0, sell_price: parseFloat(form.sell_price) || 0, supplier: form.supplier, notes: form.notes, updated_at: new Date().toISOString() };
    if (item) await supabase.from('inventory_items').update(payload).eq('id', item.id);
    else await supabase.from('inventory_items').insert(payload);
    setLoading(false);
    onSuccess();
  }

  return (
    <Modal open={open} onClose={onClose} title={item ? tr('common.edit') + ' Item' : tr('inventory.addItem')} footer={<><Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button><Button loading={loading} onClick={handleSubmit} icon={undefined}>{tr('common.save')}</Button></>}>
      <div className="space-y-3">
        <Input label={tr('inventory.itemName')} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        <div className="grid grid-cols-2 gap-3">
          <Select label={tr('inventory.category')} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
            {['food', 'drink', 'equipment', 'supplies', 'utilities', 'other'].map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Input label={tr('inventory.unit')} value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label={tr('inventory.stock')} type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} />
          <Input label={tr('inventory.minStock')} type="number" value={form.min_stock} onChange={e => setForm(f => ({ ...f, min_stock: e.target.value }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label={tr('inventory.buyPrice')} type="number" value={form.buy_price} onChange={e => setForm(f => ({ ...f, buy_price: e.target.value }))} />
          <Input label={tr('inventory.sellPrice')} type="number" value={form.sell_price} onChange={e => setForm(f => ({ ...f, sell_price: e.target.value }))} />
        </div>
        <Input label={tr('inventory.supplier')} value={form.supplier} onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))} />
        <Textarea label={tr('common.notes')} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
      </div>
    </Modal>
  );
}
