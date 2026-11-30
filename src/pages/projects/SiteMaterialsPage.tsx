// pages/projects/SiteMaterialsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  PackageMinus,
  Plus,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { projectsApi } from '../../api/projectsApi';
import { productsApi } from '../../api/productsApi';
import { warehousesApi } from '../../api/warehousesApi';
import { Pagination as PaginationType, Product, Warehouse } from '../../types';
import { Project, ProjectMaterialIssue } from '../../types/projects';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const SiteMaterialsPage: React.FC = () => {
  const { hasPermission, isOwner } = useAuth();
  const canIssue = isOwner || hasPermission('projects.materials.issue');

  const [issues, setIssues] = useState<ProjectMaterialIssue[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });

  const [projectFilter, setProjectFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [issueType, setIssueType] = useState<'issue' | 'return'>('issue');
  const [autoPost, setAutoPost] = useState(true);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<Array<{ product_id: string; quantity: number }>>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [pRes, prRes, wRes] = await Promise.all([
        projectsApi.listProjects({ limit: 100 }).catch(() => ({ items: [] })),
        productsApi.list({ limit: 100 }).catch(() => ({ items: [] })),
        warehousesApi.list().catch(() => []),
      ]);
      setProjects(pRes.items || []);
      setProducts((prRes.items || []).filter((p) => p.item_type !== 'service'));
      setWarehouses(Array.isArray(wRes) ? wRes : (wRes as any)?.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await projectsApi.listMaterialIssues({
          project_id: projectFilter || undefined,
          page,
          limit: 20,
        });
        setIssues(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل حركات مواد المواقع');
      } finally {
        setIsLoading(false);
      }
    },
    [projectFilter]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const openCreate = () => {
    setProjectId(projects[0]?.id || '');
    setWarehouseId(warehouses[0]?.id || '');
    setIssueType('issue');
    setAutoPost(true);
    setNotes('');
    setItems([{ product_id: products[0]?.id || '', quantity: 1 }]);
    setFormError(null);
    setIsCreateOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const valid = items.filter((i) => i.product_id && Number(i.quantity) > 0);
    if (!projectId || !warehouseId || valid.length === 0) {
      setFormError('يجب تحديد المشروع والمستودع وصنف واحد على الأقل');
      return;
    }
    setFormLoading(true);
    try {
      await projectsApi.createMaterialIssue({
        project_id: projectId,
        warehouse_id: warehouseId,
        issue_type: issueType,
        auto_post: autoPost,
        notes: notes.trim() || undefined,
        items: valid,
      });
      setIsCreateOpen(false);
      await loadData(1);
    } catch (err: any) {
      setFormError(err?.message || 'فشل حفظ المستند');
    } finally {
      setFormLoading(false);
    }
  };

  const handleCancelIssue = async (id: string) => {
    const reason = window.prompt('أدخل سبب إلغاء إذن الصرف/الإرجاع (اختياري):');
    if (reason === null) return;
    setActionBusy(true);
    try {
      await projectsApi.cancelMaterialIssue(id, reason.trim() || undefined);
      await loadData(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر إلغاء المستند');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <PackageMinus className="w-6 h-6 text-amber-600" />
            صرف وإرجاع مواد المواقع
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            صرف مواد البناء والمستلزمات من المستودعات إلى مواقع المشاريع وتحميلها على مركز تكلفة المشروع
          </p>
        </div>

        {canIssue && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> إذن صرف / إرجاع للموقع
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
          <option value="">كل المشاريع</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.project_number} - {p.name}</option>
          ))}
        </select>

        <button type="button" onClick={() => loadData(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : issues.length === 0 ? (
          <EmptyState
            title="لا توجد أذون صرف مواقع"
            description="سجّل صرف المواد للمشاريع لتحميل تكلفتها آلياً على مركز تكلفة المشروع."
            actionLabel={canIssue ? 'إنشاء إذن صرف' : undefined}
            onAction={canIssue ? openCreate : undefined}
            icon={<PackageMinus className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">الرقم</th>
                    <th className="py-3 px-4">المشروع</th>
                    <th className="py-3 px-4">المستودع</th>
                    <th className="py-3 px-4 text-center">النوع</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {issues.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 px-4 font-mono font-bold">
                        {m.issue_number}
                        <div className="text-[10px] text-slate-400">{String(m.issue_date).slice(0, 10)}</div>
                      </td>
                      <td className="py-3 px-4 font-bold">
                        {m.project_name}
                        {m.journal_entry_number && <div className="text-[10px] font-mono text-emerald-700">قيد: {m.journal_entry_number}</div>}
                      </td>
                      <td className="py-3 px-4">{m.warehouse_name}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${m.issue_type === 'issue' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                          {m.issue_type === 'issue' ? 'صرف للموقع' : 'مرتجع من الموقع'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center"><StatusBadge status={m.status} /></td>
                      <td className="py-3 px-4 text-left">
                        {canIssue && m.status === 'draft' && (
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={async () => {
                                setActionBusy(true);
                                try {
                                  await projectsApi.postMaterialIssue(m.id);
                                  await loadData(pagination.page);
                                } finally {
                                  setActionBusy(false);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3 h-3" /> ترحيل
                            </button>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => handleCancelIssue(m.id)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg disabled:opacity-50"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadData} />
          </>
        )}
      </div>

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إذن صرف / إرجاع مواد للموقع" maxWidth="3xl">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">المشروع *</label>
              <select required value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {projects.map((p) => <option key={p.id} value={p.id}>{p.project_number} - {p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">المستودع *</label>
              <select required value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">نوع الحركة</label>
              <select value={issueType} onChange={(e) => setIssueType(e.target.value as any)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                <option value="issue">صرف مواد للموقع</option>
                <option value="return">مرتجع مواد من الموقع</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700">الأصناف</span>
              <button type="button" onClick={() => setItems((prev) => [...prev, { product_id: products[0]?.id || '', quantity: 1 }])} className="text-xs font-bold text-emerald-600">
                + إضافة صنف
              </button>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  value={it.product_id}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], product_id: e.target.value };
                    setItems(next);
                  }}
                  className="col-span-8 rounded-lg border border-slate-300 p-2 text-xs"
                >
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  value={it.quantity}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], quantity: Number(e.target.value) };
                    setItems(next);
                  }}
                  className="col-span-3 rounded-lg border border-slate-300 p-2 text-xs font-mono text-center"
                />
                <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="col-span-1 text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={autoPost} onChange={(e) => setAutoPost(e.target.checked)} />
            ترحيل فوري للمخزون وحسابات المشروع
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">حفظ</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SiteMaterialsPage;