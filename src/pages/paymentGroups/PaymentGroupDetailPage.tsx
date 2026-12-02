// pages/paymentGroups/PaymentGroupDetailPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileText,
  AlertCircle,
  Loader2,
} from 'lucide-react';

import { paymentGroupsApi } from '../../api/paymentGroupsApi';
import type { PaymentGroupDetail } from '../../types/paymentGroups';

import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';
import {
  PG_STATUS_LABELS,
  PG_STATUS_COLORS,
  PG_DIRECTION_LABELS,
  PG_DIRECTION_COLORS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_COLORS,
  ALLOCATION_STATUS_LABELS,
  ALLOCATION_STATUS_COLORS,
  fmt,
} from './constants';

interface Props {
  id: string;
  onBack: () => void;
}

export const PaymentGroupDetailPage: React.FC<Props> = ({ id, onBack }) => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [group, setGroup] = useState<PaymentGroupDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Cancel modal
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await paymentGroupsApi.getOne(id);
      setGroup(data);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل تفاصيل المجموعة');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirm = async () => {
    if (!group) return;
    setActionLoading(true);
    try {
      const updated = await paymentGroupsApi.confirm(group.id);
      setGroup(updated);
    } catch (err: any) {
      setError(err?.message || 'فشل اعتماد المجموعة');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!group) return;
    setActionLoading(true);
    try {
      const updated = await paymentGroupsApi.cancel(group.id, cancelReason || undefined);
      setGroup(updated);
      setIsCancelOpen(false);
      setCancelReason('');
    } catch (err: any) {
      setError(err?.message || 'فشل إلغاء المجموعة');
    } finally {
      setActionLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="جاري تحميل تفاصيل مجموعة الدفع..." />;
  }

  if (error && !group) {
    return (
      <div className="space-y-4">
        <BackButton onClick={onBack} />
        <ErrorAlert message={error} onRetry={load} />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="space-y-4">
        <BackButton onClick={onBack} />
        <ErrorAlert message="المجموعة غير موجودة" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BackButton onClick={onBack} />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-800">{group.group_number}</h1>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  PG_STATUS_COLORS[group.status]
                }`}
              >
                {PG_STATUS_LABELS[group.status]}
              </span>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  PG_DIRECTION_COLORS[group.direction]
                }`}
              >
                {PG_DIRECTION_LABELS[group.direction]}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              {group.group_date} — {group.customer_name || group.supplier_name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50"
            title="تحديث"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {group.status === 'draft' && (
            <button
              onClick={handleConfirm}
              disabled={actionLoading}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5"
            >
              {actionLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              اعتماد وتنفيذ
            </button>
          )}

          {group.status === 'confirmed' && (
            <button
              onClick={() => setIsCancelOpen(true)}
              disabled={actionLoading}
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 flex items-center gap-1.5"
            >
              <XCircle className="w-4 h-4" />
              إلغاء المجموعة
            </button>
          )}
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryCard
          label="الإجمالي"
          value={`${fmt(group.total_amount)} ${group.currency_code || baseCurrency}`}
        />
        <SummaryCard label="سعر الصرف" value={fmt(group.exchange_rate)} />
        <SummaryCard label="عدد البنود" value={String(group.lines.length)} />
        <SummaryCard
          label="القيد المحاسبي"
          value={group.journal_entry_id ? 'مرحّل' : '—'}
        />
      </div>

      {/* Lines */}
      <Section title="بنود الدفع">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 text-right font-medium">#</th>
                <th className="px-3 py-2 text-right font-medium">الوسيلة</th>
                <th className="px-3 py-2 text-right font-medium">المبلغ</th>
                <th className="px-3 py-2 text-right font-medium">التفاصيل</th>
                <th className="px-3 py-2 text-right font-medium">السند الفرعي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {group.lines.map((l, i) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${
                        PAYMENT_METHOD_COLORS[l.method]
                      }`}
                    >
                      {PAYMENT_METHOD_LABELS[l.method]}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-semibold text-slate-800">
                    {fmt(l.amount)}
                  </td>
                  <td className="px-3 py-2 text-slate-600 text-xs">
                    {l.method === 'cash' && (l.cash_register_name || '—')}
                    {['bank', 'card', 'wallet'].includes(l.method) &&
                      `${l.bank_name || ''} ${l.bank_account_number || ''}`.trim() || null}
                    {l.method === 'cheque' && (
                      <div>
                        شيك #{l.cheque_number}
                        <br />
                        <span className="text-slate-400">
                          استحقاق: {l.cheque_due_date}
                        </span>
                        {l.drawer_bank_name && (
                          <>
                            <br />
                            <span className="text-slate-400">
                              بنك الساحب: {l.drawer_bank_name}
                            </span>
                          </>
                        )}
                      </div>
                    )}
                    {l.method === 'credit_balance' && (
                      <span>من سند: {l.source_payment_voucher || '—'}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-600">
                    {l.generated_payment_voucher ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <FileText className="w-3 h-3" />
                        {l.generated_payment_voucher}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200">
              <tr>
                <td colSpan={2} className="px-3 py-2 text-left font-medium text-slate-600">
                  الإجمالي
                </td>
                <td className="px-3 py-2 font-bold text-slate-800">
                  {fmt(group.total_amount)}
                </td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Section>

      {/* Targets */}
      {group.targets.length > 0 && (
        <Section title="الفواتير المستهدفة">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-right font-medium">الفاتورة</th>
                  <th className="px-3 py-2 text-right font-medium">النوع</th>
                  <th className="px-3 py-2 text-right font-medium">إجمالي الفاتورة</th>
                  <th className="px-3 py-2 text-right font-medium">المسدد</th>
                  <th className="px-3 py-2 text-right font-medium">المخصص هنا</th>
                  <th className="px-3 py-2 text-right font-medium">حالة الفاتورة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {group.targets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium text-slate-800">
                      {t.invoice_number}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{t.invoice_type}</td>
                    <td className="px-3 py-2 text-slate-700">{fmt(t.invoice_total || 0)}</td>
                    <td className="px-3 py-2 text-slate-700">
                      {fmt(t.invoice_paid_amount || 0)}
                    </td>
                    <td className="px-3 py-2 font-semibold text-emerald-700">
                      {fmt(t.allocated_amount)}
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-xs text-slate-600">{t.invoice_status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {/* Allocations (if confirmed) */}
      {group.allocations && group.allocations.length > 0 && (
        <Section title="التوزيعات على الفواتير">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-right font-medium">الفاتورة</th>
                  <th className="px-3 py-2 text-right font-medium">السند</th>
                  <th className="px-3 py-2 text-right font-medium">المبلغ المخصص</th>
                  <th className="px-3 py-2 text-right font-medium">بعملة الفاتورة</th>
                  <th className="px-3 py-2 text-right font-medium">الحالة</th>
                  <th className="px-3 py-2 text-right font-medium">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {group.allocations.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium text-slate-800">
                      {a.invoice_number}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{a.payment_voucher || '—'}</td>
                    <td className="px-3 py-2 font-semibold text-slate-800">
                      {fmt(a.allocated_amount)}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{fmt(a.invoice_amount)}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${
                          ALLOCATION_STATUS_COLORS[a.status]
                        }`}
                      >
                        {ALLOCATION_STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-500 text-xs">{a.allocation_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {/* Notes */}
      {group.notes && (
        <Section title="ملاحظات">
          <p className="text-sm text-slate-600 whitespace-pre-wrap">{group.notes}</p>
        </Section>
      )}

      {/* Cancel Modal */}
      <Modal
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        title="إلغاء مجموعة الدفع"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              سيتم عكس القيد المحاسبي وجميع التوزيعات وإلغاء السندات الفرعية والشيكات.
              لا يمكن التراجع عن هذا الإجراء.
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              سبب الإلغاء (اختياري)
            </label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-rose-500 outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => setIsCancelOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              تراجع
            </button>
            <button
              onClick={handleCancel}
              disabled={actionLoading}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50 flex items-center gap-1.5"
            >
              {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              تأكيد الإلغاء
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// ─── Helpers ───
const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    onClick={onClick}
    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50"
    title="رجوع"
  >
    <ArrowRight className="w-5 h-5" />
  </button>
);

const SummaryCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="text-xs text-slate-500 mb-1">{label}</div>
    <div className="text-lg font-bold text-slate-800">{value}</div>
  </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
    <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200">
      <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
    </div>
    <div className="p-0">{children}</div>
  </div>
);
