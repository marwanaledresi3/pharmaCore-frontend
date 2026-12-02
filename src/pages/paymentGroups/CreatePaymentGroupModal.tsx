// pages/paymentGroups/CreatePaymentGroupModal.tsx
import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Loader2, AlertCircle } from 'lucide-react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { CashRegisterSelect } from '../../components/common/CashRegisterSelect';
import { BankAccountSelect } from '../../components/common/BankAccountSelect';

import { paymentGroupsApi } from '../../api/paymentGroupsApi';
import { paymentsApi } from '../../api/paymentsApi';
import { customersApi } from '../../api/customersApi';
import { suppliersApi } from '../../api/suppliersApi';
import { invoicesApi } from '../../api/invoicesApi';
import { companyApi } from '../../api/companyApi';

import type {
  PaymentGroupDirection,
  PaymentGroupPartyType,
  PaymentMethod,
  CreatePaymentGroupLinePayload,
  CreatePaymentGroupPayload,
} from '../../types/paymentGroups';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS, fmt } from './constants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

interface DraftLine {
  uid: string;
  method: PaymentMethod;
  amount: string;
  cash_register_id: string | null;
  bank_account_id: string | null;
  source_payment_id: string | null;
  // cheque
  cheque_number: string;
  cheque_issue_date: string;
  cheque_due_date: string;
  drawer_bank_name: string;
  drawer_name: string;
  beneficiary_name: string;
  reference: string;
}

interface DraftTarget {
  uid: string;
  invoice_id: string;
  allocated_amount: string;
}

const uid = () => `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const round2 = (n: number) => Math.round(n * 100) / 100;

export const CreatePaymentGroupModal: React.FC<Props> = ({ isOpen, onClose, onCreated }) => {
  // ─── Masters ───
  const [currencies, setCurrencies] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [openInvoices, setOpenInvoices] = useState<any[]>([]);
  const [unallocatedPayments, setUnallocatedPayments] = useState<any[]>([]);

  // ─── Form State ───
  const [direction, setDirection] = useState<PaymentGroupDirection>('in');
  const [partyType, setPartyType] = useState<PaymentGroupPartyType>('customer');
  const [customerId, setCustomerId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [currencyId, setCurrencyId] = useState('');
  const [exchangeRate, setExchangeRate] = useState<string>('1');
  const [groupDate, setGroupDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([
    blankLine(),
  ]);
  const [targets, setTargets] = useState<DraftTarget[]>([]);
  const [showTargets, setShowTargets] = useState(false);

  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function blankLine(): DraftLine {
    return {
      uid: uid(),
      method: 'cash',
      amount: '',
      cash_register_id: null,
      bank_account_id: null,
      source_payment_id: null,
      cheque_number: '',
      cheque_issue_date: new Date().toISOString().slice(0, 10),
      cheque_due_date: '',
      drawer_bank_name: '',
      drawer_name: '',
      beneficiary_name: '',
      reference: '',
    };
  }

  // ─── Load masters ───
  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        const [curRes, custRes, supRes] = await Promise.allSettled([
          companyApi.listCurrencies(),
          customersApi.list({ is_active: true, limit: 58 }),
          suppliersApi.list({ is_active: true, limit: 58 }),
        ]);
        if (curRes.status === 'fulfilled') {
          setCurrencies(curRes.value || []);
          const def = curRes.value?.find((c: any) => c.is_base || c.is_default) || curRes.value?.[0];
          if (def) setCurrencyId(def.id);
        }
        if (custRes.status === 'fulfilled') setCustomers(custRes.value?.items || []);
        if (supRes.status === 'fulfilled') setSuppliers(supRes.value?.items || []);
      } catch { /* silent */ }
    })();
  }, [isOpen]);

  // ─── Load open invoices when party changes ───
  useEffect(() => {
    if (!isOpen) return;
    const partyId = partyType === 'customer' ? customerId : supplierId;
    if (!partyId) {
      setOpenInvoices([]);
      return;
    }
    (async () => {
      try {
        const invoiceType = direction === 'in' ? 'sale' : 'purchase';
        const res = await invoicesApi.list({
          status: 'unpaid',
          invoice_type: invoiceType as any,
          limit: 100,
          ...(partyType === 'customer' ? { customer_id: partyId } : { supplier_id: partyId }),
        } as any);
        // ندمج unpaid + partial
        const partialRes = await invoicesApi.list({
          status: 'partial',
          invoice_type: invoiceType as any,
          limit: 100,
          ...(partyType === 'customer' ? { customer_id: partyId } : { supplier_id: partyId }),
        } as any).catch(() => ({ items: [] }));
        setOpenInvoices([...(res.items || []), ...(partialRes.items || [])]);
      } catch {
        setOpenInvoices([]);
      }
    })();
  }, [isOpen, direction, partyType, customerId, supplierId]);

  // ─── Load unallocated payments (for credit_balance) ───
  useEffect(() => {
    if (!isOpen) return;
    const partyId = partyType === 'customer' ? customerId : supplierId;
    if (!partyId) {
      setUnallocatedPayments([]);
      return;
    }
    (async () => {
      try {
        const res = await paymentsApi.list({
          status: 'confirmed',
          ...(partyType === 'customer' ? { customer_id: partyId } : { supplier_id: partyId }),
          limit: 100,
        });
        // filter to those with unallocated > 0 (if allocated_amount exists)
        setUnallocatedPayments(
          (res.items || []).filter(
            (p: any) => round2(Number(p.amount) - Number(p.allocated_amount || 0)) > 0.005
          )
        );
      } catch {
        setUnallocatedPayments([]);
      }
    })();
  }, [isOpen, partyType, customerId, supplierId]);

  // ─── Helpers ───
  const linesTotal = round2(
    lines.reduce((s, l) => s + (Number(l.amount) || 0), 0)
  );
  const targetsTotal = round2(
    targets.reduce((s, t) => s + (Number(t.allocated_amount) || 0), 0)
  );

  const updateLine = (lineUid: string, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l) => (l.uid === lineUid ? { ...l, ...patch } : l)));
  };
  const addLine = () => setLines((prev) => [...prev, blankLine()]);
  const removeLine = (lineUid: string) =>
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.uid !== lineUid) : prev));

  const addTarget = () =>
    setTargets((prev) => [...prev, { uid: uid(), invoice_id: '', allocated_amount: '' }]);
  const removeTarget = (tUid: string) =>
    setTargets((prev) => prev.filter((t) => t.uid !== tUid));
  const updateTarget = (tUid: string, patch: Partial<DraftTarget>) =>
    setTargets((prev) => prev.map((t) => (t.uid === tUid ? { ...t, ...patch } : t)));

  // عند اختيار فاتورة في الـ targets، نملأ allocated_amount تلقائياً
  const handleTargetInvoiceSelect = (tUid: string, invoiceId: string) => {
    const inv = openInvoices.find((i) => i.id === invoiceId);
    const remaining = inv ? round2(Number(inv.total) - Number(inv.paid_amount || 0)) : 0;
    updateTarget(tUid, { invoice_id: invoiceId, allocated_amount: String(remaining) });
  };

  // ─── Submit ───
  const handleSubmit = async () => {
    setFormError(null);

    // تحقق أساسي
    if (partyType === 'customer' && !customerId) {
      setFormError('اختر العميل');
      return;
    }
    if (partyType === 'supplier' && !supplierId) {
      setFormError('اختر المورد');
      return;
    }
    if (!currencyId) {
      setFormError('اختر العملة');
      return;
    }
    if (lines.length === 0) {
      setFormError('أضف بند دفع واحد على الأقل');
      return;
    }

    // تحقق البنود
    for (const [i, l] of lines.entries()) {
      const amt = Number(l.amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setFormError(`البند ${i + 1}: المبلغ يجب أن يكون > 0`);
        return;
      }
      if (l.method === 'cash' && !l.cash_register_id) {
        setFormError(`البند ${i + 1}: اختر الصندوق للدفع النقدي`);
        return;
      }
      if (['bank', 'card', 'wallet'].includes(l.method) && !l.bank_account_id) {
        setFormError(`البند ${i + 1}: اختر الحساب البنكي`);
        return;
      }
      if (l.method === 'credit_balance' && !l.source_payment_id) {
        setFormError(`البند ${i + 1}: اختر السند المصدر للرصيد المقدم`);
        return;
      }
      if (l.method === 'cheque') {
        if (!l.cheque_number.trim()) {
          setFormError(`البند ${i + 1}: رقم الشيك مطلوب`);
          return;
        }
        if (!l.cheque_due_date) {
          setFormError(`البند ${i + 1}: تاريخ استحقاق الشيك مطلوب`);
          return;
        }
      }
    }

    // تحقق الأهداف
    if (targetsTotal > linesTotal + 0.01) {
      setFormError(
        `مجموع توزيع الفواتير (${fmt(targetsTotal)}) يتجاوز إجمالي الدفع (${fmt(linesTotal)})`
      );
      return;
    }

    // بناء payload
    const payload: CreatePaymentGroupPayload = {
      direction,
      party_type: partyType,
      currency_id: currencyId,
      exchange_rate: Number(exchangeRate) || 1,
      group_date: groupDate,
      notes: notes.trim() || null,
      customer_id: partyType === 'customer' ? customerId : null,
      supplier_id: partyType === 'supplier' ? supplierId : null,
      lines: lines.map((l, idx): CreatePaymentGroupLinePayload => ({
        method: l.method,
        amount: Number(l.amount),
        cash_register_id: l.cash_register_id || null,
        bank_account_id: l.bank_account_id || null,
        source_payment_id: l.source_payment_id || null,
        cheque_number: l.cheque_number || null,
        cheque_issue_date: l.cheque_issue_date || null,
        cheque_due_date: l.cheque_due_date || null,
        drawer_bank_name: l.drawer_bank_name || null,
        drawer_name: l.drawer_name || null,
        beneficiary_name: l.beneficiary_name || null,
        reference: l.reference || null,
        sort_order: idx + 1,
      })),
      targets:
        targets.length > 0
          ? targets.map((t) => ({
              invoice_id: t.invoice_id,
              allocated_amount: Number(t.allocated_amount),
            }))
          : undefined,
    };

    setFormLoading(true);
    try {
      const created = await paymentGroupsApi.create(payload);
      onCreated?.(created.id);
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء مجموعة الدفع');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="إنشاء مجموعة دفع مختلط"
      maxWidth="5xl"
    >
      <div className="space-y-5">
        {formError && <ErrorAlert message={formError} />}

        {/* ─── Header fields ─── */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Direction */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">الاتجاه</label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value as PaymentGroupDirection)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 outline-none"
            >
              <option value="in">تحصيل (قبض من عميل)</option>
              <option value="out">صرف (دفع لمورد)</option>
            </select>
          </div>

          {/* Party Type */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">نوع الطرف</label>
            <select
              value={partyType}
              onChange={(e) => {
                setPartyType(e.target.value as PaymentGroupPartyType);
                setCustomerId('');
                setSupplierId('');
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 outline-none"
            >
              <option value="customer">عميل</option>
              <option value="supplier">مورد</option>
            </select>
          </div>

          {/* Customer/Supplier */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              {partyType === 'customer' ? 'العميل' : 'المورد'}
            </label>
            {partyType === 'customer' ? (
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 outline-none"
              >
                <option value="">— اختر —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 outline-none"
              >
                <option value="">— اختر —</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">التاريخ</label>
            <input
              type="date"
              value={groupDate}
              onChange={(e) => setGroupDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 outline-none"
            />
          </div>

          {/* Currency */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">العملة</label>
            <select
              value={currencyId}
              onChange={(e) => setCurrencyId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 outline-none"
            >
              <option value="">— اختر —</option>
              {currencies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Exchange Rate */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">سعر الصرف</label>
            <input
              type="number"
              step="0.000001"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 outline-none"
            />
          </div>
        </div>

        {/* ─── Lines ─── */}
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-700">بنود الدفع</h4>
            <button
              onClick={addLine}
              className="text-emerald-600 hover:text-emerald-700 text-sm flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> إضافة بند
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {lines.map((l, idx) => (
              <div key={l.uid} className="p-4 space-y-3 bg-white">
                {/* Row 1: Method + Amount + Remove */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                  <div className="md:col-span-3">
                    <label className="block text-xs text-slate-500 mb-1">الوسيلة</label>
                    <select
                      value={l.method}
                      onChange={(e) => updateLine(l.uid, { method: e.target.value as PaymentMethod })}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {PAYMENT_METHOD_LABELS[m]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs text-slate-500 mb-1">المبلغ</label>
                    <input
                      type="number"
                      step="0.01"
                      value={l.amount}
                      onChange={(e) => updateLine(l.uid, { amount: e.target.value })}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className="block text-xs text-slate-500 mb-1">مرجع</label>
                    <input
                      type="text"
                      value={l.reference}
                      onChange={(e) => updateLine(l.uid, { reference: e.target.value })}
                      placeholder="رقم مرجعي (اختياري)"
                      className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    {lines.length > 1 && (
                      <button
                        onClick={() => removeLine(l.uid)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Row 2: Conditional fields */}
                {l.method === 'cash' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">الصندوق</label>
                      <CashRegisterSelect
                        value={l.cash_register_id}
                        onChange={(v) => updateLine(l.uid, { cash_register_id: v })}
                      />
                    </div>
                  </div>
                )}

                {['bank', 'card', 'wallet'].includes(l.method) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">الحساب البنكي</label>
                      <BankAccountSelect
                        value={l.bank_account_id}
                        onChange={(v) => updateLine(l.uid, { bank_account_id: v })}
                      />
                    </div>
                  </div>
                )}

                {l.method === 'credit_balance' && (
                  <div className="grid grid-cols-1 gap-2">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">
                        السند المصدر (رصيد مقدم غير موزع)
                      </label>
                      {unallocatedPayments.length === 0 ? (
                        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700 flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4" />
                          لا يوجد رصيد مقدم غير موزع لهذا الطرف
                        </div>
                      ) : (
                        <select
                          value={l.source_payment_id || ''}
                          onChange={(e) =>
                            updateLine(l.uid, { source_payment_id: e.target.value || null })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                        >
                          <option value="">— اختر السند —</option>
                          {unallocatedPayments.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.voucher_number} — {fmt(p.amount)} (متاح:{' '}
                              {fmt(Number(p.amount) - Number(p.allocated_amount || 0))})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                )}

                {l.method === 'cheque' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 rounded-lg bg-amber-50/50 border border-amber-100 p-3">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">رقم الشيك *</label>
                      <input
                        type="text"
                        value={l.cheque_number}
                        onChange={(e) => updateLine(l.uid, { cheque_number: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">تاريخ الإصدار *</label>
                      <input
                        type="date"
                        value={l.cheque_issue_date}
                        onChange={(e) => updateLine(l.uid, { cheque_issue_date: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">تاريخ الاستحقاق *</label>
                      <input
                        type="date"
                        value={l.cheque_due_date}
                        onChange={(e) => updateLine(l.uid, { cheque_due_date: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                      />
                    </div>
                    {direction === 'in' && (
                      <>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1">بنك الساحب</label>
                          <input
                            type="text"
                            value={l.drawer_bank_name}
                            onChange={(e) =>
                              updateLine(l.uid, { drawer_bank_name: e.target.value })
                            }
                            placeholder="البنك الأهلي..."
                            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1">اسم الساحب</label>
                          <input
                            type="text"
                            value={l.drawer_name}
                            onChange={(e) => updateLine(l.uid, { drawer_name: e.target.value })}
                            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                          />
                        </div>
                      </>
                    )}
                    {direction === 'out' && (
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">المستفيد</label>
                        <input
                          type="text"
                          value={l.beneficiary_name}
                          onChange={(e) =>
                            updateLine(l.uid, { beneficiary_name: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                        />
                      </div>
                    )}
                    {direction === 'out' && (
                      <div className="md:col-span-2">
                        <label className="block text-xs text-slate-500 mb-1">
                          الحساب البنكي (للصرف)
                        </label>
                        <BankAccountSelect
                          value={l.bank_account_id}
                          onChange={(v) => updateLine(l.uid, { bank_account_id: v })}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Lines total */}
          <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200 flex items-center justify-between text-sm">
            <span className="text-slate-500">إجمالي البنود</span>
            <span className="font-bold text-slate-800">{fmt(linesTotal)}</span>
          </div>
        </div>

        {/* ─── Targets (optional) ─── */}
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-700">
              توزيع على الفواتير (اختياري)
            </h4>
            <button
              onClick={() => setShowTargets(!showTargets)}
              className="text-emerald-600 hover:text-emerald-700 text-sm"
            >
              {showTargets ? 'إخفاء' : 'إظهار'}
            </button>
          </div>

          {showTargets && (
            <div className="p-4 space-y-3 bg-white">
              {openInvoices.length === 0 && (
                <div className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
                  لا توجد فواتير مفتوحة لهذا الطرف — يمكن توزيع السند لاحقاً بعد الاعتماد.
                </div>
              )}

              {targets.map((t) => (
                <div key={t.uid} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                  <div className="md:col-span-7">
                    <label className="block text-xs text-slate-500 mb-1">الفاتورة</label>
                    <select
                      value={t.invoice_id}
                      onChange={(e) => handleTargetInvoiceSelect(t.uid, e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                    >
                      <option value="">— اختر —</option>
                      {openInvoices.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoice_number} — المتبقي: {fmt(Number(inv.total) - Number(inv.paid_amount || 0))}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs text-slate-500 mb-1">المبلغ المخصص</label>
                    <input
                      type="number"
                      step="0.01"
                      value={t.allocated_amount}
                      onChange={(e) => updateTarget(t.uid, { allocated_amount: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      onClick={() => removeTarget(t.uid)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              <button
                onClick={addTarget}
                className="text-emerald-600 hover:text-emerald-700 text-sm flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> إضافة فاتورة
              </button>

              {targets.length > 0 && (
                <div className="flex items-center justify-between text-sm border-t border-slate-100 pt-2">
                  <span className="text-slate-500">مجموع التوزيع</span>
                  <span className="font-bold text-slate-800">{fmt(targetsTotal)}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ─── Notes ─── */}
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">ملاحظات</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="ملاحظات اختيارية..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 outline-none"
          />
        </div>

        {/* ─── Actions ─── */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            إلغاء
          </button>
          <button
            onClick={handleSubmit}
            disabled={formLoading}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5"
          >
            {formLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            إنشاء المجموعة (مسودة)
          </button>
        </div>
      </div>
    </Modal>
  );
};
