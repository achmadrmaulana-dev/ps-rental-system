import { supabase } from './supabase';
import { generateCode, todayStr } from './utils';

const firstNames = ['Budi', 'Andi', 'Siti', 'Rini', 'Joko', 'Agus', 'Dewi', 'Hendra', 'Fitri', 'Doni', 'Maya', 'Rizky', 'Putri', 'Bagas', 'Nadia'];
const lastNames = ['Santoso', 'Wijaya', 'Kusuma', 'Prasetyo', 'Rahayu', 'Setiawan', 'Wulandari', 'Hartono', 'Lestari', 'Kurniawan'];

function rnd<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function rndInt(min: number, max: number): number { return Math.floor(Math.random() * (max - min + 1)) + min; }
function rndDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - rndInt(0, daysAgo));
  return d.toISOString();
}
function rndDateStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - rndInt(0, daysAgo));
  return d.toISOString().split('T')[0];
}

export async function generateDummyData() {
  const { data: psUnits } = await supabase.from('ps_units').select('id, ps_type');
  const { data: rates } = await supabase.from('rental_rates').select('*');

  if (!psUnits?.length || !rates?.length) return;

  const customers = Array.from({ length: 20 }, (_, i) => ({
    name: `${rnd(firstNames)} ${rnd(lastNames)}`,
    phone: `08${rndInt(100000000, 999999999)}`,
    email: `user${i + 1}@email.com`,
    is_member: Math.random() > 0.5,
    points: rndInt(0, 500),
    visit_count: rndInt(1, 50),
    total_spent: rndInt(10000, 500000),
  }));

  const { data: insertedCustomers } = await supabase.from('customers').insert(customers).select('id');

  const customerIds = insertedCustomers?.map(c => c.id) || [];

  const sessions = [];
  const now = Date.now();
  for (let i = 0; i < 60; i++) {
    const unit = rnd(psUnits);
    const rate = rnd(rates.filter(r => r.ps_type === unit.ps_type || r.ps_type === 'all') || rates);
    const daysAgo = rndInt(0, 30);
    const startD = new Date(now - daysAgo * 86400000 - rndInt(0, 12) * 3600000);
    const durMin = rndInt(30, 240);
    const endD = new Date(startD.getTime() + durMin * 60000);
    const baseAmt = rate.rate_type === 'hourly'
      ? Math.ceil(durMin / 60) * Number(rate.price_per_hour)
      : Number(rate.package_price);
    const itemsAmt = rndInt(0, 50000);
    const discount = Math.random() > 0.7 ? rndInt(2000, 10000) : 0;
    const total = baseAmt + itemsAmt - discount;

    sessions.push({
      session_code: generateCode('SES'),
      ps_unit_id: unit.id,
      customer_id: Math.random() > 0.3 ? rnd(customerIds) : null,
      customer_name: Math.random() > 0.3 ? `${rnd(firstNames)} ${rnd(lastNames)}` : 'Umum',
      rate_id: rate.id,
      rate_type: rate.rate_type,
      start_time: startD.toISOString(),
      end_time: endD.toISOString(),
      duration_minutes: durMin,
      base_amount: baseAmt,
      items_amount: itemsAmt,
      discount_amount: discount,
      total_amount: total,
      paid_amount: total,
      payment_method: rnd(['cash', 'transfer', 'qris']),
      status: 'completed',
    });
  }

  await supabase.from('rental_sessions').insert(sessions);

  const incomeCategories = ['Rental PS', 'Makanan & Minuman', 'Lainnya'];
  const expenseCategories = ['Listrik / Token', 'Gaji Karyawan', 'Maintenance PS', 'Pembelian Stok', 'Sewa Tempat', 'Lainnya'];

  const cashEntries = [];
  for (let i = 0; i < 40; i++) {
    const isIncome = Math.random() > 0.3;
    cashEntries.push({
      transaction_type: isIncome ? 'income' : 'expense',
      category: isIncome ? rnd(incomeCategories) : rnd(expenseCategories),
      description: isIncome ? 'Pendapatan rental' : 'Pengeluaran operasional',
      amount: rndInt(5000, 500000),
      payment_method: rnd(['cash', 'transfer']),
      transaction_date: rndDateStr(30),
    });
  }
  await supabase.from('cash_transactions').insert(cashEntries);

  const debtEntries = [
    { debt_type: 'receivable', party_name: `${rnd(firstNames)} ${rnd(lastNames)}`, party_phone: `08${rndInt(100000000, 999999999)}`, description: 'Hutang sewa PS belum lunas', original_amount: rndInt(20000, 100000), paid_amount: 0, remaining_amount: rndInt(20000, 100000), due_date: rndDateStr(10), status: 'unpaid' },
    { debt_type: 'payable', party_name: 'Toko Elektronik Maju', party_phone: '0211234567', description: 'Beli stik PS4 baru', original_amount: 700000, paid_amount: 350000, remaining_amount: 350000, due_date: rndDateStr(5), status: 'partial' },
    { debt_type: 'payable', party_name: 'Supplier Snack', party_phone: '0218765432', description: 'Stok makanan & minuman', original_amount: 500000, paid_amount: 500000, remaining_amount: 0, due_date: null, status: 'paid' },
    { debt_type: 'receivable', party_name: `${rnd(firstNames)} ${rnd(lastNames)}`, party_phone: `08${rndInt(100000000, 999999999)}`, description: 'Utang rental PS5 3 jam', original_amount: 36000, paid_amount: 0, remaining_amount: 36000, due_date: rndDateStr(3), status: 'unpaid' },
  ];
  await supabase.from('debts').insert(debtEntries);

  const bookings = Array.from({ length: 10 }, () => {
    const unit = rnd(psUnits);
    const d = new Date();
    d.setDate(d.getDate() + rndInt(1, 14));
    const startH = rndInt(10, 20);
    const dur = rndInt(1, 3);
    return {
      booking_code: generateCode('BK'),
      ps_unit_id: unit.id,
      customer_name: `${rnd(firstNames)} ${rnd(lastNames)}`,
      customer_phone: `08${rndInt(100000000, 999999999)}`,
      booking_date: d.toISOString().split('T')[0],
      start_time: `${String(startH).padStart(2, '0')}:00`,
      end_time: `${String(startH + dur).padStart(2, '0')}:00`,
      duration_minutes: dur * 60,
      deposit_amount: rndInt(5000, 20000),
      status: rnd(['confirmed', 'confirmed', 'confirmed', 'cancelled']),
    };
  });
  await supabase.from('bookings').insert(bookings);

  const today = todayStr();
  const shifts = [
    { shift_name: 'Shift Pagi', opening_cash: 100000, closing_cash: 450000, total_income: 380000, total_expense: 30000, total_transactions: 12, status: 'closed', opened_at: `${today}T07:00:00`, closed_at: `${today}T14:00:00` },
    { shift_name: 'Shift Sore', opening_cash: 450000, total_income: 0, total_expense: 0, total_transactions: 0, status: 'open', opened_at: `${today}T14:00:00` },
  ];
  await supabase.from('shifts').insert(shifts);
}
