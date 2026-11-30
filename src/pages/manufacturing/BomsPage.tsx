// pages/manufacturing/BomsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ClipboardList,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Send,
  CheckCircle2,
  Star,
  Archive,
  RefreshCw,
  Search,
} from 'lucide-react';
import { manufacturingApi } from '../../api/manufacturingApi';
import { productsApi } from '../../api/productsApi';
import { Product, Pagination as PaginationType } from '../../types';
import {
  BOM_TYPE_LABELS,
  Bom,
  BomItem,
  BomOperation,
  BomStatus,
  BomType,
  WorkCenter,
} from '../../types/manufacturing';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const BomsPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManage = isOwner || hasPermission('manufacturing.bom.manage');
  const canApprove = isOwner || hasPermission('manufacturing.bom.approve');
  const currency = company?.currency_code || 'YER';

  const [boms, setBoms] = useState<Bom[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [products, setProducts] = useState<Product[]>([]);
  const [workCenters, setWorkCenters] = useState<WorkCenter[]>([]);

  const [statusFilter, setStatusFilter] = useState<'' | BomStatus>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Details Modal
  const [selectedBom, setSelectedBom] = useState<Bom | null>(null);

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productId, setProductId] = useState('');
  const [name, setName] = useState('');
  const [bomType, setBomType] = useState<BomType>('manufacture');
  const [outputQty, setOutputQty] = useState<string>('1');
  const [defaultWcId, setDefaultWcId] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<BomItem[]>([]);
  const [operations, setOperations] = useState<BomOperation[]>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [pRes, wcRes] = await Promise.all([
        productsApi.list({ limit: 100 }).catch(() => ({ items: [] })),
        manufacturingApi.listWorkCenters({ is_active: true }).catch(() => []),
      ]);
      setProducts((pRes.items || []).filter((p) => p.item_type !== 'service'));
      setWorkCenters(wcRes);
    } catch {
      /* ignore */
    }
  }, []);

  const loadBoms = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await manufacturingApi.listBoms({
          status: statusFilter || undefined,
          search: search.trim() || undefined,
          page,
          limit: 20,
        });
        setBoms(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل قوائم المواد');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, search]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadBoms(1);
  }, [loadBoms]);

  const openCreate = () => {
    setEditingId(null);
    setProductId(products[0]?.id || '');
    setName('');
    setBomType('manufacture');
    setOutputQty('1');
    setDefaultWcId(workCenters[0]?.id || '');
    setIsDefault(true);
    setNotes('');
    setItems([
      {
        component_product_id: products[1]?.id || products[0]?.id || '',
        quantity: 1,
        conversion_factor: 1,
        scrap_percent: 0,
        issue_method: 'manual',
      },
    ]);
    setOperations([]);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEdit = async (id: string) => {
    setFormError(null);
    try {
      const bom = await manufacturingApi.getBom(id);
      setEditingId(bom.id);
      setProductId(bom.product_id);
      setName(bom.name || '');
      setBomType(bom.bom_type);
      setOutputQty(String(bom.output_quantity));
      setDefaultWcId(bom.default_work_center_id || '');
      setIsDefault(bom.is_default);
      setNotes(bom.notes || '');
      setItems(bom.items || []);
      setOperations(bom.operations || []);
      setIsFormOpen(true);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تحميل قائمة المواد');
    }
  };

  const openDetails = async (id: string) => {
    try {
      const full = await manufacturingApi.getBom(id);
      setSelectedBom(full);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تحميل التفاصيل');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!productId || items.length === 0) {
      setFormError('يجب تحديد المنتج المصنّع وإضافة مكون واحد على الأقل');
      return;
    }

    setFormLoading(true);
    try {
      const payload = {
        product_id: productId,
        name: name.trim() || null,
        bom_type: bomType,
        output_quantity: Number(outputQty || 1),
        default_work_center_id: defaultWcId || null,
        is_default: isDefault,
        notes: notes.trim() || null,
        items: items.map((it, idx) => ({
          component_product_id: it.component_product_id,
          quantity: Number(it.quantity),
          conversion_factor: Number(it.conversion_factor || 1),
          scrap_percent: Number(it.scrap_percent || 0),
          issue_method: it.issue_method || 'manual',
          sort_order: idx,
        })),
        operations: operations.map((op, idx) => ({
          operation_seq: Number(op.operation_seq || idx + 1),
          operation_name: op.operation_name,
          work_center_id: op.work_center_id || null,
          setup_minutes: Number(op.setup_minutes || 0),
          run_minutes_per_unit: Number(op.run_minutes_per_unit || 0),
          labor_cost_per_hour: Number(op.labor_cost_per_hour || 0),
          overhead_cost_per_hour: Number(op.overhead_cost_per_hour || 0),
        })),
      };

      if (editingId) {
        await manufacturingApi.updateBom(editingId, payload);
      } else {
        await manufacturingApi.createBom(payload);
      }
      setIsFormOpen(false);
      await loadBoms(pagination.page);
    } catch (err: any) {
      setFormError(err?.message || 'فشل حفظ قائمة المواد');
    } finally {
      setFormLoading(false);
    }
  };

  const handleAction = async (
    action: 'submit' | 'activate' | 'archive' | 'setDefault' | 'delete',
    bom: Bom
  ) => {
    try {
      if (action === 'submit') await manufacturingApi.submitBom(bom.id);
      else if (action === 'activate') await manufacturingApi.activateBom(bom.id);
      else if (action === 'archive') await manufacturingApi.archiveBom(bom.id);
      else if (action === 'setDefault') await manufacturingApi.setDefaultBom(bom.id);
      else if (action === 'delete') {
        if (!window.confirm(`حذف قائمة المواد (${bom.bom_number})؟`)) return;
        await manufacturingApi.deleteBom(bom.id);
      }
      setSelectedBom(null);
      await loadBoms(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ الإجراء');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-indigo-600" />
            قوائم المواد ومراحل التصنيع (BOM)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            تحديد المكونات والكميات القياسية ونسب الهالك وخطوات التشغيل والتكلفة التقديرية لكل منتج مصنّع
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> قائمة مواد جديدة
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث برقم BOM أو المنتج..."
              className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-56"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
          >
            <option value="">كل الحالات</option>
            <option value="draft">مسودة</option>
            <option value="pending_approval">بانتظار الاعتماد</option>
            <option value="active">فعالة</option>
            <option value="returned_for_edit">معادة للتعديل</option>
            <option value="archived">مؤرشفة</option>
          </select>
        </div>

        <button type="button" onClick={() => loadBoms(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadBoms(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل قوائم المواد..." fullHeight />
        ) : boms.length === 0 ? (
          <EmptyState
            title="لا توجد قوائم مواد"
            description="أنشئ قائمة المواد (BOM) لربط المواد الخام وخطوات التشغيل بالمنتج النهائي."
            actionLabel={canManage ? 'إنشاء أول قائمة مواد' : undefined}
            onAction={canManage ? openCreate : undefined}
            icon={<ClipboardList className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">الرقم</th>
                    <th className="py-3 px-4">المنتج المصنّع</th>
                    <th className="py-3 px-4 text-center">الإصدار / الكمية</th>
                    <th className="py-3 px-4 text-center">المكونات / العمليات</th>
                    <th className="py-3 px-4 text-center">التكلفة التقديرية</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {boms.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {b.bom_number}
                        {b.is_default && (
                          <span className="mr-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                            <Star className="w-2.5 h-2.5 fill-amber-600" /> افتراضي
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{b.product_name}</div>
                        <div className="text-[10px] text-slate-500">
                          {b.name || BOM_TYPE_LABELS[b.bom_type]} • {b.product_sku}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono">
                        v{b.version} • {Number(b.output_quantity)} {b.output_unit_name || b.unit || ''}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono">
                        {b.items_count ?? 0} مكون • {b.operations_count ?? 0} عملية
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-black text-emerald-700">
                        {Number(b.estimated_total_cost || 0).toLocaleString()} {currency}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => openDetails(b.id)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg" title="عرض">
                            <Eye className="w-4 h-4" />
                          </button>
                          {canManage && ['draft', 'returned_for_edit'].includes(b.status) && (
                            <>
                              <button type="button" onClick={() => openEdit(b.id)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg" title="تعديل">
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button type="button" onClick={() => handleAction('submit', b)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg" title="إرسال للاعتماد">
                                <Send className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {canApprove && b.status === 'draft' && (
                            <button type="button" onClick={() => handleAction('activate', b)} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg" title="تفعيل مباشر">
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          {canManage && ['draft', 'rejected'].includes(b.status) && (
                            <button type="button" onClick={() => handleAction('delete', b)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="حذف">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadBoms} />
          </>
        )}
      </div>

      {/* Create / Edit BOM Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingId ? 'تعديل قائمة المواد (BOM)' : 'إنشاء قائمة مواد جديدة'}
        maxWidth="5xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">المنتج النهائي المصنّع *</label>
              <select
                required
                disabled={Boolean(editingId)}
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs disabled:bg-slate-100"
              >
                <option value="">-- اختر المنتج --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم القائمة (اختياري)</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="التركيبة القياسية..." className="w-full rounded-xl border border-slate-300 p-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">النوع</label>
              <select value={bomType} onChange={(e) => setBomType(e.target.value as BomType)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {Object.entries(BOM_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الكمية الناتجة القياسية *</label>
              <input type="number" step="0.001" min="0.001" required value={outputQty} onChange={(e) => setOutputQty(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مركز العمل الافتراضي</label>
              <select value={defaultWcId} onChange={(e) => setDefaultWcId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                <option value="">-- بدون --</option>
                {workCenters.map((wc) => (
                  <option key={wc.id} value={wc.id}>{wc.code} - {wc.name}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 pt-5">
              <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
              تعيين كقائمة افتراضية لهذا المنتج
            </label>
          </div>

          {/* Components */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800">المواد الخام والمكونات *</h4>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    {
                      component_product_id: products.find((p) => p.id !== productId)?.id || '',
                      quantity: 1,
                      conversion_factor: 1,
                      scrap_percent: 0,
                      issue_method: 'manual',
                    },
                  ])
                }
                className="text-xs font-bold text-emerald-600 hover:underline"
              >
                + إضافة مكون
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-2 min-w-[220px]">المكون</th>
                    <th className="p-2 w-28 text-center">الكمية</th>
                    <th className="p-2 w-24 text-center">الهالك %</th>
                    <th className="p-2 w-28">طريقة الصرف</th>
                    <th className="p-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2">
                        <select
                          required
                          value={it.component_product_id}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...next[idx], component_product_id: e.target.value };
                            setItems(next);
                          }}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                        >
                          <option value="">-- اختر المكون --</option>
                          {products
                            .filter((p) => p.id !== productId)
                            .map((p) => (
                              <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                            ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="0.0001"
                          min="0.0001"
                          required
                          value={it.quantity}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...next[idx], quantity: Number(e.target.value) };
                            setItems(next);
                          }}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs font-mono text-center"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          value={it.scrap_percent}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...next[idx], scrap_percent: Number(e.target.value) };
                            setItems(next);
                          }}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs font-mono text-center"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          value={it.issue_method || 'manual'}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...next[idx], issue_method: e.target.value as any };
                            setItems(next);
                          }}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                        >
                          <option value="manual">يدوي</option>
                          <option value="backflush">تلقائي</option>
                        </select>
                      </td>
                      <td className="p-2 text-center">
                        {items.length > 1 && (
                          <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-rose-600">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Operations */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800">عمليات التشغيل والتصنيع (اختياري)</h4>
              <button
                type="button"
                onClick={() =>
                  setOperations((prev) => [
                    ...prev,
                    {
                      operation_seq: prev.length + 1,
                      operation_name: `مرحلة ${prev.length + 1}`,
                      work_center_id: defaultWcId || workCenters[0]?.id || '',
                      setup_minutes: 0,
                      run_minutes_per_unit: 5,
                      labor_cost_per_hour: 0,
                      overhead_cost_per_hour: 0,
                    },
                  ])
                }
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                + إضافة عملية
              </button>
            </div>

            {operations.length > 0 && (
              <div className="rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="p-2 w-14 text-center">#</th>
                      <th className="p-2">اسم العملية</th>
                      <th className="p-2">مركز العمل</th>
                      <th className="p-2 w-24 text-center">إعداد (د)</th>
                      <th className="p-2 w-24 text-center">تشغيل/وحدة (د)</th>
                      <th className="p-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {operations.map((op, idx) => (
                      <tr key={idx}>
                        <td className="p-2">
                          <input
                            type="number"
                            min={1}
                            value={op.operation_seq}
                            onChange={(e) => {
                              const next = [...operations];
                              next[idx] = { ...next[idx], operation_seq: Number(e.target.value) };
                              setOperations(next);
                            }}
                            className="w-full rounded-lg border border-slate-300 p-1.5 text-xs font-mono text-center"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            required
                            value={op.operation_name}
                            onChange={(e) => {
                              const next = [...operations];
                              next[idx] = { ...next[idx], operation_name: e.target.value };
                              setOperations(next);
                            }}
                            className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                          />
                        </td>
                        <td className="p-2">
                          <select
                            value={op.work_center_id || ''}
                            onChange={(e) => {
                              const next = [...operations];
                              next[idx] = { ...next[idx], work_center_id: e.target.value || null };
                              setOperations(next);
                            }}
                            className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                          >
                            <option value="">-- اختر --</option>
                            {workCenters.map((wc) => (
                              <option key={wc.id} value={wc.id}>{wc.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={op.setup_minutes}
                            onChange={(e) => {
                              const next = [...operations];
                              next[idx] = { ...next[idx], setup_minutes: Number(e.target.value) };
                              setOperations(next);
                            }}
                            className="w-full rounded-lg border border-slate-300 p-1.5 text-xs font-mono text-center"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={op.run_minutes_per_unit}
                            onChange={(e) => {
                              const next = [...operations];
                              next[idx] = { ...next[idx], run_minutes_per_unit: Number(e.target.value) };
                              setOperations(next);
                            }}
                            className="w-full rounded-lg border border-slate-300 p-1.5 text-xs font-mono text-center"
                          />
                        </td>
                        <td className="p-2 text-center">
                          <button type="button" onClick={() => setOperations(operations.filter((_, i) => i !== idx))} className="text-rose-600">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ قائمة المواد'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      {selectedBom && (
        <Modal
          isOpen={!!selectedBom}
          onClose={() => setSelectedBom(null)}
          title={`تفاصيل قائمة المواد: ${selectedBom.bom_number}`}
          maxWidth="4xl"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block">المنتج</span>
                <span className="font-bold">{selectedBom.product_name}</span>
              </div>
              <div>
                <span className="text-slate-400 block">تكلفة المواد التقديرية</span>
                <span className="font-mono font-bold">{Number(selectedBom.estimated_material_cost).toLocaleString()} {currency}</span>
              </div>
              <div>
                <span className="text-slate-400 block">العمالة + المصاريف</span>
                <span className="font-mono font-bold">
                  {(Number(selectedBom.estimated_labor_cost) + Number(selectedBom.estimated_overhead_cost)).toLocaleString()} {currency}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">الإجمالي التقديري</span>
                <span className="font-mono font-black text-emerald-700">{Number(selectedBom.estimated_total_cost).toLocaleString()} {currency}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                  <tr>
                    <th className="p-2.5">المكون</th>
                    <th className="p-2.5 text-center">الكمية</th>
                    <th className="p-2.5 text-center">هالك %</th>
                    <th className="p-2.5 text-center">التكلفة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(selectedBom.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2.5 font-bold">{it.component_name} <span className="text-slate-400 font-mono">({it.component_sku})</span></td>
                      <td className="p-2.5 text-center font-mono">{Number(it.quantity)}</td>
                      <td className="p-2.5 text-center font-mono">{Number(it.scrap_percent)}%</td>
                      <td className="p-2.5 text-center font-mono">{Number(it.component_cost_price || 0).toLocaleString()} {currency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
              {selectedBom.status === 'active' && !selectedBom.is_default && canManage && (
                <button type="button" onClick={() => handleAction('setDefault', selectedBom)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-amber-50 text-amber-800 rounded-xl">
                  <Star className="w-3.5 h-3.5" /> تعيين كافتراضي
                </button>
              )}
              {selectedBom.status === 'active' && canManage && (
                <button type="button" onClick={() => handleAction('archive', selectedBom)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-slate-100 text-slate-700 rounded-xl">
                  <Archive className="w-3.5 h-3.5" /> أرشفة
                </button>
              )}
              {canApprove && selectedBom.status === 'draft' && (
                <button type="button" onClick={() => handleAction('activate', selectedBom)} className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-xl">
                  <CheckCircle2 className="w-3.5 h-3.5" /> تفعيل مباشر
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default BomsPage;