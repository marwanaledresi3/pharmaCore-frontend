// pages/PaymentsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  RefreshCw,
  Printer,
  Trash2,
  TrendingDown,
  TrendingUp,
  FileText,
  Download,
  AlertCircle,
  FileCheck,
  User,
  BookOpen,
  Send,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { paymentsApi, PaymentVoucherStatus } from '../api/paymentsApi';
import { invoicesApi } from '../api/invoicesApi';
import { suppliersApi } from '../api/suppliersApi';
import { customersApi } from '../api/customersApi';
import { accountsApi } from '../api/accountsApi';
import { Payment, Invoice, Supplier, Customer, Account } from '../types';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';
import { PrintPreviewModal, exportToCsv } from '../components/common/PrintPreviewModal';
import { useAuth } from '../context/AuthContext';
import { pdfApi } from '../api/pdfApi1';
import { CashRegisterSelect } from '../components/common/CashRegisterSelect';
import { BankAccountSelect } from '../components/common/BankAccountSelect';
import { ArrowRightLeft } from 'lucide-react';
import { AllocatePaymentModal } from './paymentGroups/AllocatePaymentModal';

type TargetMode = 'invoice' | 'party' | 'other';
const MAX_LIST_LIMIT = 100;

export const PaymentsPage: React.FC = () => {
  const { company, user } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';
 const [allocatePayment, setAllocatePayment] = useState<any>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [postableAccounts, setPostableAccounts] = useState<Account[]>([]);

  const [typeFilter, setTypeFilter] = useState<'all' | 'receive' | 'pay'>('all');
  const [statusFilter, setStatusFilter] = useState<'' | PaymentVoucherStatus>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<'receive' | 'pay'>('receive');
  const [targetMode, setTargetMode] = useState<TargetMode>('invoice');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [counterAccountId, setCounterAccountId] = useState('');
  const [partyNameInput, setPartyNameInput] = useState('');
  const [externalReference, setExternalReference] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<number | string>('');
  const [method, setMethod] = useState<'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance'>('cash');
  const [cashRegisterId, setCashRegisterId] = useState<string | null>(null);
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [autoConfirm, setAutoConfirm] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Print
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const typeParam = typeFilter === 'all' ? undefined : typeFilter;
      const [pmtsRes, invsRes, supsRes, custsRes, accRes] = await Promise.all([
        paymentsApi.list({
          payment_type: typeParam,
          status: statusFilter || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        }),
        invoicesApi.list({ limit: MAX_LIST_LIMIT }),
        suppliersApi.list({ is_active: true, limit: MAX_LIST_LIMIT }),
        customersApi.list({ is_active: true, limit: MAX_LIST_LIMIT }),
        accountsApi.list().catch(() => []),
      ]);

      setPayments(pmtsRes.items);
      setInvoices(invsRes.items);
      setSuppliers(supsRes.items);
      setCustomers(custsRes.items);
      const allAccs: Account[] = Array.isArray(accRes) ? accRes : (accRes as any)?.items || [];
      setPostableAccounts(allAccs.filter((a) => !a.children || a.children.length === 0));
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل السندات');
    } finally {
      setIsLoading(false);
    }
  }, [typeFilter, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const eligibleInvoices = (type: 'receive' | 'pay') =>
    invoices.filter(
      (i: any) =>
        (type === 'receive' ? i.invoice_type === 'sales' : i.invoice_type === 'purchase') &&
        ['unpaid', 'partial'].includes(i.status) &&
        Number(i.total) - Number(i.paid_amount || 0) > 0
    );

  const parties = (type: 'receive' | 'pay') => (type === 'receive' ? customers : suppliers);

  const openCreateModal = (type: 'receive' | 'pay') => {
    setPaymentType(type);
    setTargetMode('invoice');
    setSelectedInvoiceId('');
    setSelectedPartyId('');
    setCounterAccountId('');
    setPartyNameInput('');
    setExternalReference('');
    setDescription('');
    setAmount('');
    setMethod('cash');
    setCashRegisterId(null);
    setBankAccountId(null);
    setPaymentDate(new Date().toLocaleDateString('en-CA'));
    setAutoConfirm(true);
    setFormError(null);
    setIsCreateOpen(true);

    const firstInv = eligibleInvoices(type)[0];
    if (firstInv) {
      setSelectedInvoiceId(firstInv.id);
      setAmount(Number(firstInv.total || 0) - Number(firstInv.paid_amount || 0));
    }
  };

  const handleInvoiceSelect = (invId: string) => {
    setSelectedInvoiceId(invId);
    const inv = invoices.find((i) => i.id === invId);
    if (inv) {
      setAmount(Number(inv.total) - Number(inv.paid_amount || 0));
    }
  };

  const fillFullAmount = () => {
    const inv = invoices.find((i) => i.id === selectedInvoiceId);
    if (inv) setAmount(Number(inv.total) - Number(inv.paid_amount || 0));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setFormError('يرجى إدخال البيان');
      return;
    }

    const amt = Number(amount);
    if (isNaN(amt) || amt <= 0) {
      setFormError('يرجى إدخال مبلغ صحيح أكبر من الصفر');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (paymentDate > today) {
      setFormError('تاريخ السند لا يمكن أن يكون في المستقبل');
      return;
    }

    if (targetMode === 'invoice' && !selectedInvoiceId) {
      setFormError('يرجى اختيار الفاتورة');
      return;
    }
    if (targetMode === 'party' && !selectedPartyId) {
      setFormError(paymentType === 'receive' ? 'يرجى اختيار العميل' : 'يرجى اختيار المورد');
      return;
    }
    if (targetMode === 'other' && !counterAccountId) {
      setFormError('يرجى اختيار الحساب المحاسبي المقابل');
      return;
    }
    if (method === 'cash' && !cashRegisterId) {
      setFormError('يرجى اختيار الصندوق النقدي');
      return;
    }
    if (method !== 'cash' && !bankAccountId) {
      setFormError('يرجى اختيار الحساب البنكي');
      return;
    }

    setFormLoading(true);
    setFormError(null);
    try {
      const payload: any = {
        amount: amt,
        payment_type: paymentType,
        method,
        payment_date: paymentDate,
        description: description.trim(),
        external_reference: externalReference.trim() || undefined,
        cash_register_id: method === 'cash' ? cashRegisterId : null,
        bank_account_id: method !== 'cash' ? bankAccountId : null,
        auto_confirm: autoConfirm,
      };

      if (targetMode === 'invoice') {
        payload.invoice_id = selectedInvoiceId;
      } else if (targetMode === 'party') {
        if (paymentType === 'receive') payload.customer_id = selectedPartyId;
        else payload.supplier_id = selectedPartyId;
      } else {
        payload.counter_account_id = counterAccountId;
        if (partyNameInput.trim()) payload.party_name = partyNameInput.trim();
      }

      const res: any = await paymentsApi.create(payload);
        setIsCreateOpen(false);
        if (res?.pending_approval) {
          window.alert('تم إنشاء السند وإرساله إلى مركز الموافقات للاعتماد.');
        }
        await loadData();
      
    } catch (err: any) {
      setFormError(err?.message || 'فشل تسجيل السند');
    } finally {
      setFormLoading(false);
    }
  };

  const runAction = async (fn: () => Promise<any>, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setActionLoading(true);
    try {
      await fn();
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ العملية');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCsv = () => {
    const data = payments.map((p: any) => ({
      'رقم السند': p.voucher_number || p.id.slice(0, 8),
      'رقم السند الورقي': p.external_reference || '',
      النوع: p.payment_type === 'receive' ? 'قبض' : 'صرف',
      الحالة: p.status || 'confirmed',
      'الصندوق / البنك': p.cash_register_name || p.bank_account_name || '',
      الطرف: p.party_name || p.customer_name || p.supplier_name || '',
      البيان: p.description || '',
      التاريخ: p.payment_date ? String(p.payment_date).slice(0, 10) : '',
      المبلغ: Number(p.amount),
    }));
    exportToCsv(data, 'payments');
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            سندات القبض والصرف
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            تسجيل المقبوضات والمدفوعات — على فاتورة، على الحساب، أو لجهة أخرى — عبر الصندوق أو البنك
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={payments.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> تصدير CSV
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('receive')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <TrendingUp className="w-4 h-4" /> سند قبض
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('pay')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-xs"
          >
            <TrendingDown className="w-4 h-4" /> سند صرف
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              typeFilter === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            الكل
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('receive')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              typeFilter === 'receive' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            قبض فقط
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('pay')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              typeFilter === 'pay' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            صرف فقط
          </button>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
          >
            <option value="">كل الحالات</option>
            <option value="draft">مسودة</option>
            <option value="pending_approval">بانتظار الاعتماد</option>
            <option value="returned_for_edit">معاد للتعديل</option>
            <option value="approved">معتمد</option>
            <option value="confirmed">مؤكد</option>
            <option value="rejected">مرفوض</option>
            <option value="cancelled">ملغي</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600">من:</span>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-mono" />
          <span className="text-xs font-bold text-slate-600">إلى:</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-mono" />
          <button type="button" onClick={loadData} disabled={isLoading} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري جلب السندات..." fullHeight />
        ) : payments.length === 0 ? (
          <EmptyState
            title="لا توجد سندات"
            description="ابدأ بتسجيل سند قبض أو صرف — على فاتورة أو على الحساب أو لجهة أخرى."
            icon={<CreditCard className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-3">رقم السند</th>
                  <th className="py-3 px-3">النوع</th>
                  <th className="py-3 px-3">الحساب / الصندوق</th>
                  <th className="py-3 px-3">الطرف / البيان</th>
                  <th className="py-3 px-3">التاريخ</th>
                  <th className="py-3 px-3 text-center">المبلغ</th>
                  <th className="py-3 px-3 text-center">الموزع / المتبقي</th>
                  <th className="py-3 px-3 text-center">الحالة</th>
                  <th className="py-3 px-3 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p: any) => {
                  const status = (p.status || 'confirmed') as PaymentVoucherStatus;
                  const allocatedAmount = Number(p.allocated_amount || 0);
                  const unallocatedAmount = Number(p.amount) - allocatedAmount;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-3">
                        <div className="font-mono font-bold text-slate-900">
                          {p.voucher_number || `#${p.id.slice(0, 8)}`}
                        </div>
                        {p.invoice_number && (
                          <div className="text-[10px] text-slate-500 font-mono">فاتورة: #{p.invoice_number}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            p.payment_type === 'receive'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {p.payment_type === 'receive' ? 'قبض' : p.payment_type === 'pay' ? 'صرف' : p.payment_type}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">
                        {p.cash_register_name
                          ? `صندوق: ${p.cash_register_name}`
                          : p.bank_account_name
                            ? `بنك: ${p.bank_name || ''} - ${p.bank_account_name}`
                            : p.method || '—'}
                      </td>
                      <td className="py-3.5 px-3 max-w-[220px]">
                        <div className="font-bold text-slate-800 truncate">
                          {p.party_name || p.customer_name || p.supplier_name || '—'}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{p.description || '—'}</div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 font-mono">
                        {p.payment_date ? String(p.payment_date).slice(0, 10) : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-center font-bold text-slate-900 font-mono">
                        {Number(p.amount).toLocaleString()} {p.currency_code || baseCurrency}
                      </td>
                      <td className="py-3.5 px-3 text-center text-[10px] font-mono">
                        <div className="text-slate-600">
                          الموزع: {allocatedAmount.toLocaleString()}
                        </div>
                        <div className="text-rose-600">
                          المتبقي: {unallocatedAmount.toLocaleString()}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <StatusBadge status={status} />
                      </td>
                      <td className="py-3.5 px-3 text-left">
                        <div className="flex items-center justify-end gap-1">
                          {['draft', 'returned_for_edit'].includes(status) && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => runAction(() => paymentsApi.submit(p.id))}
                              title={status === 'returned_for_edit' ? 'إعادة إرسال للاعتماد' : 'إرسال للاعتماد'}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {status === 'pending_approval' && p.approval_request_id && (
                            <span className="px-2 py-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg">
                              في مركز الموافقات
                            </span>
                          )}

                          {status === 'pending_approval' && !p.approval_request_id && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => runAction(() => paymentsApi.approve(p.id))}
                              title="اعتماد"
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {['draft', 'approved'].includes(status) && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => runAction(() => paymentsApi.confirm(p.id), 'تأكيد وترحيل السند وإنشاء القيد المحاسبي؟')}
                              title="تأكيد وترحيل"
                              className="px-2 py-1 text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                            >
                              ترحيل
                            </button>
                          )}
                          {status === 'confirmed' && unallocatedAmount > 0.005 && (
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() => setAllocatePayment(p)}
                                title="توزيع"
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-blue-600 hover:bg-blue-50"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                <span>توزيع</span>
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
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={paymentType === 'receive' ? 'تسجيل سند قبض' : 'تسجيل سند صرف'}
        maxWidth="2xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}

        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {/* نوع السند */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">نوع السند</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => { setTargetMode('invoice'); setSelectedPartyId(''); setCounterAccountId(''); setFormError(null); }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold rounded-xl border-2 ${
                  targetMode === 'invoice' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <FileCheck className="w-4 h-4" /> على فاتورة
              </button>
              <button
                type="button"
                onClick={() => { setTargetMode('party'); setSelectedInvoiceId(''); setCounterAccountId(''); setFormError(null); }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold rounded-xl border-2 ${
                  targetMode === 'party' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <User className="w-4 h-4" /> عميل / مورد
              </button>
              <button
                type="button"
                onClick={() => { setTargetMode('other'); setSelectedInvoiceId(''); setSelectedPartyId(''); setFormError(null); }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold rounded-xl border-2 ${
                  targetMode === 'other' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <BookOpen className="w-4 h-4" /> جهة أخرى
              </button>
            </div>
          </div>

          {targetMode === 'invoice' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الفاتورة المستهدفة *</label>
              <select
                required
                value={selectedInvoiceId}
                onChange={(e) => handleInvoiceSelect(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="">-- اختر الفاتورة --</option>
                {eligibleInvoices(paymentType).map((inv: any) => {
                  const remaining = Number(inv.total) - Number(inv.paid_amount || 0);
                  return (
                    <option key={inv.id} value={inv.id}>
                      #{inv.invoice_number} | {inv.party_name || '—'} | متبقي: {remaining.toFixed(2)}
                    </option>
                  );
                })}
              </select>
              {eligibleInvoices(paymentType).length === 0 && (
                <p className="text-[10px] text-amber-700 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> لا توجد فواتير غير مسددة — استخدم "عميل / مورد" أو "جهة أخرى".
                </p>
              )}
            </div>
          )}

          {targetMode === 'party' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {paymentType === 'receive' ? 'العميل *' : 'المورد *'}
              </label>
              <select
                required
                value={selectedPartyId}
                onChange={(e) => setSelectedPartyId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="">-- اختر {paymentType === 'receive' ? 'العميل' : 'المورد'} --</option>
                {parties(paymentType).map((pt: any) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name}{pt.phone ? ` — ${pt.phone}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetMode === 'other' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الحساب المحاسبي المقابل *</label>
                <select
                  required
                  value={counterAccountId}
                  onChange={(e) => setCounterAccountId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                >
                  <option value="">-- اختر الحساب --</option>
                  {postableAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.code} — {acc.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم الجهة / المستفيد</label>
                <input
                  type="text"
                  value={partyNameInput}
                  onChange={(e) => setPartyNameInput(e.target.value)}
                  placeholder="اختياري..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">البيان *</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المبلغ ({baseCurrency}) *</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold"
                />
                {targetMode === 'invoice' && (
                  <button
                    type="button"
                    onClick={fillFullAmount}
                    className="px-3 py-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl"
                  >
                    كامل
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">التاريخ *</label>
              <input
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">طريقة السداد *</label>
              <select
                value={method}
                onChange={(e) => {
                  const m = e.target.value as 'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance';
                  setMethod(m);
                  if (m === 'cash') setBankAccountId(null);
                  else setCashRegisterId(null);
                }}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="cash">نقداً (صندوق)</option>
                <option value="bank">إيداع / حوالة بنكية</option>
                <option value="cheque">شيك مصرفي</option>
                <option value="card">بطاقة ائتمان / خصم</option>
                <option value="wallet">محفظة إلكترونية</option>
                <option value="credit_balance">رصيد مدين / مستحق</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رقم السند الورقي (اختياري)</label>
              <input
                type="text"
                value={externalReference}
                onChange={(e) => setExternalReference(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          {method === 'cash' ? (
            <CashRegisterSelect
              label={paymentType === 'receive' ? 'الصندوق المستلم *' : 'الصندوق المصروف منه *'}
              value={cashRegisterId}
              onChange={(id) => setCashRegisterId(id)}
              branchId={(user as any)?.branch_id || null}
              required
            />
          ) : (
            <BankAccountSelect
              label={paymentType === 'receive' ? 'الحساب البنكي المستلم *' : 'الحساب البنكي المصروف منه *'}
              value={bankAccountId}
              onChange={(id) => setBankAccountId(id)}
              branchId={(user as any)?.branch_id || null}
              required
            />
          )}

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={autoConfirm} onChange={(e) => setAutoConfirm(e.target.checked)} />
            اعتماد وترحيل السند محاسبياً مباشرة (إلغاء التحديد يحفظ السند كمسودة)
          </label>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : autoConfirm ? 'تأكيد وترحيل السند' : 'حفظ كمسودة'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Print */}
      {selectedPayment && (
        <PrintPreviewModal
          isOpen={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          title={selectedPayment.payment_type === 'receive' ? 'سند قبض مالي' : 'سند صرف مالي'}
          documentType={selectedPayment.payment_type === 'receive' ? 'سند قبض' : 'سند صرف'}
          documentNumber={(selectedPayment as any).voucher_number || selectedPayment.id.slice(0, 8)}
          documentDate={selectedPayment.payment_date ? String(selectedPayment.payment_date).slice(0, 10) : ''}
          partyTitle={selectedPayment.payment_type === 'receive' ? 'المستلم منه' : 'المدفوع له'}
          partyName={(selectedPayment as any).party_name || (selectedPayment as any).customer_name || (selectedPayment as any).supplier_name || (selectedPayment as any).description || '—'}
          currencyCode={selectedPayment.currency_code || baseCurrency}
          company={company}
          summary={[
            { label: 'المبلغ المستلم / المدفوع', value: Number(selectedPayment.amount || 0), isTotal: true },
          ]}
          notes={[
            (selectedPayment as any).description ? `البيان: ${(selectedPayment as any).description}` : null,
            `طريقة الدفع: ${selectedPayment.method === 'cash' ? 'نقداً' : selectedPayment.method === 'bank' ? 'حوالة بنكية' : 'شيك'}` +
              ((selectedPayment as any).cash_register_name ? ` — صندوق: ${(selectedPayment as any).cash_register_name}` : '') +
              ((selectedPayment as any).bank_account_name ? ` — بنك: ${(selectedPayment as any).bank_name || ''} - ${(selectedPayment as any).bank_account_name}` : '') +
              ((selectedPayment as any).card_number ? ` — بطاقة: ${(selectedPayment as any).card_number}` : '') +
              ((selectedPayment as any).wallet_name ? ` — محفظة: ${(selectedPayment as any).wallet_name}` : '') +
              ((selectedPayment as any).credit_balance ? ` — رصيد مدين: ${(selectedPayment as any).credit_balance}` : ''),
            (selectedPayment as any).external_reference ? `رقم السند الورقي: ${(selectedPayment as any).external_reference}` : null,
          ].filter(Boolean).join(' | ')}
        />
      )}

      <AllocatePaymentModal
        isOpen={!!allocatePayment}
        onClose={() => setAllocatePayment(null)}
        payment={allocatePayment ? {
          id: allocatePayment.id,
          voucher_number: allocatePayment.voucher_number || '',
          amount: Number(allocatePayment.amount),
          allocated_amount: Number(allocatePayment.allocated_amount || 0),
          payment_type: allocatePayment.payment_type,
          customer_id: allocatePayment.customer_id,
          supplier_id: allocatePayment.supplier_id,
          currency_code: allocatePayment.currency_code,
        } : {
          id: '', voucher_number: '', amount: 0, allocated_amount: 0, payment_type: ''
        }}
        onAllocated={() => {
          loadData();
          setAllocatePayment(null);
        }}
      />
    </div>
  );
};