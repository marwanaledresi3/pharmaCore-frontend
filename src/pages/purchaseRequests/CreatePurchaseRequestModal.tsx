// pages/purchaseRequests/CreatePurchaseRequestModal.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { Modal } from '../../components/common/Modal';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { ProjectSelect } from '../../components/common/ProjectSelect';
import { CostCenterSelect } from '../../components/common/CostCenterSelect';

import { purchaseRequestsApi } from '../../api/purchaseRequestsApi';
import { productsApi } from '../../api/productsApi';
import { departmentsApi } from '../../api/hr/departmentsApi';
import { branchesApi } from '../../api/branchesApi';
import { warehousesApi } from '../../api/warehousesApi';
import { companyApi } from '../../api/companyApi';

import type {
  CreatePurchaseRequestPayload,
  PurchaseRequestPriority,
} from '../../types/purchaseRequests';
import { PRIORITY_OPTIONS } from './constants';
import {

  Pagination as PaginationType,

} from '../../types';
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
  requested_quantity: number;
  estimated_unit_price: number;
  cost_center_id: string | null;
}

const uid = () => `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export const CreatePurchaseRequestModal: React.FC<Props> = ({ isOpen, onClose, onCreated }) => {
  const [products, setProducts] = useState<any[]>([]);
  const [currencies, setCurrencies] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 15, total: 0 });
  const [requestDate, setRequestDate] = useState(new Date().toISOString().slice(0, 10));
  const [requiredDate, setRequiredDate] = useState('');
  const [branchId, setBranchId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [currencyId, setCurrencyId] = useState('');
  const [priority, setPriority] = useState<PurchaseRequestPriority>('normal');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState<DraftItem[]>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Load refs
  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        const [prodRes, curRes, brRes, depRes, whRes] = await Promise.allSettled([
          productsApi.list({ is_active: true, limit: 500 }),
          companyApi.listCurrencies(),
          branchesApi.list({ limit: 100 }),
          departmentsApi.list(),
          warehousesApi.list(),
        ]);
        if (prodRes.status === 'fulfilled') setProducts(prodRes.value.items || []);
        if (curRes.status === 'fulfilled') {
          setCurrencies(curRes.value || []);
          const def = curRes.value?.find((c: any) => c.is_base || c.is_default) || curRes.value?.[0];
          if (def) setCurrencyId(def.id);
        }
        if (brRes.status === 'fulfilled') setBranches(brRes.value?.items || []);
        if (depRes.status === 'fulfilled') setDepartments(depRes.value || []);
        if (whRes.status === 'fulfilled') setWarehouses(whRes.value || []);
      } catch {
        /* silent */
      }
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
        requested_quantity: 1,
        estimated_unit_price: 0,
        cost_center_id: null,
      },
    ]);
  };

  const removeRow = (id: string) => {
    setItems((prev) => prev.filter((it) => it.uid !== id));
  };

  const updateRow = (id: string, patch: Partial<DraftItem>) => {
    setItems((prev) => prev.map((it) => (it.uid === id ? { ...it, ...patch } : it)));
  };

  const handleProductChange = (id: string, productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p) {
      updateRow(id, { product_id: productId });
      return;
    }
    updateRow(id, {
      product_id: productId,
      description: p.name || '',
      estimated_unit_price: Number(p.cost_price || p.selling_price || 0),
    });
  };

  const total = useMemo(
    () =>
      items.reduce(
        (acc, it) => acc + Number(it.requested_quantity || 0) * Number(it.estimated_unit_price || 0),
        0
      ),
    [items]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currencyId) {
      setFormError('يرجى اختيار العملة');
      return;
    }
    if (items.length === 0) {
      setFormError('يجب إضافة بند واحد على الأقل');
      return;
    }
    if (items.some((it) => !it.description.trim() || Number(it.requested_quantity) <= 0)) {
      setFormError('تأكد من إدخال وصف صحيح وكمية أكبر من صفر لكل بند');
      return;
    }

    setFormLoading(true);
    setFormError(null);
    try {
      const payload: CreatePurchaseRequestPayload = {
        currency_id: currencyId,
        request_date: requestDate,
        required_date: requiredDate || null,
        branch_id: branchId || null,
        department_id: departmentId || null,
        warehouse_id: warehouseId || null,
        cost_center_id: costCenterId || null,
        project_id: projectId || null,
        priority,
        purpose: purpose || null,
        notes: notes || null,
        items: items.map((it) => ({
          product_id: it.product_id || null,
          description: it.description,
          unit_id: it.unit_id,
          conversion_factor: it.conversion_factor || 1,
          requested_quantity: it.requested_quantity,
          estimated_unit_price: it.estimated_unit_price,
          cost_center_id: it.cost_center_id || null,
        })),
      };

      await purchaseRequestsApi.create(payload);
      onCreated?.();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء طلب الشراء');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="طلب شراء جديد" maxWidth="5xl">
      {formError && <ErrorAlert error={formError} className="mb-4" />}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Top fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الطلب *</label>
            <input
              type="date"
              required
              value={requestDate}
              onChange={(e) => setRequestDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              التاريخ المطلوب
            </label>
            <input
              type="date"
              value={requiredDate}
              onChange={(e) => setRequiredDate(e.target.value)}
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
              {currencies.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الفرع</label>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
              <option value="">—</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">القسم</label>
            <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
              <option value="">—</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المستودع</label>
            <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
              <option value="">—</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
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
            <label className="block text-xs font-bold text-slate-700 mb-1">الأولوية</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
              {PRIORITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">الغرض</label>
          <input
            type="text"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            placeholder="مثال: احتياجات قسم الإنتاج لشهر ديسمبر"
          />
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
                  <th className="py-2.5 px-3 min-w-[200px]">الصنف</th>
                  <th className="py-2.5 px-2 text-center w-24">الكمية</th>
                  <th className="py-2.5 px-2 text-center w-28">السعر التقديري</th>
                  <th className="py-2.5 px-3 text-left w-28">الإجمالي</th>
                  <th className="py-2.5 px-2 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-xs text-slate-400">
                      لا توجد بنود بعد — اضغط "إضافة بند"
                    </td>
                  </tr>
                )}
                {items.map((it) => {
                  const line = Number(it.requested_quantity || 0) * Number(it.estimated_unit_price || 0);
                  return (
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
                          value={it.requested_quantity}
                          onChange={(e) => updateRow(it.uid, { requested_quantity: Number(e.target.value) })}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs text-center font-mono"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={it.estimated_unit_price}
                          onChange={(e) => updateRow(it.uid, { estimated_unit_price: Number(e.target.value) })}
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

        {/* Total */}
        <div className="flex justify-end p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="w-64 flex justify-between text-sm">
            <span className="font-bold text-slate-700">الإجمالي التقديري:</span>
            <span className="font-black font-mono text-emerald-700">{total.toFixed(2)}</span>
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
            {formLoading ? 'جاري الحفظ...' : 'حفظ الطلب'}
          </button>
        </div>
      </form>
    </Modal>
  );
};