// pages/treasury/ChequesPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ScrollText,
  Plus,
  RefreshCw,
  Search,
  Eye,
  ArrowRightLeft,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { chequesApi } from '../../api/chequesApi';
import { customersApi } from '../../api/customersApi';
import { suppliersApi } from '../../api/suppliersApi';
import { accountsApi } from '../../api/accountsApi';
import { Account, Pagination as PaginationType } from '../../types';
import { Cheque, ChequeStatus, ChequeType, } from '../../types/treasury';
import { BankAccountSelect } from '../../components/common/BankAccountSelect';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { useAuth } from '../../context/AuthContext';

const CHEQUE_TYPE_LABELS: Record<ChequeType, string> = {
  incoming: 'شيك وارد (قبض)',
  outgoing: 'شيك صادر (دفع)',
};

const CHEQUE_STATUS_META: Record<ChequeStatus, { label: string; cls: string }> = {
  draft: { label: 'مسودة', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  issued: { label: 'صادر', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  received: { label: 'مستلم', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  deposited: { label: 'مودع بالبنك', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  under_collection: { label: 'تحت التحصيل', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  collected: { label: 'محصّل / مصروف', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  returned: { label: 'مرتجع / مرفوض', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  cancelled: { label: 'ملغى', cls: 'bg-zinc-100 text-zinc-600 border-zinc-200' },
};

const NEXT_STATUS_OPTIONS: Record<ChequeType, Array<{ value: ChequeStatus; label: string }>> = {
  incoming: [
    { value: 'received', label: 'استلام شيك (received)' },
    { value: 'deposited', label: 'إيداع في البنك (deposited)' },
    { value: 'under_collection', label: 'إرسال للتحصيل (under_collection)' },
    { value: 'collected', label: 'تحصيل الشيك (collected)' },
    { value: 'returned', label: 'إرجاع / ارتداد الشيك (returned)' },
    { value: 'cancelled', label: 'إلغاء الشيك (cancelled)' },
  ],
  outgoing: [
    { value: 'issued', label: 'إصدار شيك (issued)' },
    { value: 'deposited', label: 'إيداع / تقديم للصرف (deposited)' },
    { value: 'under_collection', label: 'تحت التحصيل / المقاصة (under_collection)' },
    { value: 'collected', label: 'صرف / تسوية الشيك (collected)' },
    { value: 'returned', label: 'مرتجع (returned)' },
    { value: 'cancelled', label: 'إلغاء الشيك (cancelled)' },
  ],
};

export const ChequesPage: React.FC = () => {
  const { company, hasPermission, isOwner } = useAuth();
  const canManage = isOwner || hasPermission('cheques.manage');
  const baseCurrency = company?.currency_code || 'YER';

  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [suppliers, setSuppliers] = useState<Array<{ id: string; name: string }>>([]);
  const [postableAccounts, setPostableAccounts] = useState<Account[]>([]);

  // Filters
  const [typeFilter, setTypeFilter] = useState<'' | ChequeType>('');
  const [statusFilter, setStatusFilter] = useState<'' | ChequeStatus>('');
  const [bankFilter, setBankFilter] = useState<string | null>(null);
  const [dueFrom, setDueFrom] = useState('');
  const [dueTo, setDueTo] = useState('');
  const [search, setSearch] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [chequeType, setChequeType] = useState<ChequeType>('incoming');
  const [chequeNumber, setChequeNumber] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [issueDate, setIssueDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [dueDate, setDueDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  const [drawerBankName, setDrawerBankName] = useState('');
  const [drawerName, setDrawerName] = useState('');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Detail & Transition Modal State
  const [detailCheque, setDetailCheque] = useState<Cheque | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [transitionCheque, setTransitionCheque] = useState<Cheque | null>(null);
  const [targetStatus, setTargetStatus] = useState<ChequeStatus>('deposited');
  const [transitionBankId, setTransitionBankId] = useState<string | null>(null);
  const [counterAccountId, setCounterAccountId] = useState('');
  const [actionDate, setActionDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [transitionReason, setTransitionReason] = useState('');
  const [transitionNotes, setTransitionNotes] = useState('');
  const [transitionLoading, setTransitionLoading] = useState(false);
  const [transitionError, setTransitionError] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [custRes, suppRes, accRes] = await Promise.all([
        customersApi.list({ limit: 200 }).catch(() => ({ items: [] })),
        suppliersApi.list({ limit: 200 }).catch(() => ({ items: [] })),
        accountsApi.list().catch(() => []),
      ]);
      setCustomers((custRes as any)?.items || []);
      setSuppliers((suppRes as any)?.items || []);
      const allAcc: Account[] = Array.isArray(accRes) ? accRes : (accRes as any)?.items || [];
      setPostableAccounts(allAcc.filter((a) => !a.children || a.children.length === 0));
    } catch {
      /* ignore */
    }
  }, []);

  const loadCheques = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await chequesApi.list({
          cheque_type: typeFilter || undefined,
          status: statusFilter || undefined,
          bank_account_id: bankFilter || undefined,
          due_from: dueFrom || undefined,
          due_to: dueTo || undefined,
          search: search.trim() || undefined,
          page,
          limit: 20,
        });
        setCheques(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل الشيكات');
      } finally {
        setIsLoading(false);
      }
    },
    [typeFilter, statusFilter, bankFilter, dueFrom, dueTo, search]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadCheques(1);
  }, [loadCheques]);

  const handleOpenCreate = () => {
    setChequeType('incoming');
    setChequeNumber('');
    setAmount('');
    const today = new Date().toLocaleDateString('en-CA');
    setIssueDate(today);
    setDueDate(today);
    setBankAccountId(null);
    setDrawerBankName('');
    setDrawerName('');
    setBeneficiaryName('');
    setCustomerId('');
    setSupplierId('');
    setNotes('');
    setFormError(null);
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const amt = Number(amount);
    if (!chequeNumber.trim()) {
      setFormError('رقم الشيك مطلوب');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('قيمة الشيك يجب أن تكون أكبر من صفر');
      return;
    }

    setFormLoading(true);
    try {
      await chequesApi.create({
        cheque_type: chequeType,
        cheque_number: chequeNumber.trim(),
        amount: amt,
        issue_date: issueDate,
        due_date: dueDate,
        bank_account_id: bankAccountId || null,
        drawer_bank_name: drawerBankName.trim() || null,
        drawer_name: drawerName.trim() || null,
        beneficiary_name: beneficiaryName.trim() || null,
        customer_id: chequeType === 'incoming' ? customerId || null : null,
        supplier_id: chequeType === 'outgoing' ? supplierId || null : null,
        notes: notes.trim() || null,
      });
      setIsCreateOpen(false);
      await loadCheques(1);
    } catch (err: any) {
      setFormError(err?.message || 'فشل حفظ الشيك');
    } finally {
      setFormLoading(false);
    }
  };

  const handleOpenDetail = async (id: string) => {
    setDetailLoading(true);
    setDetailCheque(null);
    try {
      const full = await chequesApi.getOne(id);
      setDetailCheque(full);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر جلب تفاصيل الشيك');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenTransition = (chq: Cheque) => {
    const opts = NEXT_STATUS_OPTIONS[chq.cheque_type] || NEXT_STATUS_OPTIONS.incoming;
    const defaultNext = opts.find((o) => o.value !== chq.status)?.value || 'deposited';
    setTransitionCheque(chq);
    setTargetStatus(defaultNext);
    setTransitionBankId(chq.bank_account_id || null);
    setCounterAccountId('');
    setActionDate(new Date().toLocaleDateString('en-CA'));
    setTransitionReason('');
    setTransitionNotes('');
    setTransitionError(null);
  };

  const handleTransitionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transitionCheque) return;
    setTransitionError(null);
    setTransitionLoading(true);
    try {
      await chequesApi.transition(transitionCheque.id, {
        target_status: targetStatus,
        bank_account_id: transitionBankId || null,
        counter_account_id: counterAccountId || null,
        action_date: actionDate || undefined,
        reason: transitionReason.trim() ,
        notes: transitionNotes.trim() ,
      });
      setTransitionCheque(null);
      await loadCheques(pagination.page);
      if (detailCheque?.id === transitionCheque.id) {
        const refreshed = await chequesApi.getOne(transitionCheque.id);
        setDetailCheque(refreshed);
      }
    } catch (err: any) {
      setTransitionError(err?.message || 'فشل تحديث حالة الشيك');
    } finally {
      setTransitionLoading(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-indigo-600" />
            إدارة الشيكات
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            متابعة الشيكات الواردة والصادرة، تواريخ الاستحقاق، الإيداع والتحصيل والارتداد
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> شيك جديد
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs items-end">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">بحث</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="رقم الشيك أو الساحب..."
              className="w-full rounded-xl border border-slate-300 pr-8 pl-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">نوع الشيك</label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as '' | ChequeType)}
            className="w-full rounded-xl border border-slate-300 p-2 text-xs"
          >
            <option value="">الكل</option>
            <option value="incoming">شيك وارد</option>
            <option value="outgoing">شيك صادر</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">الحالة</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as '' | ChequeStatus)}
            className="w-full rounded-xl border border-slate-300 p-2 text-xs"
          >
            <option value="">الكل</option>
            {Object.entries(CHEQUE_STATUS_META).map(([k, m]) => (
              <option key={k} value={k}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <BankAccountSelect
          label="الحساب البنكي"
          value={bankFilter}
          onChange={(id) => setBankFilter(id)}
          showBalance={false}
        />

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">استحقاق من</label>
          <input
            type="date"
            value={dueFrom}
            onChange={(e) => setDueFrom(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
          />
        </div>

        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-1">استحقاق إلى</label>
            <input
              type="date"
              value={dueTo}
              onChange={(e) => setDueTo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => loadCheques(pagination.page)}
            className="mt-5 p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadCheques(pagination.page)} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل الشيكات..." fullHeight />
        ) : cheques.length === 0 ? (
          <EmptyState
            title="لا توجد شيكات مسجلة"
            description="يمكنك تسجيل شيك وارد أو صادر ومتابعة مراحل تحصيله وصرفه من هنا."
            actionLabel={canManage ? 'شيك جديد' : undefined}
            onAction={canManage ? handleOpenCreate : undefined}
            icon={<ScrollText className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم الشيك / السجل</th>
                    <th className="py-3 px-4">النوع</th>
                    <th className="py-3 px-4">الطرف / البنك</th>
                    <th className="py-3 px-4 text-center">تاريخ الاستحقاق</th>
                    <th className="py-3 px-4 text-center">المبلغ</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cheques.map((chq) => {
                    const st = CHEQUE_STATUS_META[chq.status] || {
                      label: chq.status,
                      cls: 'bg-slate-100 text-slate-700 border-slate-200',
                    };
                    const partyName =
                      chq.cheque_type === 'incoming'
                        ? chq.customer_name || chq.drawer_name || '—'
                        : chq.supplier_name || chq.beneficiary_name || '—';

                    return (
                      <tr key={chq.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-900">{chq.cheque_number}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {chq.cheque_record_number}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                            {chq.cheque_type === 'incoming' ? (
                              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
                            )}
                            {CHEQUE_TYPE_LABELS[chq.cheque_type] || chq.cheque_type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{partyName}</div>
                          <div className="text-[11px] text-slate-500">
                            {chq.company_bank_name || chq.drawer_bank_name || '—'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono text-slate-600">
                          {chq.due_date ? String(chq.due_date).slice(0, 10) : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-black text-slate-900">
                          {Number(chq.amount || 0).toLocaleString()}{' '}
                          {chq.currency_symbol || chq.currency_code || baseCurrency}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-left">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(chq.id)}
                              title="تفاصيل وسجل الشيك"
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canManage && !['collected', 'cancelled'].includes(chq.status) && (
                              <button
                                type="button"
                                onClick={() => handleOpenTransition(chq)}
                                title="تغيير حالة الشيك"
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                              >
                                <ArrowRightLeft className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadCheques} />
          </>
        )}
      </div>

      {/* Create Cheque Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="تسجيل شيك جديد" maxWidth="2xl">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع الشيك *</label>
              <select
                value={chequeType}
                onChange={(e) => setChequeType(e.target.value as ChequeType)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="incoming">شيك وارد (قبض)</option>
                <option value="outgoing">شيك صادر (دفع)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رقم الشيك *</label>
              <input
                type="text"
                required
                value={chequeNumber}
                onChange={(e) => setChequeNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المبلغ *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الإصدار *</label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الاستحقاق *</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {chequeType === 'incoming' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">العميل</label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                >
                  <option value="">-- اختر العميل --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المورد</label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                >
                  <option value="">-- اختر المورد --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <BankAccountSelect
              label="حساب البنك الخاص بالمنشأة"
              value={bankAccountId}
              onChange={(id) => setBankAccountId(id)}
              showBalance={false}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم بنك الساحب</label>
              <input
                type="text"
                value={drawerBankName}
                onChange={(e) => setDrawerBankName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الساحب</label>
              <input
                type="text"
                value={drawerName}
                onChange={(e) => setDrawerName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المستفيد</label>
              <input
                type="text"
                value={beneficiaryName}
                onChange={(e) => setBeneficiaryName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl disabled:opacity-50"
            >
              {formLoading ? 'جاري الحفظ...' : 'حفظ الشيك'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Transition Modal */}
      <Modal
        isOpen={!!transitionCheque}
        onClose={() => setTransitionCheque(null)}
        title={transitionCheque ? `تحديث حالة الشيك — ${transitionCheque.cheque_number}` : 'تحديث حالة الشيك'}
        maxWidth="lg"
      >
        {transitionCheque && (
          <form onSubmit={handleTransitionSubmit} className="space-y-4">
            {transitionError && <ErrorAlert error={transitionError} />}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الحالة الجديدة *</label>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value as ChequeStatus)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                {(NEXT_STATUS_OPTIONS[transitionCheque.cheque_type] || NEXT_STATUS_OPTIONS.incoming).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <BankAccountSelect
              label="الحساب البنكي"
              value={transitionBankId}
              onChange={(id) => setTransitionBankId(id)}
              showBalance={false}
            />

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الحساب المحاسبي المقابل (اختياري)</label>
              <select
                value={counterAccountId}
                onChange={(e) => setCounterAccountId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="">-- افتراضي النظام --</option>
                {postableAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الإجراء</label>
              <input
                type="date"
                value={actionDate}
                onChange={(e) => setActionDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">السبب (مطلوب عند الإرجاع أو الإلغاء إن لزم)</label>
              <input
                type="text"
                value={transitionReason}
                onChange={(e) => setTransitionReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
              <textarea
                rows={2}
                value={transitionNotes}
                onChange={(e) => setTransitionNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setTransitionCheque(null)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
                إلغاء
              </button>
              <button
                type="submit"
                disabled={transitionLoading}
                className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl disabled:opacity-50"
              >
                {transitionLoading ? 'جاري التنفيذ...' : 'تأكيد الحالة'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Detail & History Modal */}
      <Modal
        isOpen={detailLoading || !!detailCheque}
        onClose={() => {
          setDetailCheque(null);
          setDetailLoading(false);
        }}
        title={detailCheque ? `تفاصيل الشيك — ${detailCheque.cheque_number}` : 'تفاصيل الشيك'}
        maxWidth="2xl"
      >
        {detailLoading ? (
          <LoadingSpinner message="جاري تحميل تفاصيل الشيك..." />
        ) : (
          detailCheque && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block">رقم السجل</span>
                  <span className="font-mono font-bold">{detailCheque.cheque_record_number}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">النوع</span>
                  <span className="font-bold">{CHEQUE_TYPE_LABELS[detailCheque.cheque_type]}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">المبلغ</span>
                  <span className="font-mono font-black text-slate-900">
                    {Number(detailCheque.amount || 0).toLocaleString()}{' '}
                    {detailCheque.currency_symbol || detailCheque.currency_code || baseCurrency}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">تاريخ الإصدار</span>
                  <span className="font-mono">{detailCheque.issue_date ? String(detailCheque.issue_date).slice(0, 10) : '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">تاريخ الاستحقاق</span>
                  <span className="font-mono">{detailCheque.due_date ? String(detailCheque.due_date).slice(0, 10) : '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">الحالة الحالية</span>
                  <span className="font-bold">{CHEQUE_STATUS_META[detailCheque.status]?.label || detailCheque.status}</span>
                </div>
              </div>

              {detailCheque.notes && (
                <div className="p-3 rounded-xl border border-slate-200 bg-white">
                  <span className="text-slate-400 block mb-1">ملاحظات</span>
                  <p className="text-slate-700">{detailCheque.notes}</p>
                </div>
              )}

              <div>
                <h4 className="font-bold text-slate-800 mb-2">سجل حركة الحالات</h4>
                {detailCheque.history && detailCheque.history.length > 0 ? (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {detailCheque.history.map((h) => (
                      <div key={h.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-800">
                            {h.from_status ? `${CHEQUE_STATUS_META[h.from_status]?.label || h.from_status} ← ` : ''}
                            {CHEQUE_STATUS_META[h.to_status]?.label || h.to_status}
                          </span>
                          {h.reason && <div className="text-slate-500 mt-0.5">السبب: {h.reason}</div>}
                          {h.notes && <div className="text-slate-400 mt-0.5">{h.notes}</div>}
                        </div>
                        <div className="text-left font-mono text-[11px] text-slate-400">
                          <div>{h.changed_at ? String(h.changed_at).slice(0, 19).replace('T', ' ') : ''}</div>
                          {h.changed_by_name && <div>{h.changed_by_name}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-center py-4 border border-dashed border-slate-200 rounded-xl">
                    لا يوجد سجل تغييرات إضافي
                  </p>
                )}
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  );
};

export default ChequesPage;