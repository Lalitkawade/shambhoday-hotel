import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BellRing,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { MENU_CATEGORIES, MENU_ITEMS } from '../data/menu';
import { playChime } from '../hooks/usePosSync';
import { placeOrder, updateOrderStatus } from '../services/posStore';
import { TableFloorPlan } from './TableFloorPlan';
import type {
  CartDraftItem,
  ItemVariant,
  MenuItem,
  Order,
  RestaurantTable,
  StaffSession,
} from '../types/pos';

interface WaiterPortalProps {
  session: StaffSession;
  tables: RestaurantTable[];
  orders: Order[];
  onSynced: () => Promise<void>;
}

const STATUS_BADGE: Record<Order['status'], { label: string; cls: string }> = {
  pending: { label: 'Sent to Kitchen', cls: 'bg-sky-50/90 text-sky-900 border-sky-200' },
  processing: { label: 'Processing', cls: 'bg-amber-50/90 text-amber-900 border-amber-300' },
  done: { label: 'Ready to Serve!', cls: 'bg-emerald-50/95 text-emerald-900 border-emerald-400' },
  served: { label: 'Served', cls: 'bg-[#F6EAE0] text-[#7B3818] border-[#DFC0A8]' },
  paid: { label: 'Paid', cls: 'bg-neutral-100 text-neutral-600 border-neutral-300' },
  cancelled: { label: 'Cancelled', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export function WaiterPortal({ session, tables, orders, onSynced }: WaiterPortalProps) {
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartDraftItem[]>([]);
  const [orderNotes, setOrderNotes] = useState('');
  const [mrpInputs, setMrpInputs] = useState<Record<string, number>>({});
  const [showActiveKots, setShowActiveKots] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const prevDoneCountRef = useRef<number>(0);
  const readyOrders = useMemo(() => orders.filter((o) => o.status === 'done'), [orders]);

  useEffect(() => {
    if (readyOrders.length > prevDoneCountRef.current) {
      playChime('ready');
    }
    prevDoneCountRef.current = readyOrders.length;
  }, [readyOrders.length]);

  const activeOrdersByTable = useMemo(() => {
    const map = new Map<number, Order[]>();
    for (const o of orders) {
      if (o.status === 'paid' || o.status === 'cancelled') continue;
      const list = map.get(o.tableId) ?? [];
      list.push(o);
      map.set(o.tableId, list);
    }
    return map;
  }, [orders]);

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) ?? null,
    [tables, selectedTableId]
  );

  const selectedTableOrders = useMemo(
    () => (selectedTableId ? activeOrdersByTable.get(selectedTableId) ?? [] : []),
    [activeOrdersByTable, selectedTableId]
  );

  const selectedTableReadyOrders = useMemo(
    () => selectedTableOrders.filter((o) => o.status === 'done'),
    [selectedTableOrders]
  );

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MENU_ITEMS.filter((item) => {
      if (activeCategory !== 'all' && item.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        item.nameEn.toLowerCase().includes(q) ||
        item.nameMr.toLowerCase().includes(q) ||
        item.categoryEn.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  };

  const addToCart = (item: MenuItem, variant: ItemVariant = 'Regular') => {
    const unitPrice =
      variant === 'Half'
        ? item.halfPrice ?? 0
        : variant === 'Full'
          ? item.fullPrice ?? 0
          : item.isMrp
            ? mrpInputs[item.id] ?? item.price ?? 20
            : item.price ?? 0;

    const key = `${item.id}__${variant}`;
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1, unitPrice } : c));
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          nameEn: item.nameEn,
          nameMr: item.nameMr,
          category: item.categoryEn,
          variant,
          unitPrice,
          isMrp: Boolean(item.isMrp),
          quantity: 1,
          notes: '',
        },
      ];
    });
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) => {
      const next = prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0);
      if (next.length === 0) setMobileCartOpen(false);
      return next;
    });
  };

  const updateCartPrice = (key: string, price: number) => {
    setCart((prev) =>
      prev.map((c) => (c.key === key ? { ...c, unitPrice: Math.max(0, price) } : c))
    );
  };

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const handlePlaceOrder = async () => {
    if (!selectedTable || cart.length === 0) return;
    setSubmitting(true);
    try {
      await placeOrder({
        table: selectedTable,
        waiterName: session.displayName,
        items: cart,
        orderNotes,
      });
      setCart([]);
      setOrderNotes('');
      setMobileCartOpen(false);
      await onSynced();
      showToast(`Order sent to Kitchen & Counter for ${selectedTable.label}!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkServed = async (orderId: string, tableLabel: string) => {
    try {
      await updateOrderStatus(orderId, 'served');
      await onSynced();
      showToast(`Marked ${tableLabel} order as Served`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const renderCartBody = () => {
    if (!selectedTable) return null;
    if (cart.length === 0) {
      return (
        <div className="py-10 text-center text-sm text-[#8E7360]">
          Tap <strong>+ Add</strong> on menu items to build an order for{' '}
          <strong className="text-[#4F2612]">{selectedTable.label}</strong>.
        </div>
      );
    }

    return (
      <>
        <div className="max-h-[42vh] space-y-2.5 overflow-y-auto pr-1 lg:max-h-72">
          {cart.map((item) => (
            <div key={item.key} className="rounded-2xl border border-[#E7D8C8] bg-white/90 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#4F2612]">
                    {item.nameEn}
                    {item.variant !== 'Regular' ? ` (${item.variant})` : ''}
                  </div>
                  <div className="font-mr text-[11px] text-[#7A5945]">{item.nameMr}</div>
                </div>
                <div className="text-right text-xs font-extrabold text-[#A04E25]">
                  ₹{item.unitPrice * item.quantity}
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                {item.isMrp ? (
                  <div className="flex items-center gap-1 text-[11px]">
                    <span>MRP ₹</span>
                    <input
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) => updateCartPrice(item.key, Number(e.target.value) || 0)}
                      className="w-16 rounded-lg border border-[#E7D8C8] bg-white px-2 py-1 text-xs font-bold"
                    />
                  </div>
                ) : (
                  <span className="text-[11px] text-[#7A5945]">₹{item.unitPrice} each</span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.key, -1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE2D4] text-[#A04E25] active:scale-95"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-5 text-center text-sm font-bold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.key, 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#A04E25] text-white active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-xs font-bold text-[#6B4834]">
            Kitchen Instructions (Optional)
          </label>
          <input
            type="text"
            value={orderNotes}
            onChange={(e) => setOrderNotes(e.target.value)}
            placeholder="e.g. Less spicy, Jain, extra butter..."
            className="w-full rounded-xl border border-[#E7D8C8] bg-white/90 px-3.5 py-2.5 text-xs text-[#3E1F10] placeholder:text-[#9D8574] focus:border-[#A04E25] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="mt-4 border-t border-[#E7D8C8] pt-3">
          <div className="mb-3 flex items-center justify-between text-sm font-extrabold text-[#4F2612]">
            <span>KOT Estimated Total</span>
            <span className="text-lg text-[#A04E25]">₹{cartTotal}</span>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handlePlaceOrder}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#A04E25] py-3 text-sm font-bold text-white shadow-[0_10px_24px_-6px_rgba(160,78,37,0.5)] transition active:scale-[0.99] hover:bg-[#873E1A] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Sending Order...' : 'Place Order to Kitchen'}
          </button>
          <p className="mt-2 flex items-center justify-center gap-1 text-[11px] text-[#7A5945]">
            <ChefHat className="h-3.5 w-3.5 text-[#A04E25]" />
            Replicates simultaneously to Kitchen & Counter
          </p>
        </div>
      </>
    );
  };

  // TABLE GRID VIEW
  if (!selectedTable) {
    return (
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-7">
        {toast && (
          <div className="mb-3 rounded-2xl border border-emerald-300 bg-emerald-50/95 px-4 py-2.5 text-xs font-semibold text-emerald-900 shadow-sm backdrop-blur-md sm:text-sm">
            {toast}
          </div>
        )}

        {/* Ready-to-Serve Alert Strip */}
        {readyOrders.length > 0 && (
          <div className="mb-4 rounded-[22px] border border-emerald-300 bg-emerald-50/90 p-3.5 shadow-[0_14px_36px_-12px_rgba(16,185,129,0.22)] backdrop-blur-xl sm:p-4">
            <div className="mb-2 flex items-center gap-2 text-emerald-900">
              <BellRing className="h-4 w-4 animate-bounce text-emerald-700 sm:h-5 sm:w-5" />
              <h2 className="text-xs font-extrabold uppercase tracking-wide sm:text-sm">
                Ready in Kitchen ({readyOrders.length}) — Serve to Table
              </h2>
            </div>
            <div className="flex flex-col gap-2 sm:grid sm:grid-cols-2 lg:grid-cols-3">
              {readyOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex w-full min-w-0 items-center justify-between gap-2.5 rounded-2xl border border-emerald-200 bg-white/95 px-3 py-2.5 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#4F2612]">
                      <span>{order.tableLabel}</span>
                      <span className="text-[11px] font-medium text-[#7A5945]">
                        (KOT #{order.kotNumber})
                      </span>
                    </div>
                    <div className="truncate text-xs text-[#6B4834]">
                      {order.items.map((it) => `${it.quantity}× ${it.nameEn}`).join(', ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleMarkServed(order.id, order.tableLabel)}
                    className="shrink-0 whitespace-nowrap rounded-full bg-[#2E7D5B] px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition active:scale-95 hover:bg-[#236247] sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    Mark Served
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Frosted Heading Strip */}
        <div className="mb-4 flex flex-col gap-2.5 rounded-[22px] border border-white/80 bg-white/65 px-4 py-3.5 shadow-[0_14px_36px_-14px_rgba(79,38,18,0.14)] backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#4F2612] sm:text-2xl">
              Select Table
            </h2>
            <p className="font-mr text-xs font-medium text-[#7A5945]">
              ऑर्डर घेण्यासाठी टेबल निवडा
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold sm:gap-2 sm:text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D8C8] bg-white/85 px-2.5 py-1 text-[#6B4834]">
              <span className="h-2 w-2 rounded-full bg-[#CBB59F]" /> Available
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/90 px-2.5 py-1 text-amber-900">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Cooking
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50/90 px-2.5 py-1 text-emerald-900">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Ready
            </span>
          </div>
        </div>

        {/* Client Spatial Floor Plan (A1-A4, B1-B5, C1-C5, D1-D2, Counter, Entry) */}
        <TableFloorPlan
          tables={tables}
          activeOrdersByTable={activeOrdersByTable}
          selectedTableId={selectedTableId}
          onSelectTable={(table) => {
            setSelectedTableId(table.id);
            setCart([]);
            setOrderNotes('');
            setShowActiveKots(false);
            setMobileCartOpen(false);
          }}
        />
      </div>
    );
  }

  // ORDER TAKING APP VIEW FOR SELECTED TABLE
  return (
    <div className="mx-auto max-w-7xl px-3 pb-28 pt-3 sm:px-6 lg:pb-10 lg:pt-5">
      {toast && (
        <div className="mb-3 rounded-2xl border border-emerald-300 bg-emerald-50/95 px-4 py-2.5 text-xs font-semibold text-emerald-900 shadow-sm backdrop-blur-md sm:text-sm">
          {toast}
        </div>
      )}

      {/* Sticky App Sub-Header for Selected Table + Search + Categories */}
      <div className="sticky top-14 z-20 -mx-3 mb-3 border-b border-white/75 bg-[#EFE6D8]/85 px-3 pb-2.5 pt-2 backdrop-blur-2xl sm:static sm:mx-0 sm:mb-4 sm:rounded-[24px] sm:border sm:border-white/80 sm:bg-white/65 sm:p-4 sm:shadow-[0_14px_36px_-14px_rgba(79,38,18,0.14)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedTableId(null)}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E7D8C8] bg-white/90 px-3 text-xs font-bold text-[#4F2612] shadow-sm active:scale-95"
            >
              <ArrowLeft className="h-4 w-4 text-[#A04E25]" />
              <span>Tables</span>
            </button>
            <div>
              <h2 className="font-display text-base font-bold leading-tight text-[#4F2612] sm:text-lg">
                {selectedTable.label}{' '}
                <span className="font-mr text-sm font-bold text-[#A04E25]">
                  ({selectedTable.labelMr})
                </span>
              </h2>
              <p className="text-[11px] text-[#7A5945]">
                {selectedTableOrders.length} active KOT(s)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedTableOrders.length > 0 && (
              <button
                type="button"
                onClick={() => setShowActiveKots((v) => !v)}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E7D8C8] bg-white/90 px-3 text-xs font-bold text-[#A04E25] shadow-sm"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>KOTs ({selectedTableOrders.length})</span>
                {showActiveKots ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative mt-2.5 sm:mt-3">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E7360]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search menu (English / मराठी)..."
            className="w-full rounded-full border border-[#E7D8C8] bg-white/90 py-2 pl-10 pr-9 text-sm text-[#3E1F10] placeholder:text-[#9D8574] focus:border-[#A04E25] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E7360]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Swipeable Category Filter Pills */}
        <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5 sm:hidden">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
              activeCategory === 'all'
                ? 'border-[#A04E25] bg-[#A04E25] text-white'
                : 'border-white/80 bg-white/80 text-[#6B4834]'
            }`}
          >
            All
          </button>
          {MENU_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                activeCategory === cat.id
                  ? 'border-[#A04E25] bg-[#A04E25] text-white'
                  : 'border-white/80 bg-white/80 text-[#6B4834]'
              }`}
            >
              {cat.titleEn}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Serve Banner if this table has a Ready KOT */}
      {selectedTableReadyOrders.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50/95 px-4 py-2.5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
            <BellRing className="h-4 w-4 text-emerald-700" />
            <span>{selectedTableReadyOrders.length} KOT ready in kitchen!</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedTableReadyOrders.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => handleMarkServed(o.id, o.tableLabel)}
                className="rounded-full bg-[#2E7D5B] px-3 py-1 text-xs font-bold text-white active:scale-95"
              >
                Serve KOT #{o.kotNumber}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Expandable Active KOTs Drawer/Panel */}
      {showActiveKots && selectedTableOrders.length > 0 && (
        <div className="mb-4 rounded-[22px] border border-white/80 bg-white/70 p-3.5 shadow-sm backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#A04E25]">
            <span>Active KOTs on {selectedTable.label}</span>
            <button
              type="button"
              onClick={() => setShowActiveKots(false)}
              className="rounded-full px-2 py-0.5 text-[11px] text-[#7A5945]"
            >
              Hide
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {selectedTableOrders.map((order) => {
              const badge = STATUS_BADGE[order.status];
              return (
                <div
                  key={order.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E7D8C8] bg-white/90 p-3 shadow-sm"
                >
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-extrabold text-[#4F2612]">
                        KOT #{order.kotNumber}
                      </span>
                      <span className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold sm:px-2.5 sm:text-[11px] ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <ul className="space-y-0.5 text-xs text-[#6B4834]">
                      {order.items.map((it) => (
                        <li key={it.id} className="flex justify-between">
                          <span>
                            {it.quantity}× {it.nameEn}
                            {it.variant !== 'Regular' ? ` (${it.variant})` : ''}
                          </span>
                          <span className="font-bold text-[#4F2612]">
                            ₹{it.unitPrice * it.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {order.status === 'done' && (
                    <button
                      type="button"
                      onClick={() => handleMarkServed(order.id, order.tableLabel)}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#2E7D5B] py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#236247]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Served to Table
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Split: Menu Browser + Desktop Cart */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Menu Section */}
        <div className="lg:col-span-8">
          {/* Desktop Category Filter Pills */}
          <div className="no-scrollbar mb-3 hidden gap-2 overflow-x-auto pb-1 sm:flex">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                activeCategory === 'all'
                  ? 'border-[#A04E25] bg-[#A04E25] text-white shadow-sm'
                  : 'border-white/80 bg-white/75 text-[#6B4834] backdrop-blur-md hover:bg-white'
              }`}
            >
              All ({MENU_ITEMS.length})
            </button>
            {MENU_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                  activeCategory === cat.id
                    ? 'border-[#A04E25] bg-[#A04E25] text-white shadow-sm'
                    : 'border-white/80 bg-white/75 text-[#6B4834] backdrop-blur-md hover:bg-white'
                }`}
              >
                <span className="font-mr">{cat.titleMr}</span> • {cat.titleEn}
              </button>
            ))}
          </div>

          {/* Menu Items List/Grid */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            {filteredMenu.map((item) => {
              const hasHalfFull =
                item.halfPrice !== undefined && item.fullPrice !== undefined;
              const regularInCart = cart.find((c) => c.key === `${item.id}__Regular`);
              const halfInCart = cart.find((c) => c.key === `${item.id}__Half`);
              const fullInCart = cart.find((c) => c.key === `${item.id}__Full`);

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-[20px] border border-white/85 bg-white/75 p-3.5 shadow-[0_8px_24px_-12px_rgba(79,38,18,0.16)] backdrop-blur-xl transition sm:p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border border-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-700" />
                        </span>
                        <h3 className="font-mr text-sm font-bold text-[#4F2612]">
                          {item.nameMr}
                        </h3>
                        {item.isSpicy && (
                          <span title="Spicy" className="text-rose-600">
                            <Flame className="h-3.5 w-3.5" />
                          </span>
                        )}
                        {item.isChefSpecial && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            <Award className="h-3 w-3" /> Special
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#6B4834]">{item.nameEn}</p>
                      <p className="text-[11px] text-[#8E7360]">{item.categoryEn}</p>
                    </div>

                    {!hasHalfFull && (
                      <span className="shrink-0 rounded-full border border-[#E7D8C8] bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#A04E25]">
                        {item.isMrp ? '@ MRP' : `₹${item.price}`}
                      </span>
                    )}
                  </div>

                  {/* Action Controls */}
                  <div className="mt-2.5">
                    {hasHalfFull ? (
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { variant: 'Half' as const, price: item.halfPrice!, inCart: halfInCart },
                            { variant: 'Full' as const, price: item.fullPrice!, inCart: fullInCart },
                          ] as const
                        ).map(({ variant, price, inCart }) => (
                          <div
                            key={variant}
                            className="flex items-center justify-between rounded-xl border border-[#E7D8C8] bg-white/90 px-2.5 py-1.5"
                          >
                            <div className="text-xs">
                              <span className="font-bold text-[#4F2612]">{variant}</span>{' '}
                              <span className="font-bold text-[#A04E25]">₹{price}</span>
                            </div>
                            {inCart ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(inCart.key, -1)}
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFE2D4] text-[#A04E25]"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="min-w-4 text-center text-xs font-bold">
                                  {inCart.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(inCart.key, 1)}
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#A04E25] text-white"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(item, variant)}
                                className="rounded-full bg-[#A04E25] px-2.5 py-1 text-[11px] font-bold text-white active:scale-95"
                              >
                                + Add
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        {item.isMrp ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-[#6B4834]">MRP ₹</span>
                            <input
                              type="number"
                              min={0}
                              value={mrpInputs[item.id] ?? item.price ?? 20}
                              onChange={(e) =>
                                setMrpInputs((prev) => ({
                                  ...prev,
                                  [item.id]: Number(e.target.value) || 0,
                                }))
                              }
                              className="w-16 rounded-xl border border-[#E7D8C8] bg-white px-2 py-1 text-xs font-bold text-[#4F2612]"
                            />
                          </div>
                        ) : (
                          <span />
                        )}

                        {regularInCart ? (
                          <div className="flex items-center gap-2 rounded-full border border-[#A04E25]/40 bg-white/95 px-2 py-1">
                            <button
                              type="button"
                              onClick={() => updateCartQty(regularInCart.key, -1)}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFE2D4] text-[#A04E25] active:scale-95"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-5 text-center text-sm font-extrabold text-[#4F2612]">
                              {regularInCart.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(regularInCart.key, 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#A04E25] text-white active:scale-95"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(item, 'Regular')}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#A04E25] px-4 py-1.5 text-xs font-bold text-white shadow-sm transition active:scale-95 hover:bg-[#873E1A]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop Sticky Cart Panel */}
        <div className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-20 rounded-[26px] border border-white/80 bg-white/70 p-5 shadow-[0_20px_50px_-15px_rgba(79,38,18,0.2)] backdrop-blur-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-[#E7D8C8] pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#A04E25]" />
                <h3 className="font-display text-base font-bold text-[#4F2612]">
                  New KOT • {selectedTable.label}
                </h3>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              )}
            </div>
            {renderCartBody()}
          </div>
        </div>
      </div>

      {/* Mobile Floating Bottom Cart Bar */}
      {cart.length > 0 && !mobileCartOpen && (
        <div className="fixed inset-x-3 bottom-3 z-30 pb-[env(safe-area-inset-bottom)] lg:hidden">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="flex w-full items-center justify-between rounded-full border border-white/50 bg-[#A04E25] px-5 py-3.5 text-white shadow-[0_14px_34px_-6px_rgba(79,38,18,0.55)] active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5 text-left">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-extrabold">
                {cartItemCount}
              </span>
              <div>
                <div className="text-xs font-bold leading-tight">
                  {selectedTable.label} • ₹{cartTotal}
                </div>
                <div className="text-[11px] opacity-90">Tap to review &amp; send KOT</div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#A04E25]">
              Send KOT
              <Send className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      )}

      {/* Mobile Slide-Up Bottom Sheet Cart Drawer */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-40 flex items-end bg-[#3E1F10]/50 backdrop-blur-sm lg:hidden">
          <div className="w-full rounded-t-[28px] border-t border-white/80 bg-[#FAF5EE]/95 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl backdrop-blur-2xl">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#D9C7B3]" />
            <div className="mb-3 flex items-center justify-between border-b border-[#E7D8C8] pb-2.5">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#A04E25]" />
                <h3 className="font-display text-base font-bold text-[#4F2612]">
                  New KOT • {selectedTable.label}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCart([]);
                      setMobileCartOpen(false);
                    }}
                    className="rounded-full px-2.5 py-1 text-xs font-semibold text-rose-700"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  className="rounded-full border border-[#E7D8C8] bg-white p-1.5 text-[#6B4834]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            {renderCartBody()}
          </div>
        </div>
      )}
    </div>
  );
}
