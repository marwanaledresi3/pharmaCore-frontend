// pages/purchaseRequests/PurchaseRequestDetailPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ClipboardList,
  ArrowRight,
  RefreshCw,
  Send,
  XCircle,
  FileSpreadsheet,
  Calendar,
  User,
  Building2,
  FolderKanban,
  AlertCircle,
  Clock,
  CheckCircle2,
  FileText,
  ExternalLink,
  Printer,
} from 'lucide-react';

import { purchaseRequestsApi } from '../../api/purchaseRequestsApi';
import type {
  PurchaseRequest,
  PurchaseRequestStatus,
} from '../../types/purchaseRequests';

import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { useAuth } from '../../context/AuthContext';
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_COLORS,
  PRIORITY_COLORS,
} from './constants';

interface Props {
  requestId: string;
  onBack?: () => void;
  onChanged?: () => void;
}

export const PurchaseRequestDetailPage: React.FC<Props> = ({
  requestId,
  onBack,
  onChanged,
}) => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [pr, setPr] = useState<PurchaseRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Convert to RFQ Modal
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [convertDeadline, setConvertDeadline] = useState('');
  const [convertTitle, setConvertTitle] = useState('');
  const [convertNotes, setConvertNotes] = useState('');

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const full = await purchaseRequestsApi.getOne(requestId);
      setPr(full);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل طلب الشراء');
    } finally {
      setIsLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    load();
  }, [load]);

  // ════════════════════════════════════════════════════════════════════
  // Actions
  // ════════════════════════════════════════════════════════════════════

  const handleSubmit = async () => {
    setActionLoading(true);
    try {
      const res = await purchaseRequestsApi.submit(requestId);
      await load();
      onChanged?.();
      if (!res.auto_approved) {
        alert('تم إرسال طلب الشراء إلى مركز الموافقات للاعتماد.');
      } else {
        alert('تم اعتماد طلب الشراء تلقائياً.');
      }
    } catch (err: any) {
      alert(err?.message || 'فشل إرسال الطلب');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('هل أنت متأكد من إلغاء طلب الشراء؟')) return;
    setActionLoading(true);
    try {
      await purchaseRequestsApi.cancel(requestId);
      await load();
      onChanged?.();
    } catch (err: any) {
      alert(err?.message || 'فشل إلغاء الطلب');
    } finally {
      setActionLoading(false);
    }
  };

  const openConvertModal = () => {
    if (!pr) return;
    setConvertDeadline('');
    setConvertTitle(`RFQ بناءً على ${pr.request_number}`);
    setConvertNotes('');
    setIsConvertOpen(true);
  };

  const handleConvertToRfq = async () => {
    setActionLoading(true);
    try {
      const res = await purchaseRequestsApi.convertToRfq(requestId, {
        title: convertTitle || undefined,
        submission_deadline: convertDeadline || null,
        notes: convertNotes || null,
      });
      setIsConvertOpen(false);
      await load();
      onChanged?.();
      alert(`تم إنشاء RFQ رقم ${res.rfq_number} بنجاح.`);
    } catch (err: any) {
      alert(err?.message || 'فشل تحويل الطلب إلى RFQ');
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
        <LoadingSpinner message="جاري تحميل تفاصيل طلب الشراء..." />
      </div>
    );
  }

  if (error || !pr) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
        >
          <ArrowRight className="w-4 h-4" /> رجوع
        </button>
        <ErrorAlert error={error || 'طلب الشراء غير موجود'} onRetry={load} />
      </div>
    );
  }

  const statusLabel =
    STATUS_OPTIONS.find((o) => o.value === pr.status)?.label || pr.status;
  const priorityLabel =
    PRIORITY_OPTIONS.find((o) => o.value === pr.priority)?.label || pr.priority;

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
            <ArrowRight className="w-4 h-4" /> رجوع إلى طلبات الشراء
          </button>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight font-mono">
                {pr.request_number}
              </h1>
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_COLORS[pr.status]}`}
              >
                {statusLabel}
              </span>
              <span
                className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${PRIORITY_COLORS[pr.priority]}`}
              >
                {priorityLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {pr.purpose || 'طلب شراء داخلي'}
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

            {['draft', 'returned_for_edit'].includes(pr.status) && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> إرسال للاعتماد
              </button>
            )}

            {pr.status === 'approved' && (
              <button
                type="button"
                onClick={openConvertModal}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" /> تحويل إلى RFQ
              </button>
            )}

            {['draft', 'returned_for_edit', 'rejected', 'pending_approval'].includes(
              pr.status
            ) && (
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
          label="تاريخ الطلب"
          value={String(pr.request_date).slice(0, 10)}
          mono
        />
        <InfoCard
          icon={<Clock className="w-4 h-4" />}
          label="التاريخ المطلوب"
          value={pr.required_date ? String(pr.required_date).slice(0, 10) : '—'}
          mono
        />
        <InfoCard
          icon={<User className="w-4 h-4" />}
          label="مقدم الطلب"
          value={pr.requested_by_name || '—'}
        />
        <InfoCard
          icon={<Building2 className="w-4 h-4" />}
          label="القسم / الفرع"
          value={
            [pr.department_name, pr.branch_name].filter(Boolean).join(' / ') || '—'
          }
        />
        <InfoCard
          icon={<FolderKanban className="w-4 h-4" />}
          label="المشروع"
          value={
            pr.project_name
              ? pr.project_number
                ? `${pr.project_number} — ${pr.project_name}`
                : pr.project_name
              : '—'
          }
        />
        <InfoCard
          icon={<Building2 className="w-4 h-4" />}
          label="المستودع"
          value={pr.warehouse_name || '—'}
        />
        <InfoCard
          icon={<ClipboardList className="w-4 h-4" />}
          label="مركز التكلفة"
          value={pr.cost_center_name || '—'}
        />
        <InfoCard
          icon={<CheckCircle2 className="w-4 h-4" />}
          label="الإجمالي التقديري"
          value={`${Number(pr.estimated_total || 0).toLocaleString()} ${baseCurrency}`}
          mono
          highlight
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Rejection Reason                                             */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {pr.rejected_reason && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-rose-800">سبب الرفض:</span>{' '}
            <span className="text-rose-700">{pr.rejected_reason}</span>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Purpose                                                      */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {pr.purpose && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
          <h3 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-slate-400" /> الغرض
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed">{pr.purpose}</p>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Items Table                                                  */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/75">
          <h3 className="text-xs font-bold text-slate-700">
            البنود ({pr.items?.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                <th className="py-2.5 px-3">الصنف</th>
                <th className="py-2.5 px-3">الوصف</th>
                <th className="py-2.5 px-2 text-center">الوحدة</th>
                <th className="py-2.5 px-2 text-center">الكمية المطلوبة</th>
                <th className="py-2.5 px-2 text-center">المطلوب فعلاً</th>
                <th className="py-2.5 px-3 text-center">السعر التقديري</th>
                <th className="py-2.5 px-3 text-left">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(pr.items || []).length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-xs text-slate-400">
                    لا توجد بنود
                  </td>
                </tr>
              )}
              {(pr.items || []).map((it) => {
                const remaining = it.requested_quantity - it.ordered_quantity;
                return (
                  <tr key={it.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {it.product_name || '—'}
                      {it.product_sku && (
                        <span className="text-slate-400 text-[10px] mr-1">
                          ({it.product_sku})
                        </span>
                      )}
                    </td>
                    <td
                      className="py-2.5 px-3 text-slate-600 max-w-[300px] truncate"
                      title={it.description}
                    >
                      {it.description}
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
                    <td className="py-2.5 px-2 text-center font-mono">
                      {it.requested_quantity}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono">
                      <span
                        className={
                          it.ordered_quantity > 0
                            ? 'text-emerald-700 font-bold'
                            : 'text-slate-500'
                        }
                      >
                        {it.ordered_quantity}
                      </span>
                      {remaining > 0 && (
                        <span className="block text-[10px] text-slate-400">
                          متبقٍ {remaining}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono">
                      {Number(it.estimated_unit_price).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-left font-bold font-mono text-slate-900">
                      {Number(it.estimated_line_total).toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50">
                <td
                  colSpan={6}
                  className="py-2.5 px-3 text-left font-bold text-slate-700"
                >
                  الإجمالي التقديري
                </td>
                <td className="py-2.5 px-3 text-left font-black font-mono text-emerald-700">
                  {Number(pr.estimated_total || 0).toFixed(2)} {baseCurrency}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Notes                                                        */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {pr.notes && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
          <h3 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-slate-400" /> ملاحظات
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
            {pr.notes}
          </p>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Timeline                                                     */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-4">
        <h3 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-slate-400" /> سجل الحالة
        </h3>
        <Timeline pr={pr} />
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* Convert to RFQ Modal                                         */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <Modal
        isOpen={isConvertOpen}
        onClose={() => setIsConvertOpen(false)}
        title="تحويل طلب الشراء إلى RFQ"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            سيتم إنشاء طلب عرض أسعار (RFQ) بناءً على بنود هذا الطلب.
          </p>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              عنوان RFQ
            </label>
            <input
              type="text"
              value={convertTitle}
              onChange={(e) => setConvertTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              آخر موعد لتقديم العروض
            </label>
            <input
              type="date"
              value={convertDeadline}
              onChange={(e) => setConvertDeadline(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ملاحظات
            </label>
            <textarea
              rows={2}
              value={convertNotes}
              onChange={(e) => setConvertNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsConvertOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleConvertToRfq}
              disabled={actionLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50"
            >
              {actionLoading ? 'جاري التحويل...' : 'تحويل إلى RFQ'}
            </button>
          </div>
        </div>
      </Modal>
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

function buildTimeline(pr: PurchaseRequest): TimelineEvent[] {
  const events: TimelineEvent[] = [
    {
      label: 'إنشاء الطلب',
      date: pr.created_at,
      status: 'done',
    },
  ];

  if (pr.approved_at) {
    events.push({
      label: 'الاعتماد',
      date: pr.approved_at,
      status: 'done',
    });
  } else if (pr.status === 'pending_approval') {
    events.push({
      label: 'بانتظار الاعتماد',
      date: null,
      status: 'current',
    });
  } else if (pr.status === 'rejected') {
    events.push({
      label: 'مرفوض',
      date: null,
      status: 'current',
    });
  }

  if (['rfq_created', 'partially_ordered', 'ordered', 'closed'].includes(pr.status)) {
    events.push({
      label: 'تحويل إلى RFQ',
      date: null,
      status: 'done',
    });
  }

  if (['partially_ordered', 'ordered', 'closed'].includes(pr.status)) {
    events.push({
      label: 'إنشاء أوامر شراء',
      date: null,
      status: 'done',
    });
  }

  if (pr.status === 'closed') {
    events.push({ label: 'إغلاق الطلب', date: null, status: 'done' });
  }

  if (pr.status === 'cancelled') {
    events.push({ label: 'ملغى', date: null, status: 'current' });
  }

  return events;
}

const Timeline: React.FC<{ pr: PurchaseRequest }> = ({ pr }) => {
  const events = buildTimeline(pr);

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