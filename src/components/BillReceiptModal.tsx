import { Printer, X } from 'lucide-react';
import { HOTEL_INFO } from '../data/menu';
import type { Bill } from '../types/pos';

interface BillReceiptModalProps {
  bill: Bill;
  onClose: () => void;
}

export function BillReceiptModal({ bill, onClose }: BillReceiptModalProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E1F10]/50 p-4 backdrop-blur-md">
      <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-[28px] border border-white/80 bg-[#FAF5EE]/95 shadow-[0_24px_60px_-15px_rgba(79,38,18,0.35)] backdrop-blur-2xl">
        {/* Modal Actions (hidden when printing) */}
        <div className="no-print flex items-center justify-between border-b border-[#E7D8C8] bg-white/60 px-5 py-3.5">
          <h3 className="font-display text-sm font-bold text-[#4F2612]">
            Tax Invoice / Cash Receipt
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#A04E25] px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#873E1A]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Bill
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#E7D8C8] bg-white/80 p-1.5 text-[#6B4834] transition hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Area */}
        <div className="overflow-y-auto p-5">
          <div
            id="printable-bill"
            className="mx-auto max-w-[320px] rounded-2xl border border-[#E7D8C8] bg-white p-4 font-mono text-xs text-black shadow-sm"
          >
            <div className="text-center">
              <img
                src="/logo.jpg"
                alt={HOTEL_INFO.nameEn}
                className="mx-auto mb-2 h-16 w-16 rounded-full border border-neutral-400 object-cover"
              />
              <div className="text-base font-extrabold tracking-wide">{HOTEL_INFO.nameEn}</div>
              <div className="font-mr text-sm font-bold">{HOTEL_INFO.nameMr} (Pure Veg)</div>
              <div className="font-mr mt-1 text-[11px] leading-snug text-neutral-700">
                {HOTEL_INFO.addressMr}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold">
                Mob: {HOTEL_INFO.phones.join(' | ')}
              </div>
            </div>

            <div className="my-2.5 border-t border-dashed border-neutral-500" />

            <div className="space-y-0.5 text-[11px]">
              <div className="flex justify-between">
                <span>Bill No:</span>
                <span className="font-bold">{bill.billNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Table:</span>
                <span className="font-bold">{bill.tableLabel}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{new Date(bill.createdAt).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span>Cashier:</span>
                <span>{bill.cashierName}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment:</span>
                <span className="font-bold uppercase">{bill.paymentMethod}</span>
              </div>
            </div>

            <div className="my-2.5 border-t border-dashed border-neutral-500" />

            {/* Items Table */}
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-neutral-400 text-left">
                  <th className="py-1">Item</th>
                  <th className="py-1 text-center">Qty</th>
                  <th className="py-1 text-right">Rate</th>
                  <th className="py-1 text-right">Amt</th>
                </tr>
              </thead>
              <tbody>
                {bill.itemsSnapshot.map((item, idx) => (
                  <tr
                    key={`${item.menuItemId}-${item.variant}-${idx}`}
                    className="border-b border-dotted border-neutral-300"
                  >
                    <td className="py-1 pr-1">
                      <div className="font-semibold">
                        {item.nameEn}
                        {item.variant !== 'Regular' ? ` (${item.variant})` : ''}
                      </div>
                      <div className="font-mr text-[10px] text-neutral-600">{item.nameMr}</div>
                    </td>
                    <td className="py-1 text-center align-top">{item.quantity}</td>
                    <td className="py-1 text-right align-top">₹{item.unitPrice}</td>
                    <td className="py-1 text-right align-top font-semibold">₹{item.lineTotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="my-2.5 border-t border-dashed border-neutral-500" />

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>₹{bill.subtotal.toFixed(2)}</span>
              </div>
              {bill.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span>Discount:</span>
                  <span>-₹{bill.discountAmount.toFixed(2)}</span>
                </div>
              )}
              {bill.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span>GST:</span>
                  <span>₹{bill.taxAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-neutral-500 pt-1 text-sm font-extrabold">
                <span>GRAND TOTAL:</span>
                <span>₹{bill.totalAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="my-3 border-t border-dashed border-neutral-500" />

            <div className="text-center text-[11px]">
              <div className="font-mr font-bold">{HOTEL_INFO.taglineMr}</div>
              <div className="mt-1 text-[10px] text-neutral-600">Thank you! Visit again!</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
