import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  History,
  Minus,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Smartphone,
  Utensils,
} from 'lucide-react';
import {
  settleAndFinishTable,
  updateOrderItemPriceOrQty,
} from '../services/posStore';
import type {
  Bill,
  Order,
  PaymentMethod,
  RestaurantTable,
  StaffSession,
} from '../types/pos';
import { BillReceiptModal } from './BillReceiptModal';
import { TableFloorPlan } from './TableFloorPlan';

interface CounterPortalProps {
  session: StaffSession;
  tables: RestaurantTable[];
  orders: Order[];
  bills: Bill[];
  onSynced: () => Promise<void>;
}

const KOT_STATUS_LABELS: Record<Order['status'], { text: string; cls: string }> = {
  pending: { text: 'Pending', cls: 'bg-sky-100 text-sky-900' },
  processing: { text: 'Processing', cls: 'bg-amber-100 text-amber-900' },
  done: { text: 'Done (Ready)', cls: 'bg-emerald-100 text-emerald-900' },
  served: { text: 'Served', cls: 'bg-[#F6EAE0] text-[#7B3818]' },
  paid: { text: 'Paid', cls: 'bg-neutral-100 text-neutral-600' },
  cancelled: { text: 'Cancelled', cls: 'bg-rose-100 text-rose-800' },
};

export function CounterPortal({
  session,
  tables,
  orders,
  bills,
  onSynced,
}: CounterPortalProps) {
  const [viewTab, setViewTab] = useState<'billing' | 'history'>('billing');
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [mobileShowBill, setMobileShowBill] = useState(false);
  const [discountInput, setDiscountInput] = useState<number>(0);
  const [gstPercent, setGstPercent] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [settling, setSettling] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<Bill | null>(null);
  const [toast, setToast] = useState<string | null>(null);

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

  const activeTablesCount = useMemo(() => activeOrdersByTable.size, [activeOrdersByTable]);

  const todaySales = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return bills
      .filter((b) => b.createdAt.slice(0, 10) === todayStr)
      .reduce((sum, b) => sum + b.totalAmount, 0);
  }, [bills]);

  const effectiveSelectedTableId = useMemo(() => {
    if (selectedTableId && (activeOrdersByTable.get(selectedTableId)?.length ?? 0) > 0) {
      return selectedTableId;
    }
    const firstActive = tables.find((t) => (activeOrdersByTable.get(t.id)?.length ?? 0) > 0);
    return firstActive ? firstActive.id : selectedTableId;
  }, [selectedTableId, activeOrdersByTable, tables]);

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === effectiveSelectedTableId) ?? null,
    [tables, effectiveSelectedTableId]
  );

  const selectedOrders = useMemo(
    () => (selectedTable ? activeOrdersByTable.get(selectedTable.id) ?? [] : []),
    [selectedTable, activeOrdersByTable]
  );

  const billPreview = useMemo(() => {
    const subtotal = selectedOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0),
      0
    );
    const safeDiscount = Math.min(Math.max(0, discountInput || 0), subtotal);
    const taxable = Math.max(0, subtotal - safeDiscount);
    const taxAmount = Math.round(((taxable * gstPercent) / 100) * 100) / 100;
    const totalAmount = Math.round((taxable + taxAmount) * 100) / 100;
    return { subtotal, safeDiscount, taxAmount, totalAmount };
  }, [selectedOrders, discountInput, gstPercent]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3500);
  };

  const handlePreviewDraftBill = () => {
    if (!selectedTable || selectedOrders.length === 0) return;
    const mergedMap = new Map<string, Bill['itemsSnapshot'][number]>();
    for (const order of selectedOrders) {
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

    setActiveReceipt({
      id: 'draft',
      billNumber: 'DRAFT-PREVIEW',
      tableId: selectedTable.id,
      tableLabel: selectedTable.label,
      subtotal: billPreview.subtotal,
      discountAmount: billPreview.safeDiscount,
      taxAmount: billPreview.taxAmount,
      totalAmount: billPreview.totalAmount,
      paymentMethod,
      paymentStatus: 'paid',
      cashierName: session.displayName,
      itemsSnapshot: Array.from(mergedMap.values()),
      createdAt: new Date().toISOString(),
    });
  };

  const handleFinishTable = async () => {
    if (!selectedTable || selectedOrders.length === 0) return;
    setSettling(true);
    try {
      const completedBill = await settleAndFinishTable({
        table: selectedTable,
        activeOrders: selectedOrders,
        discountAmount: discountInput || 0,
        taxPercent: gstPercent,
        paymentMethod,
        cashierName: session.displayName,
      });
      setDiscountInput(0);
      setSelectedTableId(null);
      setMobileShowBill(false);
      await onSynced();
      setActiveReceipt(completedBill);
      showToast(
        `Payment received (₹${completedBill.totalAmount}) & ${selectedTable.label} finished!`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to finish table');
    } finally {
      setSettling(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-7">
      {toast && (
        <div className="mb-3 rounded-2xl border border-emerald-300 bg-emerald-50/95 px-4 py-2.5 text-xs font-semibold text-emerald-900 shadow-sm backdrop-blur-md sm:text-sm">
          {toast}
        </div>
      )}

      {/* Top Counter Metrics & Tabs */}
      <div className="mb-4 flex flex-col gap-3 rounded-[22px] border border-white/80 bg-white/65 p-3.5 shadow-[0_14px_36px_-14px_rgba(79,38,18,0.14)] backdrop-blur-2xl sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#A04E25] text-white shadow-sm sm:h-11 sm:w-11">
              <ReceiptIndianRupee className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#4F2612] sm:text-xl">
                Counter &amp; Billing (काउंटर)
              </h2>
              <p className="text-[11px] text-[#7A5945] sm:text-xs">
                Live order mirror • Generate bill &amp; finish table
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            <div className="rounded-full border border-[#E7D8C8] bg-white/85 px-3 py-1 text-[11px] sm:text-xs">
              <span className="text-[#7A5945]">Active: </span>
              <span className="font-extrabold text-[#A04E25]">{activeTablesCount}</span>
            </div>
            <div className="rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 text-[11px] sm:text-xs">
              <span className="text-emerald-800">Today: </span>
              <span className="font-extrabold text-emerald-950">₹{todaySales.toFixed(0)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="grid flex-1 grid-cols-2 gap-1.5 rounded-full border border-white/80 bg-white/70 p-1 sm:flex sm:flex-none sm:border-none sm:bg-transparent sm:p-0">
            <button
              type="button"
              onClick={() => {
                setViewTab('billing');
                setMobileShowBill(false);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition sm:border ${
                viewTab === 'billing'
                  ? 'bg-[#A04E25] text-white shadow-sm sm:border-[#A04E25]'
                  : 'text-[#6B4834] hover:bg-white sm:border-white/80 sm:bg-white/75'
              }`}
            >
              <Utensils className="h-3.5 w-3.5" />
              Live Tables ({activeTablesCount})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('history')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition sm:border ${
                viewTab === 'history'
                  ? 'bg-[#A04E25] text-white shadow-sm sm:border-[#A04E25]'
                  : 'text-[#6B4834] hover:bg-white sm:border-white/80 sm:bg-white/75'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Bills ({bills.length})
            </button>
          </div>

        </div>
      </div>

      {viewTab === 'history' ? (
        <div className="rounded-[24px] border border-white/80 bg-white/70 p-4 shadow-[0_20px_50px_-15px_rgba(79,38,18,0.16)] backdrop-blur-2xl sm:p-5">
          <h3 className="font-display mb-3 text-base font-bold text-[#4F2612]">
            Completed Bills History
          </h3>
          {bills.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#7A5945]">
              No completed bills yet. Bills appear here once a table is settled.
            </div>
          ) : (
            <>
              {/* Mobile Card List */}
              <div className="space-y-2.5 sm:hidden">
                {bills.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7D8C8] bg-white/90 p-3.5"
                  >
                    <div>
                      <div className="text-xs font-extrabold text-[#A04E25]">{b.billNumber}</div>
                      <div className="text-sm font-bold text-[#4F2612]">
                        {b.tableLabel} • ₹{b.totalAmount.toFixed(2)}
                      </div>
                      <div className="text-[11px] text-[#7A5945]">
                        {b.paymentMethod.toUpperCase()} •{' '}
                        {new Date(b.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveReceipt(b)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E7D8C8] bg-[#FAF2E8] px-3 py-2 text-xs font-bold text-[#A04E25]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print
                    </button>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E7D8C8] text-[#7A5945]">
                      <th className="py-2.5 pr-3">Bill No</th>
                      <th className="py-2.5 pr-3">Table</th>
                      <th className="py-2.5 pr-3">Items</th>
                      <th className="py-2.5 pr-3">Payment</th>
                      <th className="py-2.5 pr-3 text-right">Total</th>
                      <th className="py-2.5 pr-3">Time</th>
                      <th className="py-2.5 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE3D5]">
                    {bills.map((b) => (
                      <tr key={b.id} className="hover:bg-white/60">
                        <td className="py-3 pr-3 font-bold text-[#A04E25]">{b.billNumber}</td>
                        <td className="py-3 pr-3 font-semibold text-[#4F2612]">{b.tableLabel}</td>
                        <td className="py-3 pr-3 text-xs text-[#6B4834]">
                          {b.itemsSnapshot.reduce((s, it) => s + it.quantity, 0)} items
                        </td>
                        <td className="py-3 pr-3 font-bold uppercase text-[#2E7D5B]">
                          {b.paymentMethod}
                        </td>
                        <td className="py-3 pr-3 text-right font-extrabold text-[#4F2612]">
                          ₹{b.totalAmount.toFixed(2)}
                        </td>
                        <td className="py-3 pr-3 text-xs text-[#7A5945]">
                          {new Date(b.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setActiveReceipt(b)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E7D8C8] bg-white/90 px-3 py-1 text-xs font-bold text-[#A04E25] shadow-sm transition hover:bg-white"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            View / Print
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Live Floor Plan Mirror (Hidden on mobile when viewing a bill) */}
          <div className={`${mobileShowBill ? 'hidden lg:block' : 'block'} lg:col-span-6`}>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#7A5945]">
              Live Floor Mirror (Tap any table to bill)
            </h3>
            <TableFloorPlan
              tables={tables}
              activeOrdersByTable={activeOrdersByTable}
              selectedTableId={selectedTable?.id ?? null}
              compact
              onSelectTable={(table) => {
                setSelectedTableId(table.id);
                setMobileShowBill(true);
              }}
            />
          </div>

          {/* Right: Live Price Breakdown & Final Bill Generation */}
          <div className={`${mobileShowBill ? 'block' : 'hidden lg:block'} lg:col-span-6`}>
            {mobileShowBill && (
              <button
                type="button"
                onClick={() => setMobileShowBill(false)}
                className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3.5 py-2 text-xs font-bold text-[#4F2612] shadow-sm lg:hidden"
              >
                <ArrowLeft className="h-4 w-4 text-[#A04E25]" />
                Back to All Tables
              </button>
            )}

            <div className="sticky top-20 rounded-[24px] border border-white/80 bg-white/75 p-4 shadow-[0_20px_50px_-15px_rgba(79,38,18,0.2)] backdrop-blur-2xl sm:p-6">
              {!selectedTable || selectedOrders.length === 0 ? (
                <div className="py-14 text-center">
                  <ReceiptIndianRupee className="mx-auto mb-2 h-10 w-10 text-[#A04E25]/60" />
                  <h3 className="font-display text-base font-bold text-[#4F2612]">
                    {selectedTable
                      ? `${selectedTable.label} has no active orders`
                      : 'Select an active table'}
                  </h3>
                  <p className="mt-1 text-xs text-[#7A5945]">
                    As soon as a waiter places an order, item prices and totals appear here automatically.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E7D8C8] pb-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#4F2612]">
                        {selectedTable.label}{' '}
                        <span className="font-mr text-base text-[#A04E25]">
                          ({selectedTable.labelMr})
                        </span>
                      </h3>
                      <p className="text-xs text-[#7A5945]">
                        {selectedOrders.length} KOT batch(es) synced
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handlePreviewDraftBill}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D8C8] bg-white/95 px-3.5 py-2 text-xs font-bold text-[#A04E25] shadow-sm transition hover:bg-white"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Preview / Print
                    </button>
                  </div>

                  {/* Orders & Items with Prices */}
                  <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                    {selectedOrders.map((order) => {
                      const st = KOT_STATUS_LABELS[order.status];
                      return (
                        <div
                          key={order.id}
                          className="rounded-2xl border border-[#E7D8C8] bg-white/90 p-3"
                        >
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-extrabold text-[#4F2612]">
                              KOT #{order.kotNumber} • {order.waiterName}
                            </span>
                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                              {st.text}
                            </span>
                          </div>
                          <div className="divide-y divide-[#EFE3D5]">
                            {order.items.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between gap-2 py-2 text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="font-bold text-[#4F2612]">
                                    {item.nameEn}
                                    {item.variant !== 'Regular' ? ` (${item.variant})` : ''}
                                  </div>
                                  <div className="font-mr text-[11px] text-[#7A5945]">
                                    {item.nameMr}
                                  </div>
                                </div>

                                {item.isMrp ? (
                                  <div className="flex items-center gap-1">
                                    <span className="text-[11px] text-[#7A5945]">MRP ₹</span>
                                    <input
                                      type="number"
                                      min={0}
                                      value={item.unitPrice}
                                      onChange={async (e) => {
                                        await updateOrderItemPriceOrQty({
                                          orderId: order.id,
                                          itemId: item.id,
                                          unitPrice: Number(e.target.value) || 0,
                                        });
                                        await onSynced();
                                      }}
                                      className="w-14 rounded-lg border border-[#E7D8C8] bg-white px-1.5 py-1 text-xs font-bold"
                                    />
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-[#7A5945]">
                                    ₹{item.unitPrice}
                                  </span>
                                )}

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await updateOrderItemPriceOrQty({
                                        orderId: order.id,
                                        itemId: item.id,
                                        quantity: item.quantity - 1,
                                      });
                                      await onSynced();
                                    }}
                                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFE2D4] text-[#A04E25]"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="min-w-4 text-center font-bold">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await updateOrderItemPriceOrQty({
                                        orderId: order.id,
                                        itemId: item.id,
                                        quantity: item.quantity + 1,
                                      });
                                      await onSynced();
                                    }}
                                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[#A04E25] text-white"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>

                                <div className="w-14 text-right font-extrabold text-[#4F2612]">
                                  ₹{item.unitPrice * item.quantity}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Discount & GST */}
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E7D8C8] pt-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase text-[#6B4834]">
                        Discount (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={discountInput}
                        onChange={(e) => setDiscountInput(Number(e.target.value) || 0)}
                        className="w-full rounded-xl border border-[#E7D8C8] bg-white/90 px-3 py-2 text-sm font-bold text-[#4F2612] focus:border-[#A04E25] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase text-[#6B4834]">
                        GST %
                      </label>
                      <select
                        value={gstPercent}
                        onChange={(e) => setGstPercent(Number(e.target.value))}
                        className="w-full rounded-xl border border-[#E7D8C8] bg-white/90 px-3 py-2 text-sm font-bold text-[#4F2612] focus:border-[#A04E25] focus:outline-none"
                      >
                        <option value={0}>0% (No GST)</option>
                        <option value={5}>5% (GST)</option>
                      </select>
                    </div>
                  </div>

                  {/* Payment Mode */}
                  <div className="mt-3">
                    <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#6B4834]">
                      Payment Method
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'cash', label: 'Cash', icon: Banknote },
                          { id: 'upi', label: 'UPI', icon: Smartphone },
                          { id: 'card', label: 'Card', icon: CreditCard },
                        ] as const
                      ).map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPaymentMethod(id)}
                          className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border py-2 text-xs font-bold transition ${
                            paymentMethod === id
                              ? 'border-[#A04E25] bg-[#A04E25] text-white shadow-sm'
                              : 'border-[#E7D8C8] bg-white/90 text-[#6B4834] hover:bg-white'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Totals & Settle CTA */}
                  <div className="mt-4 space-y-1.5 rounded-2xl border border-[#E7D8C8] bg-white/90 p-3.5 text-sm">
                    <div className="flex justify-between text-xs text-[#6B4834]">
                      <span>Subtotal</span>
                      <span className="font-bold">₹{billPreview.subtotal.toFixed(2)}</span>
                    </div>
                    {billPreview.safeDiscount > 0 && (
                      <div className="flex justify-between text-xs text-[#2E7D5B]">
                        <span>Discount</span>
                        <span className="font-bold">-₹{billPreview.safeDiscount.toFixed(2)}</span>
                      </div>
                    )}
                    {billPreview.taxAmount > 0 && (
                      <div className="flex justify-between text-xs text-[#6B4834]">
                        <span>GST ({gstPercent}%)</span>
                        <span className="font-bold">₹{billPreview.taxAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#E7D8C8] pt-1.5 text-base font-extrabold text-[#A04E25]">
                      <span>Payable Total</span>
                      <span>₹{billPreview.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={settling}
                    onClick={handleFinishTable}
                    className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2E7D5B] py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_-6px_rgba(46,125,91,0.45)] transition active:scale-[0.99] hover:bg-[#236247] disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {settling
                      ? 'Generating Bill...'
                      : `Payment Received & Finish ${selectedTable.label}`}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {activeReceipt && (
        <BillReceiptModal bill={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}
    </div>
  );
}
