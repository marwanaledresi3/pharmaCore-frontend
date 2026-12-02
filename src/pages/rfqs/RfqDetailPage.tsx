// pages/rfqs/RfqDetailPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  RefreshCw,
  Send,
  XCircle,
  Trophy,
  Plus,
  FileSpreadsheet,
  Calendar,
  Clock,
  User,
  Building2,
  FolderKanban,
  CheckCircle2,
  AlertCircle,
  FileText,
  ExternalLink,
} from 'lucide-react';

import { rfqsApi } from '../../api/rfqsApi';
import type { Rfq, RfqQuote } from '../../types/rfqs';

import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { useAuth } from '../../context/AuthContext';
import {
  RFQ_STATUS_OPTIONS,
  RFQ_STATUS_COLORS,
  QUOTE_STATUS_COLORS,
} from './constants';
import { AddQuoteModal } from './AddQuoteModal';

interface Props {
  rfqId: string;
  onBack?: () => void;
  onChanged?: () => void;
}

export const RfqDetailPage: React.FC<Props> = ({ rfqId, onBack, onChanged }) => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [rfq, setRfq] = useState<Rfq | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [isAddQuoteOpen, setIsAddQuoteOpen] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const full = await rfqsApi.getOne(rfqId);
      setRfq(full);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل RFQ');
    } finally {
      setIsLoading(false);
    }
  }, [rfqId]);

  useEffect(() => {
    load();
  }, [load]);

  // ════════════════════════════════════════════════════════════════════
  // Actions
  // ════════════════════════════════════════════════════════════════════

  const handleSend = async () => {
    if (!rfq) return;
    if (!window.confirm('سيتم إرسال RFQ للموردين. متابعة؟')) return;
    setActionLoading(true);
    try {
      await rfqsApi.send(rfq.id);
      await load();
      onChanged?.();
    } catch (err: any) {
      alert(err?.message || 'فشل إرسال RFQ');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEvaluate = async () => {
    if (!rfq) return;
    setActionLoading(true);
    try {
      await rfqsApi.evaluate(rfq.id);
      await load();
      onChanged?.();
    } catch (err: any) {
      alert(err?.message || 'فشل بدء التقييم');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!rfq) return;
    if (!window.confirm('إلغاء RFQ؟')) return;
    setActionLoading(true);
    try {
      await rfqsApi.cancel(rfq.id);
      await load();
      onChanged?.();
    } catch (err: any) {
      alert(err?.message || 'فشل الإلغاء');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAward = async (quote: RfqQuote) => {
    if (!rfq) return;
    if (
      !window.confirm(
        `سيتم ترسية العرض المقدم من "${quote.supplier_name}" وإنشاء أمر شراء تلقائياً. متابعة؟`
      )
    )
      return;
    setActionLoading(true);
    try {
      const res = await rfqsApi.award(rfq.id, quote.id);
      await load();
      onChanged?.();
      alert(`تم إنشاء أمر الشراء ${res.purchase_order?.order_number || ''} بنجاح.`);
    } catch (err: any) {
      alert(err?.message || 'فشل ترسية العرض');
    } finally {
      setActionLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════════════════
  // Render: Loading / Error
  // ════════════════════════════════════════════════════════════════════

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner message="جاري تحميل تفاصيل RFQ..." />
      </div>
    );
  }

  if (error || !rfq) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
        >
          <ArrowRight className="w-4 h-4" /> رجوع
        </button>
        <ErrorAlert error={error || 'RFQ غير موجود'} onRetry={load} />
      </div>
    );
  }

  const statusLabel =
    RFQ_STATUS_OPTIONS.find((o) => o.value === rfq.status)?.label || rfq.status;

  const canSend = rfq.status === 'draft';
  const canEvaluate = rfq.status === 'sent';
  const canAddQuote = ['sent', 'evaluating'].includes(rfq.status);
  const canCancel = ['draft', 'sent', 'evaluating'].includes(rfq.status);
  const quotes = rfq.quotes || [];
  const bestQuote = quotes.find((q) => q.is_winner);
  const lowestPriceQuote = [...quotes]
    .filter((q) => ['received', 'shortlisted'].includes(q.status))
    .sort((a, b) => Number(a.total) - Number(b.total))[0];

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
            <ArrowRight className="w-4 h-4" /> رجوع إلى طلبات عروض الأسعار
          </button>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight font-mono">
                {rfq.rfq_number}
              </h1>
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${RFQ_STATUS_COLORS[rfq.status]}`}
              >
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">{rfq.title}</p>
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

            {canSend && (
              <button
                type="button"
                onClick={handleSend}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> إرسال للموردين
              </button>
            )}

            {canEvaluate && (
              <button
                type="button"
                onClick={handleEvaluate}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-xl disabled:opacity-50"
              >
                بدء التقييم
              </button>
            )}

            {canAddQuote && (
              <button
                type="button"
                onClick={() => setIsAddQuoteOpen(true)}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50"
              >
                <Plus className="w-4 h-4" /> إضافة عرض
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
          label="تاريخ RFQ"
          value={String(rfq.rfq_date).slice(0, 10)}
          mono
        />
        <InfoCard
          icon={<Clock className="w-4 h-4" />}
          label="آخر موعد للعروض"
          value={rfq.submission_deadline ? String(rfq.submission_deadline).slice(0, 10) : '—'}
          mono
        />
        <InfoCard
          icon={<User className="w-4 h-4" />}
          label="أنشأه"
          value={rfq.created_by_name || '—'}
        />
        <InfoCard
          icon={<FolderKanban className="w-4 h-4" />}
          label="المشروع"
          value={
            rfq.project_name
              ? rfq.project_number
                ? `${rfq.project_number} — ${rfq.project_name}`
                : rfq.project_name
              : '—'
          }
        />
        <InfoCard
          icon={<Building2 className="w-4 h-4" />}
          label="المستودع"
          value={rfq.warehouse_name || '—'}
        />
        <InfoCard
          icon={<Building2 className="w-4 h-4" />}
          label="الفرع"
          value={rfq.branch_name || '—'}
        />
        <InfoCard
          icon={<FileSpreadsheet className="w-4 h-4" />}
          label="عدد العروض"
          value={String(quotes.length)}
          mono
        />
        <InfoCard
          icon={<CheckCircle2 className="w-4 h-4" />}
          label="العرض الفائز"
          value={bestQuote ? bestQuote.supplier_name || '—' : '—'}
          highlight={!!bestQuote}
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Linked Purchase Request                                      */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {rfq.purchase_request_number && (
        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
          <span className="text-slate-600">مرتبط بطلب الشراء:</span>
          <span className="font-mono font-bold text-indigo-700">
            {rfq.purchase_request_number}
          </span>
          {rfq.purchase_request_id && (
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('onix:navigate-tab', {
                  detail: {
                    tab: 'purchase-requests',
                    purchaseRequestId: rfq.purchase_request_id,
                  },
                }));
              }}
              className="mr-auto inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-indigo-700 bg-white border border-indigo-200 rounded hover:bg-indigo-50"
            >
              <ExternalLink className="w-3 h-3" />
              عرض الطلب
            </button>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Terms & Notes                                                */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {(rfq.terms || rfq.notes) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {rfq.terms && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
              <h3 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-slate-400" /> الشروط
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                {rfq.terms}
              </p>
            </div>
          )}
          {rfq.notes && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
              <h3 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-slate-400" /> ملاحظات
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                {rfq.notes}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Items Table                                                  */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/75">
          <h3 className="text-xs font-bold text-slate-700">
            البنود المطلوبة ({rfq.items?.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                <th className="py-2.5 px-3">الوصف</th>
                <th className="py-2.5 px-2 text-center">الوحدة</th>
                <th className="py-2.5 px-2 text-center">الكمية</th>
                <th className="py-2.5 px-3 text-center">الكمية في طلب الشراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(rfq.items || []).length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-xs text-slate-400">
                    لا توجد بنود
                  </td>
                </tr>
              )}
              {(rfq.items || []).map((it) => (
                <tr key={it.id} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-3 text-slate-800">{it.description}</td>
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
                  <td className="py-2.5 px-3 text-center font-mono text-slate-500">
                    {it.pr_requested_quantity != null ? it.pr_requested_quantity : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Quotes Table                                                 */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/75 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-700">
            عروض الموردين ({quotes.length})
          </h3>
          {canAddQuote && (
            <button
              type="button"
              onClick={() => setIsAddQuoteOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
            >
              <Plus className="w-3.5 h-3.5" /> إضافة عرض
            </button>
          )}
        </div>

        {quotes.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            لم يتم استلام أي عروض بعد
            {canAddQuote && (
              <button
                type="button"
                onClick={() => setIsAddQuoteOpen(true)}
                className="block mx-auto mt-3 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة أول عرض
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                  <th className="py-2.5 px-3">المورد</th>
                  <th className="py-2.5 px-3 text-center">التاريخ</th>
                  <th className="py-2.5 px-2 text-center">التوريد (يوم)</th>
                  <th className="py-2.5 px-2 text-center">شروط الدفع (يوم)</th>
                  <th className="py-2.5 px-3 text-center">الإجمالي</th>
                  <th className="py-2.5 px-3 text-center">الحالة</th>
                  <th className="py-2.5 px-3 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quotes.map((q) => {
                  const isWinner = q.is_winner;
                  const isLowest = lowestPriceQuote?.id === q.id && !isWinner;
                  return (
                    <tr
                      key={q.id}
                      className={
                        isWinner
                          ? 'bg-emerald-50/50'
                          : isLowest
                          ? 'bg-amber-50/30'
                          : 'hover:bg-slate-50/50'
                      }
                    >
                      <td className="py-2.5 px-3 font-bold text-slate-800">
                        {q.supplier_name}
                        {isWinner && (
                          <span className="inline-flex items-center gap-1 mr-2 px-1.5 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800">
                            <Trophy className="w-3 h-3" /> فائز
                          </span>
                        )}
                        {isLowest && (
                          <span className="inline-flex items-center mr-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            أقل سعر
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                        {String(q.quote_date).slice(0, 10)}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono">
                        {q.delivery_lead_days}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono">
                        {q.payment_terms_days}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold font-mono text-slate-900">
                        {Number(q.total).toFixed(2)} {q.currency_code || ''}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${QUOTE_STATUS_COLORS[q.status]}`}
                        >
                          {q.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-left">
                        {['received', 'shortlisted'].includes(q.status) &&
                          !rfq.awarded_quote_id && (
                            <button
                              type="button"
                              onClick={() => handleAward(q)}
                              disabled={actionLoading}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
                            >
                              <Trophy className="w-3 h-3" /> ترسية
                            </button>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Award Info                                                   */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {rfq.awarded_quote_id && bestQuote && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-xs font-black text-emerald-950 mb-1">
              تمت الترسية على: {bestQuote.supplier_name}
            </h4>
            <p className="text-[11px] text-emerald-800">
              قيمة العرض: {Number(bestQuote.total).toFixed(2)} {bestQuote.currency_code || ''} — مدة التوريد: {bestQuote.delivery_lead_days} يوم
            </p>
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('onix:navigate-tab', {
                  detail: { tab: 'purchase-orders' },
                }));
              }}
              className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-emerald-800 bg-white border border-emerald-200 rounded hover:bg-emerald-50"
            >
              <ExternalLink className="w-3 h-3" />
              عرض أوامر الشراء
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Timeline                                                     */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
        <h3 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-slate-400" /> سجل الحالة
        </h3>
        <Timeline rfq={rfq} />
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Add Quote Modal                                              */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <AddQuoteModal
        isOpen={isAddQuoteOpen}
        rfq={rfq}
        onClose={() => setIsAddQuoteOpen(false)}
        onCreated={async () => {
          setIsAddQuoteOpen(false);
          await load();
          onChanged?.();
        }}
      />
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

function buildTimeline(rfq: Rfq): TimelineEvent[] {
  const events: TimelineEvent[] = [
    { label: 'إنشاء RFQ', date: rfq.created_at, status: 'done' },
  ];

  if (['sent', 'evaluating', 'awarded', 'closed'].includes(rfq.status)) {
    events.push({ label: 'أُرسل للموردين', date: null, status: 'done' });
  }

  if (['evaluating', 'awarded', 'closed'].includes(rfq.status)) {
    events.push({ label: 'قيد التقييم', date: null, status: 'done' });
  }

  if (['awarded', 'closed'].includes(rfq.status)) {
    events.push({ label: 'تمت الترسية', date: rfq.closed_at, status: 'done' });
  }

  if (rfq.status === 'closed') {
    events.push({ label: 'مغلق', date: null, status: 'done' });
  }

  if (rfq.status === 'cancelled') {
    events.push({ label: 'ملغى', date: null, status: 'current' });
  }

  return events;
}

const Timeline: React.FC<{ rfq: Rfq }> = ({ rfq }) => {
  const events = buildTimeline(rfq);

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