// pages/rfqs/RfqDetailModal.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { Send, XCircle, Trophy, Plus, RefreshCw, FileSpreadsheet, Loader2 } from 'lucide-react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

import { rfqsApi } from '../../api/rfqsApi';
import type { Rfq, RfqQuote } from '../../types/rfqs';

import { AddQuoteModal } from './AddQuoteModal';
import { RFQ_STATUS_OPTIONS, RFQ_STATUS_COLORS, QUOTE_STATUS_COLORS, } from './constants';

interface Props {
  isOpen: boolean;
  rfqId: string;
  onClose: () => void;
  onChanged?: () => void;
}

export const RfqDetailModal: React.FC<Props> = ({ isOpen, rfqId, onClose, onChanged }) => {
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
    if (isOpen) load();
  }, [isOpen, load]);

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
    if (!window.confirm(
      `سيتم ترسية العرض المقدم من "${quote.supplier_name}" وإنشاء أمر شراء تلقائياً. متابعة؟`
    )) return;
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

  if (!isOpen) return null;

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title={rfq ? `RFQ: ${rfq.rfq_number}` : 'تفاصيل RFQ'} maxWidth="5xl">
        {isLoading ? (
          <div className="py-20 flex justify-center">
            <LoadingSpinner message="جاري تحميل التفاصيل..." />
          </div>
        ) : error ? (
          <ErrorAlert error={error} onRetry={load} />
        ) : !rfq ? null : (
          <div className="space-y-6">
            {/* Info bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">العنوان</span>
                <span className="font-bold text-slate-900 line-clamp-2">{rfq.title}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">التاريخ</span>
                <span className="font-mono font-semibold text-slate-800">
                  {String(rfq.rfq_date).slice(0, 10)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">آخر موعد</span>
                <span className="font-mono font-semibold text-slate-800">
                  {rfq.submission_deadline ? String(rfq.submission_deadline).slice(0, 10) : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">الحالة</span>
                <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${RFQ_STATUS_COLORS[rfq.status]}`}>
                  {RFQ_STATUS_OPTIONS.find((o) => o.value === rfq.status)?.label}
                </span>
              </div>
            </div>

            {rfq.purchase_request_number && (
              <div className="text-xs flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-indigo-500" />
                <span className="text-slate-500">مرتبط بطلب الشراء:</span>
                <span className="font-mono font-bold text-indigo-700">{rfq.purchase_request_number}</span>
              </div>
            )}

            {/* Items */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2">البنود المطلوبة</h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                      <th className="py-2.5 px-3">الوصف</th>
                      <th className="py-2.5 px-3 text-center">الكمية</th>
                      <th className="py-2.5 px-3 text-center">الوحدة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(rfq.items || []).map((it) => (
                      <tr key={it.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 text-slate-800">{it.description}</td>
                        <td className="py-2.5 px-3 text-center font-mono">{it.quantity}</td>
                        <td className="py-2.5 px-3 text-center text-slate-600">
                          {it.unit_name || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quotes */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-800">
                  عروض الموردين ({rfq.quotes?.length || 0})
                </h4>
                {['sent', 'evaluating'].includes(rfq.status) && (
                  <button
                    type="button"
                    onClick={() => setIsAddQuoteOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
                  >
                    <Plus className="w-3.5 h-3.5" /> إضافة عرض
                  </button>
                )}
              </div>

              {(rfq.quotes?.length || 0) === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  لم يتم استلام أي عروض بعد
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                        <th className="py-2.5 px-3">المورد</th>
                        <th className="py-2.5 px-3 text-center">تاريخ</th>
                        <th className="py-2.5 px-3 text-center">التوريد (يوم)</th>
                        <th className="py-2.5 px-3 text-center">الإجمالي</th>
                        <th className="py-2.5 px-3 text-center">الحالة</th>
                        <th className="py-2.5 px-3 text-left">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(rfq.quotes || []).map((q) => (
                        <tr key={q.id} className={q.is_winner ? 'bg-emerald-50/50' : 'hover:bg-slate-50/50'}>
                          <td className="py-2.5 px-3 font-bold text-slate-800">
                            {q.supplier_name}
                            {q.is_winner && (
                              <span className="inline-flex items-center gap-1 mr-2 px-1.5 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800">
                                <Trophy className="w-3 h-3" /> فائز
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-slate-600">
                            {String(q.quote_date).slice(0, 10)}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono">{q.delivery_lead_days}</td>
                          <td className="py-2.5 px-3 text-center font-bold font-mono text-slate-900">
                            {Number(q.total).toFixed(2)} {q.currency_code || ''}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${QUOTE_STATUS_COLORS[q.status]}`}>
                              {q.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-left">
                            {['received', 'shortlisted'].includes(q.status) && rfq.status !== 'awarded' && (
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
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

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

              {rfq.status === 'draft' && (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
                >
                  <Send className="w-4 h-4" /> إرسال للموردين
                </button>
              )}

              {rfq.status === 'sent' && (
                <button
                  type="button"
                  onClick={handleEvaluate}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg"
                >
                  بدء التقييم
                </button>
              )}

              {['draft', 'sent', 'evaluating'].includes(rfq.status) && (
                <button
                  type="button"
                  onClick={handleCancel}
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

      {rfq && (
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
      )}
    </>
  );
};