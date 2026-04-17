export type UserRole = 'admin' | 'kasir' | 'owner' | 'staff';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  phone: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type PSType = 'PS1' | 'PS2' | 'PS3' | 'PS4' | 'PS5';
export type UnitStatus = 'available' | 'in_use' | 'maintenance' | 'inactive';

export interface PSUnit {
  id: string;
  unit_name: string;
  unit_code: string;
  ps_type: PSType;
  status: UnitStatus;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RentalRate {
  id: string;
  rate_name: string;
  rate_type: 'hourly' | 'package';
  ps_type: string;
  price_per_hour: number;
  package_duration_minutes: number;
  package_price: number;
  is_active: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  is_member: boolean;
  points: number;
  total_spent: number;
  visit_count: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type MenuCategory = 'food' | 'drink' | 'accessory' | 'other';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  cost_price: number;
  stock: number;
  min_stock: number;
  unit: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type SessionStatus = 'active' | 'completed' | 'cancelled' | 'pending_payment';

export interface RentalSession {
  id: string;
  session_code: string;
  ps_unit_id: string;
  customer_id: string | null;
  customer_name: string;
  rate_id: string | null;
  rate_type: 'hourly' | 'package';
  start_time: string;
  end_time: string | null;
  estimated_end_time: string | null;
  duration_minutes: number;
  base_amount: number;
  items_amount: number;
  discount_amount: number;
  total_amount: number;
  paid_amount: number;
  payment_method: string;
  status: SessionStatus;
  notes: string;
  operator_id: string | null;
  shift_id: string | null;
  created_at: string;
  updated_at: string;
  ps_units?: PSUnit;
  rental_session_items?: RentalSessionItem[];
}

export interface RentalSessionItem {
  id: string;
  session_id: string;
  menu_item_id: string | null;
  item_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

export type TransactionType = 'income' | 'expense';

export interface CashTransaction {
  id: string;
  transaction_type: TransactionType;
  category: string;
  description: string;
  amount: number;
  payment_method: string;
  reference_id: string | null;
  reference_type: string;
  operator_id: string | null;
  shift_id: string | null;
  transaction_date: string;
  notes: string;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  min_stock: number;
  buy_price: number;
  sell_price: number;
  supplier: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type DebtType = 'receivable' | 'payable';
export type DebtStatus = 'unpaid' | 'partial' | 'paid';

export interface Debt {
  id: string;
  debt_type: DebtType;
  party_name: string;
  party_phone: string;
  description: string;
  original_amount: number;
  paid_amount: number;
  remaining_amount: number;
  due_date: string | null;
  status: DebtStatus;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type ShiftStatus = 'open' | 'closed';

export interface Shift {
  id: string;
  shift_name: string;
  operator_id: string | null;
  opening_cash: number;
  closing_cash: number | null;
  total_income: number;
  total_expense: number;
  total_transactions: number;
  status: ShiftStatus;
  opened_at: string;
  closed_at: string | null;
  notes: string;
  created_at: string;
  profiles?: Profile;
}

export interface Booking {
  id: string;
  booking_code: string;
  ps_unit_id: string | null;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  deposit_amount: number;
  status: 'confirmed' | 'cancelled' | 'completed' | 'no_show';
  notes: string;
  created_at: string;
  ps_units?: PSUnit;
}

export interface Promotion {
  id: string;
  promo_name: string;
  promo_code: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_transaction: number;
  max_discount: number;
  start_date: string | null;
  end_date: string | null;
  usage_limit: number;
  usage_count: number;
  is_active: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string | null;
  action: string;
  module: string;
  description: string;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  ip_address: string;
  created_at: string;
  profiles?: Profile;
}

export type AppLanguage = 'id' | 'en';
export type ViewMode = 'web' | 'mobile';
export type AppTheme = 'light' | 'dark';

export type ActivePage =
  | 'dashboard'
  | 'rental'
  | 'finance'
  | 'inventory'
  | 'customers'
  | 'debts'
  | 'reports'
  | 'masterdata'
  | 'users'
  | 'shifts'
  | 'bookings'
  | 'notifications'
  | 'backup';
