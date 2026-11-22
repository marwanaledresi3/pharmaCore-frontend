// pages/CashRegistersPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Wallet,
  Plus,
  RefreshCw,
  ArrowRightLeft,
  XCircle,
  Star,
  Send,
  CheckCircle2,
  Truck,
  PackageCheck,
} from 'lucide-react';
import {
  cashRegistersApi,
  CashRegister,
  CashTransfer,
  CashTransferStatus,
} from '../api/cashRegistersApi';
import { companyApi } from '../api/companyApi';
import { Currency } from '../types';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';
import { Pagination } from '../components/common/Pagination';
import { exportToCsv } from '../components/common/PrintPreviewModal';
import { useAuth } from '../context/AuthContext';
import { CashRegisterSelect } from '../components/common/CashRegisterSelect';
import { BankAccountSelect } from '../components/common/BankAccountSelect';

export const CashRegistersPage: React.FC = () => {
  const { company, user } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [activeTab, setActiveTab] = useState<'registers' | 'transfers'>('registers');
  const [registers, setRegisters] = useState<CashRegister[]>([]);
  const [transfers, setTransfers] = useState<CashTransfer[]>([]);
  const [transferStatusFilter, setTransferStatusFilter] = useState<'' | CashTransferStatus>('');
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [actionLoading, setActionLoading] = useState(false);

  // Modal: Create Register
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [regName, setRegName] = useState('');
  const [regCode, setRegCode] = useState('');
  const [regCurrencyId, setRegCurrencyId] = useState('');
  const [regOpeningBalance, setRegOpeningBalance] = useState<number>(0);
  const [regRequireShift, setRegRequireShift] = useState(true);
  const [regRequireApproval, setRegRequireApproval] = useState(true);
  const [regIsDefault, setRegIsDefault] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal: Create Transfer (صندوق/بنك <-> صندوق/بنك)
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [fromKind, setFromKind] = useState<'register' | 'bank'>('register');
  const [toKind, setToKind] = useState<'register' | 'bank'>('bank');
  const [fromRegisterId, setFromRegisterId] = useState<string | null>(null);
  const [toRegisterId, setToRegisterId] = useState<string | null>(null);
  const [fromBankId, setFromBankId] = useState<string | null>(null);
  const [toBankId, setToBankId] = useState<string | null>(null);
  const [fromCurrencyCode, setFromCurrencyCode] = useState<string>('');
  const [toCurrencyCode, setToCurrencyCode] = useState<string>('');
  const [transferAmount, setTransferAmount] = useState<number | string>('');
  const [toAmount, setToAmount] = useState<string>('');
  const [externalRef, setExternalRef] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [submitNow, setSubmitNow] = useState(true);
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        if (activeTab === 'registers') {
          const [regs, curs] = await Promise.all([
            cashRegistersApi.list(),
            companyApi.listCurrencies(),
          ]);
          setRegisters(regs);
          setCurrencies(curs);
        } else {
          const res = await cashRegistersApi.listTransfers({
            status: transferStatusFilter || undefined,
            page,
            limit: 15,
          });
          setTransfers(res.items);
          setPagination(res.pagination);
        }
      } catch (err: any) {
        setError(err.message || 'فشل تحميل بيانات الصناديق والتحويلات');
      } finally {
        setIsLoading(false);
      }
    },
    [activeTab, transferStatusFilter]
  );

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const openRegisterModal = () => {
    setRegName('');
    setRegCode('');
    setRegCurrencyId(currencies.find((c) => c.code === baseCurrency)?.id || currencies[0]?.id || '');
    setRegOpeningBalance(0);
    setRegRequireShift(true);
    setRegRequireApproval(true);
    setRegIsDefault(false);
    setFormError(null);
    setIsRegisterModalOpen(true);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim()) {
      setFormError('اسم الصندوق مطلوب');
      return;
    }

    setFormLoading(true);
    setFormError(null);
    try {
      await cashRegistersApi.create({
        name: regName.trim(),
        code: regCode.trim() || undefined,
        currency_id: regCurrencyId || undefined,
        opening_balance: regOpeningBalance,
        require_shift: regRequireShift,
        require_shift_close_approval: regRequireApproval,
        is_default: regIsDefault,
        branch_id: user?.branch_id || null,
      });
      setIsRegisterModalOpen(false);
      loadData(1);
    } catch (err: any) {
      setFormError(err.message || 'فشل إنشاء الصندوق النقدي');
    } finally {
      setFormLoading(false);
    }
  };

  const openTransferModal = () => {
    setFromKind('register');
    setToKind('bank');
    setFromRegisterId(null);
    setToRegisterId(null);
    setFromBankId(null);
    setToBankId(null);
    setFromCurrencyCode('');
    setToCurrencyCode('');
    setTransferAmount('');
    setToAmount('');
    setExternalRef('');
    setTransferNotes('');
    setSubmitNow(true);
    setTransferError(null);
    setIsTransferModalOpen(true);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);

    const amt = Number(transferAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setTransferError('مبلغ التحويل يجب أن يكون أكبر من صفر');
      return;
    }
    if (fromKind === 'register' && !fromRegisterId) {
      setTransferError('اختر الصندوق المصدر');
      return;
    }
    if (fromKind === 'bank' && !fromBankId) {
      setTransferError('اختر الحساب البنكي المصدر');
      return;
    }
    if (toKind === 'register' && !toRegisterId) {
      setTransferError('اختر الصندوق الوجهة');
      return;
    }
    if (toKind === 'bank' && !toBankId) {
      setTransferError('اختر الحساب البنكي الوجهة');
      return;
    }
    if (fromKind === 'register' && toKind === 'register' && fromRegisterId === toRegisterId) {
      setTransferError('لا يمكن التحويل إلى نفس الصندوق');
      return;
    }
    if (fromKind === 'bank' && toKind === 'bank' && fromBankId === toBankId) {
      setTransferError('لا يمكن التحويل إلى نفس الحساب البنكي');
      return;
    }

    setTransferLoading(true);
    try {
      await cashRegistersApi.createTransfer({
        from_cash_register_id: fromKind === 'register' ? fromRegisterId : null,
        from_bank_account_id: fromKind === 'bank' ? fromBankId : null,
        to_cash_register_id: toKind === 'register' ? toRegisterId : null,
        to_bank_account_id: toKind === 'bank' ? toBankId : null,
        amount: amt,
        to_amount: toAmount !== '' ? Number(toAmount) : undefined,
        external_reference: externalRef.trim() || undefined,
        notes: transferNotes.trim() || undefined,
        submit: submitNow,
      });
      setIsTransferModalOpen(false);
      setActiveTab('transfers');
      loadData(1);
    } catch (err: any) {
      setTransferError(err.message || 'فشل إنشاء التحويل المالي');
    } finally {
      setTransferLoading(false);
    }
  };

  const runTransferAction = async (fn: () => Promise<any>, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setActionLoading(true);
    try {
      await fn();
      await loadData(pagination.page);
    } catch (err: any) {
      window.alert(err.message || 'تعذر تنفيذ الإجراء');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (activeTab === 'registers') {
      exportToCsv(
        registers.map((r) => ({
          'كود الصندوق': r.code,
          'اسم الصندوق': r.name,
          الفرع: r.branch_name || 'الرئيسي',
          'الحساب المحاسبي': r.account_code,
          'الرصيد الحالي': r.current_balance,
          العملة: r.currency_code || baseCurrency,
          الافتراضي: r.is_default ? 'نعم' : 'لا',
        })),
        'cash_registers'
      );
    } else {
      exportToCsv(
        transfers.map((t) => ({
          'رقم التحويل': t.transfer_number,
          التاريخ: String(t.transfer_date).slice(0, 10),
          المصدر: t.from_register_name || t.from_bank_name || t.from_account_name || '',
          الوجهة: t.to_register_name || t.to_bank_name || t.to_account_name || '',
          المبلغ: t.amount,
          الحالة: t.status,
        })),
        'cash_transfers'
      );
    }
  };

  const crossCurrency = Boolean(fromCurrencyCode && toCurrencyCode && fromCurrencyCode !== toCurrencyCode);

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            الصناديق النقدية والتحويلات
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة الخزائن النقدية وتنفيذ التحويلات (صندوق ↔ صندوق ↔ بنك) بدورة الاعتماد والإرسال والاستلام
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs"
          >
            تصدير CSV
          </button>
          <button
            type="button"
            onClick={openTransferModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl shadow-xs"
          >
            <ArrowRightLeft className="w-4 h-4 text-emerald-600" />
            تحويل مالي جديد
          </button>
          <button
            type="button"
            onClick={openRegisterModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" />
            إضافة صندوق جديد
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('registers')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              activeTab === 'registers' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            الصناديق النقدية ({registers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('transfers')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              activeTab === 'transfers' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            سجل التحويلات المالية
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'transfers' && (
            <select
              value={transferStatusFilter}
              onChange={(e) => setTransferStatusFilter(e.target.value as any)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
            >
              <option value="">كل الحالات</option>
              <option value="draft">مسودة</option>
              <option value="pending_approval">بانتظار الاعتماد</option>
              <option value="approved">معتمد</option>
              <option value="in_transit">في الطريق</option>
              <option value="confirmed">مؤكد ومستلم</option>
              <option value="rejected">مرفوض</option>
              <option value="cancelled">ملغي</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => loadData(pagination.page)}
            disabled={isLoading}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      {/* Content */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : activeTab === 'registers' ? (
          registers.length === 0 ? (
            <EmptyState
              title="لا توجد صناديق نقدية"
              description="قم بإنشاء صندوق نقدي للبدء بتسجيل المقبوضات والمصروفات النقدية."
              actionLabel="إضافة صندوق"
              onAction={openRegisterModal}
              icon={<Wallet className="w-8 h-8" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">الكود</th>
                    <th className="py-3 px-4">اسم الصندوق</th>
                    <th className="py-3 px-4">الفرع</th>
                    <th className="py-3 px-4">الحساب المحاسبي</th>
                    <th className="py-3 px-4 text-center">الرصيد الحالي</th>
                    <th className="py-3 px-4 text-center">الورديات</th>
                    <th className="py-3 px-4 text-center">الافتراضي</th>
                    <th className="py-3 px-4 text-left">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registers.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{r.code}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">{r.name}</td>
                      <td className="py-3.5 px-4 text-slate-600">{r.branch_name || 'الرئيسي'}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">
                        {r.account_code} - {r.account_name}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-black text-sm">
                        <span className={Number(r.current_balance) < 0 ? 'text-rose-600' : 'text-emerald-700'}>
                          {Number(r.current_balance || 0).toLocaleString()}{' '}
                          {r.currency_symbol || r.currency_code || baseCurrency}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {r.require_shift === false ? 'مباشر' : 'إلزامية'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {r.is_default && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> افتراضي
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-left">
                        <StatusBadge status={r.is_active ? 'active' : 'inactive'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : transfers.length === 0 ? (
          <EmptyState
            title="لا توجد تحويلات مالية"
            description="يمكنك تنفيذ التحويلات بين الصناديق والحسابات البنكية مع اعتمادها وتأكيد استلامها."
            actionLabel="تحويل مالي جديد"
            onAction={openTransferModal}
            icon={<ArrowRightLeft className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم التحويل</th>
                    <th className="py-3 px-4">التاريخ</th>
                    <th className="py-3 px-4">من (المصدر)</th>
                    <th className="py-3 px-4">إلى (الوجهة)</th>
                    <th className="py-3 px-4 text-center">المبلغ</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transfers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {t.transfer_number}
                        {t.external_reference && (
                          <div className="text-[10px] text-slate-400">مرجع: {t.external_reference}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {String(t.transfer_date).slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {t.from_register_name || t.from_bank_name || t.from_account_name}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-700">
                        {t.to_register_name || t.to_bank_name || t.to_account_name}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-900">
                        {Number(t.amount || 0).toLocaleString()} {t.currency_code || baseCurrency}
                        {t.to_currency_code && t.to_currency_code !== t.currency_code && (
                          <div className="text-[10px] text-blue-600">
                            ← {Number(t.to_amount || t.amount).toLocaleString()} {t.to_currency_code}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-end gap-1">
                          {t.status === 'draft' && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => runTransferAction(() => cashRegistersApi.submitTransfer(t.id))}
                              title="إرسال للاعتماد"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                            >
                              <Send className="w-3.5 h-3.5" /> إرسال
                            </button>
                          )}
                          {t.status === 'returned_for_edit' && (
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() => runTransferAction(() => cashRegistersApi.submitTransfer(t.id))}
                                title="إعادة إرسال للاعتماد"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                              >
                                <Send className="w-3.5 h-3.5" /> إعادة إرسال
                              </button>
                            )}
                            {t.status === 'pending_approval' && !t.approval_request_id && (
  <>
    <button
      type="button"
      disabled={actionLoading}
      onClick={() => runTransferAction(() => cashRegistersApi.approveTransfer(t.id))}
      title="اعتماد التحويل"
      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
    >
      <CheckCircle2 className="w-3.5 h-3.5" /> اعتماد
    </button>
    <button
      type="button"
      disabled={actionLoading}
      onClick={() => {
        const r = window.prompt('سبب الرفض (اختياري):');
        if (r === null) return;
        runTransferAction(() => cashRegistersApi.rejectTransfer(t.id, r));
      }}
      title="رفض"
      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
    >
      <XCircle className="w-4 h-4" />
    </button>
  </>
)}
                            {t.status === 'pending_approval' && !t.approval_request_id && (
                              <>
                                {/* أزرار اعتماد/رفض المباشر عند عدم وجود مسار مركزي */}
                              </>
                            )}
                                                      {t.status === 'approved' && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() =>
                                runTransferAction(
                                  () => cashRegistersApi.dispatchTransfer(t.id),
                                  'سيتم إخراج المبلغ من المصدر وتحويله لحالة "في الطريق". متابعة؟'
                                )
                              }
                              title="تأكيد إرسال المبلغ (خروج من المصدر)"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
                            >
                              <Truck className="w-3.5 h-3.5" /> صرف وإرسال
                            </button>
                          )}
                          {t.status === 'in_transit' && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() =>
                                runTransferAction(
                                  () => cashRegistersApi.confirmTransfer(t.id),
                                  'تأكيد استلام المبلغ في الوجهة وإنشاء قيد الاستلام؟'
                                )
                              }
                              title="تأكيد استلام المبلغ"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                            >
                              <PackageCheck className="w-3.5 h-3.5" /> تأكيد الاستلام
                            </button>
                          )}
                          {!['cancelled', 'rejected'].includes(t.status) && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() =>
                                runTransferAction(
                                  () => cashRegistersApi.cancelTransfer(t.id),
                                  t.status === 'confirmed' || t.status === 'in_transit'
                                    ? 'سيتم إلغاء التحويل وعكس قيوده المحاسبية. متابعة؟'
                                    : 'هل تريد إلغاء التحويل؟'
                                )
                              }
                              title="إلغاء"
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadData} />
          </>
        )}
      </div>

      {/* Modal: Create Register */}
      <Modal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        title="إنشاء صندوق نقدي جديد"
        maxWidth="lg"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">اسم الصندوق *</label>
            <input
              type="text"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">كود الصندوق</label>
              <input
                type="text"
                value={regCode}
                onChange={(e) => setRegCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">العملة *</label>
              <select
                required
                value={regCurrencyId}
                onChange={(e) => setRegCurrencyId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                {currencies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الرصيد الافتتاحي</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={regOpeningBalance}
              onChange={(e) => setRegOpeningBalance(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div className="space-y-2 pt-1 text-xs">
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <input type="checkbox" checked={regRequireShift} onChange={(e) => setRegRequireShift(e.target.checked)} />
              إلزام فتح وردية قبل تسجيل الحركات النقدية
            </label>
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <input type="checkbox" checked={regRequireApproval} onChange={(e) => setRegRequireApproval(e.target.checked)} />
              إلزام مراجعة المسؤول عند إغلاق الوردية
            </label>
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <input type="checkbox" checked={regIsDefault} onChange={(e) => setRegIsDefault(e.target.checked)} />
              تعيين كصندوق افتراضي رئيسي للشركة
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIsRegisterModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ الصندوق'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create Transfer (صندوق/بنك <-> صندوق/بنك) */}
      <Modal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        title="إنشاء تحويل مالي (صندوق / حساب بنكي)"
        maxWidth="xl"
      >
        {transferError && <ErrorAlert error={transferError} className="mb-4" />}
        <form onSubmit={handleTransferSubmit} className="space-y-4">
          {/* Source */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-black text-slate-700">نوع المصدر:</span>
              <button
                type="button"
                onClick={() => { setFromKind('register'); setFromBankId(null); }}
                className={`px-3 py-1 rounded-lg font-bold ${fromKind === 'register' ? 'bg-emerald-600 text-white' : 'bg-white border'}`}
              >
                صندوق نقدي
              </button>
              <button
                type="button"
                onClick={() => { setFromKind('bank'); setFromRegisterId(null); }}
                className={`px-3 py-1 rounded-lg font-bold ${fromKind === 'bank' ? 'bg-blue-600 text-white' : 'bg-white border'}`}
              >
                حساب بنكي
              </button>
            </div>

            {fromKind === 'register' ? (
              <CashRegisterSelect
                label="من الصندوق *"
                value={fromRegisterId}
                onChange={(id, reg) => {
                  setFromRegisterId(id);
                  setFromCurrencyCode((reg as any)?.currency_code || '');
                }}
                required
              />
            ) : (
              <BankAccountSelect
                label="من الحساب البنكي *"
                value={fromBankId}
                onChange={(id, acc) => {
                  setFromBankId(id);
                  setFromCurrencyCode(acc?.currency_code || '');
                }}
                required
              />
            )}
          </div>

          {/* Destination */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-black text-slate-700">نوع الوجهة:</span>
              <button
                type="button"
                onClick={() => { setToKind('register'); setToBankId(null); }}
                className={`px-3 py-1 rounded-lg font-bold ${toKind === 'register' ? 'bg-emerald-600 text-white' : 'bg-white border'}`}
              >
                صندوق نقدي
              </button>
              <button
                type="button"
                onClick={() => { setToKind('bank'); setToRegisterId(null); }}
                className={`px-3 py-1 rounded-lg font-bold ${toKind === 'bank' ? 'bg-blue-600 text-white' : 'bg-white border'}`}
              >
                حساب بنكي
              </button>
            </div>

            {toKind === 'register' ? (
              <CashRegisterSelect
                label="إلى الصندوق *"
                value={toRegisterId}
                excludeId={fromKind === 'register' ? fromRegisterId : null}
                onChange={(id, reg) => {
                  setToRegisterId(id);
                  setToCurrencyCode((reg as any)?.currency_code || '');
                }}
                required
              />
            ) : (
              <BankAccountSelect
                label="إلى الحساب البنكي *"
                value={toBankId}
                excludeId={fromKind === 'bank' ? fromBankId : null}
                onChange={(id, acc) => {
                  setToBankId(id);
                  setToCurrencyCode(acc?.currency_code || '');
                }}
                required
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                المبلغ المحوَّل {fromCurrencyCode ? `(${fromCurrencyCode})` : ''} *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold"
              />
            </div>

            {crossCurrency ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  المبلغ المستلم بعملة الوجهة ({toCurrencyCode}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={toAmount}
                  onChange={(e) => setToAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المرجع البنكي / الورقي</label>
                <input
                  type="text"
                  value={externalRef}
                  onChange={(e) => setExternalRef(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات التحويل</label>
            <textarea
              rows={2}
              value={transferNotes}
              onChange={(e) => setTransferNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={submitNow} onChange={(e) => setSubmitNow(e.target.checked)} />
            إرسال التحويل للاعتماد مباشرة (بدلاً من حفظه كمسودة)
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsTransferModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={transferLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {transferLoading ? 'جاري الحفظ...' : 'حفظ التحويل'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};