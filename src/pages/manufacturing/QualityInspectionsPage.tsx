// pages/manufacturing/QualityInspectionsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Plus,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import { manufacturingApi } from '../../api/manufacturingApi';
import { productsApi } from '../../api/productsApi';
import { Pagination as PaginationType, Product } from '../../types';
import {
  ProductionOrder,
  QC_REFERENCE_LABELS,
  QcReferenceType,
  QcResult,
  QualityInspection,
} from '../../types/manufacturing';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const QualityInspectionsPage: React.FC = () => {
  const { hasPermission, isOwner } = useAuth();
  const canManage = isOwner || hasPermission('manufacturing.qc.manage');

  const [items, setItems] = useState<QualityInspection[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<ProductionOrder[]>([]);

  const [resultFilter, setResultFilter] = useState<'' | QcResult>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [refType, setRefType] = useState<QcReferenceType>('production_order');
  const [refId, setRefId] = useState('');
  const [productId, setProductId] = useState('');
  const [inspectedQty, setInspectedQty] = useState<string>('1');
  const [passedQty, setPassedQty] = useState<string>('1');
  const [failedQty, setFailedQty] = useState<string>('0');
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [notes, setNotes] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [pRes, oRes] = await Promise.all([
        productsApi.list({ limit: 100 }).catch(() => ({ items: [] })),
        manufacturingApi.listOrders({ limit: 50 }).catch(() => ({ items: [] })),
      ]);
      setProducts(pRes.items || []);
      setOrders(oRes.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await manufacturingApi.listInspections({
          result: resultFilter || undefined,
          page,
          limit: 20,
        });
        setItems(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل فحوصات الجودة');
      } finally {
        setIsLoading(false);
      }
    },
    [resultFilter]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setRefType('production_order');
    const firstOrder = orders[0];
    setRefId(firstOrder?.id || '');
    setProductId(firstOrder?.product_id || products[0]?.id || '');
    setInspectedQty('1');
    setPassedQty('1');
    setFailedQty('0');
    setCorrectiveAction('');
    setNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = (q: QualityInspection) => {
    setEditingId(q.id);
    setRefType(q.reference_type);
    setRefId(q.reference_id);
    setProductId(q.product_id);
    setInspectedQty(String(q.inspected_quantity));
    setPassedQty(String(q.passed_quantity));
    setFailedQty(String(q.failed_quantity));
    setCorrectiveAction(q.corrective_action || '');
    setNotes(q.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!refId || !productId) {
      setFormError('المرجع والمنتج مطلوبان');
      return;
    }

    setFormLoading(true);
    try {
      if (editingId) {
        await manufacturingApi.updateInspection(editingId, {
          inspected_quantity: Number(inspectedQty),
          passed_quantity: Number(passedQty),
          failed_quantity: Number(failedQty),
          corrective_action: correctiveAction.trim() || null,
          notes: notes.trim() || null,
        });
      } else {
        await manufacturingApi.createInspection({
          reference_type: refType,
          reference_id: refId,
          product_id: productId,
          inspected_quantity: Number(inspectedQty),
          passed_quantity: Number(passedQty),
          failed_quantity: Number(failedQty),
          corrective_action: correctiveAction.trim() || null,
          notes: notes.trim() || null,
        });
      }
      setIsModalOpen(false);
      await loadData(pagination.page);
    } catch (err: any) {
      setFormError(err?.message || 'فشل حفظ فحص الجودة');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            مراقبة الجودة (QC)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            تسجيل نتائج فحوصات الجودة لأوامر الإنتاج والتوريدات ومطابقة الكميات المقبولة والمرفوضة
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> فحص جودة جديد
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <select value={resultFilter} onChange={(e) => setResultFilter(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
          <option value="">كل النتائج</option>
          <option value="pending">قيد الفحص</option>
          <option value="passed">ناجح</option>
          <option value="partial">مقبول جزئياً</option>
          <option value="failed">فاشل</option>
        </select>

        <button type="button" onClick={() => loadData(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل الفحوصات..." fullHeight />
        ) : items.length === 0 ? (
          <EmptyState
            title="لا توجد فحوصات جودة"
            description="سجّل فحوصات الجودة للتحقق من مطابقة المنتجات قبل اعتمادها في المخزون."
            actionLabel={canManage ? 'إضافة فحص جودة' : undefined}
            onAction={canManage ? openCreate : undefined}
            icon={<ShieldCheck className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم الفحص</th>
                    <th className="py-3 px-4">المنتج</th>
                    <th className="py-3 px-4">المرجع</th>
                    <th className="py-3 px-4 text-center">مفحوص / مقبول / مرفوض</th>
                    <th className="py-3 px-4 text-center">النتيجة</th>
                    {canManage && <th className="py-3 px-4 text-left">تحديث</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-mono font-bold">
                        {q.inspection_number}
                        <div className="text-[10px] text-slate-400">{String(q.inspection_date).slice(0, 10)}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold">{q.product_name}</td>
                      <td className="py-3.5 px-4">{QC_REFERENCE_LABELS[q.reference_type]}</td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold">
                        {q.inspected_quantity} / <span className="text-emerald-700">{q.passed_quantity}</span> / <span className="text-rose-700">{q.failed_quantity}</span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={q.result} />
                      </td>
                      {canManage && (
                        <td className="py-3.5 px-4 text-left">
                          <button type="button" onClick={() => openEdit(q)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadData} />
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? 'تحديث نتيجة فحص الجودة' : 'تسجيل فحص جودة جديد'}>
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingId && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نوع المرجع *</label>
                  <select value={refType} onChange={(e) => setRefType(e.target.value as QcReferenceType)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                    {Object.entries(QC_REFERENCE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">المرجع *</label>
                  {refType === 'production_order' ? (
                    <select
                      value={refId}
                      onChange={(e) => {
                        setRefId(e.target.value);
                        const ord = orders.find((o) => o.id === e.target.value);
                        if (ord) setProductId(ord.product_id);
                      }}
                      className="w-full rounded-xl border border-slate-300 p-2 text-xs"
                    >
                      <option value="">-- اختر أمر الإنتاج --</option>
                      {orders.map((o) => (
                        <option key={o.id} value={o.id}>{o.order_number} - {o.product_name}</option>
                      ))}
                    </select>
                  ) : (
                    <input type="text" required value={refId} onChange={(e) => setRefId(e.target.value)} placeholder="معرف المرجع UUID" className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المنتج *</label>
                <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select>
              </div>
            </>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المفحوصة *</label>
              <input type="number" step="0.001" min="0.001" required value={inspectedQty} onChange={(e) => setInspectedQty(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المقبولة</label>
              <input type="number" step="0.001" min="0" value={passedQty} onChange={(e) => setPassedQty(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono text-emerald-700 font-bold" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المرفوضة</label>
              <input type="number" step="0.001" min="0" value={failedQty} onChange={(e) => setFailedQty(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono text-rose-700 font-bold" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الإجراء التصحيحي</label>
            <input type="text" value={correctiveAction} onChange={(e) => setCorrectiveAction(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات الفحص</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ النتيجة'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default QualityInspectionsPage;