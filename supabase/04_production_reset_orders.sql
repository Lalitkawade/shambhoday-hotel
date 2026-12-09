-- ============================================================================
-- Hotel Shambhoday (हॉटेल शंभोदय) - 04: Go-Live Clean Reset (OPTIONAL)
-- Run ONLY if you placed test orders/bills during setup and want a fresh Day-1
-- production start. Preserves staff_users, restaurant_tables, and stock_items.
-- ============================================================================

DELETE FROM public.order_items;
DELETE FROM public.orders;
DELETE FROM public.bills;
DELETE FROM public.expenses;

UPDATE public.restaurant_tables
SET status = 'available', updated_at = NOW();
