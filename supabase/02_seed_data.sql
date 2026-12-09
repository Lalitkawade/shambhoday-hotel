-- ============================================================================
-- Hotel Shambhoday (हॉटेल शंभोदय) - 02: Production Floor Plan Seed
-- Run SECOND in Supabase Dashboard -> SQL Editor
-- Keeps staff_users and stock_items empty (no demo credentials or sample data).
-- ============================================================================

-- Seed Physical Floor Plan Tables (A1-A4, B1-B5, C1-C5, D1-D2 + Parcel)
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
