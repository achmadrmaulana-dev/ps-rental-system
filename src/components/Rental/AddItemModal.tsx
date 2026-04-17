import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Select } from '../ui/Input';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency } from '../../lib/utils';
import type { RentalSession, PSUnit, MenuItem } from '../../types';

interface SessionWithUnit extends RentalSession {
  ps_units: PSUnit;
}

interface Props {
  session: SessionWithUnit;
  onClose: () => void;
  onSuccess: () => void;
}

interface CartItem {
  menuItem: MenuItem;
  qty: number;
}

export default function AddItemModal({ session, onClose, onSuccess }: Props) {
  const { tr } = useApp();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.from('menu_items').select('*').eq('is_active', true).gt('stock', 0).order('category').then(({ data }) => {
      setMenuItems(data || []);
    });
  }, []);

  function addToCart() {
    const item = menuItems.find(m => m.id === selectedId);
    if (!item) return;
    setCart(c => {
      const existing = c.find(x => x.menuItem.id === item.id);
      if (existing) return c.map(x => x.menuItem.id === item.id ? { ...x, qty: x.qty + qty } : x);
      return [...c, { menuItem: item, qty }];
    });
    setSelectedId('');
    setQty(1);
  }

  function removeFromCart(id: string) {
    setCart(c => c.filter(x => x.menuItem.id !== id));
  }

  const total = cart.reduce((s, x) => s + x.menuItem.price * x.qty, 0);

  async function handleSave() {
    if (cart.length === 0) return;
    setLoading(true);

    const items = cart.map(x => ({
      session_id: session.id,
      menu_item_id: x.menuItem.id,
      item_name: x.menuItem.name,
      quantity: x.qty,
      unit_price: x.menuItem.price,
      total_price: x.menuItem.price * x.qty,
    }));

    await supabase.from('rental_session_items').insert(items);
    await supabase.from('rental_sessions').update({
      items_amount: session.items_amount + total,
    }).eq('id', session.id);

    for (const x of cart) {
      await supabase.from('menu_items').update({ stock: x.menuItem.stock - x.qty }).eq('id', x.menuItem.id);
    }

    setLoading(false);
    onSuccess();
  }

  const grouped = menuItems.reduce((acc, m) => {
    if (!acc[m.category]) acc[m.category] = [];
    acc[m.category].push(m);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={`${tr('rental.addExtras')} - ${session.ps_units?.unit_code}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button>
          <Button loading={loading} disabled={cart.length === 0} onClick={handleSave} icon={undefined}>
            Simpan ({formatCurrency(total)})
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Pilih Item</h4>
          <div className="space-y-2 mb-3">
            <Select value={selectedId} onChange={e => setSelectedId(e.target.value)}>
              <option value="">-- Pilih Item --</option>
              {Object.entries(grouped).map(([cat, items]) => (
                <optgroup key={cat} label={cat.charAt(0).toUpperCase() + cat.slice(1)}>
                  {items.map(m => (
                    <option key={m.id} value={m.id}>{m.name} - {formatCurrency(m.price)} (Stok: {m.stock})</option>
                  ))}
                </optgroup>
              ))}
            </Select>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={qty}
                onChange={e => setQty(parseInt(e.target.value) || 1)}
                className="w-20 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button onClick={addToCart} disabled={!selectedId} className="flex-1" icon={undefined}>+ Tambah</Button>
            </div>
          </div>

          <div className="space-y-1 max-h-48 overflow-y-auto">
            {menuItems.slice(0, 12).map(item => (
              <button
                key={item.id}
                onClick={() => { setSelectedId(item.id); }}
                className="w-full flex items-center justify-between px-3 py-2 text-sm bg-gray-50 dark:bg-gray-700/50 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-colors text-left"
              >
                <span className="text-gray-700 dark:text-gray-300">{item.name}</span>
                <span className="text-blue-600 dark:text-blue-400 font-medium">{formatCurrency(item.price)}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Keranjang</h4>
          {cart.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">Belum ada item</p>
          ) : (
            <div className="space-y-2">
              {cart.map(x => (
                <div key={x.menuItem.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{x.menuItem.name}</p>
                    <p className="text-xs text-gray-400">{x.qty} x {formatCurrency(x.menuItem.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-blue-600">{formatCurrency(x.menuItem.price * x.qty)}</span>
                    <button onClick={() => removeFromCart(x.menuItem.id)} className="text-red-400 hover:text-red-500 text-xs">✕</button>
                  </div>
                </div>
              ))}
              <div className="flex justify-between items-center px-3 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-xl font-semibold">
                <span className="text-gray-700 dark:text-gray-300">Total</span>
                <span className="text-blue-600">{formatCurrency(total)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
