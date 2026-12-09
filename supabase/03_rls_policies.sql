-- ============================================================================
-- Hotel Shambhoday (हॉटेल शंभोदय) - 03: Hardened Row Level Security (RLS)
-- Run THIRD in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- Schema, table & sequence privileges for PostgREST roles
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

-- Enable RLS across all POS tables
ALTER TABLE public.staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Clean up any legacy permissive policies
DROP POLICY IF EXISTS "Allow POS access to staff_users" ON public.staff_users;
DROP POLICY IF EXISTS "Allow POS access to staff_users_manage" ON public.staff_users;
DROP POLICY IF EXISTS "POS access to staff_users" ON public.staff_users;
DROP POLICY IF EXISTS "Allow POS access to restaurant_tables" ON public.restaurant_tables;
DROP POLICY IF EXISTS "POS access to restaurant_tables" ON public.restaurant_tables;
DROP POLICY IF EXISTS "Allow POS access to orders" ON public.orders;
DROP POLICY IF EXISTS "POS access to orders" ON public.orders;
DROP POLICY IF EXISTS "Allow POS access to order_items" ON public.order_items;
DROP POLICY IF EXISTS "POS access to order_items" ON public.order_items;
DROP POLICY IF EXISTS "Allow POS access to bills" ON public.bills;
DROP POLICY IF EXISTS "POS access to bills" ON public.bills;
DROP POLICY IF EXISTS "Allow POS access to stock_items" ON public.stock_items;
DROP POLICY IF EXISTS "POS access to stock_items" ON public.stock_items;
DROP POLICY IF EXISTS "Allow POS access to expenses" ON public.expenses;
DROP POLICY IF EXISTS "POS access to expenses" ON public.expenses;

-- 1. staff_users: ZERO direct anon access!
-- Staff login uses SECURITY DEFINER RPC verify_staff_pin().
-- Only authenticated Admin users can manage staff rows.
CREATE POLICY "Admin manage staff_users" ON public.staff_users
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 2. stock_items & expenses: Admin-only (authenticated Supabase Auth Admin)
CREATE POLICY "Admin manage stock_items" ON public.stock_items
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

CREATE POLICY "Admin manage expenses" ON public.expenses
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 3. Operational POS tables (Waiter, Kitchen, Counter & Admin)
-- Scoped so anon cannot DELETE tables, orders, or bills.
CREATE POLICY "POS read tables" ON public.restaurant_tables
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "POS update table status" ON public.restaurant_tables
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "POS read orders" ON public.orders
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "POS insert orders" ON public.orders
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "POS update orders" ON public.orders
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "POS read order_items" ON public.order_items
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "POS write order_items" ON public.order_items
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "POS update order_items" ON public.order_items
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "POS delete order_items" ON public.order_items
  FOR DELETE TO anon, authenticated USING (true);

CREATE POLICY "POS read bills" ON public.bills
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "POS insert bills" ON public.bills
  FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admin manage bills" ON public.bills
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());
