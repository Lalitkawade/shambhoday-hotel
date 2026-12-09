# Supabase Production SQL Setup — Hotel Shambhoday

Run the SQL scripts inside **Supabase Dashboard → SQL Editor** in this order:

1. **`01_schema.sql`** — Creates all 7 tables (`staff_users`, `restaurant_tables`, `bills`, `orders`, `order_items`, `stock_items`, `expenses`), bcrypt PIN hashing & `verify_staff_pin` / `admin_upsert_staff_account` RPCs, `daily_profit_summary` view, and enables Realtime publication.
2. **`02_seed_data.sql`** — Seeds only the physical floor-plan tables (`A1–A4`, `B1–B5`, `C1–C5`, `D1–D2`, `Parcel`). `staff_users` and `stock_items` remain empty.
3. **`03_rls_policies.sql`** — Enables hardened Row Level Security: locks `staff_users`, `stock_items`, and `expenses` to authenticated **Admin** only, and disables destructive `DELETE` on `restaurant_tables`, `orders`, and `bills` for `anon`.
4. **`04_production_reset_orders.sql`** *(Optional before Day-1 launch)* — Clears test orders/bills/expenses and marks all tables `available`.

## Important Supabase Auth Security Step
1. Go to **Supabase Dashboard → Authentication → Providers → Email** and turn **OFF** **Allow new users to sign up** so unauthorized users cannot register accounts.
2. Go to **Authentication → Users → Add User → Create new user** to create your **Admin** email and strong password (and check *Auto Confirm User*).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env` (local) and **Vercel → Environment Variables**.
4. Log into the **Admin** tab of the portal using your Supabase Auth email & password, then create your Waiter, Kitchen, and Counter logins in **Staff & PINs** (PINs are bcrypt-hashed in Postgres).
