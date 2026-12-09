import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Bill,
  BillSnapshotItem,
  CartDraftItem,
  Expense,
  ExpenseCategory,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  RestaurantTable,
  StaffAccount,
  StaffSession,
  StockItem,
  UserRole,
} from '../types/pos';

const SESSION_KEY = 'shambhoday_pos_session_v1';

export interface PosSnapshot {
  tables: RestaurantTable[];
  orders: Order[];
  bills: Bill[];
  stockItems: StockItem[];
  expenses: Expense[];
  staffAccounts: StaffAccount[];
  lastKotNumber: number;
  lastBillSeq: number;
}

export const FLOOR_LAYOUT_META: Record<
  number,
  { section: 'A' | 'B' | 'C' | 'D' | 'PARCEL'; gridRow: number; gridCol: number }
> = {
  1: { section: 'A', gridRow: 1, gridCol: 1 },
  2: { section: 'A', gridRow: 2, gridCol: 1 },
  3: { section: 'A', gridRow: 3, gridCol: 1 },
  4: { section: 'A', gridRow: 4, gridCol: 1 },
  5: { section: 'B', gridRow: 1, gridCol: 2 },
  6: { section: 'B', gridRow: 2, gridCol: 2 },
  7: { section: 'B', gridRow: 3, gridCol: 2 },
  8: { section: 'B', gridRow: 4, gridCol: 2 },
  9: { section: 'B', gridRow: 5, gridCol: 2 },
  10: { section: 'C', gridRow: 1, gridCol: 3 },
  11: { section: 'C', gridRow: 2, gridCol: 3 },
  12: { section: 'C', gridRow: 3, gridCol: 3 },
  13: { section: 'C', gridRow: 4, gridCol: 3 },
  14: { section: 'C', gridRow: 5, gridCol: 3 },
  15: { section: 'D', gridRow: 4, gridCol: 4 },
  16: { section: 'D', gridRow: 5, gridCol: 4 },
  99: { section: 'PARCEL', gridRow: 0, gridCol: 3 },
};

const EMPTY_SNAPSHOT: PosSnapshot = {
  tables: [],
  orders: [],
  bills: [],
  stockItems: [],
  expenses: [],
  staffAccounts: [],
  lastKotNumber: 0,
  lastBillSeq: 0,
};

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}

export function getSavedSession(): StaffSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StaffSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: StaffSession | null, rememberMe = true): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } else if (rememberMe) {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

export async function loginStaff(params: {
  role: UserRole;
  email: string;
  pinOrPassword: string;
  staffName?: string;
  rememberMe?: boolean;
}): Promise<{ session?: StaffSession; error?: string }> {
  const { role, email, pinOrPassword, staffName, rememberMe = true } = params;
  const trimmedSecret = pinOrPassword.trim();
  const targetEmail = email.trim().toLowerCase();

  if (!targetEmail || !trimmedSecret) {
    return { error: 'Please enter both Email Address and Password / PIN.' };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      error:
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
    };
  }

  // 1. Verify staff PIN via server-side bcrypt RPC (never exposes pin_hash or table to anon)
  const { data: rpcRows, error: rpcErr } = await supabase.rpc('verify_staff_pin', {
    p_email: targetEmail,
    p_role: role,
    p_pin: trimmedSecret,
  });

  const matchedStaff = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
  if (!rpcErr && matchedStaff) {
    const session: StaffSession = {
      id: String(matchedStaff.id),
      email: String(matchedStaff.email),
      displayName: staffName?.trim() || String(matchedStaff.display_name),
      role: matchedStaff.role as UserRole,
      loggedInAt: new Date().toISOString(),
      mode: 'supabase',
    };
    saveSession(session, rememberMe);
    return { session };
  }

  // 2. Authenticate via Supabase Auth (used for Admin added in Supabase Authentication -> Users)
  if (trimmedSecret.length >= 6) {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: targetEmail,
      password: trimmedSecret,
    });
    if (!authError && authData.user) {
      const metaRole = authData.user.user_metadata?.role as UserRole | undefined;
      if (metaRole && metaRole !== role) {
        await supabase.auth.signOut();
        return { error: `This account is assigned to ${metaRole}, not ${role}.` };
      }

      if (role === 'admin') {
        const { data: isAdmin, error: adminErr } = await supabase.rpc('is_admin_user');
        if (adminErr) {
          await supabase.auth.signOut();
          return {
            error:
              'Supabase SQL setup is incomplete. Please run 01_schema.sql, 02_seed_data.sql, and 03_rls_policies.sql in Supabase SQL Editor.',
          };
        }
        if (!isAdmin) {
          await supabase.auth.signOut();
          return { error: 'This account is not authorized as Admin.' };
        }
      } else if (metaRole !== role) {
        await supabase.auth.signOut();
        return { error: `This account is not assigned to ${role}.` };
      }

      const fallbackName = role.charAt(0).toUpperCase() + role.slice(1);
      const session: StaffSession = {
        id: authData.user.id,
        email: authData.user.email ?? targetEmail,
        displayName:
          staffName?.trim() ||
          (authData.user.user_metadata?.display_name as string | undefined) ||
          fallbackName,
        role,
        loggedInAt: new Date().toISOString(),
        mode: 'supabase',
      };
      saveSession(session, rememberMe);
      return { session };
    }
  }

  if (rpcErr && rpcErr.code === 'PGRST202') {
    return {
      error:
        'Supabase SQL setup is incomplete. Please run 01_schema.sql, 02_seed_data.sql, and 03_rls_policies.sql in Supabase SQL Editor.',
    };
  }

  return {
    error:
      role === 'admin'
        ? 'Invalid Admin email or password.'
        : 'Invalid staff email or PIN. Please verify the account in Admin Panel.',
  };
}

export async function logoutStaff(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut().catch(() => {});
  }
  saveSession(null);
}

function mapOrderRow(row: Record<string, unknown>): Order {
  const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
  const items: OrderItem[] = rawItems.map((it: Record<string, unknown>) => ({
    id: String(it.id),
    orderId: String(it.order_id),
    menuItemId: String(it.menu_item_id),
    nameEn: String(it.name_en),
    nameMr: String(it.name_mr),
    category: String(it.category),
    variant: (it.variant as OrderItem['variant']) ?? 'Regular',
    unitPrice: Number(it.unit_price ?? 0),
    isMrp: Boolean(it.is_mrp),
    quantity: Number(it.quantity ?? 1),
    notes: String(it.notes ?? ''),
    createdAt: String(it.created_at ?? new Date().toISOString()),
  }));

  return {
    id: String(row.id),
    kotNumber: Number(row.kot_number ?? 0),
    tableId: Number(row.table_id),
    tableLabel: String(row.table_label),
    waiterName: String(row.waiter_name ?? 'Waiter'),
    status: row.status as OrderStatus,
    notes: String(row.notes ?? ''),
    billId: row.bill_id ? String(row.bill_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    items,
  };
}

export async function fetchPosSnapshot(role?: UserRole): Promise<PosSnapshot> {
  if (!isSupabaseConfigured || !supabase) {
    return EMPTY_SNAPSHOT;
  }

  const isAdmin = role === 'admin';

  const [tablesRes, ordersRes, billsRes, stockRes, expenseRes, staffRes] = await Promise.all([
    supabase.from('restaurant_tables').select('*').order('table_number', { ascending: true }),
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .neq('status', 'cancelled')
      .order('created_at', { ascending: true }),
    supabase.from('bills').select('*').order('created_at', { ascending: false }).limit(250),
    isAdmin
      ? supabase.from('stock_items').select('*').order('name', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    isAdmin
      ? supabase.from('expenses').select('*').order('expense_date', { ascending: false }).limit(250)
      : Promise.resolve({ data: [], error: null }),
    isAdmin
      ? supabase.rpc('admin_list_staff_accounts')
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (tablesRes.error) throw tablesRes.error;
  if (ordersRes.error) throw ordersRes.error;
  if (billsRes.error) throw billsRes.error;

  const tables: RestaurantTable[] = (tablesRes.data ?? []).map((t) => {
    const id = Number(t.id);
    const layout = FLOOR_LAYOUT_META[id];
    return {
      id,
      tableNumber: Number(t.table_number),
      label: String(t.label),
      labelMr: String(t.label_mr),
      capacity: Number(t.capacity),
      section: layout?.section,
      gridRow: layout?.gridRow,
      gridCol: layout?.gridCol,
      status: t.status as RestaurantTable['status'],
      updatedAt: String(t.updated_at),
    };
  });

  const orders: Order[] = (ordersRes.data ?? []).map((o) =>
    mapOrderRow(o as Record<string, unknown>)
  );

  const bills: Bill[] = (billsRes.data ?? []).map((b) => ({
    id: String(b.id),
    billNumber: String(b.bill_number),
    tableId: Number(b.table_id),
    tableLabel: String(b.table_label),
    subtotal: Number(b.subtotal),
    discountAmount: Number(b.discount_amount),
    taxAmount: Number(b.tax_amount),
    totalAmount: Number(b.total_amount),
    paymentMethod: b.payment_method as PaymentMethod,
    paymentStatus: 'paid',
    cashierName: String(b.cashier_name),
    itemsSnapshot: (b.items_snapshot as BillSnapshotItem[]) ?? [],
    createdAt: String(b.created_at),
  }));

  const stockItems: StockItem[] = (stockRes.error ? [] : stockRes.data ?? []).map((s) => ({
    id: String(s.id),
    name: String(s.name),
    nameMr: String(s.name_mr ?? ''),
    category: String(s.category ?? 'Groceries & Spices'),
    unit: String(s.unit ?? 'kg'),
    quantity: Number(s.quantity ?? 0),
    minQuantity: Number(s.min_quantity ?? 5),
    unitCost: Number(s.unit_cost ?? 0),
    updatedAt: String(s.updated_at ?? new Date().toISOString()),
  }));

  const expenses: Expense[] = (expenseRes.error ? [] : expenseRes.data ?? []).map((ex) => ({
    id: String(ex.id),
    title: String(ex.title),
    category: (ex.category as ExpenseCategory) ?? 'Other',
    amount: Number(ex.amount ?? 0),
    paymentMethod: (ex.payment_method as PaymentMethod) ?? 'cash',
    expenseDate: String(ex.expense_date),
    notes: String(ex.notes ?? ''),
    recordedBy: String(ex.recorded_by ?? 'Admin'),
    createdAt: String(ex.created_at),
  }));

  const staffAccounts: StaffAccount[] = (
    staffRes.error ? [] : (staffRes.data as Array<Record<string, unknown>>) ?? []
  ).map((st) => ({
    id: String(st.id),
    email: String(st.email),
    displayName: String(st.display_name),
    role: st.role as UserRole,
    hasPin: true,
    isActive: Boolean(st.is_active),
  }));

  return {
    tables,
    orders,
    bills,
    stockItems,
    expenses,
    staffAccounts,
    lastKotNumber: 0,
    lastBillSeq: bills.length,
  };
}

export function subscribePosUpdates(onUpdate: () => void): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const channel = supabase
    .channel('shambhoday-pos-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'restaurant_tables' },
      onUpdate
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'order_items' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bills' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_items' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'staff_users' }, onUpdate)
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
  };
}

export async function placeOrder(params: {
  table: RestaurantTable;
  waiterName: string;
  items: CartDraftItem[];
  orderNotes?: string;
}): Promise<void> {
  const { table, waiterName, items, orderNotes = '' } = params;
  if (items.length === 0) return;

  const sb = requireSupabase();
  const { data: orderRow, error: orderErr } = await sb
    .from('orders')
    .insert({
      table_id: table.id,
      table_label: table.label,
      waiter_name: waiterName,
      status: 'pending',
      notes: orderNotes.trim(),
    })
    .select('id')
    .single();

  if (orderErr || !orderRow) throw orderErr ?? new Error('Failed to create order');

  const itemPayload = items.map((item) => ({
    order_id: orderRow.id,
    menu_item_id: item.menuItemId,
    name_en: item.nameEn,
    name_mr: item.nameMr,
    category: item.category,
    variant: item.variant,
    unit_price: item.unitPrice,
    is_mrp: item.isMrp,
    quantity: item.quantity,
    notes: item.notes.trim(),
  }));

  const { error: itemsErr } = await sb.from('order_items').insert(itemPayload);
  if (itemsErr) throw itemsErr;

  const { error: tableErr } = await sb
    .from('restaurant_tables')
    .update({ status: 'occupied' })
    .eq('id', table.id);
  if (tableErr) throw tableErr;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('orders').update({ status }).eq('id', orderId);
  if (error) throw error;
}

export async function updateOrderItemPriceOrQty(params: {
  orderId: string;
  itemId: string;
  unitPrice?: number;
  quantity?: number;
}): Promise<void> {
  const { itemId, unitPrice, quantity } = params;
  const sb = requireSupabase();

  if (quantity !== undefined && quantity <= 0) {
    const { error } = await sb.from('order_items').delete().eq('id', itemId);
    if (error) throw error;
    return;
  }

  const patch: Record<string, number> = {};
  if (unitPrice !== undefined) patch.unit_price = Math.max(0, unitPrice);
  if (quantity !== undefined) patch.quantity = Math.max(1, quantity);
  const { error } = await sb.from('order_items').update(patch).eq('id', itemId);
  if (error) throw error;
}

export async function settleAndFinishTable(params: {
  table: RestaurantTable;
  activeOrders: Order[];
  discountAmount: number;
  taxPercent: number;
  paymentMethod: PaymentMethod;
  cashierName: string;
}): Promise<Bill> {
  const { table, activeOrders, discountAmount, taxPercent, paymentMethod, cashierName } = params;
  const sb = requireSupabase();

  const mergedMap = new Map<string, BillSnapshotItem>();
  for (const order of activeOrders) {
    for (const item of order.items) {
      const key = `${item.menuItemId}__${item.variant}__${item.unitPrice}`;
      const existing = mergedMap.get(key);
      if (existing) {
        existing.quantity += item.quantity;
        existing.lineTotal = existing.quantity * existing.unitPrice;
      } else {
        mergedMap.set(key, {
          menuItemId: item.menuItemId,
          nameEn: item.nameEn,
          nameMr: item.nameMr,
          variant: item.variant,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.quantity * item.unitPrice,
          isMrp: item.isMrp,
        });
      }
    }
  }

  const itemsSnapshot = Array.from(mergedMap.values());
  const subtotal = itemsSnapshot.reduce((acc, item) => acc + item.lineTotal, 0);
  const safeDiscount = Math.min(Math.max(0, discountAmount), subtotal);
  const taxableBase = Math.max(0, subtotal - safeDiscount);
  const taxAmount = Math.round(((taxableBase * Math.max(0, taxPercent)) / 100) * 100) / 100;
  const totalAmount = Math.round((taxableBase + taxAmount) * 100) / 100;

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const billNumber = `SH-${datePart}-${randomSuffix}`;
  const orderIds = activeOrders.map((o) => o.id);

  const { data: billRow, error: billErr } = await sb
    .from('bills')
    .insert({
      bill_number: billNumber,
      table_id: table.id,
      table_label: table.label,
      subtotal,
      discount_amount: safeDiscount,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      payment_method: paymentMethod,
      payment_status: 'paid',
      cashier_name: cashierName,
      items_snapshot: itemsSnapshot,
    })
    .select('*')
    .single();

  if (billErr || !billRow) throw billErr ?? new Error('Failed to save bill');

  if (orderIds.length > 0) {
    const { error: ordersErr } = await sb
      .from('orders')
      .update({ status: 'paid', bill_id: billRow.id })
      .in('id', orderIds);
    if (ordersErr) throw ordersErr;
  }

  const { error: tableErr } = await sb
    .from('restaurant_tables')
    .update({ status: 'available' })
    .eq('id', table.id);
  if (tableErr) throw tableErr;

  return {
    id: String(billRow.id),
    billNumber: String(billRow.bill_number),
    tableId: Number(billRow.table_id),
    tableLabel: String(billRow.table_label),
    subtotal: Number(billRow.subtotal),
    discountAmount: Number(billRow.discount_amount),
    taxAmount: Number(billRow.tax_amount),
    totalAmount: Number(billRow.total_amount),
    paymentMethod: billRow.payment_method as PaymentMethod,
    paymentStatus: 'paid',
    cashierName: String(billRow.cashier_name),
    itemsSnapshot,
    createdAt: String(billRow.created_at),
  };
}

// ============================================================================
// Admin Operations: Stock, Expenses, Direct Sales & Staff Accounts
// ============================================================================

export async function upsertStockItem(params: {
  id?: string;
  name: string;
  nameMr?: string;
  category: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  unitCost: number;
}): Promise<void> {
  const { id, name, nameMr = '', category, unit, quantity, minQuantity, unitCost } = params;
  const sb = requireSupabase();
  const payload = {
    name: name.trim(),
    name_mr: nameMr.trim(),
    category: category.trim(),
    unit: unit.trim(),
    quantity: Math.max(0, quantity),
    min_quantity: Math.max(0, minQuantity),
    unit_cost: Math.max(0, unitCost),
  };

  if (id) {
    const { error } = await sb.from('stock_items').update(payload).eq('id', id);
    if (error) throw error;
  } else {
    const { error } = await sb.from('stock_items').insert(payload);
    if (error) throw error;
  }
}

export async function adjustStockQuantity(params: {
  item: StockItem;
  delta: number;
  recordAsExpense?: boolean;
  recordedBy?: string;
}): Promise<void> {
  const { item, delta, recordAsExpense = false, recordedBy = 'Admin' } = params;
  const nextQty = Math.max(0, Math.round((item.quantity + delta) * 100) / 100);
  const sb = requireSupabase();

  const { error } = await sb
    .from('stock_items')
    .update({ quantity: nextQty })
    .eq('id', item.id);
  if (error) throw error;

  if (recordAsExpense && delta > 0 && item.unitCost > 0) {
    await addExpense({
      title: `Restock: ${item.name} (+${delta} ${item.unit})`,
      category:
        item.category === 'Dairy & Paneer' ||
        item.category === 'Vegetables & Fruits' ||
        item.category === 'Groceries & Spices' ||
        item.category === 'Gas & Fuel'
          ? (item.category as ExpenseCategory)
          : 'Other',
      amount: Math.round(delta * item.unitCost * 100) / 100,
      paymentMethod: 'cash',
      expenseDate: new Date().toISOString().slice(0, 10),
      notes: 'Auto-logged from stock purchase',
      recordedBy,
    });
  }
}

export async function deleteStockItem(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('stock_items').delete().eq('id', id);
  if (error) throw error;
}

export async function addExpense(params: {
  title: string;
  category: ExpenseCategory;
  amount: number;
  paymentMethod: PaymentMethod;
  expenseDate: string;
  notes?: string;
  recordedBy: string;
}): Promise<void> {
  const { title, category, amount, paymentMethod, expenseDate, notes = '', recordedBy } = params;
  const sb = requireSupabase();
  const { error } = await sb.from('expenses').insert({
    title: title.trim(),
    category,
    amount: Math.max(0, amount),
    payment_method: paymentMethod,
    expense_date: expenseDate,
    notes: notes.trim(),
    recorded_by: recordedBy,
  });
  if (error) throw error;
}

export async function deleteExpense(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('expenses').delete().eq('id', id);
  if (error) throw error;
}

export async function addManualSaleBill(params: {
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  cashierName: string;
}): Promise<void> {
  const { description, amount, paymentMethod, cashierName } = params;
  const sb = requireSupabase();
  const safeAmt = Math.max(0, amount);
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const billNumber = `SH-DIR-${datePart}-${randomSuffix}`;
  const itemsSnapshot: BillSnapshotItem[] = [
    {
      menuItemId: 'manual-sale',
      nameEn: description.trim() || 'Direct / Catering Sale',
      nameMr: 'थेट विक्री / ऑर्डर',
      variant: 'Regular',
      unitPrice: safeAmt,
      quantity: 1,
      lineTotal: safeAmt,
      isMrp: false,
    },
  ];

  const { error } = await sb.from('bills').insert({
    bill_number: billNumber,
    table_id: 99,
    table_label: 'Direct / Catering',
    subtotal: safeAmt,
    discount_amount: 0,
    tax_amount: 0,
    total_amount: safeAmt,
    payment_method: paymentMethod,
    payment_status: 'paid',
    cashier_name: cashierName,
    items_snapshot: itemsSnapshot,
  });
  if (error) throw error;
}

export async function upsertStaffAccount(params: {
  id?: string;
  email: string;
  displayName: string;
  role: UserRole;
  pinCode?: string;
  isActive: boolean;
}): Promise<void> {
  const { id, email, displayName, role, pinCode, isActive } = params;
  const sb = requireSupabase();
  const { error } = await sb.rpc('admin_upsert_staff_account', {
    p_id: id ?? null,
    p_email: email.trim().toLowerCase(),
    p_display_name: displayName.trim(),
    p_role: role,
    p_pin: pinCode && pinCode.trim().length > 0 ? pinCode.trim() : null,
    p_is_active: isActive,
  });
  if (error) throw error;
}

export async function deleteStaffAccount(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('staff_users').delete().eq('id', id);
  if (error) throw error;
}
