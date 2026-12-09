import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playChime } from '../hooks/usePosSync';
import { updateOrderStatus } from '../services/posStore';
import type { Order, OrderStatus } from '../types/pos';

interface KitchenPortalProps {
  orders: Order[];
  onSynced: () => Promise<void>;
}

type KitchenTab = 'active' | 'done' | 'served';

function isLocalToday(isoDate: string): boolean {
  const d = new Date(isoDate);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function formatElapsed(createdAt: string, endTimeMs: number): { text: string; isUrgent: boolean } {
  const diffSec = Math.max(0, Math.floor((endTimeMs - new Date(createdAt).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return {
    text: mins > 0 ? `${mins}m ${secs}s` : `${secs}s`,
    isUrgent: mins >= 15,
  };
}

export function KitchenPortal({ orders, onSynced }: KitchenPortalProps) {
  const [tab, setTab] = useState<KitchenTab>('active');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const todayOrders = useMemo(
    () => orders.filter((o) => isLocalToday(o.createdAt)),
    [orders]
  );

  const pendingOrders = useMemo(
    () => todayOrders.filter((o) => o.status === 'pending'),
    [todayOrders]
  );
  const processingOrders = useMemo(
    () => todayOrders.filter((o) => o.status === 'processing'),
    [todayOrders]
  );
  const doneOrders = useMemo(
    () => todayOrders.filter((o) => o.status === 'done'),
    [todayOrders]
  );
  const servedOrders = useMemo(
    () => todayOrders.filter((o) => o.status === 'served'),
    [todayOrders]
  );

  useEffect(() => {
    if (pendingOrders.length + processingOrders.length === 0) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [pendingOrders.length, processingOrders.length]);

  const prevPendingCount = useRef(pendingOrders.length);
  useEffect(() => {
    if (soundEnabled && pendingOrders.length > prevPendingCount.current) {
      playChime('new-order');
    }
    prevPendingCount.current = pendingOrders.length;
  }, [pendingOrders.length, soundEnabled]);

  const displayedOrders = useMemo(() => {
    if (tab === 'active') return [...pendingOrders, ...processingOrders];
    if (tab === 'done') return doneOrders;
    return servedOrders;
  }, [tab, pendingOrders, processingOrders, doneOrders, servedOrders]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      await onSynced();
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-7">
      {/* Top KDS Summary & Controls */}
      <div className="mb-4 flex flex-col gap-3 rounded-[22px] border border-white/80 bg-white/65 p-3.5 shadow-[0_14px_36px_-14px_rgba(79,38,18,0.14)] backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#A04E25] text-white shadow-sm sm:h-11 sm:w-11">
              <ChefHat className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#4F2612] sm:text-xl">
                Kitchen Display (स्वयंपाकघर)
              </h2>
              <p className="text-[11px] text-[#7A5945] sm:text-xs">
                Tap <strong>Processing</strong> then <strong>Done</strong> when ready.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-bold transition sm:hidden ${
              soundEnabled
                ? 'border-[#E7D8C8] bg-white/90 text-[#A04E25]'
                : 'border-neutral-300 bg-white/60 text-neutral-500'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="rounded-full border border-sky-200 bg-sky-50/90 px-2.5 py-1 text-[11px] font-extrabold text-sky-900 sm:px-3 sm:text-xs">
            New: {pendingOrders.length}
          </span>
          <span className="rounded-full border border-amber-300 bg-amber-50/90 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 sm:px-3 sm:text-xs">
            Processing: {processingOrders.length}
          </span>
          <span className="rounded-full border border-emerald-300 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-extrabold text-emerald-900 sm:px-3 sm:text-xs">
            Done: {doneOrders.length}
          </span>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className={`hidden items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition sm:inline-flex ${
              soundEnabled
                ? 'border-[#E7D8C8] bg-white/85 text-[#A04E25]'
                : 'border-neutral-300 bg-white/60 text-neutral-500'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>
      </div>

      {/* App-style Segmented Tabs on Mobile */}
      <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-full border border-white/80 bg-white/65 p-1 backdrop-blur-xl sm:flex sm:w-fit sm:gap-2 sm:border-none sm:bg-transparent sm:p-0">
        {(
          [
            { id: 'active', label: `Active (${pendingOrders.length + processingOrders.length})` },
            { id: 'done', label: `Ready (${doneOrders.length})` },
            { id: 'served', label: `Served (${servedOrders.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3 py-2 text-xs font-bold transition sm:border sm:px-4 sm:text-sm ${
              tab === t.id
                ? 'bg-[#A04E25] text-white shadow-sm sm:border-[#A04E25]'
                : 'text-[#6B4834] hover:bg-white/80 sm:border-white/80 sm:bg-white/70'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* KOT Cards Grid */}
      {displayedOrders.length === 0 ? (
        <div className="rounded-[24px] border border-white/80 bg-white/60 py-14 text-center shadow-sm backdrop-blur-xl">
          <ChefHat className="mx-auto mb-2 h-10 w-10 text-[#A04E25]/60" />
          <p className="font-display text-base font-bold text-[#4F2612]">
            No orders in this queue
          </p>
          <p className="mt-1 text-xs text-[#7A5945]">
            New orders placed by waiters will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {displayedOrders.map((order) => {
            const isPending = order.status === 'pending';
            const isProcessing = order.status === 'processing';
            const isDone = order.status === 'done';
            const endTimeMs =
              isPending || isProcessing ? nowMs : new Date(order.updatedAt).getTime();
            const elapsed = formatElapsed(order.createdAt, endTimeMs);

            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between overflow-hidden rounded-[24px] border bg-white/80 shadow-[0_16px_38px_-14px_rgba(79,38,18,0.18)] backdrop-blur-2xl transition ${
                  isPending
                    ? 'border-sky-300 ring-2 ring-sky-200/70'
                    : isProcessing
                      ? 'border-amber-300 ring-2 ring-amber-200/70'
                      : isDone
                        ? 'border-emerald-300'
                        : 'border-white/85'
                }`}
              >
                <div>
                  {/* Ticket Header */}
                  <div
                    className={`flex items-center justify-between px-4 py-3 ${
                      isPending
                        ? 'bg-[#2C6B8E] text-white'
                        : isProcessing
                          ? 'bg-[#D97706] text-white'
                          : isDone
                            ? 'bg-[#2E7D5B] text-white'
                            : 'bg-[#F5EBE0] text-[#4F2612]'
                    }`}
                  >
                    <div>
                      <div className="font-display text-base font-bold sm:text-lg">
                        {order.tableLabel}
                      </div>
                      <div className="text-xs font-medium opacity-90">
                        KOT #{order.kotNumber} • By {order.waiterName}
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          elapsed.isUrgent && (isPending || isProcessing)
                            ? 'bg-rose-600 text-white'
                            : 'bg-black/20 text-current'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {elapsed.text}
                      </span>
                      <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider opacity-90">
                        {isPending || isProcessing
                          ? order.status
                          : `${order.status} • ${new Date(order.updatedAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`}
                      </div>
                    </div>
                  </div>

                  {/* Ticket Items */}
                  <div className="divide-y divide-[#EFE3D5] px-4 py-2">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-start gap-3 py-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#A04E25] text-sm font-extrabold text-white shadow-sm">
                          {item.quantity}×
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-mr text-base font-extrabold leading-tight text-[#4F2612]">
                            {item.nameMr}
                          </div>
                          <div className="text-xs font-bold text-[#6B4834]">
                            {item.nameEn}
                            {item.variant !== 'Regular' && (
                              <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                                {item.variant}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {order.notes && (
                    <div className="mx-4 mb-3 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 text-xs font-bold text-rose-900">
                      Note: {order.notes}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="border-t border-[#EFE3D5] bg-white/65 p-3">
                  {isPending && (
                    <button
                      type="button"
                      disabled={busyOrderId === order.id}
                      onClick={() => handleStatusChange(order.id, 'processing')}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#D97706] py-3 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] hover:bg-[#B45309] disabled:opacity-60"
                    >
                      <Flame className="h-4 w-4" />
                      Start Processing
                    </button>
                  )}

                  {isProcessing && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleStatusChange(order.id, 'pending')}
                        title="Revert to Pending"
                        className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#E7D8C8] bg-white px-4 text-xs font-bold text-[#6B4834] active:scale-95"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleStatusChange(order.id, 'done')}
                        className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#2E7D5B] py-3 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] hover:bg-[#236247] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Mark Done (Ready)
                      </button>
                    </div>
                  )}

                  {isDone && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-800">
                        Waiting for waiter
                      </span>
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleStatusChange(order.id, 'processing')}
                        className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900"
                      >
                        Back to Processing
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
