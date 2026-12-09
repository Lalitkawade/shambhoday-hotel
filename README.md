# Hotel Shambhoday (हॉटेल शंभोदय) — Waiter, Kitchen, Counter & Admin PWA

A Progressive Web App (PWA) built with **React + TypeScript + Tailwind CSS + Supabase + Vercel** for **Hotel Shambhoday** (Pure Veg, Narayanpur, Tal. Purandar, Dist. Pune).

## Four Role-Based Portals
1. **Waiter Portal**
   - Select any table (`A1–A4`, `B1–B5`, `C1–C5`, `D1–D2`, `Parcel`) on the spatial floor plan.
   - Browse all 66 menu items across 9 categories in **Marathi & English**, including **Half / Full** rice variants and custom **`@ MRP`** Cold Drink pricing.
   - Place order (creates a KOT) → simultaneously syncs to **Kitchen** and **Counter**.
   - Receive Ready-to-Serve alerts when Kitchen marks an order **Done**, and tap **Mark Served**.
2. **Kitchen Display System (KDS)**
   - Live FIFO queue of incoming KOTs with elapsed timers and sound alert toggle.
   - Displays quantities, Marathi + English names, Half/Full tags, and kitchen notes (no prices).
   - One-tap workflow: **Start Processing** → **Mark Done (Ready)**.
3. **Counter & Billing Portal**
   - Live mirror of every active table and order with item prices and running totals.
   - Edit `@ MRP` prices or quantities, apply Discount (`₹`) or GST (`0%` / `5%`), select Cash / UPI / Card.
   - Print formatted thermal-style receipt with Hotel Shambhoday logo, address, phone numbers, and tagline.
   - Click **Payment Received & Finish Table** to archive the bill and free the table.
4. **Admin Portal**
   - **Profit & Overview:** Total Sales, Total Expenses, Net Profit & Margin (`Today` / `This Month` / `All Time`), payment breakdown, top-selling dishes, and CSV exports.
   - **Stock Management:** Add and track kitchen inventory, low-stock alerts, and `+1` / `+5` / `-1` stock adjustments with optional auto-expense logging.
   - **Sales & Expenses:** View/print all bills, add direct/catering sales, and log categorized business expenses.
   - **Staff & PINs:** Create, update, enable/disable, and delete Waiter, Kitchen, Counter, and Admin staff accounts.

---

## 1. Supabase Production Setup
1. Create a project at [https://supabase.com](https://supabase.com).
2. Run the SQL scripts in **Supabase Dashboard → SQL Editor** in order (see [supabase/README.md](./supabase/README.md)):
   1. `supabase/01_schema.sql`
   2. `supabase/02_seed_data.sql`
   3. `supabase/03_rls_policies.sql`
3. In **Supabase → Authentication → Users → Add User**, create your **Admin** email and password.
4. Copy `.env.example` to `.env` and fill in your keys from **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
5. Start the app (`npm run dev`), log into the **Admin** portal with your Supabase Auth email + password, and create your Waiter, Kitchen, and Counter staff accounts under **Staff & PINs**.

---

## 2. Deploy to Vercel
1. Push this repository to GitHub/GitLab/Bitbucket (or run `npx vercel`).
2. Import the repository in [Vercel](https://vercel.com).
3. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy (`vercel.json` is pre-configured for SPA routing and PWA service worker headers).
"# shambhoday-hotel" 
