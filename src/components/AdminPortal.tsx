import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Boxes,
  Download,
  IndianRupee,
  Minus,
  PackagePlus,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Search,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import {
  addExpense,
  addManualSaleBill,
  adjustStockQuantity,
  deleteExpense,
  deleteStaffAccount,
  deleteStockItem,
  upsertStaffAccount,
  upsertStockItem,
} from '../services/posStore';
import type {
  Bill,
  Expense,
  ExpenseCategory,
  Order,
  PaymentMethod,
  StaffAccount,
  StaffSession,
  StockItem,
  UserRole,
} from '../types/pos';
import { BillReceiptModal } from './BillReceiptModal';

interface AdminPortalProps {
  session: StaffSession;
  orders: Order[];
  bills: Bill[];
  stockItems: StockItem[];
  expenses: Expense[];
  staffAccounts: StaffAccount[];
  onSynced: () => Promise<void>;
}

type AdminTab = 'overview' | 'stock' | 'sales' | 'expenses' | 'staff';
type PeriodFilter = 'today' | 'month' | 'all';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Vegetables & Fruits',
  'Dairy & Paneer',
  'Groceries & Spices',
  'Gas & Fuel',
  'Staff Salary',
  'Rent & Utilities',
  'Maintenance',
  'Other',
];

const STOCK_CATEGORIES = [
  'Dairy & Paneer',
  'Vegetables & Fruits',
  'Groceries & Spices',
  'Gas & Fuel',
  'Beverages',
  'Packaging',
];

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminPortal({
  session,
  orders,
  bills,
  stockItems,
  expenses,
  staffAccounts,
  onSynced,
}: AdminPortalProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const [toast, setToast] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<Bill | null>(null);

  // Stock State
  const [stockSearch, setStockSearch] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [autoExpenseOnRestock, setAutoExpenseOnRestock] = useState(true);
  const [showAddStock, setShowAddStock] = useState(false);
  const [stockForm, setStockForm] = useState({
    name: '',
    nameMr: '',
    category: 'Groceries & Spices',
    unit: 'kg',
    quantity: 10,
    minQuantity: 3,
    unitCost: 100,
  });

  // Expense State
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<string>('all');
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'Vegetables & Fruits' as ExpenseCategory,
    amount: '',
    paymentMethod: 'cash' as PaymentMethod,
    expenseDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  // Direct Sale State
  const [showDirectSale, setShowDirectSale] = useState(false);
  const [directSaleForm, setDirectSaleForm] = useState({
    description: '',
    amount: '',
    paymentMethod: 'cash' as PaymentMethod,
  });

  // Staff State
  const [staffForm, setStaffForm] = useState({
    displayName: '',
    email: '',
    role: 'waiter' as UserRole,
    pinCode: '',
  });
  const [pinDrafts, setPinDrafts] = useState<Record<string, string>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const monthStr = todayStr.slice(0, 7);

  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      const d = b.createdAt.slice(0, 10);
      if (period === 'today') return d === todayStr;
      if (period === 'month') return d.startsWith(monthStr);
      return true;
    });
  }, [bills, period, todayStr, monthStr]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((ex) => {
      if (period === 'today') return ex.expenseDate === todayStr;
      if (period === 'month') return ex.expenseDate.startsWith(monthStr);
      return true;
    });
  }, [expenses, period, todayStr, monthStr]);

  const totalSales = useMemo(
    () => filteredBills.reduce((sum, b) => sum + b.totalAmount, 0),
    [filteredBills]
  );

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((sum, ex) => sum + ex.amount, 0),
    [filteredExpenses]
  );

  const netProfit = totalSales - totalExpenses;
  const profitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

  const lowStockItems = useMemo(
    () => stockItems.filter((s) => s.quantity <= s.minQuantity),
    [stockItems]
  );

  const totalStockValue = useMemo(
    () => stockItems.reduce((sum, s) => sum + s.quantity * s.unitCost, 0),
    [stockItems]
  );

  const paymentBreakdown = useMemo(() => {
    const totals: Record<PaymentMethod, number> = { cash: 0, upi: 0, card: 0 };
    for (const b of filteredBills) {
      totals[b.paymentMethod] = (totals[b.paymentMethod] ?? 0) + b.totalAmount;
    }
    return totals;
  }, [filteredBills]);

  const topDishes = useMemo(() => {
    const map = new Map<string, { nameEn: string; nameMr: string; qty: number; revenue: number }>();
    for (const b of filteredBills) {
      for (const it of b.itemsSnapshot) {
        const key = `${it.nameEn}__${it.variant}`;
        const label = it.variant !== 'Regular' ? `${it.nameEn} (${it.variant})` : it.nameEn;
        const curr = map.get(key) ?? { nameEn: label, nameMr: it.nameMr, qty: 0, revenue: 0 };
        curr.qty += it.quantity;
        curr.revenue += it.lineTotal;
        map.set(key, curr);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
  }, [filteredBills]);

  const visibleStockItems = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return stockItems.filter((s) => {
      if (onlyLowStock && s.quantity > s.minQuantity) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.nameMr.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [stockItems, stockSearch, onlyLowStock]);

  const visibleExpensesList = useMemo(() => {
    return filteredExpenses.filter((e) =>
      expenseCategoryFilter === 'all' ? true : e.category === expenseCategoryFilter
    );
  }, [filteredExpenses, expenseCategoryFilter]);

  const activeOrderCount = useMemo(
    () => orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').length,
    [orders]
  );

  // Handlers
  const handleAddStockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stockForm.name.trim()) return;
    await upsertStockItem(stockForm);
    setStockForm({
      name: '',
      nameMr: '',
      category: 'Groceries & Spices',
      unit: 'kg',
      quantity: 10,
      minQuantity: 3,
      unitCost: 100,
    });
    setShowAddStock(false);
    await onSynced();
    showToast('Stock item added');
  };

  const handleAddExpenseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(expenseForm.amount);
    if (!expenseForm.title.trim() || !amt || amt <= 0) return;
    await addExpense({
      title: expenseForm.title,
      category: expenseForm.category,
      amount: amt,
      paymentMethod: expenseForm.paymentMethod,
      expenseDate: expenseForm.expenseDate,
      notes: expenseForm.notes,
      recordedBy: session.displayName,
    });
    setExpenseForm((prev) => ({ ...prev, title: '', amount: '', notes: '' }));
    await onSynced();
    showToast(`Logged expense of ₹${amt}`);
  };

  const handleDirectSaleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(directSaleForm.amount);
    if (!amt || amt <= 0) return;
    await addManualSaleBill({
      description: directSaleForm.description || 'Direct / Catering Sale',
      amount: amt,
      paymentMethod: directSaleForm.paymentMethod,
      cashierName: session.displayName,
    });
    setDirectSaleForm({ description: '', amount: '', paymentMethod: 'cash' });
    setShowDirectSale(false);
    await onSynced();
    showToast(`Recorded direct sale of ₹${amt}`);
  };

  const handleAddStaffSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !staffForm.email.trim() ||
      !staffForm.displayName.trim() ||
      staffForm.pinCode.trim().length < 4
    ) {
      showToast('Please enter name, email, and a PIN of at least 4 characters');
      return;
    }
    try {
      await upsertStaffAccount({
        email: staffForm.email,
        displayName: staffForm.displayName,
        role: staffForm.role,
        pinCode: staffForm.pinCode,
        isActive: true,
      });
      setStaffForm({ displayName: '', email: '', role: 'waiter', pinCode: '' });
      await onSynced();
      showToast('Staff account created');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add staff account');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-7">
      {toast && (
        <div className="mb-3 rounded-2xl border border-emerald-300 bg-emerald-50/95 px-4 py-2.5 text-xs font-semibold text-emerald-900 shadow-sm backdrop-blur-md sm:text-sm">
          {toast}
        </div>
      )}

      {/* Top Admin Header & Period Selector */}
      <div className="mb-4 flex flex-col gap-3 rounded-[22px] border border-white/80 bg-white/65 p-3.5 shadow-[0_14px_36px_-14px_rgba(79,38,18,0.14)] backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#4F2612] text-white shadow-sm sm:h-11 sm:w-11">
            <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#4F2612] sm:text-xl">
              Admin Business Portal (मालक / ॲडमिन)
            </h2>
            <p className="text-[11px] text-[#7A5945] sm:text-xs">
              Manage Stock, Sales, Expenses, Profit &amp; Staff PINs
            </p>
          </div>
        </div>

        {/* Period Filter Pills */}
        <div className="grid grid-cols-3 gap-1 rounded-full border border-[#E7D8C8] bg-white/80 p-1 sm:flex">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: 'month', label: 'This Month' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                period === p.id
                  ? 'bg-[#A04E25] text-white shadow-sm'
                  : 'text-[#6B4834] hover:bg-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Swipeable 5-Section App Navigation Strip */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'overview', label: 'Profit & Overview', icon: TrendingUp },
            { id: 'stock', label: `Stock (${stockItems.length})`, icon: Boxes },
            { id: 'sales', label: `Sell / Sales (${filteredBills.length})`, icon: ReceiptIndianRupee },
            { id: 'expenses', label: `Expenses (${filteredExpenses.length})`, icon: Wallet },
            { id: 'staff', label: 'Staff & PINs', icon: ShieldCheck },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition sm:text-sm ${
              tab === id
                ? 'border-[#A04E25] bg-[#A04E25] text-white shadow-sm'
                : 'border-white/80 bg-white/75 text-[#6B4834] backdrop-blur-md hover:bg-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: PROFIT & OVERVIEW ==================== */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <div className="rounded-[22px] border border-white/85 bg-white/75 p-4 shadow-sm backdrop-blur-xl">
              <div className="flex items-center justify-between text-xs font-bold text-[#7A5945]">
                <span>Total Sell (Sales)</span>
                <ReceiptIndianRupee className="h-4 w-4 text-[#2E7D5B]" />
              </div>
              <div className="mt-2 text-xl font-extrabold text-[#4F2612] sm:text-2xl">
                ₹{totalSales.toFixed(0)}
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#7A5945]">
                {filteredBills.length} bill(s) • {activeOrderCount} active KOTs
              </div>
            </div>

            <div className="rounded-[22px] border border-white/85 bg-white/75 p-4 shadow-sm backdrop-blur-xl">
              <div className="flex items-center justify-between text-xs font-bold text-[#7A5945]">
                <span>Total Expenses</span>
                <Wallet className="h-4 w-4 text-[#A04E25]" />
              </div>
              <div className="mt-2 text-xl font-extrabold text-[#A04E25] sm:text-2xl">
                ₹{totalExpenses.toFixed(0)}
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#7A5945]">
                {filteredExpenses.length} expense entry(s)
              </div>
            </div>

            <div
              className={`rounded-[22px] border p-4 shadow-sm backdrop-blur-xl ${
                netProfit >= 0
                  ? 'border-emerald-300 bg-emerald-50/85'
                  : 'border-rose-300 bg-rose-50/85'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#4F2612]">
                <span>Net Profit</span>
                {netProfit >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-[#2E7D5B]" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-rose-700" />
                )}
              </div>
              <div
                className={`mt-2 text-xl font-extrabold sm:text-2xl ${
                  netProfit >= 0 ? 'text-[#2E7D5B]' : 'text-rose-700'
                }`}
              >
                {netProfit >= 0 ? '+' : '-'}₹{Math.abs(netProfit).toFixed(0)}
              </div>
              <div className="mt-1 text-[11px] font-semibold text-[#6B4834]">
                Margin: {profitMargin.toFixed(1)}%
              </div>
            </div>

            <div className="rounded-[22px] border border-white/85 bg-white/75 p-4 shadow-sm backdrop-blur-xl">
              <div className="flex items-center justify-between text-xs font-bold text-[#7A5945]">
                <span>Stock Value</span>
                <Boxes className="h-4 w-4 text-[#A04E25]" />
              </div>
              <div className="mt-2 text-xl font-extrabold text-[#4F2612] sm:text-2xl">
                ₹{totalStockValue.toFixed(0)}
              </div>
              <div className="mt-1 text-[11px] font-bold">
                {lowStockItems.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyLowStock(true);
                      setTab('stock');
                    }}
                    className="inline-flex items-center gap-1 text-amber-800 underline"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {lowStockItems.length} low stock alert(s)
                  </button>
                ) : (
                  <span className="text-[#2E7D5B]">All stock levels healthy</span>
                )}
              </div>
            </div>
          </div>

          {/* Payment Split & Top Selling Items */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-[24px] border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-2xl sm:p-5 lg:col-span-5">
              <h3 className="font-display mb-3 text-base font-bold text-[#4F2612]">
                Collection by Payment Mode
              </h3>
              <div className="space-y-3">
                {(['cash', 'upi', 'card'] as PaymentMethod[]).map((method) => {
                  const val = paymentBreakdown[method];
                  const pct = totalSales > 0 ? (val / totalSales) * 100 : 0;
                  return (
                    <div key={method}>
                      <div className="mb-1 flex justify-between text-xs font-bold text-[#4F2612]">
                        <span className="uppercase">{method}</span>
                        <span>
                          ₹{val.toFixed(0)} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#EFE2D4]">
                        <div
                          className="h-full rounded-full bg-[#A04E25]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 border-t border-[#E7D8C8] pt-4">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#7A5945]">
                  Export Reports (CSV / Excel)
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `shambhoday-sales-${period}.csv`,
                        ['Bill No', 'Table', 'Date', 'Payment', 'Subtotal', 'Discount', 'Tax', 'Total'],
                        filteredBills.map((b) => [
                          b.billNumber,
                          b.tableLabel,
                          new Date(b.createdAt).toLocaleString('en-IN'),
                          b.paymentMethod,
                          b.subtotal,
                          b.discountAmount,
                          b.taxAmount,
                          b.totalAmount,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D8C8] bg-white px-3 py-1.5 text-xs font-bold text-[#4F2612] hover:bg-[#FAF2E8]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#A04E25]" />
                    Sales CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `shambhoday-expenses-${period}.csv`,
                        ['Date', 'Title', 'Category', 'Payment', 'Amount', 'Notes'],
                        filteredExpenses.map((e) => [
                          e.expenseDate,
                          e.title,
                          e.category,
                          e.paymentMethod,
                          e.amount,
                          e.notes,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D8C8] bg-white px-3 py-1.5 text-xs font-bold text-[#4F2612] hover:bg-[#FAF2E8]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#A04E25]" />
                    Expenses CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'shambhoday-stock.csv',
                        ['Item', 'Marathi', 'Category', 'Qty', 'Unit', 'Min Qty', 'Unit Cost', 'Value'],
                        stockItems.map((s) => [
                          s.name,
                          s.nameMr,
                          s.category,
                          s.quantity,
                          s.unit,
                          s.minQuantity,
                          s.unitCost,
                          s.quantity * s.unitCost,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D8C8] bg-white px-3 py-1.5 text-xs font-bold text-[#4F2612] hover:bg-[#FAF2E8]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#A04E25]" />
                    Stock CSV
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-[24px] border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-2xl sm:p-5 lg:col-span-7">
              <h3 className="font-display mb-3 text-base font-bold text-[#4F2612]">
                Top Selling Dishes
              </h3>
              {topDishes.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#7A5945]">
                  Complete bills at the Counter to see top-selling items here.
                </div>
              ) : (
                <div className="divide-y divide-[#EFE3D5]">
                  {topDishes.map((d) => (
                    <div key={d.nameEn} className="flex items-center justify-between py-2.5 text-xs sm:text-sm">
                      <div>
                        <div className="font-bold text-[#4F2612]">{d.nameEn}</div>
                        <div className="font-mr text-[11px] text-[#7A5945]">{d.nameMr}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-[#A04E25]">₹{d.revenue.toFixed(0)}</div>
                        <div className="text-[11px] text-[#7A5945]">{d.qty} sold</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: STOCK MANAGEMENT ==================== */}
      {tab === 'stock' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-[22px] border border-white/80 bg-white/65 p-4 backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E7360]" />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search stock item..."
                className="w-full rounded-full border border-[#E7D8C8] bg-white/90 py-2 pl-10 pr-4 text-xs text-[#3E1F10] focus:border-[#A04E25] focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7D8C8] bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#4F2612]">
                <input
                  type="checkbox"
                  checked={autoExpenseOnRestock}
                  onChange={(e) => setAutoExpenseOnRestock(e.target.checked)}
                  className="accent-[#A04E25]"
                />
                Auto-log restock as Expense
              </label>

              <button
                type="button"
                onClick={() => setOnlyLowStock((v) => !v)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                  onlyLowStock
                    ? 'border-amber-500 bg-amber-500 text-white'
                    : 'border-[#E7D8C8] bg-white/85 text-[#6B4834]'
                }`}
              >
                Low Stock ({lowStockItems.length})
              </button>

              <button
                type="button"
                onClick={() => setShowAddStock((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#A04E25] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#873E1A]"
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>
          </div>

          {showAddStock && (
            <form
              onSubmit={handleAddStockSubmit}
              className="grid gap-3 rounded-[22px] border border-white/85 bg-white/80 p-4 shadow-sm backdrop-blur-xl sm:grid-cols-3 lg:grid-cols-6"
            >
              <input
                type="text"
                required
                value={stockForm.name}
                onChange={(e) => setStockForm({ ...stockForm, name: e.target.value })}
                placeholder="Item Name (e.g. Paneer)"
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-medium"
              />
              <input
                type="text"
                value={stockForm.nameMr}
                onChange={(e) => setStockForm({ ...stockForm, nameMr: e.target.value })}
                placeholder="Marathi Name (पनीर)"
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-medium"
              />
              <select
                value={stockForm.category}
                onChange={(e) => setStockForm({ ...stockForm, category: e.target.value })}
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-medium"
              >
                {STOCK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  required
                  value={stockForm.quantity}
                  onChange={(e) => setStockForm({ ...stockForm, quantity: Number(e.target.value) })}
                  placeholder="Qty"
                  className="rounded-xl border border-[#E7D8C8] bg-white px-2.5 py-2 text-xs font-bold"
                />
                <input
                  type="text"
                  required
                  value={stockForm.unit}
                  onChange={(e) => setStockForm({ ...stockForm, unit: e.target.value })}
                  placeholder="kg/L/pcs"
                  className="rounded-xl border border-[#E7D8C8] bg-white px-2.5 py-2 text-xs font-medium"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={stockForm.minQuantity}
                  onChange={(e) =>
                    setStockForm({ ...stockForm, minQuantity: Number(e.target.value) })
                  }
                  placeholder="Min Alert"
                  title="Minimum Alert Level"
                  className="rounded-xl border border-[#E7D8C8] bg-white px-2.5 py-2 text-xs font-medium"
                />
                <input
                  type="number"
                  min={0}
                  value={stockForm.unitCost}
                  onChange={(e) => setStockForm({ ...stockForm, unitCost: Number(e.target.value) })}
                  placeholder="₹/unit"
                  title="Unit Cost (₹)"
                  className="rounded-xl border border-[#E7D8C8] bg-white px-2.5 py-2 text-xs font-medium"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#2E7D5B] px-4 py-2 text-xs font-bold text-white hover:bg-[#236247]"
              >
                Save Stock Item
              </button>
            </form>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleStockItems.map((item) => {
              const isLow = item.quantity <= item.minQuantity;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-[22px] border p-4 shadow-sm backdrop-blur-xl ${
                    isLow
                      ? 'border-amber-400 bg-amber-50/85 ring-1 ring-amber-300'
                      : 'border-white/85 bg-white/75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-[#4F2612]">{item.name}</h4>
                        {isLow && (
                          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            LOW
                          </span>
                        )}
                      </div>
                      <div className="font-mr text-xs text-[#7A5945]">
                        {item.nameMr} • {item.category}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        await deleteStockItem(item.id);
                        await onSynced();
                        showToast(`Removed ${item.name}`);
                      }}
                      className="rounded-full p-1 text-[#8E7360] hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#EFE3D5] pt-3">
                    <div>
                      <div className="text-lg font-extrabold text-[#4F2612]">
                        {item.quantity} <span className="text-xs font-bold">{item.unit}</span>
                      </div>
                      <div className="text-[11px] text-[#7A5945]">
                        ₹{item.unitCost}/{item.unit} • Min {item.minQuantity}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await adjustStockQuantity({ item, delta: -1 });
                          await onSynced();
                        }}
                        title="Use 1 unit"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE2D4] text-[#A04E25] active:scale-95"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adjustStockQuantity({
                            item,
                            delta: 1,
                            recordAsExpense: autoExpenseOnRestock,
                            recordedBy: session.displayName,
                          });
                          await onSynced();
                          if (autoExpenseOnRestock && item.unitCost > 0) {
                            showToast(`+1 ${item.unit} ${item.name} (₹${item.unitCost} logged)`);
                          }
                        }}
                        title="Add 1 unit"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#A04E25] text-white active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adjustStockQuantity({
                            item,
                            delta: 5,
                            recordAsExpense: autoExpenseOnRestock,
                            recordedBy: session.displayName,
                          });
                          await onSynced();
                          if (autoExpenseOnRestock && item.unitCost > 0) {
                            showToast(`+5 ${item.unit} ${item.name} (₹${item.unitCost * 5} logged)`);
                          }
                        }}
                        className="rounded-full bg-[#2E7D5B] px-2.5 py-1.5 text-[11px] font-bold text-white active:scale-95"
                      >
                        +5
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: SALES (SELL) ==================== */}
      {tab === 'sales' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-white/80 bg-white/65 p-4 backdrop-blur-2xl">
            <div>
              <div className="text-xs font-bold text-[#7A5945]">Total Sell ({period})</div>
              <div className="text-xl font-extrabold text-[#2E7D5B]">
                ₹{totalSales.toFixed(2)}{' '}
                <span className="text-xs font-semibold text-[#7A5945]">
                  ({filteredBills.length} bills)
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowDirectSale((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#A04E25] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#873E1A]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Direct / Catering Sale
            </button>
          </div>

          {showDirectSale && (
            <form
              onSubmit={handleDirectSaleSubmit}
              className="grid gap-3 rounded-[22px] border border-white/85 bg-white/80 p-4 shadow-sm sm:grid-cols-4"
            >
              <input
                type="text"
                required
                value={directSaleForm.description}
                onChange={(e) =>
                  setDirectSaleForm({ ...directSaleForm, description: e.target.value })
                }
                placeholder="Sale description (e.g. Catering Order)"
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-medium sm:col-span-2"
              />
              <input
                type="number"
                required
                min={1}
                value={directSaleForm.amount}
                onChange={(e) => setDirectSaleForm({ ...directSaleForm, amount: e.target.value })}
                placeholder="Amount (₹)"
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-bold"
              />
              <div className="flex gap-2">
                <select
                  value={directSaleForm.paymentMethod}
                  onChange={(e) =>
                    setDirectSaleForm({
                      ...directSaleForm,
                      paymentMethod: e.target.value as PaymentMethod,
                    })
                  }
                  className="rounded-xl border border-[#E7D8C8] bg-white px-2.5 py-2 text-xs font-bold"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </select>
                <button
                  type="submit"
                  className="flex-1 rounded-full bg-[#2E7D5B] px-3 py-2 text-xs font-bold text-white"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="rounded-[24px] border border-white/80 bg-white/75 p-4 shadow-sm backdrop-blur-2xl">
            {filteredBills.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#7A5945]">
                No bills recorded in this period.
              </div>
            ) : (
              <div className="divide-y divide-[#EFE3D5]">
                {filteredBills.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm"
                  >
                    <div>
                      <div className="font-extrabold text-[#A04E25]">
                        {b.billNumber} • <span className="text-[#4F2612]">{b.tableLabel}</span>
                      </div>
                      <div className="text-[11px] text-[#7A5945]">
                        {new Date(b.createdAt).toLocaleString('en-IN')} • {b.paymentMethod.toUpperCase()} • Cashier: {b.cashierName}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-extrabold text-[#2E7D5B]">
                        ₹{b.totalAmount.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveReceipt(b)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E7D8C8] bg-white px-3 py-1.5 text-xs font-bold text-[#A04E25]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: EXPENSES ==================== */}
      {tab === 'expenses' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddExpenseSubmit}
            className="rounded-[24px] border border-white/80 bg-white/75 p-4 shadow-sm backdrop-blur-2xl sm:p-5"
          >
            <h3 className="font-display mb-3 text-base font-bold text-[#4F2612]">
              Log New Expense
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input
                type="text"
                required
                value={expenseForm.title}
                onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                placeholder="Expense title (e.g. Morning Sabji)"
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-medium lg:col-span-2"
              />
              <select
                value={expenseForm.category}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, category: e.target.value as ExpenseCategory })
                }
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-medium"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E7360]" />
                <input
                  type="number"
                  required
                  min={1}
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  placeholder="Amount"
                  className="w-full rounded-xl border border-[#E7D8C8] bg-white py-2 pl-8 pr-3 text-xs font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={expenseForm.paymentMethod}
                  onChange={(e) =>
                    setExpenseForm({
                      ...expenseForm,
                      paymentMethod: e.target.value as PaymentMethod,
                    })
                  }
                  className="rounded-xl border border-[#E7D8C8] bg-white px-2 py-2 text-xs font-bold"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </select>
                <input
                  type="date"
                  value={expenseForm.expenseDate}
                  onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                  className="rounded-xl border border-[#E7D8C8] bg-white px-2 py-2 text-[11px] font-medium"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#A04E25] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#873E1A]"
              >
                + Add Expense
              </button>
            </div>
          </form>

          <div className="rounded-[24px] border border-white/80 bg-white/75 p-4 shadow-sm backdrop-blur-2xl">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#4F2612]">
                Expense Ledger (₹{totalExpenses.toFixed(0)})
              </h3>
              <select
                value={expenseCategoryFilter}
                onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                className="rounded-full border border-[#E7D8C8] bg-white px-3 py-1.5 text-xs font-bold text-[#4F2612]"
              >
                <option value="all">All Categories</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {visibleExpensesList.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#7A5945]">
                No expenses recorded for this selection.
              </div>
            ) : (
              <div className="divide-y divide-[#EFE3D5]">
                {visibleExpensesList.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm"
                  >
                    <div>
                      <div className="font-bold text-[#4F2612]">{ex.title}</div>
                      <div className="text-[11px] text-[#7A5945]">
                        {ex.category} • {ex.expenseDate} • {ex.paymentMethod.toUpperCase()}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-extrabold text-[#A04E25]">₹{ex.amount.toFixed(0)}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteExpense(ex.id);
                          await onSynced();
                          showToast('Expense removed');
                        }}
                        className="rounded-full p-1.5 text-[#8E7360] hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: STAFF & PINS ==================== */}
      {tab === 'staff' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddStaffSubmit}
            className="rounded-[24px] border border-white/80 bg-white/75 p-4 shadow-sm backdrop-blur-2xl sm:p-5"
          >
            <h3 className="font-display mb-3 flex items-center gap-2 text-base font-bold text-[#4F2612]">
              <UserPlus className="h-4 w-4 text-[#A04E25]" />
              Add New Staff Login
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="text"
                required
                value={staffForm.displayName}
                onChange={(e) => setStaffForm({ ...staffForm, displayName: e.target.value })}
                placeholder="Staff Name"
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-medium"
              />
              <input
                type="email"
                required
                value={staffForm.email}
                onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                placeholder="Staff Email Address"
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-medium"
              />
              <select
                value={staffForm.role}
                onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value as UserRole })}
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-bold"
              >
                <option value="waiter">Waiter</option>
                <option value="kitchen">Kitchen</option>
                <option value="counter">Counter</option>
                <option value="admin">Admin</option>
              </select>
              <input
                type="password"
                required
                minLength={4}
                value={staffForm.pinCode}
                onChange={(e) => setStaffForm({ ...staffForm, pinCode: e.target.value })}
                placeholder="PIN (4+ digits)"
                className="rounded-xl border border-[#E7D8C8] bg-white px-3 py-2 text-xs font-bold"
              />
              <button
                type="submit"
                className="rounded-full bg-[#A04E25] px-4 py-2 text-xs font-bold text-white hover:bg-[#873E1A]"
              >
                Add Staff
              </button>
            </div>
          </form>

          {staffAccounts.filter((s) => s.role !== 'admin').length === 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-xs font-semibold text-amber-900">
              No Waiter, Kitchen, or Counter accounts created yet. Use the form above to create logins for your staff.
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {staffAccounts.map((st) => {
              const isCurrentAdmin = st.email.toLowerCase() === session.email.toLowerCase();
              return (
                <div
                  key={st.id}
                  className="flex flex-col justify-between gap-3 rounded-[22px] border border-white/85 bg-white/75 p-4 shadow-sm backdrop-blur-xl"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-bold text-[#4F2612]">{st.displayName}</div>
                      <div className="text-xs text-[#7A5945]">{st.email}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[#EFE2D4] px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-[#A04E25]">
                        {st.role}
                      </span>
                      {!isCurrentAdmin && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteStaffAccount(st.id);
                            await onSynced();
                            showToast(`Removed ${st.displayName}`);
                          }}
                          title="Delete staff account"
                          className="rounded-full p-1 text-[#8E7360] hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE3D5] pt-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#6B4834]">PIN:</span>
                      <input
                        type="password"
                        value={pinDrafts[st.id] ?? ''}
                        placeholder="New PIN (4+)"
                        onChange={(e) =>
                          setPinDrafts((prev) => ({ ...prev, [st.id]: e.target.value }))
                        }
                        className="w-28 rounded-lg border border-[#E7D8C8] bg-white px-2 py-1 text-xs font-bold placeholder:font-normal"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const nextPin = (pinDrafts[st.id] ?? '').trim();
                          if (nextPin.length < 4) {
                            showToast('PIN must be at least 4 characters');
                            return;
                          }
                          await upsertStaffAccount({ ...st, pinCode: nextPin });
                          setPinDrafts((prev) => ({ ...prev, [st.id]: '' }));
                          await onSynced();
                          showToast(`Updated PIN for ${st.displayName}`);
                        }}
                        className="rounded-full bg-[#2E7D5B] px-3 py-1 text-[11px] font-bold text-white"
                      >
                        Save PIN
                      </button>
                    </div>

                    {!isCurrentAdmin && (
                      <button
                        type="button"
                        onClick={async () => {
                          await upsertStaffAccount({ ...st, isActive: !st.isActive });
                          await onSynced();
                          showToast(
                            `${st.displayName} ${!st.isActive ? 'activated' : 'deactivated'}`
                          );
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          st.isActive
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {st.isActive ? 'Active' : 'Disabled'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeReceipt && (
        <BillReceiptModal bill={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}
    </div>
  );
}
