// pages/pos/PosSessionsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingCart, RefreshCw, Plus, Lock, Unlock, Eye,
  Banknote, AlertTriangle, CheckCircle2, Printer,
} from 'lucide-react';
import { posApi } from '../../api/posApi';
import { PosSession, PosSessionStatus, PosTransaction } from '../../types/pos';
import { Modal } from '../../components/common/Modal';
import { CashRegisterSelect } from '../../components/common/CashRegisterSelect';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { navigateTab } from '../../utils/navigateTab';

const STATUS_LABELS: Record<PosSessionStatus, string> = {
  open: 'مفتوحة',
  closing: 'قيد الإغلاق',
  closed: 'مغلقة',
  cancelled: 'ملغاة',
};

const STATUS_COLORS: Record<PosSessionStatus, string> = {
  open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closing: 'bg-amber-50 text-amber-700 border-amber-200',
  closed: 'bg-slate-50 text-slate-600 border-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const PosSessionsPage: React.FC = () => {
  const { company, user } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [sessions, setSessions] = useState<PosSession[]>([]);
  const [statusFilter, setStatusFilter] = useState<'' | PosSessionStatus>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Open modal
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [cashRegisterId, setCashRegisterId] = useState<string | null>(null);
  const [openingBalance, setOpeningBalance] = useState('');
  const [openNotes, setOpenNotes] = useState('');
  const [openLoading, setOpenLoading] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);

  // Close modal
  const [closeTarget, setCloseTarget] = useState<PosSession | null>(null);
  const [closingBalance, setClosingBalance] = useState('');
  const [closeNotes, setCloseNotes] = useState('');
  const [closeLoading, setCloseLoading] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  // Detail modal
  const [detailTarget, setDetailTarget] = useState<PosSession | null>(null);
  const [detailTxs, setDetailTxs] = useState<PosTransaction[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await posApi.sessions.list({
        status: statusFilter || undefined,
      });
      setSessions(res.items || []);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل الجلسات');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashRegisterId) {
      setOpenError('يرجى اختيار الصندوق');
      return;
    }
    setOpenLoading(true);
    setOpenError(null);
    try {
      await posApi.sessions.open({
        cash_register_id: cashRegisterId,
        opening_balance: openingBalance ? Number(openingBalance) : 0,
        notes: openNotes.trim() || null,
      });
      setIsOpenModal(false);
      setCashRegisterId(null);
      setOpeningBalance('');
      setOpenNotes('');
      await loadData();
      if (window.confirm('تم فتح الجلسة. الانتقال إلى شاشة البيع؟')) {
        navigateTab('pos-terminal');
      }
    } catch (err: any) {
      setOpenError(err?.message || 'فشل فتح الجلسة');
    } finally {
      setOpenLoading(false);
    }
  };

  const openCloseModal = (s: PosSession) => {
    setCloseTarget(s);
    const expected =
      Number(s.opening_balance || 0) +
      Number(s.total_sales || 0) -
      Number(s.total_returns || 0);
    setClosingBalance(String(expected.toFixed(2)));
    setCloseNotes('');
    setCloseError(null);
  };

  const closeSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closeTarget) return;
    setCloseLoading(true);
    setCloseError(null);
    try {
      await posApi.sessions.close(closeTarget.id, {
        closing_balance: Number(closingBalance || 0),
        notes: closeNotes.trim() || null,
      });
      setCloseTarget(null);
      await loadData();
    } catch (err: any) {
      setCloseError(err?.message || 'فشل إغلاق الجلسة');
    } finally {
      setCloseLoading(false);
    }
  };

  const openDetail = async (s: PosSession) => {
    setDetailTarget(s);
    setDetailLoading(true);
    try {
      const res = await posApi.transactions.list({
        pos_session_id: s.id,
        limit: 100,
      });
      setDetailTxs(res.items || []);
    } catch {
      setDetailTxs([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const expectedBalance = (s: PosSession) =>
    Number(s.opening_balance || 0) +
    Number(s.total_sales || 0) -
    Number(s.total_returns || 0);

  const closeExpected = closeTarget ? expectedBalance(closeTarget) : 0;
  const closeVariance = Number(closingBalance || 0) - closeExpected;

  const openCount = sessions.filter(s => s.status === 'open').length;
  const todaySales = sessions
    .filter(s => String(s.opened_at).slice(0, 10) === new Date().toISOString().slice(0, 10))
    .reduce((sum, s) => sum + Number(s.total_sales || 0), 0);

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">جلسات نقاط البيع</h1>
          <p className="text-xs text-slate-500 mt-1">
            فتح وإغلاق ورديات الكاشير ومطابقة الدرج النقدي
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigateTab('pos-terminal')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
          >
            <ShoppingCart className="w-4 h-4" /> شاشة البيع
          </button>
          <button
            onClick={() => { setIsOpenModal(true); setOpenError(null); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Unlock className="w-4 h-4" /> فتح جلسة
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600">جلسات مفتوحة</span>
            <Unlock className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600">{openCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">مبيعات اليوم</span>
            <Banknote className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 font-mono">
            {todaySales.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400">{baseCurrency}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">إجمالي الجلسات</span>
            <ShoppingCart className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{sessions.length}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">كل الحالات</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <button
          onClick={loadData}
          disabled={isLoading}
          className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل الجلسات..." fullHeight />
        ) : sessions.length === 0 ? (
          <EmptyState
            title="لا توجد جلسات"
            description="افتح جلسة جديدة على أحد الصناديق لبدء البيع"
            icon={<ShoppingCart className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-3">رقم الجلسة</th>
                  <th className="py-3 px-3">الصندوق</th>
                  <th className="py-3 px-3">الكاشير</th>
                  <th className="py-3 px-3">الفتح</th>
                  <th className="py-3 px-3 text-center">الرصيد الافتتاحي</th>
                  <th className="py-3 px-3 text-center">المبيعات</th>
                  <th className="py-3 px-3 text-center">المعاملات</th>
                  <th className="py-3 px-3 text-center">الفرق</th>
                  <th className="py-3 px-3 text-center">الحالة</th>
                  <th className="py-3 px-3 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => {
                  const variance = Number(s.variance || 0);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                        {s.session_number}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">{s.cash_register_name}</td>
                      <td className="py-3.5 px-3 text-slate-600">{s.opened_by_name}</td>
                      <td className="py-3.5 px-3 text-slate-600 font-mono text-[11px]">
                        {new Date(s.opened_at).toLocaleString('ar-EG', {
                          month: '2-digit', day: '2-digit',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono text-slate-700">
                        {Number(s.opening_balance).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-emerald-600">
                        {Number(s.total_sales).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-center font-bold text-slate-700">
                        {s.total_transactions}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {s.status === 'closed' ? (
                          <span className={`font-mono font-bold ${
                            Math.abs(variance) < 0.01
                              ? 'text-emerald-600'
                              : variance > 0 ? 'text-blue-600' : 'text-rose-600'
                          }`}>
                            {variance > 0 ? '+' : ''}{variance.toLocaleString()}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[s.status]}`}>
                          {STATUS_LABELS[s.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-left">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openDetail(s)}
                            title="التفاصيل"
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {s.status === 'open' && (
                            <>
                              <button
                                onClick={() => navigateTab('pos-terminal')}
                                title="شاشة البيع"
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => openCloseModal(s)}
                                title="إغلاق الجلسة"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-lg"
                              >
                                <Lock className="w-3 h-3" /> إغلاق
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Open Session Modal */}
      <Modal
        isOpen={isOpenModal}
        onClose={() => setIsOpenModal(false)}
        title="فتح جلسة نقاط بيع"
        maxWidth="lg"
      >
        {openError && <ErrorAlert error={openError} className="mb-4" />}
        <form onSubmit={openSession} className="space-y-4">
          <CashRegisterSelect
            label="الصندوق *"
            value={cashRegisterId}
            onChange={(id) => setCashRegisterId(id)}
            branchId={(user as any)?.branch_id || null}
            required
          />
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              الرصيد الافتتاحي ({baseCurrency})
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-mono font-bold"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              المبلغ النقدي الموجود في الدرج عند بداية الوردية
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
            <textarea
              value={openNotes}
              onChange={(e) => setOpenNotes(e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIsOpenModal(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={openLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {openLoading ? 'جاري الفتح...' : 'فتح الجلسة'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Close Session Modal */}
      <Modal
        isOpen={!!closeTarget}
        onClose={() => setCloseTarget(null)}
        title={`إغلاق الجلسة ${closeTarget?.session_number || ''}`}
        maxWidth="lg"
      >
        {closeError && <ErrorAlert error={closeError} className="mb-4" />}
        <form onSubmit={closeSession} className="space-y-4">
          {/* Summary */}
          <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">الرصيد الافتتاحي</span>
              <span className="font-mono font-bold">{Number(closeTarget?.opening_balance || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">+ المبيعات</span>
              <span className="font-mono font-bold text-emerald-600">{Number(closeTarget?.total_sales || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">− المرتجعات</span>
              <span className="font-mono font-bold text-rose-600">{Number(closeTarget?.total_returns || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-slate-200">
              <span className="font-bold text-slate-800">الرصيد المتوقع</span>
              <span className="font-mono font-black text-slate-900">{closeExpected.toLocaleString()} {baseCurrency}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              الرصيد الفعلي المعدود ({baseCurrency}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={closingBalance}
              onChange={(e) => setClosingBalance(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-mono font-bold"
            />
          </div>

          {/* Variance */}
          {Math.abs(closeVariance) > 0.01 && (
            <div className={`rounded-xl p-3 border ${
              closeVariance > 0
                ? 'bg-blue-50 border-blue-200'
                : 'bg-rose-50 border-rose-200'
            }`}>
              <div className="flex items-center gap-2">
                <AlertTriangle className={`w-4 h-4 ${closeVariance > 0 ? 'text-blue-600' : 'text-rose-600'}`} />
                <span className={`text-xs font-bold ${closeVariance > 0 ? 'text-blue-700' : 'text-rose-700'}`}>
                  {closeVariance > 0 ? 'زيادة في الدرج' : 'عجز في الدرج'}
                </span>
              </div>
              <div className={`mt-1 text-lg font-black font-mono ${closeVariance > 0 ? 'text-blue-700' : 'text-rose-700'}`}>
                {closeVariance > 0 ? '+' : ''}{closeVariance.toLocaleString()} {baseCurrency}
              </div>
            </div>
          )}
          {Math.abs(closeVariance) <= 0.01 && closingBalance !== '' && (
            <div className="rounded-xl p-3 bg-emerald-50 border border-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold text-emerald-700">الدرج مطابق تماماً ✓</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ملاحظات الإغلاق {Math.abs(closeVariance) > 0.01 && '(مستحسن تفسير الفرق)'}
            </label>
            <textarea
              value={closeNotes}
              onChange={(e) => setCloseNotes(e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setCloseTarget(null)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={closeLoading} className="px-5 py-2 text-xs font-bold text-white bg-rose-600 rounded-xl">
              {closeLoading ? 'جاري الإغلاق...' : 'تأكيد الإغلاق'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        title={`معاملات الجلسة ${detailTarget?.session_number || ''}`}
        maxWidth="3xl"
      >
        {detailLoading ? (
          <LoadingSpinner message="جاري التحميل..." />
        ) : detailTxs.length === 0 ? (
          <EmptyState title="لا توجد معاملات" description="لم تُسجل أي مبيعات في هذه الجلسة" />
        ) : (
          <div className="max-h-[60vh] overflow-y-auto">
            <table className="w-full text-right text-xs">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-2 px-2">الرقم</th>
                  <th className="py-2 px-2">الوقت</th>
                  <th className="py-2 px-2">العميل</th>
                  <th className="py-2 px-2">الدفع</th>
                  <th className="py-2 px-2 text-center">الإجمالي</th>
                  <th className="py-2 px-2 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {detailTxs.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 px-2 font-mono font-bold">{tx.transaction_number}</td>
                    <td className="py-2 px-2 font-mono text-[10px] text-slate-500">
                      {new Date(tx.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-2 px-2 text-slate-600">
                      {tx.customer_name_full || tx.customer_name || 'نقدي'}
                    </td>
                    <td className="py-2 px-2 text-slate-600">
                      {tx.payment_method === 'cash' ? 'نقدي' : tx.payment_method === 'card' ? 'بطاقة' : 'محفظة'}
                    </td>
                    <td className="py-2 px-2 text-center font-mono font-bold">
                      {Number(tx.total).toLocaleString()}
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                        tx.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {tx.status === 'completed' ? 'مكتملة' : tx.status === 'voided' ? 'ملغاة' : tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
};