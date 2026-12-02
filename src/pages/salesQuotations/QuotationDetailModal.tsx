// pages/salesQuotations/QuotationDetailModal.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Send,
  XCircle,
  CheckCircle2,
  ShoppingCart,
  RefreshCw,
  FileText,
  Clock,
} from 'lucide-react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

import { salesQuotationsApi } from '../../api/salesQuotationsApi';
import type { SalesQuotation } from '../../types/salesQuotations';

import {
  SALES_QUOTATION_STATUS_OPTIONS,
  SALES_QUOTATION_STATUS_COLORS,
} from './constants';

interface Props {
  isOpen: boolean;
  quotationId: string;
  onClose: () => void;
  onChanged?: () => void;
}

export const QuotationDetailModal: React.FC<Props> = ({
  isOpen,
  quotationId,
  onClose,
  onChanged,
}) => {
  const [quotation, setQuotation] = useState<SalesQuotation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const full = await salesQuotationsApi.getOne(quotationId);
      setQuotation(full);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل عرض السعر');
    } finally {
      setIsLoading(false);
    }
  }, [quotationId]);

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen, load]);

  const handleAction = async (
    action: () => Promise<any>,
    successMsg: string
  ) => {
    setActionLoading(true);
    try {
      await action();
      await load();
      onChanged?.();
      if (successMsg) alert(successMsg);
    } catch (err: any) {
      alert(err?.message || 'فشل تنفيذ العملية');
    } finally {
      setActionLoading(false);
    }
  };

  if (!isOpen) return null;

  const partyName =
    quotation?.customer_name || quotation?.prospect_name || '—';
  const isProspect = quotation && !quotation.customer_id && !!quotation.prospect_name;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={quotation ? `عرض سعر: ${quotation.quotation_number}` : 'تفاصيل عرض السعر'}
      maxWidth="5xl"
    >
      {isLoading ? (
        <div className="py-20 flex justify-center">
          <LoadingSpinner message="جاري تحميل التفاصيل..." />
        </div>
      ) : error ? (
        <ErrorAlert error={error} onRetry={load} />
      ) : !quotation ? null : (
        <div className="space-y-6">
          {/* Info bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-400 block mb-0.5">العميل</span>
              <span className="font-bold text-slate-900">
                {partyName}
                {isProspect && (
                  <span className="block text-[10px] text-amber-600 font-normal mt-0.5">
                    (عميل احتمالي)
                  </span>
                )}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">التاريخ</span>
              <span className="font-mono font-semibold text-slate-800">
                {String(quotation.quotation_date).slice(0, 10)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">صالح حتى</span>
              <span className="font-mono font-semibold text-slate-800">
                {String(quotation.valid_until).slice(0, 10)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">الحالة</span>
              <span
                className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${SALES_QUOTATION_STATUS_COLORS[quotation.status]}`}
              >
                {SALES_QUOTATION_STATUS_OPTIONS.find((o) => o.value === quotation.status)?.label}
              </span>
            </div>
          </div>

          {/* Items */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 mb-2">البنود</h4>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                    <th className="py-2.5 px-3">الصنف</th>
                    <th className="py-2.5 px-2 text-center">الكمية</th>
                    <th className="py-2.5 px-2 text-center">بونص</th>
                    <th className="py-2.5 px-3 text-center">السعر</th>
                    <th className="py-2.5 px-2 text-center">خصم %</th>
                    <th className="py-2.5 px-2 text-center">ضريبة %</th>
                    <th className="py-2.5 px-3 text-left">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(quotation.items || []).map((it) => (
                    <tr key={it.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-3 font-semibold text-slate-800">
                        {it.product_name || '—'}
                        {it.product_sku && (
                          <span className="text-slate-400 text-[10px] mr-1">({it.product_sku})</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono">{it.quantity}</td>
                      <td className="py-2.5 px-2 text-center font-mono text-emerald-700 font-bold">
                        {it.bonus_quantity}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono">
                        {Number(it.unit_price).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-slate-500">
                        {it.discount_rate ? `${it.discount_rate}%` : '-'}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-slate-500">
                        {it.tax_rate ? `${it.tax_rate}%` : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-left font-bold font-mono text-slate-900">
                        {Number(it.line_total).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50">
                    <td colSpan={6} className="py-2 px-3 text-left font-bold text-slate-700">
                      المجموع الصافي
                    </td>
                    <td className="py-2 px-3 text-left font-mono font-bold text-slate-900">
                      {Number(quotation.subtotal).toFixed(2)}
                    </td>
                  </tr>
                  {Number(quotation.discount_amount) > 0 && (
                    <tr className="bg-slate-50">
                      <td colSpan={6} className="py-2 px-3 text-left font-bold text-slate-700">
                        الخصم
                      </td>
                      <td className="py-2 px-3 text-left font-mono font-bold text-rose-600">
                        -{Number(quotation.discount_amount).toFixed(2)}
                      </td>
                    </tr>
                  )}
                  {Number(quotation.tax_total) > 0 && (
                    <tr className="bg-slate-50">
                      <td colSpan={6} className="py-2 px-3 text-left font-bold text-slate-700">
                        الضريبة
                      </td>
                      <td className="py-2 px-3 text-left font-mono font-bold text-slate-700">
                        {Number(quotation.tax_total).toFixed(2)}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-emerald-50">
                    <td colSpan={6} className="py-2 px-3 text-left font-black text-emerald-900">
                      الإجمالي النهائي
                    </td>
                    <td className="py-2 px-3 text-left font-black font-mono text-emerald-700">
                      {Number(quotation.total).toFixed(2)} {quotation.currency_code || ''}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {quotation.rejected_reason && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs">
              <span className="font-bold text-rose-800">سبب الرفض:</span>{' '}
              <span className="text-rose-700">{quotation.rejected_reason}</span>
            </div>
          )}

          {quotation.converted_sales_order_id && (
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-indigo-600" />
              <span className="font-bold text-indigo-800">تم تحويل هذا العرض إلى أمر بيع.</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={load}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} /> تحديث
            </button>

            {['draft', 'returned_for_edit'].includes(quotation.status) && (
              <button
                type="button"
                onClick={() =>
                  handleAction(
                    () => salesQuotationsApi.submit(quotation.id),
                    ''
                  )
                }
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
              >
                <Send className="w-4 h-4" /> إرسال للاعتماد
              </button>
            )}

            {['draft', 'approved'].includes(quotation.status) && (
              <button
                type="button"
                onClick={() =>
                  handleAction(
                    () => salesQuotationsApi.send(quotation.id),
                    'تم إرسال عرض السعر للعميل.'
                  )
                }
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
              >
                <FileText className="w-4 h-4" /> إرسال للعميل
              </button>
            )}

            {quotation.status === 'sent' && (
              <button
                type="button"
                onClick={() =>
                  handleAction(
                    () => salesQuotationsApi.accept(quotation.id),
                    'تم تسجيل قبول العميل.'
                  )
                }
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg"
              >
                <CheckCircle2 className="w-4 h-4" /> تسجيل قبول العميل
              </button>
            )}

            {['approved', 'sent', 'accepted'].includes(quotation.status) && (
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm('سيتم إنشاء أمر بيع جديد (مسودة) من هذا العرض. متابعة؟')) return;
                  handleAction(
                    () => salesQuotationsApi.convertToSo(quotation.id),
                    'تم إنشاء أمر بيع جديد (مسودة) بنجاح.'
                  );
                }}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
              >
                <ShoppingCart className="w-4 h-4" /> تحويل إلى أمر بيع
              </button>
            )}

            {['draft', 'pending_approval', 'returned_for_edit', 'rejected', 'approved', 'sent'].includes(
              quotation.status
            ) && (
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm('إلغاء عرض السعر؟')) return;
                  handleAction(
                    () => salesQuotationsApi.cancel(quotation.id),
                    ''
                  );
                }}
                disabled={actionLoading}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg"
              >
                <XCircle className="w-4 h-4" /> إلغاء
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};