// pages/treasury/CashShiftsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  PlayCircle,
  StopCircle,
  CheckCircle2,
  RefreshCw,
  Users,
  AlertTriangle,
  Download,
} from 'lucide-react';
import { cashShiftsApi } from '../../api/cashShiftsApi';
import { treasuryReportsApi } from '../../api/treasuryReportsApi';
import { CashRegister, cashRegistersApi } from '../../api/cashRegistersApi';
import { request, normalizeList } from '../../api/client';
import { CashRegisterShift } from '../../types/treasury';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { exportToCsv } from '../../components/common/PrintPreviewModal';
import { Pagination as PaginationType } from '../../types';

const SHIFT_STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  open:           { label: 'مفتوحة',             cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending_review: { label: 'بانتظار المراجعة',   cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  closed:         { label: 'مغلقة ومعتمدة',      cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const CashShiftsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'shifts' | 'variances' | 'access'>('shifts');
  const [shifts, setShifts] = useState<CashRegisterShift[]>([]);
  const [variances, setVariances] = useState<CashRegisterShift[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });

  const [authorizedRegisters, setAuthorizedRegisters] = useState<CashRegister[]>([]);
  const [allRegisters, setAllRegisters] = useState<CashRegister[]>([]);
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string }>>([]);

  const [statusFilter, setStatusFilter] = useState('');
  const [registerFilter, setRegisterFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Open Shift Modal
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [openRegId, setOpenRegId] = useState('');
  const [openBalance, setOpenBalance] = useState<string>('');
  const [openNotes, setOpenNotes] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Close Shift Modal
  const [closeTarget, setCloseTarget] = useState<CashRegisterShift | null>(null);
  const [actualClosing, setActualClosing] = useState<number | string>('');
  const [closeNotes, setCloseNotes] = useState('');

  // Approve Close Modal
  const [approveTarget, setApproveTarget] = useState<CashRegisterShift | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');

  // Assign Cashier Modal/Tab
  const [accessRegId, setAccessRegId] = useState('');
  const [accessUserId, setAccessUserId] = useState('');
  const [permOpenShift, setPermOpenShift] = useState(true);
  const [permCloseShift, setPermCloseShift] = useState(true);
  const [permApproveShift, setPermApproveShift] = useState(false);
  const [accessMsg, setAccessMsg] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [authRegs, regs, usrRes] = await Promise.all([
        cashShiftsApi.listAuthorizedRegisters().catch(() => []),
        cashRegistersApi.list({ is_active: true }).catch(() => []),
        request('/users', { params: { limit: 100 } }).then(normalizeList<any>).catch(() => ({ items: [] })),
      ]);
      setAuthorizedRegisters(authRegs);
      setAllRegisters(regs);
      setUsers(usrRes.items || []);
      if (authRegs.length && !openRegId) setOpenRegId(authRegs[0].id);
      if (regs.length && !accessRegId) setAccessRegId(regs[0].id);
    } catch {
      /* ignore */
    }
  }, [openRegId, accessRegId]);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        if (activeTab === 'shifts') {
          const res = await cashShiftsApi.list({
            cash_register_id: registerFilter || undefined,
            status: (statusFilter as any) || undefined,
            page,
            limit: 20,
          });
          setShifts(res.items);
          setPagination(res.pagination);
        } else if (activeTab === 'variances') {
          const rows = await treasuryReportsApi.getShiftVariances({
            cash_register_id: registerFilter || undefined,
          });
          setVariances(rows);
        }
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل بيانات الورديات');
      } finally {
        setIsLoading(false);
      }
    },
    [activeTab, registerFilter, statusFilter]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!openRegId) {
      setModalError('اختر الصندوق');
      return;
    }
    setModalLoading(true);
    try {
      await cashShiftsApi.open({
        cash_register_id: openRegId,
        opening_balance: openBalance !== '' ? Number(openBalance) : undefined,
        notes: openNotes.trim() || undefined,
      });
      setIsOpenModal(false);
      setOpenBalance('');
      setOpenNotes('');
      await loadData(1);
    } catch (err: any) {
      setModalError(err?.message || 'فشل فتح الوردية');
    } finally {
      setModalLoading(false);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closeTarget) return;
    setModalError(null);
    setModalLoading(true);
    try {
      await cashShiftsApi.close(closeTarget.id, {
        actual_closing_balance: Number(actualClosing),
        notes: closeNotes.trim() || undefined,
      });
      setCloseTarget(null);
      setActualClosing('');
      setCloseNotes('');
      await loadData(pagination.page);
    } catch (err: any) {
      setModalError(err?.message || 'فشل إغلاق الوردية');
    } finally {
      setModalLoading(false);
    }
  };

  const handleApproveClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveTarget) return;
    setModalError(null);
    setModalLoading(true);
    try {
      await cashShiftsApi.approveClose(approveTarget.id, {
        review_notes: reviewNotes.trim() || undefined,
      });
      setApproveTarget(null);
      setReviewNotes('');
      await loadData(pagination.page);
    } catch (err: any) {
      setModalError(err?.message || 'فشل اعتماد إغلاق الوردية');
    } finally {
      setModalLoading(false);
    }
  };

  const handleAssignUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccessMsg(null);
    if (!accessRegId || !accessUserId) return;
    setModalLoading(true);
    try {
      await cashShiftsApi.assignUsers(accessRegId, [
        {
          user_id: accessUserId,
          can_view: true,
          can_operate: true,
          can_open_shift: permOpenShift,
          can_close_shift: permCloseShift,
          can_approve_shift: permApproveShift,
        },
      ]);
      setAccessMsg('تم حفظ صلاحيات أمين الصندوق بنجاح');
    } catch (err: any) {
      setAccessMsg(err?.message || 'فشل حفظ الصلاحيات');
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Clock className="w-6 h-6 text-amber-600" />
            ورديات الصناديق والجرد الفعلي
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            فتح وإغلاق ورديات أمناء الصناديق، مقارنة الرصيد الفعلي بالمتوقع، واعتماد فروقات العجز والزيادة
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setModalError(null);
            setIsOpenModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
        >
          <PlayCircle className="w-4 h-4" /> فتح وردية جديدة
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('shifts')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              activeTab === 'shifts' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            سجل الورديات
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('variances')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              activeTab === 'variances' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            تقرير العجز والزيادة
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('access')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              activeTab === 'access' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            أمناء الصناديق المصرّح لهم
          </button>
        </div>

        {activeTab !== 'access' && (
          <div className="flex items-center gap-2">
            <select
              value={registerFilter}
              onChange={(e) => setRegisterFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
            >
              <option value="">كل الصناديق</option>
              {authorizedRegisters.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            {activeTab === 'shifts' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              >
                <option value="">كل الحالات</option>
                <option value="open">مفتوحة</option>
                <option value="pending_review">بانتظار المراجعة</option>
                <option value="closed">مغلقة ومعتمدة</option>
              </select>
            )}
            <button
              type="button"
              onClick={() => loadData(pagination.page)}
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        )}
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      {/* Tab 1: Shifts */}
      {activeTab === 'shifts' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {isLoading ? (
            <LoadingSpinner message="جاري تحميل الورديات..." fullHeight />
          ) : shifts.length === 0 ? (
            <EmptyState
              title="لا توجد ورديات"
              description="افتح وردية على أحد الصناديق لبدء تسجيل الحركات النقدية."
              actionLabel="فتح وردية جديدة"
              onAction={() => setIsOpenModal(true)}
              icon={<Clock className="w-8 h-8" />}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                      <th className="py-3 px-4">رقم الوردية</th>
                      <th className="py-3 px-4">الصندوق</th>
                      <th className="py-3 px-4">أمين الصندوق</th>
                      <th className="py-3 px-4">الافتتاحي</th>
                      <th className="py-3 px-4">المتوقع</th>
                      <th className="py-3 px-4">الفعلي</th>
                      <th className="py-3 px-4">الفرق</th>
                      <th className="py-3 px-4 text-center">الحالة</th>
                      <th className="py-3 px-4 text-left">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shifts.map((sh) => {
                      const badge = SHIFT_STATUS_BADGES[sh.status] || SHIFT_STATUS_BADGES.open;
                      const diff = sh.difference_amount !== null ? Number(sh.difference_amount) : null;
                      return (
                        <tr key={sh.id} className="hover:bg-slate-50/50">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                            {sh.shift_number}
                            <div className="text-[10px] text-slate-400">
                              {new Date(sh.opened_at).toLocaleString('ar-YE')}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-bold">{sh.cash_register_name}</td>
                          <td className="py-3.5 px-4">{sh.opened_by_name || '—'}</td>
                          <td className="py-3.5 px-4 font-mono">
                            {Number(sh.opening_balance).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 font-mono">
                            {sh.expected_closing_balance !== null
                              ? Number(sh.expected_closing_balance).toLocaleString()
                              : '—'}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold">
                            {sh.actual_closing_balance !== null
                              ? Number(sh.actual_closing_balance).toLocaleString()
                              : '—'}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold">
                            {diff === null ? (
                              '—'
                            ) : (
                              <span
                                className={
                                  Math.abs(diff) < 0.01
                                    ? 'text-emerald-700'
                                    : diff < 0
                                      ? 'text-rose-600'
                                      : 'text-amber-600'
                                }
                              >
                                {diff > 0 ? `+${diff.toLocaleString()}` : diff.toLocaleString()}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-left">
                            {sh.status === 'open' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setModalError(null);
                                  setActualClosing('');
                                  setCloseNotes('');
                                  setCloseTarget(sh);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg"
                              >
                                <StopCircle className="w-3.5 h-3.5" /> إغلاق وجرد
                              </button>
                            )}
                            {sh.status === 'pending_review' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setModalError(null);
                                  setReviewNotes('');
                                  setApproveTarget(sh);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> مراجعة واعتماد
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={pagination} onPageChange={loadData} />
            </>
          )}
        </div>
      )}

      {/* Tab 2: Variances Report */}
      {activeTab === 'variances' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">تقرير فروقات الجرد عند إغلاق الورديات</h3>
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  variances.map((v) => ({
                    الوردية: v.shift_number,
                    الصندوق: v.cash_register_name || '',
                    المتوقع: v.expected_closing_balance ?? 0,
                    الفعلي: v.actual_closing_balance ?? 0,
                    الفرق: v.difference_amount ?? 0,
                    الحالة: v.status,
                  })),
                  'shift_variances'
                )
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">الوردية</th>
                  <th className="py-3 px-4">الصندوق</th>
                  <th className="py-3 px-4">أمين الصندوق</th>
                  <th className="py-3 px-4">المتوقع</th>
                  <th className="py-3 px-4">الفعلي</th>
                  <th className="py-3 px-4">العجز / الزيادة</th>
                  <th className="py-3 px-4">المراجع</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {variances.map((v) => {
                  const diff = Number(v.difference_amount || 0);
                  return (
                    <tr key={v.id}>
                      <td className="py-3 px-4 font-mono font-bold">{v.shift_number}</td>
                      <td className="py-3 px-4 font-bold">{v.cash_register_name}</td>
                      <td className="py-3 px-4">{v.closed_by_name || v.opened_by_name}</td>
                      <td className="py-3 px-4 font-mono">{Number(v.expected_closing_balance || 0).toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono">{Number(v.actual_closing_balance || 0).toLocaleString()}</td>
                      <td className={`py-3 px-4 font-mono font-black ${diff < 0 ? 'text-rose-600' : diff > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
                        {diff === 0 ? 'متطابق (0)' : diff > 0 ? `زيادة +${diff.toLocaleString()}` : `عجز ${diff.toLocaleString()}`}
                      </td>
                      <td className="py-3 px-4">{v.reviewed_by_name || 'بانتظار الاعتماد'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Assign Cash Register Access */}
      {activeTab === 'access' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs max-w-2xl">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-emerald-600" />
            تعيين صلاحيات أمين الصندوق على صندوق محدد
          </h3>
          {accessMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
              {accessMsg}
            </div>
          )}
          <form onSubmit={handleAssignUser} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الصندوق *</label>
              <select
                required
                value={accessRegId}
                onChange={(e) => setAccessRegId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                {allRegisters.map((r) => (
                  <option key={r.id} value={r.id}>{r.name} ({r.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المستخدم (أمين الصندوق) *</label>
              <select
                required
                value={accessUserId}
                onChange={(e) => setAccessUserId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="">-- اختر المستخدم --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                <input type="checkbox" checked={permOpenShift} onChange={(e) => setPermOpenShift(e.target.checked)} />
                فتح وردية
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                <input type="checkbox" checked={permCloseShift} onChange={(e) => setPermCloseShift(e.target.checked)} />
                إغلاق وردية
              </label>
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                <input type="checkbox" checked={permApproveShift} onChange={(e) => setPermApproveShift(e.target.checked)} />
                اعتماد مراجعة الإغلاق
              </label>
            </div>
            <button
              type="submit"
              disabled={modalLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl"
            >
              {modalLoading ? 'جاري الحفظ...' : 'حفظ الصلاحية'}
            </button>
          </form>
        </div>
      )}

      {/* Modal: Open Shift */}
      <Modal isOpen={isOpenModal} onClose={() => setIsOpenModal(false)} title="فتح وردية صندوق جديدة">
        {modalError && <ErrorAlert error={modalError} className="mb-4" />}
        <form onSubmit={handleOpenShift} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الصندوق النقدي *</label>
            <select
              required
              value={openRegId}
              onChange={(e) => setOpenRegId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">-- اختر الصندوق --</option>
              {authorizedRegisters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} (الرصيد: {Number(r.current_balance || 0).toLocaleString()})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              الرصيد الافتتاحي (اتركه فارغاً لأخذ الرصيد الحالي تلقائياً)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={openBalance}
              onChange={(e) => setOpenBalance(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
            <textarea
              rows={2}
              value={openNotes}
              onChange={(e) => setOpenNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsOpenModal(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={modalLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {modalLoading ? 'جاري الفتح...' : 'فتح الوردية'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Close Shift */}
      {closeTarget && (
        <Modal isOpen={!!closeTarget} onClose={() => setCloseTarget(null)} title={`إغلاق وجرد الوردية: ${closeTarget.shift_number}`}>
          {modalError && <ErrorAlert error={modalError} className="mb-4" />}
          <form onSubmit={handleCloseShift} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>الصندوق: <span className="font-bold">{closeTarget.cash_register_name}</span></div>
              <div>الرصيد الافتتاحي: <span className="font-mono font-bold">{Number(closeTarget.opening_balance).toLocaleString()}</span></div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المبلغ النقدي الفعلي بعد العد *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={actualClosing}
                onChange={(e) => setActualClosing(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات الإغلاق</label>
              <textarea
                rows={2}
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setCloseTarget(null)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
                إلغاء
              </button>
              <button type="submit" disabled={modalLoading} className="px-5 py-2 text-xs font-bold text-white bg-amber-600 rounded-xl">
                {modalLoading ? 'جاري الإغلاق...' : 'إرسال للمراجعة'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Approve Shift Close */}
      {approveTarget && (
        <Modal isOpen={!!approveTarget} onClose={() => setApproveTarget(null)} title={`مراجعة واعتماد إغلاق: ${approveTarget.shift_number}`}>
          {modalError && <ErrorAlert error={modalError} className="mb-4" />}
          <form onSubmit={handleApproveClose} className="space-y-4">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>الافتتاحي: <span className="font-mono font-bold">{Number(approveTarget.opening_balance).toLocaleString()}</span></div>
              <div>المقبوضات: <span className="font-mono font-bold text-emerald-700">+{Number(approveTarget.total_receipts).toLocaleString()}</span></div>
              <div>المدفوعات: <span className="font-mono font-bold text-rose-700">-{Number(approveTarget.total_payments).toLocaleString()}</span></div>
              <div>تحويلات واردة: <span className="font-mono font-bold">+{Number(approveTarget.total_transfers_in).toLocaleString()}</span></div>
              <div>تحويلات صادرة: <span className="font-mono font-bold">-{Number(approveTarget.total_transfers_out).toLocaleString()}</span></div>
              <div>المتوقع: <span className="font-mono font-black">{Number(approveTarget.expected_closing_balance || 0).toLocaleString()}</span></div>
              <div>الفعلي: <span className="font-mono font-black">{Number(approveTarget.actual_closing_balance || 0).toLocaleString()}</span></div>
              <div>
                الفرق:{' '}
                <span className={`font-mono font-black ${Number(approveTarget.difference_amount || 0) < 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                  {Number(approveTarget.difference_amount || 0).toLocaleString()}
                </span>
              </div>
            </div>

            {Math.abs(Number(approveTarget.difference_amount || 0)) > 0.01 && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>سيتم إنشاء قيد تسوية تلقائي لفرق الجرد (عجز/زيادة الصندوق) عند اعتماد الإغلاق.</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات المراجع</label>
              <textarea
                rows={2}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setApproveTarget(null)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
                إلغاء
              </button>
              <button type="submit" disabled={modalLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
                {modalLoading ? 'جاري الاعتماد...' : 'اعتماد الإغلاق النهائي'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default CashShiftsPage;