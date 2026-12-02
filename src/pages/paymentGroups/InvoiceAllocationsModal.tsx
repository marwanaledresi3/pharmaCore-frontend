// pages/paymentGroups/InvoiceAllocationsModal.tsx
//
// نافذة عرض جميع التوزيعات المرتبطة بفاتورة محددة
// GET /payment-allocations/invoice/:invoiceId
// + زر عكس توزيع نشط: POST /payment-allocations/:id/reverse
//
import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, ArrowRightLeft, Loader2, Undo2 } from 'lucide-react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';

import { paymentAllocationsApi } from '../../api/paymentAllocationsApi';
import type { PaymentAllocation } from '../../types/paymentGroups';
import {
  ALLOCATION_STATUS_LABELS,
  ALLOCATION_STATUS_COLORS,
  fmt,
} from './constants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  invoice: {
    id: string;
    invoice_number: string;
    invoice_type: string;
    total: number;
    paid_amount: number;
    status: string;
    currency_code?: string;
  } | null;
  onReversed?: (invoice: {
    id: string;
    total: number;
    paid_amount: number;
    status: 'unpaid' | 'partial' | 'paid' | 'cancelled';
  }) => void;
}

export const InvoiceAllocationsModal: React.FC<Props> = ({ isOpen, onClose, invoice, onReversed }) => {
  const [allocations, setAllocations] = useState<PaymentAllocation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reversingId, setReversingId] = useState<string | null>(null);
  const [reverseReason, setReverseReason] = useState('');
  const [showReverseFor, setShowReverseFor] = useState<string | null>(null);

  const round2 = (n: number) => Math.round(n * 100) / 100;

  const load = useCallback(async () => {
    if (!invoice) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await paymentAllocationsApi.listByInvoice(invoice.id, { status: 'active' });
      setAllocations(data);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل التوزيعات');
    } finally {
      setIsLoading(false);
    }
  }, [invoice]);

  useEffect(() => {
    if (isOpen && invoice) {
      load();
    }
  }, [isOpen, invoice, load]);

  const handleReverse = async (allocationId: string) => {
    if (!invoice) return;
    setReversingId(allocationId);
    try {
      const result = await paymentAllocationsApi.reverse(
        allocationId,
        reverseReason || undefined
      );
      setShowReverseFor(null);
      setReverseReason('');
      await load();
      onReversed?.(result.invoice);
    } catch (err: any) {
      setError(err?.message || 'فشل عكس التوزيع');
    } finally {
      setReversingId(null);
    }
  };

  if (!invoice) return null;

  const totalAllocated = round2(
    allocations
      .filter((a) => a.status === 'active')
      .reduce((s, a) => s + Number(a.invoice_amount || 0), 0)
  );
  const remaining = round2(Number(invoice.total || 0) - Number(invoice.paid_amount || 0));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`توزيعات الفاتورة #${invoice.invoice_number}`}
      maxWidth="3xl"
    >
      <div className="space-y-4">
        {error && <ErrorAlert message={error} />}

        {/* Invoice summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm">
          <div>
            <div className="text-xs text-slate-500">إجمالي الفاتورة</div>
            <div className="font-bold text-slate-800">{fmt(invoice.total)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">المسدد</div>
            <div className="font-bold text-emerald-700">{fmt(invoice.paid_amount)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">المتبقي</div>
            <div className="font-bold text-rose-600">{fmt(remaining)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">الحالة</div>
            <div className="font-bold text-slate-700">{invoice.status}</div>
          </div>
        </div>

        {/* Allocations table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          </div>
        ) : allocations.length === 0 ? (
          <EmptyState
            icon={<ArrowRightLeft className="w-10 h-10" />}
            title="لا توجد توزيعات"
            description="لم يتم توزيع أي سندات على هذه الفاتورة بعد."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-right font-medium">التاريخ</th>
                  <th className="px-3 py-2 text-right font-medium">السند</th>
                  <th className="px-3 py-2 text-right font-medium">طريقة الدفع</th>
                  <th className="px-3 py-2 text-right font-medium">المبلغ المخصص</th>
                  <th className="px-3 py-2 text-right font-medium">بعملة الفاتورة</th>
                  <th className="px-3 py-2 text-right font-medium">سعر الصرف</th>
                  <th className="px-3 py-2 text-right font-medium">الحالة</th>
                  <th className="px-3 py-2 text-center font-medium">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allocations.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 text-slate-600 text-xs">
                      {a.allocation_date}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-800">
                      {a.payment_voucher || '—'}
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {a.payment_method || '—'}
                    </td>
                    <td className="px-3 py-2 font-semibold text-slate-800">
                      {fmt(a.allocated_amount)}
                    </td>
                    <td className="px-3 py-2 font-semibold text-emerald-700">
                      {fmt(a.invoice_amount)}
                    </td>
                    <td className="px-3 py-2 text-slate-500 text-xs">
                      {Number(a.allocation_exchange_rate).toFixed(4)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${
                          ALLOCATION_STATUS_COLORS[a.status]
                        }`}
                      >
                        {ALLOCATION_STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      {a.status === 'active' && (
                        <>
                          {showReverseFor === a.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={reverseReason}
                                onChange={(e) => setReverseReason(e.target.value)}
                                placeholder="سبب العكس..."
                                className="w-24 rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                              />
                              <button
                                onClick={() => handleReverse(a.id)}
                                disabled={reversingId === a.id}
                                className="rounded bg-rose-600 px-2 py-0.5 text-xs text-white hover:bg-rose-700"
                              >
                                {reversingId === a.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  'تأكيد'
                                )}
                              </button>
                              <button
                                onClick={() => {
                                  setShowReverseFor(null);
                                  setReverseReason('');
                                }}
                                className="rounded px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-100"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setShowReverseFor(a.id)}
                              className="inline-flex items-center gap-1 rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                              title="عكس التوزيع"
                            >
                              <Undo2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 border-t border-slate-200">
                <tr>
                  <td colSpan={3} className="px-3 py-2 text-left font-medium text-slate-600">
                    إجمالي التوزيعات النشطة
                  </td>
                  <td className="px-3 py-2 font-bold text-slate-800">
                    {fmt(
                      allocations
                        .filter((a) => a.status === 'active')
                        .reduce((s, a) => s + Number(a.allocated_amount), 0)
                    )}
                  </td>
                  <td className="px-3 py-2 font-bold text-emerald-700">
                    {fmt(totalAllocated)}
                  </td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={load}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            تحديث
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            إغلاق
          </button>
        </div>
      </div>
    </Modal>
  );
};
