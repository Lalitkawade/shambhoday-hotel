-- ============================================================================
-- Hotel Shambhoday (हॉटेल शंभोदय) - Combined Production Schema, Seed & Hardened RLS
-- (Or run modular files 01_schema.sql -> 02_seed_data.sql -> 03_rls_policies.sql)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Staff Users (PINs stored as bcrypt hashes via pgcrypto, never plaintext)
CREATE TABLE IF NOT EXISTS public.staff_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('waiter', 'kitchen', 'counter', 'admin')),
  pin_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'staff_users' AND column_name = 'pin_code'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'staff_users' AND column_name = 'pin_hash'
    ) THEN
      ALTER TABLE public.staff_users ADD COLUMN pin_hash TEXT;
    END IF;
    UPDATE public.staff_users
    SET pin_hash = extensions.crypt(pin_code, extensions.gen_salt('bf'))
    WHERE pin_hash IS NULL AND pin_code IS NOT NULL;
    ALTER TABLE public.staff_users DROP COLUMN pin_code;
  END IF;
END $$;

ALTER TABLE public.staff_users DROP CONSTRAINT IF EXISTS staff_users_role_check;
ALTER TABLE public.staff_users ADD CONSTRAINT staff_users_role_check
  CHECK (role IN ('waiter', 'kitchen', 'counter', 'admin'));

-- 2. Restaurant Tables (Floor Plan: A1-A4, B1-B5, C1-C5, D1-D2 + Parcel)
CREATE TABLE IF NOT EXISTS public.restaurant_tables (
  id INTEGER PRIMARY KEY,
  table_number INTEGER NOT NULL UNIQUE,
  label TEXT NOT NULL,
  label_mr TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'billing')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.restaurant_tables (id, table_number, label, label_mr, capacity, status)
VALUES
  (1, 1, 'A1', 'टेबल A1', 4, 'available'),
  (2, 2, 'A2', 'टेबल A2', 4, 'available'),
  (3, 3, 'A3', 'टेबल A3', 4, 'available'),
  (4, 4, 'A4', 'टेबल A4', 4, 'available'),
  (5, 5, 'B1', 'टेबल B1', 4, 'available'),
  (6, 6, 'B2', 'टेबल B2', 4, 'available'),
  (7, 7, 'B3', 'टेबल B3', 4, 'available'),
  (8, 8, 'B4', 'टेबल B4', 4, 'available'),
  (9, 9, 'B5', 'टेबल B5', 4, 'available'),
  (10, 10, 'C1', 'टेबल C1', 4, 'available'),
  (11, 11, 'C2', 'टेबल C2', 4, 'available'),
  (12, 12, 'C3', 'टेबल C3', 4, 'available'),
  (13, 13, 'C4', 'टेबल C4', 4, 'available'),
  (14, 14, 'C5', 'टेबल C5', 4, 'available'),
  (15, 15, 'D1', 'टेबल D1', 4, 'available'),
  (16, 16, 'D2', 'टेबल D2', 4, 'available'),
  (99, 99, 'Parcel', 'पार्सल', 1, 'available')
ON CONFLICT (id) DO UPDATE SET
  table_number = EXCLUDED.table_number,
  label = EXCLUDED.label,
  label_mr = EXCLUDED.label_mr;

-- 3. Completed Bills
CREATE TABLE IF NOT EXISTS public.bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_number TEXT NOT NULL UNIQUE,
  table_id INTEGER NOT NULL REFERENCES public.restaurant_tables(id),
  table_label TEXT NOT NULL,
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'card')),
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid')),
  cashier_name TEXT NOT NULL DEFAULT 'Counter',
  items_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Orders / KOTs
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kot_number SERIAL,
  table_id INTEGER NOT NULL REFERENCES public.restaurant_tables(id),
  table_label TEXT NOT NULL,
  waiter_name TEXT NOT NULL DEFAULT 'Waiter',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'done', 'served', 'paid', 'cancelled')),
  notes TEXT DEFAULT '',
  bill_id UUID REFERENCES public.bills(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Order Line Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  category TEXT NOT NULL,
  variant TEXT NOT NULL DEFAULT 'Regular' CHECK (variant IN ('Regular', 'Half', 'Full')),
  unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  is_mrp BOOLEAN NOT NULL DEFAULT false,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Stock Inventory (Admin Portal)
CREATE TABLE IF NOT EXISTS public.stock_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_mr TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Groceries & Spices',
  unit TEXT NOT NULL DEFAULT 'kg',
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 0,
  min_quantity NUMERIC(10, 2) NOT NULL DEFAULT 5,
  unit_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Expenses Ledger (Admin Portal)
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other',
  amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'card')),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT DEFAULT '',
  recorded_by TEXT NOT NULL DEFAULT 'Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_table_status ON public.orders(table_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders(status, created_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_bills_created_at ON public.bills(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(expense_date DESC);

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_tables_updated_at ON public.restaurant_tables;
CREATE TRIGGER trg_tables_updated_at
  BEFORE UPDATE ON public.restaurant_tables
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_stock_updated_at ON public.stock_items;
CREATE TRIGGER trg_stock_updated_at
  BEFORE UPDATE ON public.stock_items
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Admin check & secure PIN RPCs
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.role() = 'authenticated'
    AND NOT EXISTS (
      SELECT 1
      FROM public.staff_users s
      WHERE lower(s.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
        AND s.role <> 'admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.verify_staff_pin(
  p_email TEXT,
  p_role TEXT DEFAULT NULL,
  p_pin TEXT DEFAULT ''
)
RETURNS TABLE (
  id UUID,
  email TEXT,
  display_name TEXT,
  role TEXT,
  is_active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN QUERY
  SELECT s.id, s.email, s.display_name, s.role, s.is_active
  FROM public.staff_users s
  WHERE lower(s.email) = lower(trim(p_email))
    AND (p_role IS NULL OR s.role = p_role)
    AND s.is_active = true
    AND s.pin_hash = extensions.crypt(trim(p_pin), s.pin_hash)
  LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_staff_accounts()
RETURNS TABLE (
  id UUID,
  email TEXT,
  display_name TEXT,
  role TEXT,
  is_active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only authenticated Admin users can list staff accounts.';
  END IF;

  RETURN QUERY
  SELECT s.id, s.email, s.display_name, s.role, s.is_active
  FROM public.staff_users s
  ORDER BY s.role ASC, s.display_name ASC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_upsert_staff_account(
  p_id UUID DEFAULT NULL,
  p_email TEXT DEFAULT '',
  p_display_name TEXT DEFAULT '',
  p_role TEXT DEFAULT 'waiter',
  p_pin TEXT DEFAULT NULL,
  p_is_active BOOLEAN DEFAULT true
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_id UUID;
  v_clean_email TEXT := lower(trim(p_email));
  v_clean_name TEXT := trim(p_display_name);
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only authenticated Admin users can manage staff accounts.';
  END IF;

  IF p_id IS NULL THEN
    IF p_pin IS NULL OR length(trim(p_pin)) < 4 THEN
      RAISE EXCEPTION 'PIN must be at least 4 characters.';
    END IF;
    INSERT INTO public.staff_users (email, display_name, role, pin_hash, is_active)
    VALUES (
      v_clean_email,
      v_clean_name,
      p_role,
      extensions.crypt(trim(p_pin), extensions.gen_salt('bf')),
      p_is_active
    )
    RETURNING id INTO v_id;
    RETURN v_id;
  ELSE
    UPDATE public.staff_users
    SET
      email = v_clean_email,
      display_name = v_clean_name,
      role = p_role,
      is_active = p_is_active,
      pin_hash = CASE
        WHEN p_pin IS NOT NULL AND length(trim(p_pin)) >= 4
          THEN extensions.crypt(trim(p_pin), extensions.gen_salt('bf'))
        ELSE pin_hash
      END
    WHERE id = p_id
    RETURNING id INTO v_id;
    RETURN v_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_staff_pin(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_staff_pin(TEXT, TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.admin_list_staff_accounts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_staff_accounts() TO authenticated;

REVOKE ALL ON FUNCTION public.admin_upsert_staff_account(UUID, TEXT, TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_upsert_staff_account(UUID, TEXT, TEXT, TEXT, TEXT, BOOLEAN) TO authenticated;

-- Schema, table & sequence privileges + Hardened RLS Policies
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.staff_users TO authenticated;
GRANT ALL ON TABLE public.stock_items TO authenticated;
GRANT ALL ON TABLE public.expenses TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.restaurant_tables TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.orders TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_items TO anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.bills TO anon, authenticated;
GRANT ALL ON TABLE public.bills TO authenticated;

ALTER TABLE public.staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow POS access to staff_users" ON public.staff_users;
DROP POLICY IF EXISTS "Allow POS access to staff_users_manage" ON public.staff_users;
DROP POLICY IF EXISTS "POS access to staff_users" ON public.staff_users;
DROP POLICY IF EXISTS "Admin manage staff_users" ON public.staff_users;
CREATE POLICY "Admin manage staff_users" ON public.staff_users
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Allow POS access to stock_items" ON public.stock_items;
DROP POLICY IF EXISTS "Admin manage stock_items" ON public.stock_items;
CREATE POLICY "Admin manage stock_items" ON public.stock_items
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Allow POS access to expenses" ON public.expenses;
DROP POLICY IF EXISTS "Admin manage expenses" ON public.expenses;
CREATE POLICY "Admin manage expenses" ON public.expenses
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Allow POS access to restaurant_tables" ON public.restaurant_tables;
DROP POLICY IF EXISTS "POS read tables" ON public.restaurant_tables;
DROP POLICY IF EXISTS "POS update table status" ON public.restaurant_tables;
CREATE POLICY "POS read tables" ON public.restaurant_tables
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "POS update table status" ON public.restaurant_tables
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow POS access to orders" ON public.orders;
DROP POLICY IF EXISTS "POS read orders" ON public.orders;
DROP POLICY IF EXISTS "POS insert orders" ON public.orders;
DROP POLICY IF EXISTS "POS update orders" ON public.orders;
CREATE POLICY "POS read orders" ON public.orders
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "POS insert orders" ON public.orders
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "POS update orders" ON public.orders
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow POS access to order_items" ON public.order_items;
DROP POLICY IF EXISTS "POS read order_items" ON public.order_items;
DROP POLICY IF EXISTS "POS write order_items" ON public.order_items;
DROP POLICY IF EXISTS "POS update order_items" ON public.order_items;
DROP POLICY IF EXISTS "POS delete order_items" ON public.order_items;
CREATE POLICY "POS read order_items" ON public.order_items
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "POS write order_items" ON public.order_items
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "POS update order_items" ON public.order_items
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "POS delete order_items" ON public.order_items
  FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow POS access to bills" ON public.bills;
DROP POLICY IF EXISTS "POS read bills" ON public.bills;
DROP POLICY IF EXISTS "POS insert bills" ON public.bills;
DROP POLICY IF EXISTS "Admin manage bills" ON public.bills;
CREATE POLICY "POS read bills" ON public.bills
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "POS insert bills" ON public.bills
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admin manage bills" ON public.bills
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- Realtime setup
ALTER TABLE public.restaurant_tables REPLICA IDENTITY FULL;
ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER TABLE public.order_items REPLICA IDENTITY FULL;
ALTER TABLE public.bills REPLICA IDENTITY FULL;
ALTER TABLE public.stock_items REPLICA IDENTITY FULL;
ALTER TABLE public.expenses REPLICA IDENTITY FULL;
ALTER TABLE public.staff_users REPLICA IDENTITY FULL;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'restaurant_tables',
    'orders',
    'order_items',
    'bills',
    'stock_items',
    'expenses',
    'staff_users'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END LOOP;
END $$;
