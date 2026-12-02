// pages/rfqs/CreateRfqModal.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { ProjectSelect } from '../../components/common/ProjectSelect';

import { rfqsApi } from '../../api/rfqsApi';
import { purchaseRequestsApi } from '../../api/purchaseRequestsApi';
import { productsApi } from '../../api/productsApi';
import { companyApi } from '../../api/companyApi';

import type { CreateRfqPayload, CreateRfqItemPayload } from '../../types/rfqs';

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
}

const uid = () => `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export const CreateRfqModal: React.FC<Props> = ({ isOpen, onClose, onCreated }) => {
  const [currencies, setCurrencies] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [approvedPrs, setApprovedPrs] = useState<any[]>([]);

  const [title, setTitle] = useState('');
  const [rfqDate, setRfqDate] = useState(new Date().toISOString().slice(0, 10));
  const [deadline, setDeadline] = useState('');
  const [currencyId, setCurrencyId] = useState('');
  const [purchaseRequestId, setPurchaseRequestId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [terms, setTerms] = useState('');
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState<DraftItem[]>([]);
  const [loadingPrs, setLoadingPrs] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        const [curRes, prodRes] = await Promise.allSettled([
          companyApi.listCurrencies(),
          productsApi.list({ is_active: true, limit: 500 }),
        ]);
        if (curRes.status === 'fulfilled') {
          setCurrencies(curRes.value || []);
          const def = curRes.value?.find((c: any) => c.is_base || c.is_default) || curRes.value?.[0];
          if (def) setCurrencyId(def.id);
        }
        if (prodRes.status === 'fulfilled') setProducts(prodRes.value.items || []);
      } catch { /* silent */ }
    })();
    loadApprovedPrs();
  }, [isOpen]);

  const loadApprovedPrs = async () => {
    setLoadingPrs(true);
    try {
      const res = await purchaseRequestsApi.list({ status: 'approved', limit: 100 });
      setApprovedPrs(res.items);
    } catch { /* silent */ }
    finally { setLoadingPrs(false); }
  };

  const handlePrChange = async (prId: string) => {
    setPurchaseRequestId(prId);
    if (!prId) return;
    try {
      const pr = await purchaseRequestsApi.getOne(prId);
      if (pr.items?.length) {
        setItems(
          pr.items
            .filter((it) => it.requested_quantity - it.ordered_quantity > 0)
            .map((it) => ({
              uid: uid(),
              product_id: it.product_id || '',
              description: it.description,
              unit_id: it.unit_id,
              conversion_factor: it.conversion_factor,
              quantity: it.requested_quantity - it.ordered_quantity,
            }))
        );
        if (!title && pr.request_number) {
          setTitle(`RFQ بناءً على ${pr.request_number}`);
        }
        if (pr.project_id) setProjectId(pr.project_id);
      }
    } catch { /* silent */ }
  };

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
      },
    ]);
  };

  const removeRow = (id: string) => setItems((prev) => prev.filter((it) => it.uid !== id));
  const updateRow = (id: string, patch: Partial<DraftItem>) =>
    setItems((prev) => prev.map((it) => (it.uid === id ? { ...it, ...patch } : it)));

  const handleProductChange = (id: string, productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p) { updateRow(id, { product_id: productId }); return; }
    updateRow(id, { product_id: productId, description: p.name || '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setFormError('العنوان مطلوب'); return; }
    if (!currencyId) { setFormError('العملة مطلوبة'); return; }
    if (items.length === 0) { setFormError('أضف بنداً واحداً على الأقل'); return; }
    if (items.some((it) => !it.description.trim() || Number(it.quantity) <= 0)) {
      setFormError('تأكد من وصف صحيح وكمية أكبر من صفر');
      return;
    }

    setFormLoading(true);
    setFormError(null);
    try {
      const payload: CreateRfqPayload = {
        currency_id: currencyId,
        title: title.trim(),
        rfq_date: rfqDate,
        submission_deadline: deadline || null,
        purchase_request_id: purchaseRequestId || null,
        project_id: projectId || null,
        terms: terms || null,
        notes: notes || null,
        items: items.map<CreateRfqItemPayload>((it) => ({
          product_id: it.product_id || null,
          description: it.description,
          unit_id: it.unit_id,
          conversion_factor: it.conversion_factor || 1,
          quantity: it.quantity,
        })),
      };
      await rfqsApi.create(payload);
      onCreated?.();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء RFQ');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إنشاء RFQ جديد" maxWidth="5xl">
      {formError && <ErrorAlert error={formError} className="mb-4" />}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">العنوان *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: طلب عروض أسعار مواد خام - ديسمبر 2026"
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">التاريخ *</label>
            <input
              type="date"
              required
              value={rfqDate}
              onChange={(e) => setRfqDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">آخر موعد للعروض</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              طلب الشراء المرتبط (اختياري)
              {loadingPrs && <Loader2 className="w-3 h-3 animate-spin text-slate-400" />}
            </label>
            <select
              value={purchaseRequestId}
              onChange={(e) => handlePrChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">— مستقل —</option>
              {approvedPrs.map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.request_number} — {pr.purpose || 'طلب شراء'}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              عند الاختيار، سيتم تحميل بنود الطلب تلقائياً
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المشروع (اختياري)</label>
            <ProjectSelect value={projectId} onChange={(id) => setProjectId(id || '')} />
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
                  <th className="py-2.5 px-3 min-w-[200px]">الصنف / الوصف</th>
                  <th className="py-2.5 px-2 text-center w-28">الكمية</th>
                  <th className="py-2.5 px-2 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-6 text-center text-xs text-slate-400">
                      لا توجد بنود — اختر طلب شراء أو أضف بنداً يدوياً
                    </td>
                  </tr>
                )}
                {items.map((it) => (
                  <tr key={it.uid} className="hover:bg-slate-50/50">
                    <td className="p-2">
                      <select
                        value={it.product_id}
                        onChange={(e) => handleProductChange(it.uid, e.target.value)}
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs mb-1"
                      >
                        <option value="">— منتج حر —</option>
                        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <input
                        type="text"
                        required
                        value={it.description}
                        onChange={(e) => updateRow(it.uid, { description: e.target.value })}
                        placeholder="وصف البند"
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                      />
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
                      <button type="button" onClick={() => removeRow(it.uid)} className="text-slate-400 hover:text-rose-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الشروط</label>
            <textarea
              rows={2}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              placeholder="شروط التوريد والدفع..."
            />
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
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl">
            إلغاء
          </button>
          <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50">
            {formLoading ? 'جاري الحفظ...' : 'حفظ RFQ'}
          </button>
        </div>
      </form>
    </Modal>
  );
};