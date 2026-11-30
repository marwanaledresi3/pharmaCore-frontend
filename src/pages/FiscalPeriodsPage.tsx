// pages/FiscalPeriodsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarRange,
  Plus,
  Lock,
  Unlock,
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { fiscalPeriodsApi } from '../api/fiscalPeriodsApi';
import { accountsApi } from '../api/accountsApi';
import {
  AccountingPeriod,
  AccountingPeriodStatus,
  FiscalYear,
  PERIOD_STATUS_LABELS,
} from '../types/fiscalPeriods';
import { Account } from '../types';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';

export const FiscalPeriodsPage: React.FC = () => {
  const { hasPermission, isOwner } = useAuth();
  const canManage = isOwner || hasPermission('fiscal_periods.manage');

  const [years, setYears] = useState<FiscalYear[]>([]);
  const [selectedYear, setSelectedYear] = useState<FiscalYear | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const currentYear = new Date().getFullYear();
  const [code, setCode] = useState(`FY-${currentYear}`);
  const [name, setName] = useState(`السنة المالية ${currentYear}`);
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(`${currentYear}-12-31`);
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Close / Reopen Fiscal Year Modal
  const [yearToClose, setYearToClose] = useState<FiscalYear | null>(null);
  const [equityAccounts, setEquityAccounts] = useState<Account[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [retainedEarningsAccountId, setRetainedEarningsAccountId] = useState<string>('');
  const [closingYear, setClosingYear] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const loadYears = useCallback(async (selectId?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await fiscalPeriodsApi.listYears();
      setYears(list);
      const targetId = selectId || selectedYear?.id || list[0]?.id;
      if (targetId) {
        const full = await fiscalPeriodsApi.getYear(targetId);
        setSelectedYear(full);
      } else {
        setSelectedYear(null);
      }
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل السنوات والفترات المالية');
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear?.id]);

  useEffect(() => {
    loadYears();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectYear = async (id: string) => {
    try {
      const full = await fiscalPeriodsApi.getYear(id);
      setSelectedYear(full);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل تفاصيل السنة');
    }
  };

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormLoading(true);
    try {
      const created = await fiscalPeriodsApi.createYear({
        code: code.trim(),
        name: name.trim(),
        start_date: startDate,
        end_date: endDate,
        generate_monthly_periods: autoGenerate,
      });
      setIsCreateOpen(false);
      setBannerSuccess(`تم إنشاء السنة المالية (${created.name}) بنجاح.`);
      await loadYears(created.id);
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء السنة المالية');
    } finally {
      setFormLoading(false);
    }
  };

  const handlePeriodStatus = async (
  period: AccountingPeriod,
  nextStatus: AccountingPeriodStatus
) => {
  try {
    if (nextStatus === 'closed') {
      await fiscalPeriodsApi.closePeriod(period.id);
    } else {
      await fiscalPeriodsApi.setPeriodStatus(
        period.id,
        nextStatus
      );
    }

    // حدّث بيانات السنة بعد نجاح العملية
    await loadYears(selectedYear?.id);
  } catch (error) {
    console.error('Period status error:', error);
  }
};

  const openCloseYearModal = async (fy: FiscalYear) => {
    setCloseError(null);
    setRetainedEarningsAccountId('');
    setYearToClose(fy);
    setLoadingAccounts(true);
    try {
      const res: any = await accountsApi.listPostable();
      const items: Account[] = Array.isArray(res) ? res : (res?.items || res?.accounts || []);
      setEquityAccounts(items.filter((acc) => acc.account_type === 'equity'));
    } catch {
      setEquityAccounts([]);
    } finally {
      setLoadingAccounts(false);
    }
  };

  const handleConfirmCloseYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yearToClose) return;
    setCloseError(null);
    setClosingYear(true);
    try {
      const result: any = await fiscalPeriodsApi.closeYear(
        yearToClose.id,
        retainedEarningsAccountId ? { retained_earnings_account_id: retainedEarningsAccountId } : undefined
      );
      const closedFy = yearToClose;
      setYearToClose(null);

      const entryRef =
        result?.closing_entry_number ||
        result?.journal_entry_number ||
        result?.closing_journal_entry_id ||
        result?.journal_entry_id ||
        result?.entry_id ||
        null;

      setBannerSuccess(
        entryRef
          ? `تم إقفال السنة المالية (${closedFy.name}) وتوليد قيد الإقفال السنوي (${entryRef}) بنجاح.`
          : `تم إقفال السنة المالية (${closedFy.name}) وتوليد قيد الإقفال السنوي بنجاح.`
      );
      await loadYears(closedFy.id);
    } catch (err: any) {
      setCloseError(err?.message || 'تعذر إقفال السنة المالية');
    } finally {
      setClosingYear(false);
    }
  };

  const handleYearToggle = async (fy: FiscalYear) => {
    if (fy.status === 'open') {
      await openCloseYearModal(fy);
      return;
    }
    if (!window.confirm(`هل تريد إعادة فتح السنة المالية (${fy.name})؟`)) return;
    try {
      await fiscalPeriodsApi.reopenYear(fy.id);
      setBannerSuccess(`تمت إعادة فتح السنة المالية (${fy.name}) بنجاح.`);
      await loadYears(fy.id);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ العملية');
    }
  };

  const renderPeriodBadge = (status: AccountingPeriodStatus) => {
    const styles: Record<AccountingPeriodStatus, string> = {
      open: 'bg-emerald-100 text-emerald-800',
      locked: 'bg-amber-100 text-amber-800',
      closed: 'bg-rose-100 text-rose-800',
    };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${styles[status]}`}>
        {PERIOD_STATUS_LABELS[status]}
      </span>
    );
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarRange className="w-6 h-6 text-indigo-600" />
            السنوات والفترات المحاسبية
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            التحكم في فتح وقفل وإغلاق الفترات الشهرية لمنع الترحيل في الفترات المنتهية
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadYears()}
            className="p-2 text-slate-500 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setIsCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
            >
              <Plus className="w-4 h-4" /> سنة مالية جديدة
            </button>
          )}
        </div>
      </div>

      {bannerSuccess && (
        <div className="flex items-center justify-between gap-3 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{bannerSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerSuccess(null)}
            className="text-[11px] text-emerald-700 hover:underline"
          >
            إغلاق
          </button>
        </div>
      )}

      {error && <ErrorAlert error={error} onRetry={() => loadYears()} />}

      {isLoading ? (
        <LoadingSpinner message="جاري تحميل السنوات المالية..." fullHeight />
      ) : years.length === 0 ? (
        <EmptyState
          title="لا توجد سنوات مالية"
          description="أنشئ السنة المالية الحالية وسيتم توليد 12 فترة شهرية تلقائياً."
          actionLabel={canManage ? 'إنشاء سنة مالية' : undefined}
          onAction={canManage ? () => setIsCreateOpen(true) : undefined}
          icon={<CalendarRange className="w-8 h-8" />}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Fiscal Years List */}
          <div className="space-y-3">
            {years.map((fy) => {
              const active = selectedYear?.id === fy.id;
              return (
                <button
                  key={fy.id}
                  type="button"
                  onClick={() => handleSelectYear(fy.id)}
                  className={`w-full text-right p-4 rounded-2xl border transition ${
                    active
                      ? 'bg-indigo-50/70 border-indigo-300 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-sm text-slate-900">{fy.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        fy.status === 'open'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {fy.status === 'open' ? 'مفتوحة' : 'مغلقة'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                    {fy.code} • {String(fy.start_date).slice(0, 10)} → {String(fy.end_date).slice(0, 10)}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-[10px] font-bold text-slate-600">
                    <span>مفتوحة: {fy.open_periods_count ?? 0}</span>
                    <span>• مقفلة: {fy.locked_periods_count ?? 0}</span>
                    <span>• مغلقة: {fy.closed_periods_count ?? 0}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Year Periods */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            {selectedYear && (
              <>
                <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{selectedYear.name}</h3>
                    <p className="text-[11px] font-mono text-slate-500">
                      {String(selectedYear.start_date).slice(0, 10)} — {String(selectedYear.end_date).slice(0, 10)}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2">
                      {(selectedYear.periods?.length || 0) === 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                              try {
                                const updatedYear = await fiscalPeriodsApi.generatePeriods(
                                  selectedYear.id
                                );

                                setSelectedYear(updatedYear);
                                await loadYears(updatedYear.id);
                              } catch (error) {
                                console.error('Generate periods error:', error);
                              }
                            }}
                          className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 rounded-xl"
                        >
                          توليد الفترات الشهرية
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleYearToggle(selectedYear)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl ${
                          selectedYear.status === 'open'
                            ? 'bg-rose-600 text-white hover:bg-rose-500'
                            : 'bg-emerald-600 text-white hover:bg-emerald-500'
                        }`}
                      >
                        {selectedYear.status === 'open' ? (
                          <><Lock className="w-3.5 h-3.5" /> إغلاق السنة</>
                        ) : (
                          <><Unlock className="w-3.5 h-3.5" /> إعادة فتح السنة</>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                        <th className="py-3 px-4">#</th>
                        <th className="py-3 px-4">الفترة</th>
                        <th className="py-3 px-4">من</th>
                        <th className="py-3 px-4">إلى</th>
                        <th className="py-3 px-4 text-center">الحالة</th>
                        {canManage && <th className="py-3 px-4 text-left">التحكم</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedYear.periods || []).map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-mono font-bold text-slate-500">{p.period_no}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                          <td className="py-3 px-4 font-mono">{String(p.start_date).slice(0, 10)}</td>
                          <td className="py-3 px-4 font-mono">{String(p.end_date).slice(0, 10)}</td>
                          <td className="py-3 px-4 text-center">{renderPeriodBadge(p.status)}</td>
                          {canManage && (
                            <td className="py-3 px-4 text-left">
                              <div className="flex items-center justify-end gap-1.5">
                                {p.status !== 'open' && selectedYear.status === 'open' && (
                                  <button
                                    type="button"
                                    onClick={() => handlePeriodStatus(p, 'open')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
                                  >
                                    <CheckCircle2 className="w-3 h-3" /> فتح
                                  </button>
                                )}
                                {p.status === 'open' && (
                                  <button
                                    type="button"
                                    onClick={() => handlePeriodStatus(p, 'locked')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg"
                                  >
                                    <Lock className="w-3 h-3" /> قفل مؤقت
                                  </button>
                                )}
                                {p.status !== 'closed' && (
                                  <button
                                    type="button"
                                    onClick={() => handlePeriodStatus(p, 'closed')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg"
                                  >
                                    <ShieldAlert className="w-3 h-3" /> إغلاق نهائي
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Close Fiscal Year Modal */}
      <Modal
        isOpen={!!yearToClose}
        onClose={() => !closingYear && setYearToClose(null)}
        title={yearToClose ? `تأكيد إقفال السنة المالية (${yearToClose.name})` : 'تأكيد إقفال السنة المالية'}
      >
        {closeError && <ErrorAlert error={closeError} className="mb-4" />}
        <form onSubmit={handleConfirmCloseYear} className="space-y-4">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            سيتم إقفال جميع الفترات المحاسبية والسنة المالية، وتصفير حسابات الإيرادات والمصروفات عبر توليد وترحيل قيد الإقفال السنوي في حساب الأرباح المبقاة.
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              حساب الأرباح المبقاة (حقوق الملكية — قابل للترحيل)
            </label>
            <select
              value={retainedEarningsAccountId}
              onChange={(e) => setRetainedEarningsAccountId(e.target.value)}
              disabled={loadingAccounts || closingYear}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">تلقائي (حساب الأرباح المبقاة الافتراضي 3210)</option>
              {equityAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.code} — {acc.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">
              {loadingAccounts
                ? 'جاري تحميل حسابات حقوق الملكية...'
                : 'اتركه فارغاً لاستخدام الحساب 3210 تلقائياً أو اختر حساباً فرعياً من نوع equity.'}
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={closingYear}
              onClick={() => setYearToClose(null)}
              className="px-4 py-2 text-xs bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={closingYear || loadingAccounts}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl disabled:opacity-50"
            >
              <Lock className="w-3.5 h-3.5" />
              {closingYear ? 'جاري الإقفال وتوليد القيد...' : 'تأكيد إقفال السنة'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Year Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إنشاء سنة مالية جديدة">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreateYear} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الكود *</label>
              <input type="text" required value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الاسم *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ البداية *</label>
              <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ النهاية *</label>
              <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={autoGenerate} onChange={(e) => setAutoGenerate(e.target.checked)} />
            توليد الفترات المحاسبية الشهرية تلقائياً
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">
              {formLoading ? 'جاري الإنشاء...' : 'إنشاء السنة'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FiscalPeriodsPage;