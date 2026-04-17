import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input, { Select } from '../ui/Input';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatCurrency, elapsedMinutes, formatDuration } from '../../lib/utils';
import type { RentalSession, PSUnit, RentalRate, Promotion } from '../../types';

interface SessionWithUnit extends RentalSession {
  ps_units: PSUnit;
}

interface Props {
  session: SessionWithUnit;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CheckoutModal({ session, onClose, onSuccess }: Props) {
  const { tr } = useApp();
  const [rate, setRate] = useState<RentalRate | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<Promotion | null>(null);
  const [promoError, setPromoError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const elapsed = elapsedMinutes(session.start_time);
  const hours = Math.ceil(elapsed / 60) || 1;

  const baseAmount = rate
    ? rate.rate_type === 'hourly'
      ? hours * Number(rate.price_per_hour)
      : Number(rate.package_price)
    : session.base_amount;

  const discountAmount = appliedPromo
    ? appliedPromo.discount_type === 'percentage'
      ? Math.min((baseAmount + session.items_amount) * appliedPromo.discount_value / 100, appliedPromo.max_discount || Infinity)
      : appliedPromo.discount_value
    : 0;

  const totalAmount = Math.max(0, baseAmount + session.items_amount - discountAmount);
  const paid = parseFloat(paidAmount) || 0;
  const change = paid - totalAmount;

  useEffect(() => {
    if (session.rate_id) {
      supabase.from('rental_rates').select('*').eq('id', session.rate_id).maybeSingle().then(({ data }) => setRate(data));
    }
    supabase.from('promotions').select('*').eq('is_active', true).then(({ data }) => setPromotions(data || []));
  }, [session.rate_id]);

  function applyPromo() {
    setPromoError('');
    const promo = promotions.find(p => p.promo_code?.toLowerCase() === promoCode.toLowerCase());
    if (!promo) { setPromoError('Kode promo tidak valid'); return; }
    if (totalAmount < (promo.min_transaction || 0)) { setPromoError(`Minimum transaksi ${formatCurrency(promo.min_transaction)}`); return; }
    setAppliedPromo(promo);
  }

  async function handleCheckout() {
    setLoading(true);

    const now = new Date().toISOString();
    const { error } = await supabase.from('rental_sessions').update({
      status: 'completed',
      end_time: now,
      duration_minutes: elapsed,
      base_amount: baseAmount,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      paid_amount: paid || totalAmount,
      payment_method: paymentMethod,
      updated_at: now,
    }).eq('id', session.id);

    if (error) { setLoading(false); return; }

    await supabase.from('ps_units').update({ status: 'available' }).eq('id', session.ps_unit_id);

    await supabase.from('cash_transactions').insert({
      transaction_type: 'income',
      category: 'Rental PS',
      description: `Rental ${session.ps_units?.unit_code} - ${session.customer_name} (${session.session_code})`,
      amount: totalAmount,
      payment_method: paymentMethod,
      reference_id: session.id,
      reference_type: 'rental_session',
      transaction_date: now.split('T')[0],
    });

    setLoading(false);
    onSuccess();
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={tr('rental.confirmCheckout')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{tr('common.cancel')}</Button>
          <Button loading={loading} variant="success" onClick={handleCheckout} icon={undefined}>
            Selesaikan & Bayar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-gray-400 text-xs">Unit</p>
              <p className="font-semibold text-gray-800 dark:text-gray-200">{session.ps_units?.unit_code}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Pelanggan</p>
              <p className="font-semibold text-gray-800 dark:text-gray-200">{session.customer_name}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Durasi</p>
              <p className="font-semibold text-blue-600">{formatDuration(elapsed)}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Item Tambahan</p>
              <p className="font-semibold text-amber-600">{formatCurrency(session.items_amount)}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Input
            value={promoCode}
            onChange={e => setPromoCode(e.target.value)}
            placeholder={tr('rental.promoCode')}
            className="flex-1"
          />
          <Button variant="secondary" onClick={applyPromo} size="md">{tr('rental.applyPromo')}</Button>
        </div>
        {promoError && <p className="text-xs text-red-500">{promoError}</p>}
        {appliedPromo && (
          <p className="text-xs text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2 rounded-lg">
            Promo "{appliedPromo.promo_name}" diterapkan! Hemat {appliedPromo.discount_type === 'percentage' ? `${appliedPromo.discount_value}%` : formatCurrency(appliedPromo.discount_value)}
          </p>
        )}

        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Biaya Rental</span>
            <span className="font-medium text-gray-800 dark:text-gray-200">{formatCurrency(baseAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Item Tambahan</span>
            <span className="font-medium text-gray-800 dark:text-gray-200">{formatCurrency(session.items_amount)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Diskon</span>
              <span>-{formatCurrency(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-200 dark:border-gray-600 pt-2 font-bold">
            <span className="text-gray-800 dark:text-white">TOTAL</span>
            <span className="text-blue-600 text-lg">{formatCurrency(totalAmount)}</span>
          </div>
        </div>

        <Select
          label={tr('rental.paymentMethod')}
          value={paymentMethod}
          onChange={e => setPaymentMethod(e.target.value)}
        >
          <option value="cash">{tr('common.cash')}</option>
          <option value="transfer">{tr('common.transfer')}</option>
          <option value="qris">{tr('common.qris')}</option>
          <option value="debit">{tr('common.debit')}</option>
        </Select>

        <Input
          label={tr('rental.paidAmount')}
          type="number"
          value={paidAmount}
          onChange={e => setPaidAmount(e.target.value)}
          placeholder={String(totalAmount)}
        />

        {paid > 0 && (
          <div className={`flex justify-between items-center px-4 py-3 rounded-xl text-sm font-semibold ${change >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' : 'bg-red-50 dark:bg-red-900/20 text-red-600'}`}>
            <span>{tr('rental.change')}</span>
            <span>{change >= 0 ? formatCurrency(change) : `Kurang ${formatCurrency(-change)}`}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}
