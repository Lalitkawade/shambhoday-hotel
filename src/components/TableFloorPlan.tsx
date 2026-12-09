import { DoorOpen, Package, ReceiptIndianRupee } from 'lucide-react';
import type { Order, RestaurantTable } from '../types/pos';

interface TableFloorPlanProps {
  tables: RestaurantTable[];
  activeOrdersByTable: Map<number, Order[]>;
  selectedTableId?: number | null;
  compact?: boolean;
  onSelectTable: (table: RestaurantTable) => void;
}

const FLOOR_GRID_SLOTS: Array<Array<string | null>> = [
  ['A1', 'B1', 'C1', null],
  ['A2', 'B2', 'C2', null],
  ['A3', 'B3', 'C3', null],
  ['A4', 'B4', 'C4', 'D1'],
  [null, 'B5', 'C5', 'D2'],
];

function getTableTileAppearance(
  tableOrders: Order[],
  isSelected: boolean
): {
  cardClass: string;
  badgeClass: string;
  statusLabel: string;
} {
  const hasDone = tableOrders.some((o) => o.status === 'done');
  const hasProcessing = tableOrders.some((o) => o.status === 'processing');
  const hasPending = tableOrders.some((o) => o.status === 'pending');
  const isOccupied = tableOrders.length > 0;

  let cardClass =
    'border-white/85 bg-white/75 hover:border-[#A04E25]/50 hover:bg-white/95';
  let badgeClass = 'bg-[#F3EAE0] text-[#7A5945]';
  let statusLabel = 'Free';

  if (hasDone) {
    cardClass = 'border-emerald-400 bg-emerald-50/90 ring-2 ring-emerald-200/80';
    badgeClass = 'bg-[#2E7D5B] text-white';
    statusLabel = 'Ready!';
  } else if (hasProcessing) {
    cardClass = 'border-amber-300 bg-amber-50/90';
    badgeClass = 'bg-amber-500 text-white';
    statusLabel = 'Cooking';
  } else if (hasPending) {
    cardClass = 'border-sky-300 bg-sky-50/90';
    badgeClass = 'bg-sky-600 text-white';
    statusLabel = 'Kitchen';
  } else if (isOccupied) {
    cardClass = 'border-[#D9B79B] bg-[#FBF3EB]/95';
    badgeClass = 'bg-[#A04E25] text-white';
    statusLabel = 'Active';
  }

  if (isSelected) {
    cardClass = `${cardClass} ring-2 ring-[#A04E25] border-[#A04E25]`;
  }

  return { cardClass, badgeClass, statusLabel };
}

export function TableFloorPlan({
  tables,
  activeOrdersByTable,
  selectedTableId = null,
  compact = false,
  onSelectTable,
}: TableFloorPlanProps) {
  const tableByLabel = new Map<string, RestaurantTable>();
  let parcelTable: RestaurantTable | undefined;

  for (const t of tables) {
    if (t.id === 99 || t.label.toLowerCase().includes('parcel')) {
      parcelTable = t;
    } else {
      tableByLabel.set(t.label.toUpperCase(), t);
    }
  }

  const renderTableTile = (table: RestaurantTable) => {
    const tOrders = activeOrdersByTable.get(table.id) ?? [];
    const { cardClass, badgeClass, statusLabel } = getTableTileAppearance(
      tOrders,
      selectedTableId === table.id
    );
    const runningTotal = tOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0),
      0
    );
    const itemCount = tOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, it) => s + it.quantity, 0),
      0
    );

    return (
      <button
        key={table.id}
        type="button"
        onClick={() => onSelectTable(table)}
        className={`flex flex-col justify-between rounded-2xl border p-2 text-left shadow-[0_8px_22px_-12px_rgba(79,38,18,0.2)] backdrop-blur-xl transition active:scale-[0.96] sm:p-3 ${
          compact ? 'min-h-[76px] sm:min-h-[88px]' : 'min-h-[82px] sm:min-h-[96px]'
        } ${cardClass}`}
      >
        <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-display text-sm font-extrabold leading-none text-[#4F2612] sm:text-base">
            {table.label}
          </span>
          <span
            className={`max-w-full truncate rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none sm:px-2 sm:py-0.5 sm:text-[10px] ${badgeClass}`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="mt-2">
          {tOrders.length > 0 ? (
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#4F2612] sm:text-xs">
              <span className="text-[#7A5945]">{itemCount} itm</span>
              <span className="text-[#A04E25]">₹{runningTotal}</span>
            </div>
          ) : (
            <div className="font-mr text-[10px] font-medium text-[#8E7360]">
              {table.labelMr}
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="rounded-[24px] border border-white/80 bg-white/55 p-3 shadow-[0_18px_45px_-16px_rgba(79,38,18,0.18)] backdrop-blur-2xl sm:p-5">
      {/* Row 0: Floor Title + Parcel (optional) + COUNTER at Top-Right */}
      <div className="mb-3 grid grid-cols-4 items-stretch gap-2 sm:gap-3">
        <div className="col-span-2 flex flex-col justify-center px-1">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#8E7360]">
            Floor Layout
          </div>
          <div className="font-display text-xs font-bold text-[#4F2612] sm:text-sm">
            Sections A • B • C • D
          </div>
        </div>

        {parcelTable ? (
          (() => {
            const pOrders = activeOrdersByTable.get(parcelTable.id) ?? [];
            const { cardClass } = getTableTileAppearance(
              pOrders,
              selectedTableId === parcelTable.id
            );
            const pTotal = pOrders.reduce(
              (sum, o) => sum + o.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0),
              0
            );
            return (
              <button
                type="button"
                onClick={() => onSelectTable(parcelTable)}
                className={`flex flex-col justify-between rounded-2xl border px-2 py-2 text-left shadow-sm transition active:scale-[0.96] sm:px-3 ${cardClass}`}
              >
                <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#4F2612] sm:text-xs">
                  <Package className="h-3.5 w-3.5 shrink-0 text-[#A04E25]" />
                  <span className="truncate">Parcel</span>
                </div>
                <div className="mt-1 text-[10px] font-bold text-[#A04E25]">
                  {pOrders.length > 0 ? `₹${pTotal}` : 'Takeaway'}
                </div>
              </button>
            );
          })()
        ) : (
          <div />
        )}

        {/* COUNTER Landmark (Top-Right, matching floor diagram) */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#C9A487] bg-[#4F2612] px-1.5 py-2 text-center text-white shadow-sm">
          <ReceiptIndianRupee className="h-3.5 w-3.5 text-[#F7D7B5] sm:h-4 sm:w-4" />
          <span className="mt-0.5 text-[10px] font-extrabold tracking-wider sm:text-[11px]">
            COUNTER
          </span>
        </div>
      </div>

      {/* Main 4-Column Dining Grid: A1-A4, B1-B5, C1-C5, D1-D2 */}
      <div className="space-y-2 sm:space-y-3">
        {FLOOR_GRID_SLOTS.map((row, rowIdx) => (
          <div key={rowIdx} className="grid grid-cols-4 gap-2 sm:gap-3">
            {row.map((slotLabel, colIdx) => {
              if (!slotLabel) {
                return (
                  <div
                    key={`empty-${rowIdx}-${colIdx}`}
                    aria-hidden="true"
                    className="rounded-2xl border border-dashed border-[#DECDBB]/60 bg-white/15"
                  />
                );
              }
              const table = tableByLabel.get(slotLabel);
              if (!table) {
                return (
                  <div
                    key={`missing-${slotLabel}`}
                    className="rounded-2xl border border-dashed border-[#DECDBB]/60 bg-white/15"
                  />
                );
              }
              return renderTableTile(table);
            })}
          </div>
        ))}
      </div>

      {/* Bottom Row: ENTRY at Bottom-Left, matching floor diagram */}
      <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
        <div className="flex items-center justify-center gap-1 rounded-2xl border border-[#A04E25]/35 bg-[#A04E25]/15 px-2 py-2 text-[#4F2612]">
          <DoorOpen className="h-3.5 w-3.5 shrink-0 text-[#A04E25] sm:h-4 sm:w-4" />
          <span className="text-[10px] font-extrabold tracking-wider sm:text-xs">ENTRY</span>
        </div>
        <div className="col-span-3 flex items-center justify-end px-1 text-[10px] font-medium text-[#7A5945] sm:text-xs">
          Tap any table to open
        </div>
      </div>
    </div>
  );
}
