// pages/salesQuotations/CreateQuotationModal.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { ProjectSelect } from '../../components/common/ProjectSelect';
import { CostCenterSelect } from '../../components/common/CostCenterSelect';

import { salesQuotationsApi } from '../../api/salesQuotationsApi';
import { customersApi } from '../../api/customersApi';
import { productsApi } from '../../api/productsApi';
import { companyApi } from '../../api/companyApi';

import type {
  CreateSalesQuotationPayload,
  CreateSalesQuotationItemPayload,
} from '../../types/salesQuotations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

interface DraftItem {
  uid: string;
  product_id: string;
  description: string;
  unit_id: string | null;
  conversion_factor: number;
  quantity: number;
  bonus_quantity: number;
  unit_price: number;
  discount_rate: number;
  tax_rate: number;
}

const uid = () => `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export const CreateQuotationModal: React.FC<Props> = ({ isOpen, onClose, onCreated }) => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [currencies, setCurrencies] = useState<any[]>([]);

  const [customerId, setCustomerId] = useState('');
  const [useProspect, setUseProspect] = useState(false);
  const [prospectName, setProspectName] = useState('');
  const [prospectPhone, setProspectPhone] = useState('');
  const [prospectEmail, setProspectEmail] = useState('');

  const [quotationDate, setQuotationDate] = useState(new Date().toISOString().slice(0, 10));
  const [validUntil, setValidUntil] = useState(
    new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [currencyId, setCurrencyId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [exchangeRate, setExchangeRate] = useState(1);
  const [paymentTermsDays, setPaymentTermsDays] = useState(0);

  const [items, setItems] = useState<DraftItem[]>([]);
  const [headerDiscount, setHeaderDiscount] = useState(0);
  const [terms, setTerms] = useState('');
  const [notes, setNotes] = useState('');

  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        const [custRes, prodRes, curRes] = await Promise.allSettled([
          customersApi.list({ is_active: true, limit: 200 }),
          productsApi.list({ is_active: true, limit: 500 }),
          companyApi.listCurrencies(),
        ]);
        if (custRes.status === 'fulfilled') setCustomers(custRes.value.items || []);
        if (prodRes.status === 'fulfilled') setProducts(prodRes.value.items || []);
        if (curRes.status === 'fulfilled') {
          setCurrencies(curRes.value || []);
          const def = curRes.value?.find((c: any) => c.is_base || c.is_default) || curRes.value?.[0];
          if (def) setCurrencyId(def.id);
        }
      } catch { /* silent */ }
    })();
  }, [isOpen]);

  const addRow = () => {
    setItems((prev) => [
      ...prev,
      {
        uid: uid(),
        product_id: '',
        description: '',
        unit_id: null,
        conversion_factor: 1,
        quantity: 1,
        bonus_quantity: 0,
        unit_price: 0,
        discount_rate: 0,
        tax_rate: 0,
      },
    ]);
  };

  const removeRow = (id: string) => setItems((prev) => prev.filter((it) => it.uid !== id));
  const updateRow = (id: string, patch: Partial<DraftItem>) =>
    setItems((prev) => prev.map((it) => (it.uid === id ? { ...it, ...patch } : it)));

  const handleProductChange = (id: string, productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p) { updateRow(id, { product_id: productId }); return; }
    updateRow(id, {
      product_id: productId,
      description: p.name || '',
      unit_price: Number(p.selling_price || 0),
    });
  };

  const totals = useMemo(() => {
    let subtotal = 0, taxTotal = 0, lineDiscount = 0;
    for (const it of items) {
      const gross = Number(it.quantity) * Number(it.unit_price);
      const disc = gross * (Number(it.discount_rate) / 100);
      const net = gross - disc;
      const tax = net * (Number(it.tax_rate) / 100);
      subtotal += gross;
      lineDiscount += disc;
      taxTotal += tax;
    }
    const discTotal = lineDiscount + Number(headerDiscount || 0);
    const total = subtotal - discTotal + taxTotal;
    return { subtotal, lineDiscount, discountTotal: discTotal, taxTotal, total };
  }, [items, headerDiscount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currencyId) { setFormError('العملة مطلوبة'); return; }
    if (!validUntil) { setFormError('تاريخ الصلاحية مطلوب'); return; }
    if (!useProspect && !customerId) { setFormError('اختر عميلاً أو أدخل اسم عميل احتمالي'); return; }
    if (useProspect && !prospectName.trim()) { setFormError('اسم العميل الاحتمالي مطلوب'); return; }
    if (items.length === 0) { setFormError('أضف بنداً واحداً على الأقل'); return; }
    if (items.some((it) => !it.product_id || Number(it.quantity) <= 0)) {
      setFormError('اختر منتجاً لكل بند وكمية أكبر من صفر');
      return;
    }

    setFormLoading(true);
    setFormError(null);
    try {
      const payload: CreateSalesQuotationPayload = {
        currency_id: currencyId,
        valid_until: validUntil,
        quotation_date: quotationDate,
        customer_id: useProspect ? null : (customerId || null),
        prospect_name: useProspect ? prospectName.trim() : null,
        prospect_phone: useProspect ? prospectPhone || null : null,
        prospect_email: useProspect ? prospectEmail || null : null,
        project_id: projectId || null,
        cost_center_id: costCenterId || null,
        exchange_rate: Number(exchangeRate) || 1,
        payment_terms_days: Number(paymentTermsDays) || 0,
        discount_amount: Number(headerDiscount) || 0,
        terms_and_conditions: terms || null,
        notes: notes || null,
        items: items.map<CreateSalesQuotationItemPayload>((it) => ({
          product_id: it.product_id,
          description: it.description || null,
          unit_id: it.unit_id,
          conversion_factor: it.conversion_factor || 1,
          quantity: Number(it.quantity),
          bonus_quantity: Number(it.bonus_quantity) || 0,
          unit_price: Number(it.unit_price),
          discount_rate: Number(it.discount_rate) || 0,
          tax_rate: Number(it.tax_rate) || 0,
        })),
      };
      await salesQuotationsApi.create(payload);
      onCreated?.();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء عرض السعر');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إنشاء عرض سعر جديد" maxWidth="5xl">
      {formError && <ErrorAlert error={formError} className="mb-4" />}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Customer / Prospect Toggle */}
        <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="radio"
              checked={!useProspect}
              onChange={() => setUseProspect(false)}
              className="accent-emerald-600"
            />
            عميل مسجل
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="radio"
              checked={useProspect}
              onChange={() => setUseProspect(true)}
              className="accent-emerald-600"
            />
            عميل احتمالي (Prospect)
          </label>
        </div>

        {!useProspect ? (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">العميل *</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">— اختر العميل —</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم العميل الاحتمالي *</label>
              <input
                type="text"
                value={prospectName}
                onChange={(e) => setProspectName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الهاتف</label>
              <input
                type="text"
                value={prospectPhone}
                onChange={(e) => setProspectPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">البريد</label>
              <input
                type="email"
                value={prospectEmail}
                onChange={(e) => setProspectEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
          </div>
        )}

        {/* Dates & currency */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ العرض *</label>
            <input
              type="date"
              required
              value={quotationDate}
              onChange={(e) => setQuotationDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">صالح حتى *</label>
            <input
              type="date"
              required
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">العملة *</label>
            <select
              required
              value={currencyId}
              onChange={(e) => setCurrencyId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">— اختر —</option>
              {currencies.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">سعر الصرف</label>
            <input
              type="number"
              min="0.000001"
              step="0.000001"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المشروع</label>
            <ProjectSelect value={projectId} onChange={(id) => setProjectId(id || '')} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">مركز التكلفة</label>
            <CostCenterSelect value={costCenterId} onChange={(id) => setCostCenterId(id || '')} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">شروط الدفع (يوم)</label>
            <input
              type="number"
              min="0"
              value={paymentTermsDays}
              onChange={(e) => setPaymentTermsDays(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
        </div>

        {/* Items */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-800">البنود</h4>
            <button type="button" onClick={addRow} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700">
              <Plus className="w-3.5 h-3.5" /> إضافة بند
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                  <th className="py-2.5 px-3 min-w-[180px]">الصنف</th>
                  <th className="py-2.5 px-2 text-center w-24">الكمية</th>
                  <th className="py-2.5 px-2 text-center w-20">بونص</th>
                  <th className="py-2.5 px-2 text-center w-24">السعر</th>
                  <th className="py-2.5 px-2 text-center w-20">خصم %</th>
                  <th className="py-2.5 px-2 text-center w-20">ضريبة %</th>
                  <th className="py-2.5 px-3 text-left w-24">الإجمالي</th>
                  <th className="py-2.5 px-2 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-xs text-slate-400">
                      لا توجد بنود — اضغط "إضافة بند"
                    </td>
                  </tr>
                )}
                {items.map((it) => {
                  const gross = Number(it.quantity) * Number(it.unit_price);
                  const disc = gross * (Number(it.discount_rate) / 100);
                  const tax = (gross - disc) * (Number(it.tax_rate) / 100);
                  const line = gross - disc + tax;
                  return (
                    <tr key={it.uid} className="hover:bg-slate-50/50">
                      <td className="p-2">
                        <select
                          required
                          value={it.product_id}
                          onChange={(e) => handleProductChange(it.uid, e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                        >
                          <option value="">— اختر منتجاً —</option>
                          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          required
                          min="0.001"
                          step="0.001"
                          value={it.quantity}
                          onChange={(e) => updateRow(it.uid, { quantity: Number(e.target.value) })}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          min="0"
                          value={it.bonus_quantity}
                          onChange={(e) => updateRow(it.uid, { bonus_quantity: Number(e.target.value) })}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono text-emerald-700 font-bold"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          required
                          min="0"
                          step="0.01"
                          value={it.unit_price}
                          onChange={(e) => updateRow(it.uid, { unit_price: Number(e.target.value) })}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={it.discount_rate}
                          onChange={(e) => updateRow(it.uid, { discount_rate: Number(e.target.value) })}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={it.tax_rate}
                          onChange={(e) => updateRow(it.uid, { tax_rate: Number(e.target.value) })}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                        />
                      </td>
                      <td className="p-2 text-left font-bold font-mono text-slate-900">
                        {line.toFixed(2)}
                      </td>
                      <td className="p-2 text-center">
                        <button type="button" onClick={() => removeRow(it.uid)} className="text-slate-400 hover:text-rose-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totals */}
        <div className="flex justify-end p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="w-80 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">المجموع:</span>
              <span className="font-mono font-bold">{totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center gap-2 py-1">
              <div className="flex items-center gap-1">
                <span className="text-slate-600">خصم إضافي:</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={headerDiscount}
                  onChange={(e) => setHeaderDiscount(Number(e.target.value))}
                  className="w-20 rounded border border-slate-300 p-1 text-xs text-center font-mono"
                />
              </div>
              <span className="font-mono text-rose-600 font-bold">
                -{Number(headerDiscount || 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">إجمالي الخصم:</span>
              <span className="font-mono text-rose-600">-{totals.discountTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">الضريبة:</span>
              <span className="font-mono">{totals.taxTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-sm text-slate-900">
              <span>الإجمالي الكلي:</span>
              <span className="font-mono text-emerald-700">{totals.total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الشروط والأحكام</label>
            <textarea
              rows={2}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات داخلية</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl">
            إلغاء
          </button>
          <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50">
            {formLoading ? 'جاري الحفظ...' : 'حفظ عرض السعر'}
          </button>
        </div>
      </form>
    </Modal>
  );
};