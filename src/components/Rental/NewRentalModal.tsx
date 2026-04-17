import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input, { Select, Textarea } from '../ui/Input';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { generateCode } from '../../lib/utils';
import type { PSUnit, RentalRate, Customer } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewRentalModal({ open, onClose, onSuccess }: Props) {
  const { tr } = useApp();
  const { user } = useAuth();
  const [units, setUnits] = useState<PSUnit[]>([]);
  const [rates, setRates] = useState<RentalRate[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState({
    ps_unit_id: '',
    customer_id: '',
    customer_name: 'Umum',
    rate_id: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    Promise.all([
      supabase.from('ps_units').select('*').eq('status', 'available').eq('is_active', true).order('unit_code'),
      supabase.from('rental_rates').select('*').eq('is_active', true).order('ps_type'),
      supabase.from('customers').select('id, name, phone').order('name').limit(100),
    ]).then(([u, r, c]) => {
      setUnits(u.data || []);
      setRates(r.data || []);
      setCustomers(c.data || []);
    });
  }, [open]);

  const selectedUnit = units.find(u => u.id === form.ps_unit_id);
  const filteredRates = form.ps_unit_id
    ? rates.filter(r => r.ps_type === selectedUnit?.ps_type || r.ps_type === 'all')
    : rates;
  const selectedRate = rates.find(r => r.id === form.rate_id);

  function handleUnitChange(unitId: string) {
    setForm(f => ({ ...f, ps_unit_id: unitId, rate_id: '' }));
  }

  function handleCustomerSelect(custId: string) {
    const c = customers.find(c => c.id === custId);
    setForm(f => ({ ...f, customer_id: custId, customer_name: c?.name || 'Umum' }));
  }

  async function handleSubmit() {
    if (!form.ps_unit_id) { setError('Pilih unit PS terlebih dahulu'); return; }
    if (!form.rate_id) { setError('Pilih tarif terlebih dahulu'); return; }

    setLoading(true);
    setError('');

    const now = new Date().toISOString();
    const estimatedEnd = selectedRate?.rate_type === 'package' && selectedRate.package_duration_minutes
      ? new Date(Date.now() + selectedRate.package_duration_minutes * 60000).toISOString()
      : null;

    const { error: err } = await supabase.from('rental_sessions').insert({
      session_code: generateCode('SES'),
      ps_unit_id: form.ps_unit_id,
      customer_id: form.customer_id || null,
      customer_name: form.customer_name,
      rate_id: form.rate_id,
      rate_type: selectedRate?.rate_type || 'hourly',
      start_time: now,
      estimated_end_time: estimatedEnd,
      status: 'active',
      notes: form.notes,
      operator_id: user?.id || null,
    });

    if (err) { setError(err.message); setLoading(false); return; }

    await supabase.from('ps_units').update({ status: 'in_use' }).eq('id', form.ps_unit_id);

    setLoading(false);
    setForm({ ps_unit_id: '', customer_id: '', customer_name: 'Umum', rate_id: '', notes: '' });
    onSuccess();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tr('rental.newRental')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button>
          <Button loading={loading} onClick={handleSubmit} icon={undefined}>{tr('rental.startRental')}</Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm p-3 rounded-xl">{error}</div>}

        <Select
          label={tr('rental.selectUnit')}
          value={form.ps_unit_id}
          onChange={e => handleUnitChange(e.target.value)}
        >
          <option value="">-- Pilih Unit PS --</option>
          {units.map(u => (
            <option key={u.id} value={u.id}>{u.unit_code} ({u.ps_type})</option>
          ))}
        </Select>

        {form.ps_unit_id && (
          <Select
            label={tr('rental.selectRate')}
            value={form.rate_id}
            onChange={e => setForm(f => ({ ...f, rate_id: e.target.value }))}
          >
            <option value="">-- Pilih Tarif --</option>
            {filteredRates.map(r => (
              <option key={r.id} value={r.id}>
                {r.rate_name} - {r.rate_type === 'hourly' ? `Rp ${r.price_per_hour.toLocaleString('id-ID')}/jam` : `Rp ${r.package_price.toLocaleString('id-ID')} (${r.package_duration_minutes}m)`}
              </option>
            ))}
          </Select>
        )}

        <Select
          label={tr('rental.customer')}
          value={form.customer_id}
          onChange={e => handleCustomerSelect(e.target.value)}
        >
          <option value="">-- Pelanggan Umum --</option>
          {customers.map(c => (
            <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
          ))}
        </Select>

        <Input
          label={tr('rental.customerName')}
          value={form.customer_name}
          onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))}
          placeholder="Nama pelanggan"
        />

        <Textarea
          label={tr('common.notes')}
          value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          placeholder="Catatan tambahan..."
          rows={2}
        />
      </div>
    </Modal>
  );
}
