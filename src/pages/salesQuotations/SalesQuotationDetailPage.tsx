// pages/salesQuotations/SalesQuotationDetailPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  RefreshCw,
  Send,
  XCircle,
  CheckCircle2,
  ShoppingCart,
  FileText,
  AlertCircle,
  Calendar,
  User,
  Building2,
  FolderKanban,
  Percent,
  Clock,
  ExternalLink,
} from 'lucide-react';

import { salesQuotationsApi } from '../../api/salesQuotationsApi';
import type { SalesQuotation } from '../../types/salesQuotations';

import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { useAuth } from '../../context/AuthContext';
import {
  SALES_QUOTATION_STATUS_OPTIONS,
  SALES_QUOTATION_STATUS_COLORS,
} from './constants';

interface Props {
  quotationId: string;
  onBack?: () => void;
  onChanged?: () => void;
}

export const SalesQuotationDetailPage: React.FC<Props> = ({
  quotationId,
  onBack,
  onChanged,
}) => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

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
    load();
  }, [load]);

  // ════════════════════════════════════════════════════════════════════
  // Actions
  // ════════════════════════════════════════════════════════════════════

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

  const handleSubmit = () =>
    handleAction(
      () => salesQuotationsApi.submit(quotationId),
      '' // رسالة النجاح ستأتي من الـ API (auto_approved)
    );

  const handleSend = () =>
    handleAction(
      () => salesQuotationsApi.send(quotationId),
      'تم إرسال عرض السعر للعميل.'
    );

  const handleAccept = () =>
    handleAction(
      () => salesQuotationsApi.accept(quotationId),
      'تم تسجيل قبول العميل.'
    );

  const handleConvertToSo = () => {
    if (!window.confirm('سيتم إنشاء أمر بيع جديد (مسودة) من هذا العرض. متابعة؟')) return;
    handleAction(
      () => salesQuotationsApi.convertToSo(quotationId),
      'تم إنشاء أمر بيع جديد (مسودة) بنجاح.'
    );
  };

  const handleCancel = () => {
    if (!window.confirm('إلغاء عرض السعر؟')) return;
    handleAction(() => salesQuotationsApi.cancel(quotationId), '');
  };

  // ════════════════════════════════════════════════════════════════════
  // Render: Loading / Error
  // ════════════════════════════════════════════════════════════════════

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="جاري تحميل تفاصيل عرض السعر..." />
      </div>
    );
  }

  if (error || !quotation) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
        >
          <ArrowRight className="w-4 h-4" /> رجوع
        </button>
        <ErrorAlert error={error || 'عرض السعر غير موجود'} onRetry={load} />
      </div>
    );
  }

  const partyName = quotation.customer_name || quotation.prospect_name || '—';
  const isProspect = !quotation.customer_id && !!quotation.prospect_name;
  const statusLabel =
    SALES_QUOTATION_STATUS_OPTIONS.find((o) => o.value === quotation.status)?.label ||
    quotation.status;

  const canSubmit = ['draft', 'returned_for_edit'].includes(quotation.status);
  const canSend = ['draft', 'approved'].includes(quotation.status);
  const canAccept = quotation.status === 'sent';
  const canConvert = ['approved', 'sent', 'accepted'].includes(quotation.status);
  const canCancel = [
    'draft', 'pending_approval', 'returned_for_edit', 'rejected', 'approved', 'sent',
  ].includes(quotation.status);

  return (
    <div dir="rtl" className="space-y-6">
      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Header                                                       */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="flex flex-col gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600 self-start"
          >
            <ArrowRight className="w-4 h-4" /> رجوع إلى عروض الأسعار
          </button>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight font-mono">
                {quotation.quotation_number}
              </h1>
              {quotation.revision_no > 1 && (
                <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                  مراجعة {quotation.revision_no}
                </span>
              )}
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${SALES_QUOTATION_STATUS_COLORS[quotation.status]}`}
              >
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {partyName}
              {isProspect && (
                <span className="text-amber-600 mr-2">(عميل احتمالي)</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={load}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              تحديث
            </button>

            {canSubmit && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> إرسال للاعتماد
              </button>
            )}

            {canSend && (
              <button
                type="button"
                onClick={handleSend}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl disabled:opacity-50"
              >
                <FileText className="w-4 h-4" /> إرسال للعميل
              </button>
            )}

            {canAccept && (
              <button
                type="button"
                onClick={handleAccept}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-xl disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" /> تسجيل قبول العميل
              </button>
            )}

            {canConvert && (
              <button
                type="button"
                onClick={handleConvertToSo}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50"
              >
                <ShoppingCart className="w-4 h-4" /> تحويل إلى أمر بيع
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                onClick={handleCancel}
                disabled={actionLoading}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" /> إلغاء
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Info Cards                                                   */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <InfoCard
          icon={<Calendar className="w-4 h-4" />}
          label="تاريخ العرض"
          value={String(quotation.quotation_date).slice(0, 10)}
          mono
        />
        <InfoCard
          icon={<Clock className="w-4 h-4" />}
          label="صالح حتى"
          value={String(quotation.valid_until).slice(0, 10)}
          mono
        />
        <InfoCard
          icon={<User className="w-4 h-4" />}
          label="مندوب المبيعات"
          value={quotation.salesperson_name || '—'}
        />
        <InfoCard
          icon={<FolderKanban className="w-4 h-4" />}
          label="المشروع"
          value={
            quotation.project_name
              ? quotation.project_number
                ? `${quotation.project_number} — ${quotation.project_name}`
                : quotation.project_name
              : '—'
          }
        />
        <InfoCard
          icon={<Building2 className="w-4 h-4" />}
          label="المستودع"
          value={quotation.warehouse_name || '—'}
        />
        <InfoCard
          icon={<Building2 className="w-4 h-4" />}
          label="الفرع"
          value={quotation.branch_name || '—'}
        />
        <InfoCard
          icon={<Percent className="w-4 h-4" />}
          label="نسبة الخصم"
          value={
            Number(quotation.discount_rate || 0) > 0
              ? `${Number(quotation.discount_rate).toFixed(2)}%`
              : '—'
          }
        />
        <InfoCard
          icon={<CheckCircle2 className="w-4 h-4" />}
          label="الإجمالي النهائي"
          value={`${Number(quotation.total || 0).toLocaleString()} ${baseCurrency}`}
          mono
          highlight
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Prospect Warning                                             */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {isProspect && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-amber-800">عميل احتمالي.</span>{' '}
            <span className="text-amber-700">
              يجب تحويله إلى عميل مسجل قبل إنشاء أمر بيع.
            </span>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Converted Info                                               */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {quotation.converted_sales_order_id && (
        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-indigo-600" />
          <span className="font-bold text-indigo-800">
            تم تحويل هذا العرض إلى أمر بيع.
          </span>
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('onix:navigate-tab', {
                detail: { tab: 'sales-orders' },
              }));
            }}
            className="mr-auto inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-indigo-700 bg-white border border-indigo-200 rounded hover:bg-indigo-50"
          >
            <ExternalLink className="w-3 h-3" />
            عرض أوامر البيع
          </button>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Rejection Reason                                             */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {quotation.rejected_reason && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-rose-800">سبب الرفض:</span>{' '}
            <span className="text-rose-700">{quotation.rejected_reason}</span>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Items Table                                                  */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/75">
          <h3 className="text-xs font-bold text-slate-700">
            البنود ({quotation.items?.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                <th className="py-2.5 px-3">الصنف</th>
                <th className="py-2.5 px-2 text-center">الوحدة</th>
                <th className="py-2.5 px-2 text-center">الكمية</th>
                <th className="py-2.5 px-2 text-center">بونص</th>
                <th className="py-2.5 px-3 text-center">السعر</th>
                <th className="py-2.5 px-2 text-center">خصم %</th>
                <th className="py-2.5 px-2 text-center">ضريبة %</th>
                <th className="py-2.5 px-3 text-left">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(quotation.items || []).length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-xs text-slate-400">
                    لا توجد بنود
                  </td>
                </tr>
              )}
              {(quotation.items || []).map((it) => (
                <tr key={it.id} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-3 font-semibold text-slate-800">
                    {it.product_name || '—'}
                    {it.product_sku && (
                      <span className="text-slate-400 text-[10px] mr-1">
                        ({it.product_sku})
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    {it.unit_name ? (
                      <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {it.unit_name}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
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
                    {it.discount_rate ? `${it.discount_rate}%` : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-slate-500">
                    {it.tax_rate ? `${it.tax_rate}%` : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-left font-bold font-mono text-slate-900">
                    {Number(it.line_total).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50">
                <td colSpan={7} className="py-2.5 px-3 text-left font-bold text-slate-700">
                  المجموع الصافي
                </td>
                <td className="py-2.5 px-3 text-left font-bold font-mono text-slate-900">
                  {Number(quotation.subtotal || 0).toFixed(2)}
                </td>
              </tr>
              {Number(quotation.discount_amount) > 0 && (
                <tr className="bg-slate-50">
                  <td colSpan={7} className="py-2.5 px-3 text-left font-bold text-slate-700">
                    الخصم
                  </td>
                  <td className="py-2.5 px-3 text-left font-bold font-mono text-rose-600">
                    -{Number(quotation.discount_amount).toFixed(2)}
                  </td>
                </tr>
              )}
              {Number(quotation.tax_total) > 0 && (
                <tr className="bg-slate-50">
                  <td colSpan={7} className="py-2.5 px-3 text-left font-bold text-slate-700">
                    الضريبة
                  </td>
                  <td className="py-2.5 px-3 text-left font-bold font-mono text-slate-700">
                    {Number(quotation.tax_total).toFixed(2)}
                  </td>
                </tr>
              )}
              <tr className="bg-emerald-50">
                <td colSpan={7} className="py-2.5 px-3 text-left font-black text-emerald-900">
                  الإجمالي النهائي
                </td>
                <td className="py-2.5 px-3 text-left font-black font-mono text-emerald-700">
                  {Number(quotation.total).toFixed(2)} {quotation.currency_code || ''}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Terms & Notes                                                */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {(quotation.terms_and_conditions || quotation.notes) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {quotation.terms_and_conditions && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
              <h3 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-slate-400" /> الشروط والأحكام
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                {quotation.terms_and_conditions}
              </p>
            </div>
          )}
          {quotation.notes && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
              <h3 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-slate-400" /> ملاحظات
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                {quotation.notes}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Timeline                                                     */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
        <h3 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-slate-400" /> سجل الحالة
        </h3>
        <Timeline quotation={quotation} />
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════════

interface InfoCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}

const InfoCard: React.FC<InfoCardProps> = ({
  icon,
  label,
  value,
  mono,
  highlight,
}) => (
  <div
    className={`rounded-2xl border p-3 ${
      highlight
        ? 'border-emerald-200 bg-emerald-50/50'
        : 'border-slate-200 bg-white'
    } shadow-xs`}
  >
    <div className="flex items-center gap-1.5 text-slate-400 mb-1">
      {icon}
      <span className="text-[10px] font-semibold uppercase tracking-wider">
        {label}
      </span>
    </div>
    <div
      className={`text-xs ${
        mono ? 'font-mono font-bold' : 'font-semibold'
      } ${highlight ? 'text-emerald-800' : 'text-slate-800'} truncate`}
      title={value}
    >
      {value}
    </div>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════
// Timeline
// ═══════════════════════════════════════════════════════════════════════════

interface TimelineEvent {
  label: string;
  date: string | null;
  status: 'done' | 'current' | 'pending';
}

function buildTimeline(q: SalesQuotation): TimelineEvent[] {
  const events: TimelineEvent[] = [
    { label: 'إنشاء عرض السعر', date: q.created_at, status: 'done' },
  ];

  // اعتماد
  if (q.status === 'pending_approval') {
    events.push({ label: 'بانتظار الاعتماد', date: null, status: 'current' });
  } else if (['approved', 'sent', 'accepted', 'converted'].includes(q.status)) {
    events.push({ label: 'معتمد', date: null, status: 'done' });
  } else if (q.status === 'rejected') {
    events.push({ label: 'مرفوض', date: null, status: 'current' });
  }

  // إرسال
  if (q.sent_at) {
    events.push({ label: 'مُرسل للعميل', date: q.sent_at, status: 'done' });
  } else if (q.status === 'sent') {
    events.push({ label: 'مُرسل للعميل', date: null, status: 'done' });
  }

  // قبول
  if (q.accepted_at) {
    events.push({ label: 'مقبول من العميل', date: q.accepted_at, status: 'done' });
  } else if (q.status === 'accepted') {
    events.push({ label: 'مقبول من العميل', date: null, status: 'done' });
  }

  // تحويل
  if (q.status === 'converted') {
    events.push({ label: 'محوّل إلى أمر بيع', date: null, status: 'done' });
  }

  // منتهي / ملغى
  if (q.status === 'expired') {
    events.push({ label: 'منتهي الصلاحية', date: null, status: 'current' });
  }
  if (q.status === 'cancelled') {
    events.push({ label: 'ملغى', date: null, status: 'current' });
  }

  return events;
}

const Timeline: React.FC<{ quotation: SalesQuotation }> = ({ quotation }) => {
  const events = buildTimeline(quotation);

  return (
    <ol className="space-y-3">
      {events.map((ev, idx) => {
        const isDone = ev.status === 'done';
        const isCurrent = ev.status === 'current';
        return (
          <li key={idx} className="flex items-start gap-3">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                isDone
                  ? 'bg-emerald-100 text-emerald-700'
                  : isCurrent
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : isCurrent ? (
                <Clock className="w-4 h-4" />
              ) : (
                <div className="w-2 h-2 rounded-full bg-slate-300" />
              )}
            </div>
            <div className="flex-1 pb-3 border-b border-slate-100 last:border-0">
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    isDone
                      ? 'text-slate-800'
                      : isCurrent
                      ? 'text-amber-700'
                      : 'text-slate-400'
                  }`}
                >
                  {ev.label}
                </span>
                {ev.date && (
                  <span className="text-[10px] text-slate-400 font-mono">
                    {String(ev.date).slice(0, 16).replace('T', ' ')}
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
};