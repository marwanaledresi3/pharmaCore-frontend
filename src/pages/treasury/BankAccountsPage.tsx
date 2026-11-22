// pages/treasury/BankAccountsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Landmark,
  Plus,
  RefreshCw,
  Search,
  Edit3,
  PowerOff,
  FileText,
  Star,
  Download,
  Printer,
} from 'lucide-react';
import { bankAccountsApi } from '../../api/bankAccountsApi';
import { companyApi } from '../../api/companyApi';
import { request, normalizeList } from '../../api/client';
import { Currency, Pagination as PaginationType } from '../../types';
import { BankAccount, BankAccountStatementResponse } from '../../types/treasury';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { PrintPreviewModal, exportToCsv } from '../../components/common/PrintPreviewModal';
import { useAuth } from '../../context/AuthContext';

export const BankAccountsPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(null);
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [iban, setIban] = useState('');
  const [swiftCode, setSwiftCode] = useState('');
  const [code, setCode] = useState('');
  const [currencyId, setCurrencyId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [openingBalanceDate, setOpeningBalanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [notes, setNotes] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Statement Modal
  const [statementTarget, setStatementTarget] = useState<BankAccount | null>(null);
  const [statementData, setStatementData] = useState<BankAccountStatementResponse | null>(null);
  const [stmtFrom, setStmtFrom] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toLocaleDateString('en-CA')
  );
  const [stmtTo, setStmtTo] = useState(new Date().toLocaleDateString('en-CA'));
  const [stmtLoading, setStmtLoading] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const loadRefs = useCallback(async () => {
    try {
      const [curs, brRes] = await Promise.all([
        companyApi.listCurrencies(),
        request('/branches', { params: { limit: 100 } }).then(normalizeList<any>).catch(() => ({ items: [] })),
      ]);
      setCurrencies(curs || []);
      setBranches(brRes.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadAccounts = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await bankAccountsApi.list({
          search: search.trim() || undefined,
          is_active: activeFilter === 'all' ? undefined : activeFilter === 'true',
          page,
          limit: 20,
        });
        setAccounts(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل الحسابات البنكية');
      } finally {
        setIsLoading(false);
      }
    },
    [search, activeFilter]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadAccounts(1);
  }, [loadAccounts]);

  const openCreate = () => {
    setEditingAccount(null);
    setBankName('');
    setAccountName('');
    setAccountNumber('');
    setIban('');
    setSwiftCode('');
    setCode('');
    setCurrencyId(currencies.find((c) => c.code === baseCurrency)?.id || currencies[0]?.id || '');
    setBranchId('');
    setOpeningBalance(0);
    setOpeningBalanceDate(new Date().toISOString().slice(0, 10));
    setContactPerson('');
    setContactPhone('');
    setIsDefault(false);
    setNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = (acc: BankAccount) => {
    setEditingAccount(acc);
    setBankName(acc.bank_name);
    setAccountName(acc.account_name);
    setAccountNumber(acc.account_number);
    setIban(acc.iban || '');
    setSwiftCode(acc.swift_code || '');
    setCode(acc.code || '');
    setCurrencyId(acc.currency_id);
    setBranchId(acc.branch_id || '');
    setOpeningBalance(Number(acc.opening_balance || 0));
    setOpeningBalanceDate(acc.opening_balance_date ? String(acc.opening_balance_date).slice(0, 10) : '');
    setContactPerson(acc.contact_person || '');
    setContactPhone(acc.contact_phone || '');
    setIsDefault(acc.is_default);
    setNotes(acc.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormLoading(true);
    try {
      if (editingAccount) {
        await bankAccountsApi.update(editingAccount.id, {
          bank_name: bankName.trim(),
          account_name: accountName.trim(),
          account_number: accountNumber.trim(),
          iban: iban.trim() || null,
          swift_code: swiftCode.trim() || null,
          code: code.trim() || null,
          branch_id: branchId || null,
          contact_person: contactPerson.trim() || null,
          contact_phone: contactPhone.trim() || null,
          is_default: isDefault,
          notes: notes.trim() || null,
        });
      } else {
        await bankAccountsApi.create({
          bank_name: bankName.trim(),
          account_name: accountName.trim(),
          account_number: accountNumber.trim(),
          iban: iban.trim() || null,
          swift_code: swiftCode.trim() || null,
          code: code.trim() || null,
          currency_id: currencyId || null,
          branch_id: branchId || null,
          opening_balance: Number(openingBalance || 0),
          opening_balance_date: openingBalanceDate || undefined,
          contact_person: contactPerson.trim() || null,
          contact_phone: contactPhone.trim() || null,
          is_default: isDefault,
          notes: notes.trim() || null,
        });
      }
      setIsModalOpen(false);
      await loadAccounts(pagination.page);
    } catch (err: any) {
      setFormError(err?.message || 'فشل حفظ الحساب البنكي');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeactivate = async (acc: BankAccount) => {
    if (!window.confirm(`هل تريد إيقاف الحساب البنكي "${acc.account_name}"؟`)) return;
    try {
      await bankAccountsApi.deactivate(acc.id);
      await loadAccounts(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر إيقاف الحساب البنكي');
    }
  };

  const openStatement = async (acc: BankAccount) => {
    setStatementTarget(acc);
    setStatementData(null);
    setStmtLoading(true);
    try {
      const data = await bankAccountsApi.getStatement(acc.id, {
        date_from: stmtFrom || undefined,
        date_to: stmtTo || undefined,
      });
      setStatementData(data);
    } catch (err: any) {
      window.alert(err?.message || 'فشل تحميل كشف الحساب البنكي');
    } finally {
      setStmtLoading(false);
    }
  };

  const reloadStatement = async () => {
    if (!statementTarget) return;
    setStmtLoading(true);
    try {
      const data = await bankAccountsApi.getStatement(statementTarget.id, {
        date_from: stmtFrom || undefined,
        date_to: stmtTo || undefined,
      });
      setStatementData(data);
    } catch (err: any) {
      window.alert(err?.message || 'فشل تحديث كشف الحساب');
    } finally {
      setStmtLoading(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Landmark className="w-6 h-6 text-blue-600" />
            الحسابات البنكية
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة الحسابات البنكية للشركة وربطها بدليل الحسابات ومتابعة كشوفات وأرصدة كل حساب
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-xs transition"
        >
          <Plus className="w-4 h-4" /> إضافة حساب بنكي
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم البنك، الحساب، رقم الحساب، IBAN..."
              className="w-full rounded-xl border border-slate-300 pr-9 pl-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value as any)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-700"
          >
            <option value="all">جميع الحالات</option>
            <option value="true">النشطة فقط</option>
            <option value="false">الموقوفة فقط</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => loadAccounts(pagination.page)}
          className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadAccounts(pagination.page)} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل الحسابات البنكية..." fullHeight />
        ) : accounts.length === 0 ? (
          <EmptyState
            title="لا توجد حسابات بنكية"
            description="أضف أول حساب بنكي للشركة لربطه بالسندات والتحويلات والتسوية البنكية."
            actionLabel="إضافة حساب بنكي"
            onAction={openCreate}
            icon={<Landmark className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">البنك / اسم الحساب</th>
                    <th className="py-3 px-4">رقم الحساب / IBAN</th>
                    <th className="py-3 px-4">الحساب المحاسبي</th>
                    <th className="py-3 px-4">الفرع</th>
                    <th className="py-3 px-4 text-center">الرصيد الحالي</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          {acc.bank_name} — {acc.account_name}
                          {acc.is_default && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> افتراضي
                            </span>
                          )}
                        </div>
                        {acc.code && <div className="text-[10px] font-mono text-slate-400">{acc.code}</div>}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <div className="font-bold text-slate-800">{acc.account_number}</div>
                        {acc.iban && <div className="text-[10px] text-slate-500">{acc.iban}</div>}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {acc.gl_account_code} - {acc.gl_account_name}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {acc.branch_name || 'عام'}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-black text-sm text-blue-700">
                        {Number(acc.current_balance ?? acc.opening_balance ?? 0).toLocaleString()}{' '}
                        {acc.currency_symbol || acc.currency_code || baseCurrency}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            acc.is_active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {acc.is_active ? 'نشط' : 'موقوف'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openStatement(acc)}
                            title="كشف حساب"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(acc)}
                            title="تعديل"
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {acc.is_active && !acc.is_default && (
                            <button
                              type="button"
                              onClick={() => handleDeactivate(acc)}
                              title="إيقاف الحساب"
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            >
                              <PowerOff className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadAccounts} />
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAccount ? 'تعديل الحساب البنكي' : 'إضافة حساب بنكي جديد'}
        maxWidth="2xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم البنك *</label>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="مثال: بنك الكريمي / البنك الأهلي"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم الحساب *</label>
              <input
                type="text"
                required
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="مثال: الحساب الجاري الرئيسي"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رقم الحساب *</label>
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">IBAN</label>
              <input
                type="text"
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">SWIFT</label>
              <input
                type="text"
                value={swiftCode}
                onChange={(e) => setSwiftCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">العملة *</label>
              <select
                required
                disabled={Boolean(editingAccount)}
                value={currencyId}
                onChange={(e) => setCurrencyId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs disabled:bg-slate-100"
              >
                {currencies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الفرع</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="">عام (كل الفروع)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">كود مختصر</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="BNK-01"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          {!editingAccount && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الرصيد الافتتاحي</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الرصيد الافتتاحي</label>
                <input
                  type="date"
                  value={openingBalanceDate}
                  onChange={(e) => setOpeningBalanceDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مسؤول التواصل بالبنك</label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">هاتف البنك</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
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

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="bankDefault"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <label htmlFor="bankDefault" className="text-xs font-bold text-slate-700 cursor-pointer">
              تعيين كحساب بنكي افتراضي للشركة
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl disabled:opacity-50"
            >
              {formLoading ? 'جاري الحفظ...' : 'حفظ الحساب'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Statement Modal */}
      {statementTarget && (
        <Modal
          isOpen={!!statementTarget}
          onClose={() => setStatementTarget(null)}
          title={`كشف الحساب البنكي: ${statementTarget.bank_name} — ${statementTarget.account_name}`}
          maxWidth="5xl"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex items-center gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">من تاريخ</label>
                  <input
                    type="date"
                    value={stmtFrom}
                    onChange={(e) => setStmtFrom(e.target.value)}
                    className="rounded-lg border border-slate-300 p-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">إلى تاريخ</label>
                  <input
                    type="date"
                    value={stmtTo}
                    onChange={(e) => setStmtTo(e.target.value)}
                    className="rounded-lg border border-slate-300 p-1.5 text-xs font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={reloadStatement}
                  className="mt-4 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 rounded-lg"
                >
                  عرض
                </button>
              </div>

              {statementData && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      exportToCsv(
                        statementData.movements.map((m) => ({
                          التاريخ: String(m.transaction_date).slice(0, 10),
                          الرقم: m.transaction_number,
                          النوع: m.transaction_type,
                          البيان: m.description || '',
                          إيداع: m.debit,
                          سحب: m.credit,
                          الرصيد: m.running_balance,
                        })),
                        `bank_statement_${statementTarget.account_number}`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPrintOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-slate-800 rounded-lg"
                  >
                    <Printer className="w-3.5 h-3.5" /> طباعة
                  </button>
                </div>
              )}
            </div>

            {stmtLoading ? (
              <LoadingSpinner message="جاري تحميل كشف الحساب..." />
            ) : statementData ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">الرصيد الافتتاحي</span>
                    <span className="font-mono font-black text-slate-900 text-sm">
                      {Number(statementData.opening_balance).toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-emerald-700 block">إجمالي الإيداعات</span>
                    <span className="font-mono font-black text-emerald-700 text-sm">
                      +{Number(statementData.total_in).toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <span className="text-rose-700 block">إجمالي السحوبات</span>
                    <span className="font-mono font-black text-rose-700 text-sm">
                      -{Number(statementData.total_out).toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                    <span className="text-blue-700 block">الرصيد الختامي</span>
                    <span className="font-mono font-black text-blue-800 text-sm">
                      {Number(statementData.closing_balance).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[380px]">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3">التاريخ</th>
                        <th className="py-2.5 px-3">رقم الحركة</th>
                        <th className="py-2.5 px-3">البيان</th>
                        <th className="py-2.5 px-3 text-center text-emerald-700">وارد (+)</th>
                        <th className="py-2.5 px-3 text-center text-rose-700">منصرف (-)</th>
                        <th className="py-2.5 px-3 text-left">الرصيد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {statementData.movements.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            لا توجد حركات مرحلة في هذه الفترة
                          </td>
                        </tr>
                      ) : (
                        statementData.movements.map((m) => (
                          <tr key={m.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-mono">{String(m.transaction_date).slice(0, 10)}</td>
                            <td className="py-2.5 px-3 font-mono font-bold">{m.transaction_number}</td>
                            <td className="py-2.5 px-3">{m.description || m.transaction_type}</td>
                            <td className="py-2.5 px-3 text-center font-mono text-emerald-700 font-bold">
                              {m.debit > 0 ? `+${m.debit.toLocaleString()}` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-rose-700 font-bold">
                              {m.credit > 0 ? `-${m.credit.toLocaleString()}` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-left font-mono font-black">
                              {m.running_balance.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : null}
          </div>
        </Modal>
      )}

      {statementTarget && statementData && (
        <PrintPreviewModal
          isOpen={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          title={`كشف حساب بنكي: ${statementTarget.bank_name}`}
          documentType="BANK STATEMENT"
          documentNumber={statementTarget.account_number}
          documentDate={`${stmtFrom} إلى ${stmtTo}`}
          partyTitle="الحساب البنكي"
          partyName={`${statementTarget.bank_name} — ${statementTarget.account_name}`}
          currencyCode={statementTarget.currency_code || baseCurrency}
          company={company}
          items={statementData.movements.map((m) => ({
            name: `${String(m.transaction_date).slice(0, 10)} | ${m.description || m.transaction_type}`,
            sku: m.transaction_number,
            quantity: 1,
            unit_price: m.debit > 0 ? m.debit : -m.credit,
            total: m.running_balance,
          }))}
          summary={[
            { label: 'الرصيد الافتتاحي', value: Number(statementData.opening_balance) },
            { label: 'إجمالي الإيداعات', value: Number(statementData.total_in) },
            { label: 'إجمالي السحوبات', value: Number(statementData.total_out) },
            { label: 'الرصيد الختامي', value: Number(statementData.closing_balance), isTotal: true },
          ]}
          hasBackendPdf={false}
        />
      )}
    </div>
  );
};

export default BankAccountsPage;