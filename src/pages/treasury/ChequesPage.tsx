// pages/treasury/BankTransactionsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ReceiptText,
  Plus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Download,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { bankTransactionsApi } from '../../api/bankTransactionsApi';
import { accountsApi } from '../../api/accountsApi';
import { Account } from '../../types';
import {
  BankTransaction,
  BankTransactionStatus,
  BankTransactionType,
} from '../../types/treasury';
import { BankAccountSelect } from '../../components/common/BankAccountSelect';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { exportToCsv } from '../../components/common/PrintPreviewModal';
import { useAuth } from '../../context/AuthContext';
import { Customer, Supplier, Pagination as PaginationType } from '../../types';

const TX_TYPE_LABELS: Record<BankTransactionType, string> = {
  receipt: 'قبض بنكي',
  payment: 'صرف بنكي',
  deposit: 'إيداع بنكي',
  withdrawal: 'سحب بنكي',
  transfer_in: 'تحويل وارد',
  transfer_out: 'تحويل صادر',
  cheque_collection: 'تحصيل شيك',
  cheque_payment: 'صرف شيك',
  bank_fee: 'رسوم وعمولات بنكية',
  bank_interest: 'عوائد بنكية',
  adjustment: 'تسوية بنكية',
};

const STATUS_BADGES: Record<BankTransactionStatus, { label: string; cls: string }> = {
  draft: { label: 'مسودة', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  posted: { label: 'مرحّل', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'ملغى', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const BankTransactionsPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
 const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [postableAccounts, setPostableAccounts] = useState<Account[]>([]);

  const [bankFilter, setBankFilter] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  const [txType, setTxType] = useState<BankTransactionType>('deposit');
  const [direction, setDirection] = useState<'in' | 'out'>('in');
  const [amount, setAmount] = useState<number | string>('');
  const [txDate, setTxDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [counterAccountId, setCounterAccountId] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [description, setDescription] = useState('');
  const [autoPost, setAutoPost] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    try {
      const res = await accountsApi.list();
      const all: Account[] = Array.isArray(res) ? res : (res as any)?.items || [];
      setPostableAccounts(all.filter((a) => !a.children || a.children.length === 0));
    } catch {
      /* ignore */
    }
  }, []);

  const loadTransactions = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await bankTransactionsApi.list({
          bank_account_id: bankFilter || undefined,
          transaction_type: (typeFilter as BankTransactionType) || undefined,
          status: (statusFilter as BankTransactionStatus) || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page,
          limit: 20,
        });
        setTransactions(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل الحركات البنكية');
      } finally {
        setIsLoading(false);
      }
    },
    [bankFilter, typeFilter, statusFilter, dateFrom, dateTo]
  );

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadTransactions(1);
  }, [loadTransactions]);

  const handleOpenCreate = () => {
    setBankAccountId(null);
    setTxType('deposit');
    setDirection('in');
    setAmount('');
    setTxDate(new Date().toLocaleDateString('en-CA'));
    setCounterAccountId('');
    setReferenceNumber('');
    setDescription('');
    setAutoPost(true);
    setFormError(null);
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!bankAccountId) {
      setFormError('يرجى اختيار الحساب البنكي');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('المبلغ يجب أن يكون أكبر من صفر');
      return;
    }
    if (!['bank_fee', 'bank_interest'].includes(txType) && !counterAccountId) {
      setFormError('يرجى اختيار الحساب المحاسبي المقابل');
      return;
    }

    setFormLoading(true);
    try {
      await bankTransactionsApi.create({
        bank_account_id: bankAccountId,
        transaction_type: txType,
        direction: txType === 'adjustment' ? direction : undefined,
        amount: amt,
        transaction_date: txDate,
        counter_account_id: counterAccountId || null,
        reference_number: referenceNumber.trim() || null,
        description: description.trim() || null,
        auto_post: autoPost,
      });
      setIsCreateOpen(false);
      await loadTransactions(1);
    } catch (err: any) {
      setFormError(err?.message || 'فشل تسجيل الحركة البنكية');
    } finally {
      setFormLoading(false);
    }
  };

  const handlePost = async (id: string) => {
    if (!window.confirm('هل تريد ترحيل هذه الحركة البنكية وإنشاء قيدها المحاسبي؟')) return;
    setActionLoading(true);
    try {
      await bankTransactionsApi.post(id);
      await loadTransactions(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'فشل ترحيل الحركة');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (tx: BankTransaction) => {
    const reason = window.prompt(
      tx.status === 'posted'
        ? 'سيتم عكس القيد والحركة البنكية. أدخل سبب الإلغاء/العكس:'
        : 'أدخل سبب إلغاء المسودة:'
    );
    if (reason === null) return;
    setActionLoading(true);
    try {
      await bankTransactionsApi.cancel(tx.id, reason || undefined);
      await loadTransactions(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'فشل إلغاء/عكس الحركة');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      transactions.map((t) => ({
        'رقم الحركة': t.transaction_number,
        التاريخ: String(t.transaction_date).slice(0, 10),
        البنك: `${t.bank_name || ''} - ${t.bank_account_name || ''}`,
        النوع: TX_TYPE_LABELS[t.transaction_type] || t.transaction_type,
        الاتجاه: t.direction === 'in' ? 'وارد' : 'صادر',
        المبلغ: Number(t.amount),
        الحالة: t.status,
        المرجع: t.reference_number || '',
        البيان: t.description || '',
      })),
      'bank_transactions'
    );
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ReceiptText className="w-6 h-6 text-indigo-600" />
            الحركات البنكية
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            الإيداعات والسحوبات المباشرة، العمولات والرسوم البنكية، الفوائد، والتسويات
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> تصدير CSV
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> حركة بنكية جديدة
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs items-end">
        <BankAccountSelect
          label="الحساب البنكي"
          value={bankFilter}
          onChange={(id) => setBankFilter(id)}
          showBalance={false}
        />
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">نوع الحركة</label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
          >
            <option value="">الكل</option>
            {Object.entries(TX_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">الحالة</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
          >
            <option value="">الكل</option>
            <option value="draft">مسودة</option>
            <option value="posted">مرحّل</option>
            <option value="cancelled">ملغى</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">من تاريخ</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-1">إلى تاريخ</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => loadTransactions(pagination.page)}
            className="mt-5 p-2.5 text-slate-500 hover:bg-slate-100 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadTransactions(pagination.page)} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل الحركات البنكية..." fullHeight />
        ) : transactions.length === 0 ? (
          <EmptyState
            title="لا توجد حركات بنكية"
            description="يمكنك تسجيل إيداع أو سحب أو عمولات بنكية مباشرة من هنا."
            actionLabel="حركة بنكية جديدة"
            onAction={handleOpenCreate}
            icon={<ReceiptText className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم الحركة</th>
                    <th className="py-3 px-4">التاريخ</th>
                    <th className="py-3 px-4">الحساب البنكي</th>
                    <th className="py-3 px-4">النوع</th>
                    <th className="py-3 px-4">البيان / المرجع</th>
                    <th className="py-3 px-4 text-center">المبلغ</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => {
                    const badge = STATUS_BADGES[tx.status];
                    const isReversed = tx.movement_stage === 'reversed';
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {tx.transaction_number}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {String(tx.transaction_date).slice(0, 10)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{tx.bank_name}</div>
                          <div className="text-[11px] text-slate-500">{tx.bank_account_name}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                            {tx.direction === 'in' ? (
                              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
                            )}
                            {TX_TYPE_LABELS[tx.transaction_type] || tx.transaction_type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 max-w-[220px]">
                          <div className="truncate text-slate-700">{tx.description || '—'}</div>
                          {tx.reference_number && (
                            <div className="text-[10px] font-mono text-slate-400">
                              مرجع: {tx.reference_number}
                            </div>
                          )}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-center font-mono font-black ${
                            tx.direction === 'in' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {tx.direction === 'in' ? '+' : '-'}
                          {Number(tx.amount).toLocaleString()} {tx.currency_symbol || tx.currency_code || baseCurrency}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                            {isReversed ? 'معكوس' : badge.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-left">
                          <div className="flex items-center justify-end gap-1">
                            {tx.status === 'draft' && (
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() => handlePost(tx.id)}
                                title="ترحيل الحركة"
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            )}
                            {tx.status !== 'cancelled' && !isReversed && (
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() => handleCancel(tx)}
                                title={tx.status === 'posted' ? 'عكس الحركة' : 'إلغاء'}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                              >
                                <XCircle className="w-4 h-4" />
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
            <Pagination pagination={pagination} onPageChange={loadTransactions} />
          </>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="تسجيل حركة بنكية جديدة"
        maxWidth="2xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <BankAccountSelect
            label="الحساب البنكي *"
            value={bankAccountId}
            onChange={(id) => setBankAccountId(id)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع الحركة *</label>
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as BankTransactionType)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="deposit">إيداع بنكي (وارد)</option>
                <option value="withdrawal">سحب بنكي (صادر)</option>
                <option value="bank_fee">رسوم / عمولة بنكية (صادر)</option>
                <option value="bank_interest">عوائد / فوائد بنكية (وارد)</option>
                <option value="adjustment">تسوية بنكية</option>
              </select>
            </div>

            {txType === 'adjustment' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الاتجاه *</label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as 'in' | 'out')}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                >
                  <option value="in">إضافة للبنك (وارد +)</option>
                  <option value="out">خصم من البنك (صادر -)</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الحركة *</label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المرجع البنكي</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="رقم الإيصال أو العملية البنكية"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              الحساب المحاسبي المقابل{' '}
              {['bank_fee', 'bank_interest'].includes(txType) ? '(اختياري — افتراضي تلقائي)' : '*'}
            </label>
            <select
              required={!['bank_fee', 'bank_interest'].includes(txType)}
              value={counterAccountId}
              onChange={(e) => setCounterAccountId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">-- اختر الحساب المقابل --</option>
              {postableAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">البيان</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="autoPostTx"
              checked={autoPost}
              onChange={(e) => setAutoPost(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <label htmlFor="autoPostTx" className="text-xs font-bold text-slate-700 cursor-pointer">
              ترحيل الحركة وإنشاء القيد المحاسبي مباشرة
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ الحركة'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default BankTransactionsPage;