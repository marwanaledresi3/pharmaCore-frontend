// pages/projects/ProjectsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  HardHat,
  Plus,
  Eye,
  RefreshCw,
  Search,
  CheckCircle2,
  TrendingUp,
  Layers,
  FileSpreadsheet,
  FilePlus2,
  ClipboardCheck,
  Trash2,
  Send,
} from 'lucide-react';
import { projectsApi } from '../../api/projectsApi';
import { customersApi } from '../../api/customersApi';
import { warehousesApi } from '../../api/warehousesApi';
import { Pagination as PaginationType, Warehouse } from '../../types';
import {
  PROJECT_TYPE_LABELS,
  Project,
  ProjectFinancialSummary,
  ProjectStatus,
  ProjectType,
} from '../../types/projects';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const ProjectsPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManage = isOwner || hasPermission('projects.manage');
  const canManageVOs = isOwner || hasPermission('projects.variation_orders');
  const currency = company?.currency_code || 'YER';

  const [projects, setProjects] = useState<Project[]>([]);
  const [finSummaries, setFinSummaries] = useState<ProjectFinancialSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  const [statusFilter, setStatusFilter] = useState<'' | ProjectStatus>('');
  const [typeFilter, setTypeFilter] = useState<'' | ProjectType>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create Project Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createDetails, setCreateDetails] = useState<any[] | undefined>(undefined);
  const [name, setName] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('construction');
  const [customerId, setCustomerId] = useState('');
  const [siteWhId, setSiteWhId] = useState('');
  const [contractVal, setContractVal] = useState<string>('0');
  const [budgetCost, setBudgetCost] = useState<string>('0');
  const [advPct, setAdvPct] = useState<string>('0');
  const [retPct, setRetPct] = useState<string>('10');
  const [startDate, setStartDate] = useState('');
  const [expectedEnd, setExpectedEnd] = useState('');
  const [location, setLocation] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Project Workspace Modal (used right after creating a project if desired)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'summary' | 'phases' | 'boq' | 'vos' | 'logs'>('summary');

  // Sub-forms
  const [phaseCode, setPhaseCode] = useState('');
  const [phaseName, setPhaseName] = useState('');
  const [phaseWeight, setPhaseWeight] = useState('0');
  const [phaseBudget, setPhaseBudget] = useState('0');

  const [boqCode, setBoqCode] = useState('');
  const [boqDesc, setBoqDesc] = useState('');
  const [boqUnitName, setBoqUnitName] = useState('متر مربع');
  const [boqQty, setBoqQty] = useState('1');
  const [boqPrice, setBoqPrice] = useState('0');
  const [boqEstCost, setBoqEstCost] = useState('0');

  const [voTitle, setVoTitle] = useState('');
  const [voAmount, setVoAmount] = useState('0');
  const [voDays, setVoDays] = useState('0');

  const [logPct, setLogPct] = useState('0');
  const [logSummary, setLogSummary] = useState('');

  const loadRefs = useCallback(async () => {
    try {
      const [cRes, wRes] = await Promise.all([
        customersApi.list({ limit: 100 }).catch(() => ({ items: [] })),
        warehousesApi.list().catch(() => []),
      ]);
      setCustomers(cRes.items || []);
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
        const [pRes, fRes] = await Promise.all([
          projectsApi.listProjects({
            status: statusFilter || undefined,
            project_type: typeFilter || undefined,
            search: search.trim() || undefined,
            page,
            limit: 20,
          }),
          projectsApi.getFinancialSummary().catch(() => []),
        ]);
        setProjects(pRes.items);
        setPagination(pRes.pagination);
        setFinSummaries(fRes);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل المشاريع');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, typeFilter, search]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const openProjectDetail = (projectId: string) => {
    window.dispatchEvent(
      new CustomEvent('onix:navigate-tab', {
        detail: { tab: 'project-detail', projectId },
      })
    );
  };

  const refreshSelected = async (id: string) => {
    const full = await projectsApi.getProject(id);
    setSelectedProject(full);
    await loadData(pagination.page);
  };

  const runWorkspaceAction = async (fn: () => Promise<void>) => {
    setActionBusy(true);
    try {
      await fn();
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ العملية');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!name.trim()) {
      setCreateError('اسم المشروع مطلوب');
      return;
    }
    setCreateLoading(true);
    setCreateError(null);
setCreateDetails(undefined);
    try {
      const created = await projectsApi.createProject({
        name: name.trim(),
        project_type: projectType,
        customer_id: customerId || undefined,
        site_warehouse_id: siteWhId || undefined,
        original_contract_value: Number(contractVal || 0),
        estimated_budget_cost: Number(budgetCost || 0),
        advance_payment_percent: Number(advPct || 0),
        retention_percent: Number(retPct || 10),
        start_date: startDate || undefined,
        expected_end_date: expectedEnd || undefined,
        location: location.trim() || undefined,
      } as Partial<Project>);
      setIsCreateOpen(false);
      await loadData(1);
      if (created?.id) {
        openProjectDetail(created.id);
      }
    } catch (err: any) {
      setCreateError(err?.message || 'فشل إنشاء المشروع');
      if (Array.isArray(err?.details)) {
        setCreateDetails(err.details);
      }
    } finally {
      setCreateLoading(false);
    }
  };

  const handleAddPhase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    await runWorkspaceAction(async () => {
      await projectsApi.addPhase(selectedProject.id, {
        phase_code: phaseCode.trim(),
        name: phaseName.trim(),
        weight_percent: Number(phaseWeight || 0),
        budget_amount: Number(phaseBudget || 0),
      });
      setPhaseCode('');
      setPhaseName('');
      await refreshSelected(selectedProject.id);
    });
  };

  const handleAddBoq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    await runWorkspaceAction(async () => {
      await projectsApi.addBoqItem(selectedProject.id, {
        item_code: boqCode.trim(),
        description: boqDesc.trim(),
        unit_name: boqUnitName.trim(),
        contract_quantity: Number(boqQty || 1),
        unit_price: Number(boqPrice || 0),
        estimated_unit_cost: Number(boqEstCost || 0),
      });
      setBoqCode('');
      setBoqDesc('');
      await refreshSelected(selectedProject.id);
    });
  };

  const handleAddVo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    await runWorkspaceAction(async () => {
      await projectsApi.createVariationOrder(selectedProject.id, {
        title: voTitle.trim(),
        amount_delta: Number(voAmount || 0),
        days_delta: Number(voDays || 0),
      });
      setVoTitle('');
      setVoAmount('0');
      setVoDays('0');
      await refreshSelected(selectedProject.id);
    });
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    await runWorkspaceAction(async () => {
      await projectsApi.addProgressLog(selectedProject.id, {
        completion_percent: Number(logPct || 0),
        work_summary: logSummary.trim(),
      });
      setLogSummary('');
      await refreshSelected(selectedProject.id);
    });
  };

  const totals = finSummaries.reduce(
    (acc, r) => {
      acc.revised += Number(r.revised_contract_value || 0);
      acc.revenue += Number(r.actual_revenue || 0);
      acc.cost += Number(r.actual_cost || 0);
      acc.profit += Number(r.actual_profit || 0);
      return acc;
    },
    { revised: 0, revenue: 0, cost: 0, profit: 0 }
  );

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <HardHat className="w-6 h-6 text-amber-600" />
            إدارة المشاريع وعقود المقاولات
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            متابعة المشاريع، المراحل، جداول الكميات (BOQ)، أوامر التغيير، والأرباح والخسائر الفعلية
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setName('');
              setCustomerId(customers[0]?.id || '');
              setSiteWhId(warehouses.find((w) => w.warehouse_type === 'site')?.id || '');
              setCreateError(null);
              setIsCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> مشروع جديد
          </button>
        )}
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-[11px] font-bold text-slate-500 block mb-1">إجمالي قيمة العقود المعدلة</span>
          <span className="text-xl font-black font-mono text-slate-900">{totals.revised.toLocaleString()} {currency}</span>
        </div>
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <span className="text-[11px] font-bold text-indigo-800 block mb-1">الإيرادات الفعلية المرحلة</span>
          <span className="text-xl font-black font-mono text-indigo-700">{totals.revenue.toLocaleString()} {currency}</span>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <span className="text-[11px] font-bold text-amber-800 block mb-1">التكاليف الفعلية المرحلة</span>
          <span className="text-xl font-black font-mono text-amber-800">{totals.cost.toLocaleString()} {currency}</span>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
          <span className="text-[11px] font-bold text-emerald-800 block mb-1">صافي ربح المشاريع</span>
          <span className={`text-xl font-black font-mono ${totals.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {totals.profit.toLocaleString()} {currency}
          </span>
        </div>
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
              placeholder="بحث برقم المشروع أو الاسم..."
              className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-56"
            />
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل الأنواع</option>
            {Object.entries(PROJECT_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل الحالات</option>
            <option value="draft">مسودة</option>
            <option value="active">نشط</option>
            <option value="on_hold">متوقف مؤقتاً</option>
            <option value="completed">مكتمل</option>
            <option value="closed">مغلق</option>
          </select>
        </div>

        <button type="button" onClick={() => loadData(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل المشاريع..." fullHeight />
        ) : projects.length === 0 ? (
          <EmptyState
            title="لا توجد مشاريع مسجلة"
            description="أنشئ مشروعك الأول لإدارة المقايسات والمستخلصات ومقاولي الباطن."
            actionLabel={canManage ? 'إنشاء مشروع' : undefined}
            onAction={canManage ? () => setIsCreateOpen(true) : undefined}
            icon={<HardHat className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم المشروع</th>
                    <th className="py-3 px-4">المشروع / العميل</th>
                    <th className="py-3 px-4 text-center">قيمة العقد المعدلة</th>
                    <th className="py-3 px-4 text-center">نسبة الإنجاز</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">مساحة العمل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {p.project_number}
                        {p.cost_center_code && (
                          <div className="text-[10px] text-slate-400">مركز تكلفة: {p.cost_center_code}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{p.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {p.customer_name || 'مشروع داخلي'} • {PROJECT_TYPE_LABELS[p.project_type]}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-black text-emerald-700">
                        {Number(p.revised_contract_value || 0).toLocaleString()} {p.currency_code || currency}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="font-mono font-bold">{Number(p.completion_percent)}%</div>
                        <div className="w-24 h-1.5 bg-slate-200 rounded-full mx-auto mt-1 overflow-hidden">
                          <div className="h-full bg-amber-500" style={{ width: `${Number(p.completion_percent)}%` }} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center"><StatusBadge status={p.status} /></td>
                      <td className="py-3.5 px-4 text-left">
                        <button
                          type="button"
                          onClick={() => openProjectDetail(p.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                        >
                          <Eye className="w-3.5 h-3.5" /> فتح المشروع
                        </button>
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

      {/* Create Project Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إنشاء مشروع / عقد مقاولات جديد" maxWidth="4xl">
        {createError && <ErrorAlert error={createError} details={createDetails} className="mb-4" />}
        {createError && <ErrorAlert error={createError} className="mb-4" />}
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم المشروع *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع المشروع</label>
              <select value={projectType} onChange={(e) => setProjectType(e.target.value as ProjectType)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                {Object.entries(PROJECT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">العميل / المالك</label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- مشروع داخلي / بدون عميل --</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مستودع الموقع (اختياري)</label>
              <select value={siteWhId} onChange={(e) => setSiteWhId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- بدون --</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">قيمة العقد الأصلية ({currency})</label>
              <input type="number" step="0.01" min="0" value={contractVal} onChange={(e) => setContractVal(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الموازنة التقديرية للتكلفة</label>
              <input type="number" step="0.01" min="0" value={budgetCost} onChange={(e) => setBudgetCost(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">استرداد الدفعة المقدمة %</label>
              <input type="number" step="0.1" min="0" max="100" value={advPct} onChange={(e) => setAdvPct(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">محجوز الضمان %</label>
              <input type="number" step="0.1" min="0" max="100" value={retPct} onChange={(e) => setRetPct(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ البدء</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الانتهاء المتوقع</label>
              <input type="date" value={expectedEnd} onChange={(e) => setExpectedEnd(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الموقع</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={createLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {createLoading ? 'جاري الإنشاء...' : 'حفظ المشروع'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Project Workspace Modal */}
      {selectedProject && (
        <Modal
          isOpen={!!selectedProject}
          onClose={() => setSelectedProject(null)}
          title={`${selectedProject.project_number} — ${selectedProject.name}`}
          maxWidth="5xl"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'summary', label: 'الملخص المالي', icon: <TrendingUp className="w-3.5 h-3.5" /> },
                  { id: 'phases', label: `المراحل (${selectedProject.phases?.length || 0})`, icon: <Layers className="w-3.5 h-3.5" /> },
                  { id: 'boq', label: `جدول الكميات BOQ (${selectedProject.boq_items?.length || 0})`, icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
                  { id: 'vos', label: `أوامر التغيير (${selectedProject.variation_orders?.length || 0})`, icon: <FilePlus2 className="w-3.5 h-3.5" /> },
                  { id: 'logs', label: `نسب الإنجاز (${selectedProject.progress_logs?.length || 0})`, icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWorkspaceTab(t.id as any)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      workspaceTab === t.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>

              {canManage && selectedProject.status === 'draft' && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    runWorkspaceAction(async () => {
                      const updated = await projectsApi.activateProject(selectedProject.id);
                      setSelectedProject(updated);
                      await loadData(pagination.page);
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-xl disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> تفعيل المشروع
                </button>
              )}
            </div>

            {/* Tab 1: Financial Summary */}
            {workspaceTab === 'summary' && selectedProject.financial_summary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">قيمة العقد المعدلة</span>
                  <span className="text-base font-black font-mono">{Number(selectedProject.financial_summary.revised_contract_value).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">الموازنة التقديرية للتكلفة</span>
                  <span className="text-base font-black font-mono">{Number(selectedProject.financial_summary.estimated_budget_cost).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                  <span className="text-indigo-800 block">الإيراد الفعلي (GL)</span>
                  <span className="text-base font-black font-mono text-indigo-700">{Number(selectedProject.financial_summary.actual_revenue).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-amber-800 block">التكلفة الفعلية (GL)</span>
                  <span className="text-base font-black font-mono text-amber-800">{Number(selectedProject.financial_summary.actual_cost).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-emerald-800 block">الربح الفعلي</span>
                  <span className="text-base font-black font-mono text-emerald-700">{Number(selectedProject.financial_summary.actual_profit).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">المتبقي من الموازنة</span>
                  <span className="text-base font-black font-mono">{Number(selectedProject.financial_summary.remaining_budget).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">ضمان أعمال لدى العميل</span>
                  <span className="text-base font-black font-mono">{Number(selectedProject.financial_summary.customer_retention_held).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">ضمان أعمال مقاولي الباطن</span>
                  <span className="text-base font-black font-mono">{Number(selectedProject.financial_summary.subcontractor_retention_held).toLocaleString()} {currency}</span>
                </div>
              </div>
            )}

            {/* Tab 2: Phases */}
            {workspaceTab === 'phases' && (
              <div className="space-y-3">
                {canManage && (
                  <form onSubmit={handleAddPhase} className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                    <input type="text" required placeholder="كود المرحلة" value={phaseCode} onChange={(e) => setPhaseCode(e.target.value)} className="rounded-lg border border-slate-300 p-2 font-mono" />
                    <input type="text" required placeholder="اسم المرحلة" value={phaseName} onChange={(e) => setPhaseName(e.target.value)} className="sm:col-span-2 rounded-lg border border-slate-300 p-2" />
                    <input type="number" step="0.1" placeholder="الوزن %" value={phaseWeight} onChange={(e) => setPhaseWeight(e.target.value)} className="rounded-lg border border-slate-300 p-2 font-mono" />
                    <button type="submit" disabled={actionBusy} className="px-3 py-2 bg-emerald-600 text-white font-bold rounded-lg disabled:opacity-50">+ إضافة مرحلة</button>
                  </form>
                )}
                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr>
                        <th className="p-2.5">الكود</th>
                        <th className="p-2.5">المرحلة</th>
                        <th className="p-2.5 text-center">الوزن %</th>
                        <th className="p-2.5 text-center">الإنجاز %</th>
                        <th className="p-2.5 text-center">الحالة</th>
                        {canManage && <th className="p-2.5 w-10"></th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedProject.phases || []).map((ph) => (
                        <tr key={ph.id}>
                          <td className="p-2.5 font-mono font-bold">{ph.phase_code}</td>
                          <td className="p-2.5 font-bold">{ph.name}</td>
                          <td className="p-2.5 text-center font-mono">{ph.weight_percent}%</td>
                          <td className="p-2.5 text-center font-mono">{ph.completion_percent}%</td>
                          <td className="p-2.5 text-center"><StatusBadge status={ph.status} /></td>
                          {canManage && (
                            <td className="p-2.5 text-center">
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() =>
                                  runWorkspaceAction(async () => {
                                    await projectsApi.deletePhase(selectedProject.id, ph.id);
                                    await refreshSelected(selectedProject.id);
                                  })
                                }
                                className="text-rose-600 disabled:opacity-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 3: BOQ */}
            {workspaceTab === 'boq' && (
              <div className="space-y-3">
                {canManage && (
                  <form onSubmit={handleAddBoq} className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                    <input type="text" required placeholder="كود البند" value={boqCode} onChange={(e) => setBoqCode(e.target.value)} className="rounded-lg border border-slate-300 p-2 font-mono" />
                    <input type="text" required placeholder="وصف البند" value={boqDesc} onChange={(e) => setBoqDesc(e.target.value)} className="sm:col-span-2 rounded-lg border border-slate-300 p-2" />
                    <input type="text" placeholder="الوحدة" value={boqUnitName} onChange={(e) => setBoqUnitName(e.target.value)} className="rounded-lg border border-slate-300 p-2" />
                    <input type="number" step="0.001" min="0.001" required placeholder="الكمية" value={boqQty} onChange={(e) => setBoqQty(e.target.value)} className="rounded-lg border border-slate-300 p-2 font-mono" />
                    <div className="flex gap-1">
                      <input type="number" step="0.01" min="0" required placeholder="السعر" value={boqPrice} onChange={(e) => setBoqPrice(e.target.value)} className="w-full rounded-lg border border-slate-300 p-2 font-mono" />
                      <button type="submit" disabled={actionBusy} className="px-3 bg-emerald-600 text-white font-bold rounded-lg disabled:opacity-50">+</button>
                    </div>
                  </form>
                )}
                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr>
                        <th className="p-2.5">الكود</th>
                        <th className="p-2.5">الوصف</th>
                        <th className="p-2.5 text-center">الكمية التعاقدية</th>
                        <th className="p-2.5 text-center">المفوتر</th>
                        <th className="p-2.5 text-center">سعر الوحدة</th>
                        <th className="p-2.5 text-center">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedProject.boq_items || []).map((it) => (
                        <tr key={it.id}>
                          <td className="p-2.5 font-mono font-bold">{it.item_code}</td>
                          <td className="p-2.5 font-bold">{it.description} <span className="text-slate-400">({it.unit_name})</span></td>
                          <td className="p-2.5 text-center font-mono">{Number(it.contract_quantity)}</td>
                          <td className="p-2.5 text-center font-mono text-emerald-700 font-bold">{Number(it.billed_quantity)}</td>
                          <td className="p-2.5 text-center font-mono">{Number(it.unit_price).toLocaleString()}</td>
                          <td className="p-2.5 text-center font-mono font-black">{Number(it.total_contract_amount).toLocaleString()} {currency}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 4: Variation Orders */}
            {workspaceTab === 'vos' && (
              <div className="space-y-3">
                {canManageVOs && (
                  <form onSubmit={handleAddVo} className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                    <input type="text" required placeholder="عنوان أمر التغيير / الملحق" value={voTitle} onChange={(e) => setVoTitle(e.target.value)} className="sm:col-span-2 rounded-lg border border-slate-300 p-2" />
                    <input type="number" step="0.01" required placeholder="الأثر المالي (+/-)" value={voAmount} onChange={(e) => setVoAmount(e.target.value)} className="rounded-lg border border-slate-300 p-2 font-mono" />
                    <input type="number" placeholder="أيام إضافية (+/-)" value={voDays} onChange={(e) => setVoDays(e.target.value)} className="rounded-lg border border-slate-300 p-2 font-mono" />
                    <button type="submit" disabled={actionBusy} className="px-3 py-2 bg-indigo-600 text-white font-bold rounded-lg disabled:opacity-50">+ إضافة ملحق</button>
                  </form>
                )}
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  {(selectedProject.variation_orders || []).map((vo) => (
                    <div key={vo.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold">{vo.vo_number}</span> — <span className="font-bold">{vo.title}</span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          الأثر المالي: <span className="font-mono font-bold">{Number(vo.amount_delta).toLocaleString()} {currency}</span> • الأيام: {vo.days_delta}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={vo.status} />
                        {canManageVOs && ['draft', 'returned_for_edit'].includes(vo.status) && (
                          <>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                runWorkspaceAction(async () => {
                                  await projectsApi.submitVariationOrder(vo.id);
                                  await refreshSelected(selectedProject.id);
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 text-white rounded-lg font-bold disabled:opacity-50"
                            >
                              <Send className="w-3 h-3" /> إرسال للموافقة
                            </button>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                runWorkspaceAction(async () => {
                                  await projectsApi.approveVariationOrder(vo.id);
                                  await refreshSelected(selectedProject.id);
                                })
                              }
                              className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-bold disabled:opacity-50"
                            >
                              اعتماد مباشر
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 5: Progress Logs */}
            {workspaceTab === 'logs' && (
              <div className="space-y-3">
                {canManage && (
                  <form onSubmit={handleAddLog} className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                    <input type="number" step="0.1" min="0" max="100" required placeholder="نسبة الإنجاز %" value={logPct} onChange={(e) => setLogPct(e.target.value)} className="rounded-lg border border-slate-300 p-2 font-mono" />
                    <input type="text" required placeholder="ملخص الأعمال المنجزة..." value={logSummary} onChange={(e) => setLogSummary(e.target.value)} className="sm:col-span-2 rounded-lg border border-slate-300 p-2" />
                    <button type="submit" disabled={actionBusy} className="px-3 py-2 bg-emerald-600 text-white font-bold rounded-lg disabled:opacity-50">+ تسجيل إنجاز</button>
                  </form>
                )}
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  {(selectedProject.progress_logs || []).map((lg) => (
                    <div key={lg.id} className="p-3 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-slate-400 ml-2">{String(lg.log_date).slice(0, 10)}</span>
                        <span className="font-bold text-slate-900">{lg.work_summary}</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono font-bold">
                        {lg.completion_percent}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ProjectsPage;