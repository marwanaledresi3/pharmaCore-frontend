// pages/projects/SubcontractorBillsPage.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Receipt, Plus, RefreshCw, Send, CheckCircle2, Trash2 } from 'lucide-react';
import { projectsApi } from '../../api/projectsApi';
import type { SubcontractorBill, Subcontractor, Project, ClaimStatus } from '../../types/projects';
import { ModuleGuard } from '../../components/common/ModuleGuard';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { useAuth } from '../../context/AuthContext';
import { Pagination as PaginationType } from '../../types';

export const SubcontractorBillsPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [bills, setBills] = useState<SubcontractorBill[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 15, total: 0, pages: 1 });
  const [statusFilter, setStatusFilter] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [subs, setSubs] = useState<Subcontractor[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [subcontractorId, setSubcontractorId] = useState('');
  const [contractId, setContractId] = useState('');
  const [taxRate, setTaxRate] = useState<number>(0);
  const [otherDeductions, setOtherDeductions] = useState<number>(0);
  const [postNow, setPostNow] = useState(false);
  const [items, setItems] = useState<Array<{ description: string; current_quantity: number; unit_price: number }>>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadLookups = useCallback(async () => {
    try {
      const [pRes, sList, cList] = await Promise.all([
        projectsApi.listProjects({ limit: 100 }),
        projectsApi.listSubcontractors({ is_active: true }),
        projectsApi.listContracts(),
      ]);
      setProjects(pRes.items);
      setSubs(sList);
      setContracts(cList);
    } catch {
      /* ignore */
    }
  }, []);

  const loadBills = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await projectsApi.listBills({
          status: (statusFilter || undefined) as ClaimStatus | undefined,
          page,
          limit: 15,
        });
        setBills(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err.message || 'فشل تحميل مستخلصات مقاولي الباطن');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    loadBills(1);
  }, [loadBills]);

  const matchingContracts = useMemo(
    () =>
      contracts.filter(
        (c) =>
          (!projectId || c.project_id === projectId) &&
          (!subcontractorId || c.subcontractor_id === subcontractorId)
      ),
    [contracts, projectId, subcontractorId]
  );

  const openCreateModal = () => {
    setProjectId(projects[0]?.id || '');
    setSubcontractorId(subs[0]?.id || '');
    setContractId('');
    setTaxRate(0);
    setOtherDeductions(0);
    setPostNow(false);
    setItems([{ description: 'أعمال مقاول باطن منجزة', current_quantity: 1, unit_price: 0 }]);
    setFormError(null);
    setIsCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);
    try {
      const created = await projectsApi.createBill({
        project_id: projectId,
        subcontractor_id: subcontractorId,
        contract_id: contractId || null,
        tax_rate: Number(taxRate) || 0,
        other_deductions: Number(otherDeductions) || 0,
        items: items as any,
      });
      if (postNow && created?.id) {
        await projectsApi.postBill(created.id);
      }
      setIsCreateOpen(false);
      loadBills(1);
    } catch (err: any) {
      setFormError(err.message || 'تعذر حفظ مستخلص مقاول الباطن');
    } finally {
      setFormLoading(false);
    }
  };

  const runBillAction = async (fn: () => Promise<any>, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setActionBusy(true);
    try {
      await fn();
      await loadBills(pagination.page);
    } catch (err: any) {
      window.alert(err.message || 'تعذر تنفيذ الإجراء');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <ModuleGuard moduleCode="projects_contracting" moduleTitle="المشاريع والمقاولات">
      <div dir="rtl" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">مستخلصات مقاولي الباطن</h1>
            <p className="text-xs text-slate-500 mt-1">
              اعتماد وترحيل مستخلصات المقاولين وتحميل تكلفتها على المشروع وإثبات محجوز الضمان وفاتورة المورد
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" />
            مستخلص مقاول باطن
          </button>
        </div>

        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs"
          >
            <option value="">كل الحالات</option>
            <option value="draft">مسودة</option>
            <option value="pending_approval">بانتظار الاعتماد</option>
            <option value="approved">معتمد</option>
            <option value="posted">مرحّل</option>
          </select>
          <button type="button" onClick={() => loadBills(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {error && <ErrorAlert error={error} onRetry={() => loadBills(pagination.page)} />}

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {isLoading ? (
            <LoadingSpinner message="جاري التحميل..." fullHeight />
          ) : bills.length === 0 ? (
            <EmptyState
              title="لا توجد مستخلصات مقاولين"
              description="سجّل مستخلص مقاول باطن لتحميل تكلفته على مركز تكلفة المشروع."
              actionLabel="إضافة مستخلص"
              onAction={openCreateModal}
              icon={<Receipt className="w-8 h-8" />}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="py-3 px-4">رقم المستخلص</th>
                      <th className="py-3 px-4">المشروع</th>
                      <th className="py-3 px-4">مقاول الباطن</th>
                      <th className="py-3 px-4 text-center">إجمالي الأعمال</th>
                      <th className="py-3 px-4 text-center">الضمان المحجوز</th>
                      <th className="py-3 px-4 text-center">صافي المستحق</th>
                      <th className="py-3 px-4 text-center">الحالة</th>
                      <th className="py-3 px-4 text-left">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bills.map((b) => {
                      const curr = b.currency_code || baseCurrency;
                      return (
                        <tr key={b.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-mono font-bold">{b.bill_number}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{b.project_name}</td>
                          <td className="py-3 px-4 text-slate-700">{b.subcontractor_name}</td>
                          <td className="py-3 px-4 text-center font-mono">{Number(b.gross_current_amount).toLocaleString()} {curr}</td>
                          <td className="py-3 px-4 text-center font-mono text-amber-700">{Number(b.retention_amount).toLocaleString()} {curr}</td>
                          <td className="py-3 px-4 text-center font-mono font-black text-emerald-700">{Number(b.net_payable_amount).toLocaleString()} {curr}</td>
                          <td className="py-3 px-4 text-center"><StatusBadge status={b.status} /></td>
                          <td className="py-3 px-4 text-left">
                            <div className="flex justify-end gap-1">
                              {['draft', 'returned_for_edit'].includes(b.status) && (
                                <button
                                  type="button"
                                  disabled={actionBusy}
                                  onClick={() => runBillAction(() => projectsApi.submitBill(b.id))}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold"
                                >
                                  <Send className="w-3 h-3" /> إرسال
                                </button>
                              )}
                              {['draft', 'approved'].includes(b.status) && (
                                <button
                                  type="button"
                                  disabled={actionBusy}
                                  onClick={() =>
                                    runBillAction(
                                      () => projectsApi.postBill(b.id),
                                      'سيتم ترحيل مستخلص مقاول الباطن وإثبات فاتورة المشتريات والقيد. متابعة؟'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                                >
                                  <CheckCircle2 className="w-3 h-3" /> ترحيل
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
              <Pagination pagination={pagination} onPageChange={loadBills} />
            </>
          )}
        </div>

        {/* Create Bill Modal */}
        <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إنشاء مستخلص مقاول باطن" maxWidth="3xl">
          {formError && <ErrorAlert error={formError} className="mb-4" />}
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المشروع *</label>
                <select required value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.project_number} — {p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">مقاول الباطن *</label>
                <select required value={subcontractorId} onChange={(e) => setSubcontractorId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                  {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">العقد (اختياري)</label>
                <select value={contractId} onChange={(e) => setContractId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                  <option value="">بدون عقد محدد</option>
                  {matchingContracts.map((ct) => <option key={ct.id} value={ct.id}>{ct.contract_number} — {ct.title}</option>)}
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-xs font-black text-slate-800">بنود المستخلص</h4>
                <button
                  type="button"
                  onClick={() => setItems((p) => [...p, { description: '', current_quantity: 1, unit_price: 0 }])}
                  className="text-xs font-bold text-emerald-600"
                >
                  + إضافة بند
                </button>
              </div>
              <div className="space-y-2">
                {items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      required
                      placeholder="وصف الأعمال"
                      value={it.description}
                      onChange={(e) => setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))}
                      className="col-span-6 rounded-lg border border-slate-300 p-2 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.001"
                      placeholder="الكمية"
                      value={it.current_quantity}
                      onChange={(e) => setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, current_quantity: Number(e.target.value) } : x)))}
                      className="col-span-2 rounded-lg border border-slate-300 p-2 text-xs font-mono text-center"
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="السعر"
                      value={it.unit_price}
                      onChange={(e) => setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, unit_price: Number(e.target.value) } : x)))}
                      className="col-span-3 rounded-lg border border-slate-300 p-2 text-xs font-mono text-center"
                    />
                    <div className="col-span-1 text-center">
                      {items.length > 1 && (
                        <button type="button" onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">نسبة الضريبة (%)</label>
                <input type="number" min={0} max={100} step="0.01" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">خصومات أخرى</label>
                <input type="number" min={0} step="0.01" value={otherDeductions} onChange={(e) => setOtherDeductions(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
              <input type="checkbox" checked={postNow} onChange={(e) => setPostNow(e.target.checked)} />
              ترحيل المستخلص فوراً
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
              <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
                {formLoading ? 'جاري الحفظ...' : 'حفظ المستخلص'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </ModuleGuard>
  );
};