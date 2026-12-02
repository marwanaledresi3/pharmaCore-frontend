// pages/paymentGroups/AllocatePaymentModal.tsx
//
// نافذة توزيع سند مؤكد على فاتورة محددة
// تستخدم: POST /payment-allocations/allocate
// + زر للتوزيع التلقائي FIFO: POST /payment-allocations/auto-allocate/:paymentId
//
import React, { useState, useEffect } from 'react';
import { Loader2, Zap, ArrowRightLeft } from 'lucide-react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';

import { paymentAllocationsApi } from '../../api/paymentAllocationsApi';
import { invoicesApi } from '../../api/invoicesApi';

import { fmt } from './constants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  // السند المراد توزيعه
  payment: {
    id: string;
    voucher_number: string;
    amount: number;
    allocated_amount: number;
    payment_type: string;
    customer_id?: string | null;
    supplier_id?: string | null;
    currency_code?: string;
  };
  onAllocated?: () => void;
}

export const AllocatePaymentModal: React.FC<Props> = ({
  isOpen,
  onClose,
  payment,
  onAllocated,
}) => {
  const [openInvoices, setOpenInvoices] = useState<any[]>([]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoLoading, setAutoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const unallocated = Number(payment.amount) - Number(payment.allocated_amount || 0);
  const round2 = (n: number) => Math.round(n * 100) / 100;

  // تحميل الفواتير المفتوحة للعميل/المورد
  useEffect(() => {
    if (!isOpen) return;
    setSuccess(null);
    setError(null);

    const partyFilter = payment.customer_id
      ? { customer_id: payment.customer_id }
      : payment.supplier_id
        ? { supplier_id: payment.supplier_id }
        : null;
    if (!partyFilter) {
      setOpenInvoices([]);
      return;
    }

    let active = true;
    (async () => {
      try {
        const invoiceType =
          payment.payment_type === 'receive' ? 'sales' : 'purchase';
        const [unpaid, partial] = await Promise.all([
          invoicesApi.list({
            status: 'unpaid',
            invoice_type: invoiceType,
            limit: 100,
            ...partyFilter,
          }),
          invoicesApi.list({
            status: 'partial',
            invoice_type: invoiceType,
            limit: 100,
            ...partyFilter,
          }),
        ]);
        if (!active) return;
        setOpenInvoices([...unpaid.items, ...partial.items]);
      } catch (err: any) {
        if (!active) return;
        setOpenInvoices([]);
        setError(err?.message || 'فشل تحميل الفواتير المفتوحة');
      }
    })();

    return () => {
      active = false;
    };
  }, [isOpen, payment]);

  // عند اختيار فاتورة، نملأ المبلغ بالحد الأقصى المتبقي
  const handleInvoiceSelect = (invoiceId: string) => {
    setSelectedInvoiceId(invoiceId);
    const inv = openInvoices.find((i) => i.id === invoiceId);
    if (inv) {
      const remaining = round2(Number(inv.total) - Number(inv.paid_amount || 0));
      const apply = Math.min(remaining, round2(unallocated));
      setAmount(String(apply));
    }
  };

  const handleAllocate = async () => {
    setError(null);
    setSuccess(null);
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('المبلغ يجب أن يكون > 0');
      return;
    }
    if (!selectedInvoiceId) {
      setError('اختر فاتورة');
      return;
    }
    if (amt > unallocated + 0.01) {
      setError(`المبلغ يتجاوز الرصيد غير الموزع (${fmt(unallocated)})`);
      return;
    }

    setLoading(true);
    try {
      await paymentAllocationsApi.allocate({
        payment_id: payment.id,
        invoice_id: selectedInvoiceId,
        amount: amt,
        notes: notes.trim() || undefined,
      });
      setSuccess(`تم توزيع ${fmt(amt)} على الفاتورة بنجاح`);
      setSelectedInvoiceId('');
      setAmount('');
      setNotes('');
      onAllocated?.();
    } catch (err: any) {
      setError(err?.message || 'فشل التوزيع');
    } finally {
      setLoading(false);
    }
  };

  const handleAutoAllocate = async () => {
    setError(null);
    setSuccess(null);
    setAutoLoading(true);
    try {
      const result = await paymentAllocationsApi.autoAllocate(payment.id);
      setSuccess(
        result.count > 0
          ? `تم توزيع تلقائي على ${result.count} فاتورة`
          : 'لا يوجد رصيد للتوزيع أو لا توجد فواتير مفتوحة'
      );
      onAllocated?.();
    } catch (err: any) {
      setError(err?.message || 'فشل التوزيع التلقائي');
    } finally {
      setAutoLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="توزيع سند على فواتير" maxWidth="lg">
      <div className="space-y-4">
        {error && <ErrorAlert message={error} />}
        {success && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
            {success}
          </div>
        )}

        {/* Payment summary */}
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">السند</span>
            <span className="font-medium text-slate-800">{payment.voucher_number}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">إجمالي السند</span>
            <span className="font-medium text-slate-800">
              {fmt(payment.amount)} {payment.currency_code || ''}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">الموزّع</span>
            <span className="font-medium text-slate-700">{fmt(payment.allocated_amount || 0)}</span>
          </div>
          <div className="flex items-center justify-between text-sm border-t border-slate-200 pt-1 mt-1">
            <span className="text-slate-600 font-medium">الرصيد غير الموزع</span>
            <span className="font-bold text-emerald-700">{fmt(unallocated)}</span>
          </div>
        </div>

        {/* Auto allocate button */}
        <button
          onClick={handleAutoAllocate}
          disabled={autoLoading || unallocated <= 0.005}
          className="w-full rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {autoLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Zap className="w-4 h-4" />
          )}
          توزيع تلقائي FIFO (أقدم الفواتير)
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 border-t border-slate-200" />
          <span className="text-xs text-slate-400">أو توزيع يدوي</span>
          <div className="flex-1 border-t border-slate-200" />
        </div>

        {/* Manual allocate */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">الفاتورة</label>
            {openInvoices.length === 0 ? (
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-500">
                لا توجد فواتير مفتوحة لهذا الطرف
              </div>
            ) : (
              <select
                value={selectedInvoiceId}
                onChange={(e) => handleInvoiceSelect(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 outline-none"
              >
                <option value="">— اختر فاتورة —</option>
                {openInvoices.map((inv) => {
                  const remaining = round2(
                    Number(inv.total) - Number(inv.paid_amount || 0)
                  );
                  return (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoice_number} — المتبقي: {fmt(remaining)} / الإجمالي:{' '}
                      {fmt(inv.total)}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">المبلغ</label>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 outline-none"
            />
            <p className="text-xs text-slate-400 mt-1">
              الحد الأقصى المتاح: {fmt(Math.min(unallocated, selectedInvoiceId ? round2(
                Number(openInvoices.find((i) => i.id === selectedInvoiceId)?.total || 0) -
                Number(openInvoices.find((i) => i.id === selectedInvoiceId)?.paid_amount || 0)
              ) : unallocated))}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">ملاحظات</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات اختيارية"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 outline-none"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            إغلاق
          </button>
          <button
            onClick={handleAllocate}
            disabled={loading || !selectedInvoiceId || !amount}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRightLeft className="w-4 h-4" />
            )}
            توزيع
          </button>
        </div>
      </div>
    </Modal>
  );
};
