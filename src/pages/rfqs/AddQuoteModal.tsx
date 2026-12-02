// pages/rfqs/AddQuoteModal.tsx
import React, { useState, useEffect, useMemo } from 'react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';

import { rfqsApi } from '../../api/rfqsApi';
import { suppliersApi } from '../../api/suppliersApi';
import { companyApi } from '../../api/companyApi';

import type { Rfq, CreateRfqQuotePayload, CreateRfqQuoteItemPayload } from '../../types/rfqs';

interface Props {
  isOpen: boolean;
  rfq: Rfq;
  onClose: () => void;
  onCreated?: () => void;
}

interface QuoteItemDraft {
  rfq_item_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  discount_rate: number;
  tax_rate: number;
}

export const AddQuoteModal: React.FC<Props> = ({ isOpen, rfq, onClose, onCreated }) => {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [currencies, setCurrencies] = useState<any[]>([]);

  const [supplierId, setSupplierId] = useState('');
  const [supplierQuoteRef, setSupplierQuoteRef] = useState('');
  const [quoteDate, setQuoteDate] = useState(new Date().toISOString().slice(0, 10));
  const [validUntil, setValidUntil] = useState('');
  const [currencyId, setCurrencyId] = useState('');
  const [exchangeRate, setExchangeRate] = useState(1);
  const [deliveryLeadDays, setDeliveryLeadDays] = useState(0);
  const [paymentTermsDays, setPaymentTermsDays] = useState(30);
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState<QuoteItemDraft[]>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        const [supRes, curRes] = await Promise.allSettled([
          suppliersApi.list({ is_active: true, limit: 200 }),
          companyApi.listCurrencies(),
        ]);
        if (supRes.status === 'fulfilled') setSuppliers(supRes.value.items || []);
        if (curRes.status === 'fulfilled') setCurrencies(curRes.value || []);
      } catch { /* silent */ }
    })();

    // Seed items from RFQ items
    setItems(
      (rfq.items || []).map((it) => ({
        rfq_item_id: it.id,
        description: it.description,
        quantity: it.quantity,
        unit_price: 0,
        discount_rate: 0,
        tax_rate: 0,
      }))
    );
    setCurrencyId(rfq.currency_id);
    setExchangeRate(1);
    setSupplierId('');
    setFormError(null);
  }, [isOpen, rfq]);

  const totals = useMemo(() => {
    let subtotal = 0, taxTotal = 0, discountAmount = 0;
    for (const it of items) {
      const gross = Number(it.quantity) * Number(it.unit_price);
      const disc = gross * (Number(it.discount_rate) / 100);
      const net = gross - disc;
      const tax = net * (Number(it.tax_rate) / 100);
      subtotal += gross;
      discountAmount += disc;
      taxTotal += tax;
    }
    const total = subtotal - discountAmount + taxTotal;
    return { subtotal, discountAmount, taxTotal, total };
  }, [items]);

  const updateItem = (idx: number, patch: Partial<QuoteItemDraft>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) { setFormError('المورد مطلوب'); return; }
    if (items.some((it) => Number(it.unit_price) < 0)) {
      setFormError('السعر لا يمكن أن يكون سالباً');
      return;
    }

    setFormLoading(true);
    setFormError(null);
    try {
      const payload: CreateRfqQuotePayload = {
        supplier_id: supplierId,
        currency_id: currencyId || rfq.currency_id,
        exchange_rate: Number(exchangeRate) || 1,
        delivery_lead_days: Number(deliveryLeadDays) || 0,
        payment_terms_days: Number(paymentTermsDays) || 0,
        quote_date: quoteDate,
        valid_until: validUntil || null,
        supplier_quote_ref: supplierQuoteRef || null,
        notes: notes || null,
        items: items.map<CreateRfqQuoteItemPayload>((it) => ({
          rfq_item_id: it.rfq_item_id,
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price),
          discount_rate: Number(it.discount_rate) || 0,
          tax_rate: Number(it.tax_rate) || 0,
        })),
      };
      await rfqsApi.addQuote(rfq.id, payload);
      onCreated?.();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إضافة عرض المورد');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إضافة عرض مورد" maxWidth="4xl">
      {formError && <ErrorAlert error={formError} className="mb-4" />}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المورد *</label>
            <select
              required
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">— اختر المورد —</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">مرجع عرض المورد</label>
            <input
              type="text"
              value={supplierQuoteRef}
              onChange={(e) => setSupplierQuoteRef(e.target.value)}
              placeholder="رقم عرض المورد"
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ العرض</label>
            <input
              type="date"
              value={quoteDate}
              onChange={(e) => setQuoteDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">صالح حتى</label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">العملة</label>
            <select
              value={currencyId}
              onChange={(e) => setCurrencyId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              {currencies.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">مدة التوريد (يوم)</label>
            <input
              type="number"
              min="0"
              value={deliveryLeadDays}
              onChange={(e) => setDeliveryLeadDays(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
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
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                <th className="py-2.5 px-3 min-w-[180px]">البند</th>
                <th className="py-2.5 px-2 text-center w-24">الكمية</th>
                <th className="py-2.5 px-2 text-center w-28">سعر الوحدة</th>
                <th className="py-2.5 px-2 text-center w-20">خصم %</th>
                <th className="py-2.5 px-2 text-center w-20">ضريبة %</th>
                <th className="py-2.5 px-3 text-left w-24">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it, idx) => {
                const gross = Number(it.quantity) * Number(it.unit_price);
                const disc = gross * (Number(it.discount_rate) / 100);
                const tax = (gross - disc) * (Number(it.tax_rate) / 100);
                const line = gross - disc + tax;
                return (
                  <tr key={it.rfq_item_id} className="hover:bg-slate-50/50">
                    <td className="py-2 px-3 text-slate-800">{it.description}</td>
                    <td className="py-2 px-2 text-center">
                      <input
                        type="number"
                        required
                        min="0.001"
                        step="0.001"
                        value={it.quantity}
                        onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <input
                        type="number"
                        required
                        min="0"
                        step="0.01"
                        value={it.unit_price}
                        onChange={(e) => updateItem(idx, { unit_price: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={it.discount_rate}
                        onChange={(e) => updateItem(idx, { discount_rate: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={it.tax_rate}
                        onChange={(e) => updateItem(idx, { tax_rate: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                      />
                    </td>
                    <td className="py-2 px-3 text-left font-bold font-mono text-slate-900">
                      {line.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="w-72 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">المجموع:</span>
              <span className="font-mono font-bold">{totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">الخصم:</span>
              <span className="font-mono text-rose-600">-{totals.discountAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">الضريبة:</span>
              <span className="font-mono">{totals.taxTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-sm text-slate-900">
              <span>الإجمالي:</span>
              <span className="font-mono text-emerald-700">{totals.total.toFixed(2)}</span>
            </div>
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

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl">
            إلغاء
          </button>
          <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50">
            {formLoading ? 'جاري الحفظ...' : 'حفظ العرض'}
          </button>
        </div>
      </form>
    </Modal>
  );
};