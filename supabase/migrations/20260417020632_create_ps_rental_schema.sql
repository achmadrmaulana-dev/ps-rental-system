
/*
  # PlayStation Rental Management System - Complete Schema

  ## Overview
  Full database schema for PS Rental business management system

  ## Tables Created
  1. `profiles` - User profiles with roles (admin, kasir, owner, staff)
  2. `ps_units` - PlayStation units available for rental
  3. `rental_rates` - Pricing by type (per hour, package)
  4. `customers` - Customer data with member status and points
  5. `rental_sessions` - Active and completed rental transactions
  6. `rental_session_items` - Extra items (snacks, accessories) added to rental
  7. `menu_items` - Snacks, drinks, and accessories for sale
  8. `cash_transactions` - All cash in/out entries
  9. `inventory_items` - Stock management
  10. `debts` - Accounts receivable and payable
  11. `shifts` - Shift management (open/close)
  12. `bookings` - Advance bookings for PS units
  13. `activity_logs` - Audit trail for all user actions
  14. `promotions` - Discounts and promotional pricing

  ## Security
  - RLS enabled on all tables
  - Role-based access via profiles table
*/

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'kasir' CHECK (role IN ('admin', 'kasir', 'owner', 'staff')),
  phone text DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins and owners can read all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role IN ('admin', 'owner')
    )
  );

CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- PS Units
CREATE TABLE IF NOT EXISTS ps_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_name text NOT NULL,
  unit_code text NOT NULL UNIQUE,
  ps_type text NOT NULL DEFAULT 'PS4' CHECK (ps_type IN ('PS1','PS2','PS3','PS4','PS5')),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','in_use','maintenance','inactive')),
  description text DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE ps_units ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read ps_units"
  ON ps_units FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage ps_units"
  ON ps_units FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

CREATE POLICY "Admins can update ps_units"
  ON ps_units FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

-- Rental Rates
CREATE TABLE IF NOT EXISTS rental_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rate_name text NOT NULL,
  rate_type text NOT NULL DEFAULT 'hourly' CHECK (rate_type IN ('hourly','package')),
  ps_type text DEFAULT 'all',
  price_per_hour numeric(10,2) DEFAULT 0,
  package_duration_minutes integer DEFAULT 0,
  package_price numeric(10,2) DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE rental_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read rates"
  ON rental_rates FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage rates"
  ON rental_rates FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

CREATE POLICY "Admins can update rates"
  ON rental_rates FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

-- Customers
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text DEFAULT '',
  email text DEFAULT '',
  address text DEFAULT '',
  is_member boolean DEFAULT false,
  points integer DEFAULT 0,
  total_spent numeric(12,2) DEFAULT 0,
  visit_count integer DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read customers"
  ON customers FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can insert customers"
  ON customers FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated can update customers"
  ON customers FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Menu Items (snacks, drinks, accessories)
CREATE TABLE IF NOT EXISTS menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'food' CHECK (category IN ('food','drink','accessory','other')),
  price numeric(10,2) NOT NULL DEFAULT 0,
  cost_price numeric(10,2) DEFAULT 0,
  stock integer DEFAULT 0,
  min_stock integer DEFAULT 5,
  unit text DEFAULT 'pcs',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read menu_items"
  ON menu_items FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage menu_items"
  ON menu_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

CREATE POLICY "Authenticated can update menu_items"
  ON menu_items FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Rental Sessions
CREATE TABLE IF NOT EXISTS rental_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_code text NOT NULL UNIQUE,
  ps_unit_id uuid NOT NULL REFERENCES ps_units(id),
  customer_id uuid REFERENCES customers(id),
  customer_name text DEFAULT 'Umum',
  rate_id uuid REFERENCES rental_rates(id),
  rate_type text NOT NULL DEFAULT 'hourly',
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz,
  estimated_end_time timestamptz,
  duration_minutes integer DEFAULT 0,
  base_amount numeric(10,2) DEFAULT 0,
  items_amount numeric(10,2) DEFAULT 0,
  discount_amount numeric(10,2) DEFAULT 0,
  total_amount numeric(10,2) DEFAULT 0,
  paid_amount numeric(10,2) DEFAULT 0,
  payment_method text DEFAULT 'cash' CHECK (payment_method IN ('cash','transfer','qris','debit')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled','pending_payment')),
  notes text DEFAULT '',
  operator_id uuid REFERENCES profiles(id),
  shift_id uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE rental_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read rental_sessions"
  ON rental_sessions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can insert rental_sessions"
  ON rental_sessions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated can update rental_sessions"
  ON rental_sessions FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Rental Session Items
CREATE TABLE IF NOT EXISTS rental_session_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES rental_sessions(id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES menu_items(id),
  item_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  total_price numeric(10,2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE rental_session_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read session_items"
  ON rental_session_items FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can insert session_items"
  ON rental_session_items FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated can update session_items"
  ON rental_session_items FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Cash Transactions
CREATE TABLE IF NOT EXISTS cash_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_type text NOT NULL CHECK (transaction_type IN ('income','expense')),
  category text NOT NULL,
  description text NOT NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  payment_method text DEFAULT 'cash',
  reference_id uuid,
  reference_type text DEFAULT '',
  operator_id uuid REFERENCES profiles(id),
  shift_id uuid,
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cash_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read cash_transactions"
  ON cash_transactions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can insert cash_transactions"
  ON cash_transactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can update cash_transactions"
  ON cash_transactions FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

-- Inventory Items
CREATE TABLE IF NOT EXISTS inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'other',
  unit text DEFAULT 'pcs',
  stock integer DEFAULT 0,
  min_stock integer DEFAULT 0,
  buy_price numeric(10,2) DEFAULT 0,
  sell_price numeric(10,2) DEFAULT 0,
  supplier text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read inventory"
  ON inventory_items FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can manage inventory"
  ON inventory_items FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated can update inventory"
  ON inventory_items FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Debts (Hutang & Piutang)
CREATE TABLE IF NOT EXISTS debts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  debt_type text NOT NULL CHECK (debt_type IN ('receivable','payable')),
  party_name text NOT NULL,
  party_phone text DEFAULT '',
  description text NOT NULL,
  original_amount numeric(12,2) NOT NULL DEFAULT 0,
  paid_amount numeric(12,2) DEFAULT 0,
  remaining_amount numeric(12,2) DEFAULT 0,
  due_date date,
  status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','partial','paid')),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE debts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read debts"
  ON debts FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can manage debts"
  ON debts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated can update debts"
  ON debts FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Shifts
CREATE TABLE IF NOT EXISTS shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_name text NOT NULL,
  operator_id uuid REFERENCES profiles(id),
  opening_cash numeric(10,2) DEFAULT 0,
  closing_cash numeric(10,2),
  total_income numeric(10,2) DEFAULT 0,
  total_expense numeric(10,2) DEFAULT 0,
  total_transactions integer DEFAULT 0,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  opened_at timestamptz DEFAULT now(),
  closed_at timestamptz,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read shifts"
  ON shifts FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can manage shifts"
  ON shifts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated can update shifts"
  ON shifts FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Bookings
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code text NOT NULL UNIQUE,
  ps_unit_id uuid REFERENCES ps_units(id),
  customer_id uuid REFERENCES customers(id),
  customer_name text NOT NULL,
  customer_phone text DEFAULT '',
  booking_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  duration_minutes integer DEFAULT 60,
  deposit_amount numeric(10,2) DEFAULT 0,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled','completed','no_show')),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read bookings"
  ON bookings FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated can manage bookings"
  ON bookings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated can update bookings"
  ON bookings FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Activity Logs
CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id),
  action text NOT NULL,
  module text NOT NULL,
  description text DEFAULT '',
  old_data jsonb,
  new_data jsonb,
  ip_address text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read activity_logs"
  ON activity_logs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

CREATE POLICY "Authenticated can insert activity_logs"
  ON activity_logs FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- Promotions
CREATE TABLE IF NOT EXISTS promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promo_name text NOT NULL,
  promo_code text UNIQUE,
  discount_type text NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage','fixed')),
  discount_value numeric(10,2) NOT NULL DEFAULT 0,
  min_transaction numeric(10,2) DEFAULT 0,
  max_discount numeric(10,2) DEFAULT 0,
  start_date date,
  end_date date,
  usage_limit integer DEFAULT 0,
  usage_count integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read promotions"
  ON promotions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage promotions"
  ON promotions FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

CREATE POLICY "Admins can update promotions"
  ON promotions FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','owner')));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_rental_sessions_status ON rental_sessions(status);
CREATE INDEX IF NOT EXISTS idx_rental_sessions_start_time ON rental_sessions(start_time);
CREATE INDEX IF NOT EXISTS idx_rental_sessions_ps_unit ON rental_sessions(ps_unit_id);
CREATE INDEX IF NOT EXISTS idx_cash_transactions_date ON cash_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_cash_transactions_type ON cash_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_debts_status ON debts(status);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'kasir')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
