import { useEffect, useState, useCallback } from 'react';
import { Plus, Star, User } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency, formatDate } from '../../lib/utils';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Input, { Textarea } from '../ui/Input';
import type { Customer } from '../../types';

export default function CustomerPage() {
  const { tr } = useApp();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);

  const fetchCustomers = useCallback(async () => {
    const { data } = await supabase.from('customers').select('*').order('total_spent', { ascending: false });
    setCustomers(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  );

  async function toggleMember(customer: Customer) {
    await supabase.from('customers').update({ is_member: !customer.is_member }).eq('id', customer.id);
    fetchCustomers();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={tr('common.search')}
          className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
        />
        <Button icon={<Plus size={16} />} onClick={() => setAddOpen(true)}>{tr('customers.addCustomer')}</Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(c => (
            <div key={c.id} className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <User size={18} className="text-blue-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{c.name}</p>
                      {c.is_member && <Star size={12} className="text-amber-500 fill-amber-500" />}
                    </div>
                    <p className="text-xs text-gray-400">{c.phone || 'No phone'}</p>
                  </div>
                </div>
                <Badge variant={c.is_member ? 'amber' : 'gray'}>
                  {c.is_member ? 'Member' : 'Umum'}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-3">
                <div>
                  <p className="text-xs text-gray-400">Kunjungan</p>
                  <p className="text-sm font-bold text-gray-800 dark:text-gray-200">{c.visit_count}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Poin</p>
                  <p className="text-sm font-bold text-amber-600">{c.points}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Total</p>
                  <p className="text-sm font-bold text-emerald-600">{formatCurrency(c.total_spent)}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setEditCustomer(c)}
                  className="flex-1 py-1.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 transition-colors"
                >
                  {tr('common.edit')}
                </button>
                <button
                  onClick={() => toggleMember(c)}
                  className="flex-1 py-1.5 text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-600 rounded-xl hover:bg-amber-100 transition-colors"
                >
                  {c.is_member ? 'Hapus Member' : tr('customers.makeMember')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {filtered.length === 0 && !loading && (
        <div className="text-center py-12 text-gray-400">{tr('common.noData')}</div>
      )}

      <CustomerModal
        open={addOpen || !!editCustomer}
        customer={editCustomer}
        onClose={() => { setAddOpen(false); setEditCustomer(null); }}
        onSuccess={() => { setAddOpen(false); setEditCustomer(null); fetchCustomers(); }}
      />
    </div>
  );
}

function CustomerModal({ open, customer, onClose, onSuccess }: { open: boolean; customer: Customer | null; onClose: () => void; onSuccess: () => void }) {
  const { tr } = useApp();
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', notes: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (customer) setForm({ name: customer.name, phone: customer.phone, email: customer.email, address: customer.address, notes: customer.notes });
    else setForm({ name: '', phone: '', email: '', address: '', notes: '' });
  }, [customer, open]);

  async function handleSubmit() {
    if (!form.name) return;
    setLoading(true);
    const payload = { ...form, updated_at: new Date().toISOString() };
    if (customer) await supabase.from('customers').update(payload).eq('id', customer.id);
    else await supabase.from('customers').insert(payload);
    setLoading(false);
    onSuccess();
  }

  return (
    <Modal open={open} onClose={onClose} title={customer ? 'Edit Customer' : tr('customers.addCustomer')} footer={<><Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button><Button loading={loading} onClick={handleSubmit} icon={undefined}>{tr('common.save')}</Button></>}>
      <div className="space-y-3">
        <Input label={tr('customers.name')} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nama lengkap" />
        <Input label={tr('customers.phone')} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="08xxxxxxxxx" />
        <Input label={tr('customers.email')} type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@contoh.com" />
        <Textarea label={tr('customers.address')} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} rows={2} />
        <Textarea label={tr('common.notes')} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
      </div>
    </Modal>
  );
}
