// pages/projects/ProjectDetailPage.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowRight,
  Layers,
  ListChecks,
  FileDiff,
  PackageMinus,
  Plus,
  CheckCircle2,
  Send,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { projectsApi } from '../../api/projectsApi';
import { request, normalizeList } from '../../api/client';
import type { Project, ProjectBoqItem, ProjectMaterialIssue } from '../../types/projects';
import { ModuleGuard } from '../../components/common/ModuleGuard';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { useAuth } from '../../context/AuthContext';

type ProjectTab = 'phases' | 'boq' | 'vo' | 'materials';

interface ProjectDetailPageProps {
  projectIdOverride?: string;
}

interface ProductOption {
  id: string;
  sku: string;
  name: string;
}

interface WarehouseOption {
  id: string;
  name: string;
}

const navigateToTab = (tab: string) => {
  window.dispatchEvent(new CustomEvent('onix:navigate-tab', { detail: { tab } }));
};

export const ProjectDetailPage: React.FC<ProjectDetailPageProps> = ({ projectIdOverride }) => {
  const { id: routeId } = useParams<{ id: string }>();
  const id = projectIdOverride || routeId;
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [project, setProject] = useState<Project | null>(null);
  const [boqItems, setBoqItems] = useState<ProjectBoqItem[]>([]);
  const [materialIssues, setMaterialIssues] = useState<ProjectMaterialIssue[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);

  const [activeTab, setActiveTab] = useState<ProjectTab>('phases');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<boolean>(false);

  // Modal: Phase
  const [isPhaseOpen, setIsPhaseOpen] = useState<boolean>(false);
  const [phaseCode, setPhaseCode] = useState<string>('');
  const [phaseName, setPhaseName] = useState<string>('');
  const [phaseBudget, setPhaseBudget] = useState<number>(0);

  // Modal: Progress Log
  const [isProgressOpen, setIsProgressOpen] = useState<boolean>(false);
  const [logPhaseId, setLogPhaseId] = useState<string>('');
  const [logPercent, setLogPercent] = useState<number>(0);
  const [logSummary, setLogSummary] = useState<string>('');
  const [logRisks, setLogRisks] = useState<string>('');

  // Modal: BOQ Item
  const [isBoqOpen, setIsBoqOpen] = useState<boolean>(false);
  const [boqCode, setBoqCode] = useState<string>('');
  const [boqDesc, setBoqDesc] = useState<string>('');
  const [boqUnitName, setBoqUnitName] = useState<string>('م3');
  const [boqQty, setBoqQty] = useState<number>(1);
  const [boqPrice, setBoqPrice] = useState<number>(0);
  const [boqEstCost, setBoqEstCost] = useState<number>(0);
  const [boqPhaseId, setBoqPhaseId] = useState<string>('');

  // Modal: Variation Order
  const [isVoOpen, setIsVoOpen] = useState<boolean>(false);
  const [voTitle, setVoTitle] = useState<string>('');
  const [voAmountDelta, setVoAmountDelta] = useState<number>(0);
  const [voDaysDelta, setVoDaysDelta] = useState<number>(0);
  const [voDesc, setVoDesc] = useState<string>('');
  const [voApproveNow, setVoApproveNow] = useState<boolean>(true);

  // Modal: Material Issue
  const [isMatOpen, setIsMatOpen] = useState<boolean>(false);
  const [matWarehouseId, setMatWarehouseId] = useState<string>('');
  const [matIssueType, setMatIssueType] = useState<'issue' | 'return'>('issue');
  const [matProductId, setMatProductId] = useState<string>('');
  const [matQty, setMatQty] = useState<number>(1);
  const [matNotes, setMatNotes] = useState<string>('');

  const loadAll = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const [proj, boq, issuesRes, prodList, whList] = await Promise.all([
        projectsApi.getProject(id),
        projectsApi.listBoq(id),
        projectsApi.listMaterialIssues({ project_id: id, limit: 50 }),
        request('/products', { params: { is_active: true, limit: 100 } }).then(
          (r) => normalizeList<ProductOption>(r).items
        ),
        request('/warehouses').then((r) => normalizeList<WarehouseOption>(r).items),
      ]);
      setProject(proj);
      setBoqItems(boq);
      setMaterialIssues(issuesRes.items);
      setProducts(prodList);
      setWarehouses(whList);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل تفاصيل المشروع');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runAction = async (fn: () => Promise<unknown>) => {
    setActionBusy(true);
    try {
      await fn();
      await loadAll();
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ العملية');
    } finally {
      setActionBusy(false);
    }
  };

  if (isLoading) {
    return (
      <ModuleGuard moduleCode="projects_contracting" moduleTitle="المشاريع والمقاولات">
        <LoadingSpinner message="جاري تحميل بيانات المشروع..." fullHeight />
      </ModuleGuard>
    );
  }

  if (error || !project) {
    return (
      <ModuleGuard moduleCode="projects_contracting" moduleTitle="المشاريع والمقاولات">
        <div dir="rtl" className="space-y-4">
          <ErrorAlert error={error || 'المشروع غير موجود'} onRetry={loadAll} />
          <button
            type="button"
            onClick={() => navigateToTab('prj-projects')}
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700"
          >
            <ArrowRight className="w-4 h-4" /> العودة للمشاريع
          </button>
        </div>
      </ModuleGuard>
    );
  }

  const curr = project.currency_code || baseCurrency;
  const fs = project.financial_summary;
  const actualProfit = Number(fs?.actual_profit || 0);

  return (
    <ModuleGuard moduleCode="projects_contracting" moduleTitle="المشاريع والمقاولات">
      <div dir="rtl" className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => navigateToTab('prj-projects')}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-emerald-700"
            >
              <ArrowRight className="w-3.5 h-3.5" /> العودة إلى قائمة المشاريع
            </button>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-black text-slate-900">{project.name}</h1>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700">
                {project.project_number}
              </span>
              <StatusBadge status={project.status} />
            </div>
            <p className="text-xs text-slate-500">
              العميل: {project.customer_name || 'مشروع داخلي'} | مركز التكلفة:{' '}
              {project.cost_center_code
                ? `${project.cost_center_code} - ${project.cost_center_name}`
                : '—'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              aria-label="تحديث بيانات المشروع"
              className="p-2 text-slate-500 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateToTab('prj-claims')}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs transition"
            >
              إصدار مستخلص عميل
            </button>
            {project.status === 'draft' && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => runAction(() => projectsApi.activateProject(project.id))}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 rounded-xl shadow-xs transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" /> تفعيل المشروع
              </button>
            )}
          </div>
        </div>

        {/* Financial KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500">قيمة العقد المعدلة</div>
            <div className="text-lg font-black font-mono text-slate-900 mt-1">
              {Number(project.revised_contract_value || 0).toLocaleString()} {curr}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              الأصل: {Number(project.original_contract_value || 0).toLocaleString()} | ملاحق:{' '}
              {Number(project.variation_orders_value || 0).toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500">المفوتر والمحجوز للضمان</div>
            <div className="text-lg font-black font-mono text-blue-700 mt-1">
              {Number(fs?.billed_gross || 0).toLocaleString()} {curr}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              محجوز الضمان لدى العميل: {Number(fs?.customer_retention_held || 0).toLocaleString()}{' '}
              {curr}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500">التكلفة الفعلية / الميزانية</div>
            <div className="text-lg font-black font-mono text-rose-600 mt-1">
              {Number(fs?.actual_cost || 0).toLocaleString()} {curr}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              المتبقي من الميزانية: {Number(fs?.remaining_budget || 0).toLocaleString()} {curr}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500">صافي الربح ونسبة الإنجاز</div>
            <div
              className={`text-lg font-black font-mono mt-1 ${
                actualProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {actualProfit.toLocaleString()} {curr}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              نسبة الإنجاز الكلية:{' '}
              <span className="font-bold font-mono">{project.completion_percent}%</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
          {[
            { id: 'phases', label: 'المراحل وتقارير الإنجاز', icon: <Layers className="w-4 h-4" /> },
            {
              id: 'boq',
              label: `جدول الكميات BOQ (${boqItems.length})`,
              icon: <ListChecks className="w-4 h-4" />,
            },
            {
              id: 'vo',
              label: `أوامر التغيير (${project.variation_orders?.length || 0})`,
              icon: <FileDiff className="w-4 h-4" />,
            },
            {
              id: 'materials',
              label: `صرف مواد الموقع (${materialIssues.length})`,
              icon: <PackageMinus className="w-4 h-4" />,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as ProjectTab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: Phases & Progress Logs */}
        {activeTab === 'phases' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">مراحل المشروع (WBS)</h3>
                <button
                  type="button"
                  onClick={() => {
                    setPhaseCode('');
                    setPhaseName('');
                    setPhaseBudget(0);
                    setIsPhaseOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> إضافة مرحلة
                </button>
              </div>
              {(project.phases || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">لم تُضف مراحل بعد</p>
              ) : (
                <div className="space-y-2.5">
                  {(project.phases || []).map((ph) => (
                    <div key={ph.id} className="rounded-xl border border-slate-200 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          <span className="font-mono text-slate-500 ml-1">{ph.phase_code}</span>
                          {ph.name}
                        </span>
                        <StatusBadge status={ph.status} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          الميزانية: {Number(ph.budget_amount || 0).toLocaleString()} {curr}
                        </span>
                        <span className="font-mono font-bold text-emerald-700">
                          {ph.completion_percent}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">تقارير الإنجاز الميدانية</h3>
                <button
                  type="button"
                  onClick={() => {
                    setLogPhaseId('');
                    setLogPercent(Number(project.completion_percent || 0));
                    setLogSummary('');
                    setLogRisks('');
                    setIsProgressOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> تسجيل تقرير إنجاز
                </button>
              </div>
              {(project.progress_logs || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">لا توجد تقارير إنجاز مسجلة</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {(project.progress_logs || []).map((lg: any) => (
                    <div key={lg.id} className="rounded-xl border border-slate-200 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-slate-500">
                          {String(lg.log_date).slice(0, 10)}
                        </span>
                        <span className="font-mono font-black text-emerald-700">
                          {lg.completion_percent}%
                        </span>
                      </div>
                      {lg.phase_name && (
                        <div className="text-[10px] font-bold text-blue-600">
                          المرحلة: {lg.phase_name}
                        </div>
                      )}
                      <p className="text-slate-800">{lg.work_summary}</p>
                      {lg.issues_and_risks && (
                        <p className="text-[11px] text-rose-600">
                          ملاحظات/عوائق: {lg.issues_and_risks}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: BOQ */}
        {activeTab === 'boq' && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="text-sm font-black text-slate-900">جدول الكميات والمقايسات (BOQ)</h3>
              <button
                type="button"
                onClick={() => {
                  setBoqCode(`B-${boqItems.length + 1}`);
                  setBoqDesc('');
                  setBoqUnitName('م3');
                  setBoqQty(1);
                  setBoqPrice(0);
                  setBoqEstCost(0);
                  setBoqPhaseId('');
                  setIsBoqOpen(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة بند BOQ
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3">الكود</th>
                    <th className="p-3">الوصف</th>
                    <th className="p-3 text-center">الوحدة</th>
                    <th className="p-3 text-center">كمية العقد</th>
                    <th className="p-3 text-center">سعر الوحدة</th>
                    <th className="p-3 text-center">إجمالي العقد</th>
                    <th className="p-3 text-center">المفوتر</th>
                    <th className="p-3 text-left">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {boqItems.map((b) => (
                    <tr key={b.id}>
                      <td className="p-3 font-mono font-bold">{b.item_code}</td>
                      <td className="p-3 font-semibold text-slate-800">{b.description}</td>
                      <td className="p-3 text-center">{b.unit_name || '—'}</td>
                      <td className="p-3 text-center font-mono">{b.contract_quantity}</td>
                      <td className="p-3 text-center font-mono">
                        {Number(b.unit_price).toLocaleString()}
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-emerald-700">
                        {Number(b.total_contract_amount).toLocaleString()}
                      </td>
                      <td className="p-3 text-center font-mono">{b.billed_quantity}</td>
                      <td className="p-3 text-left">
                        <button
                          type="button"
                          onClick={() => runAction(() => projectsApi.deleteBoqItem(project.id, b.id))}
                          aria-label={`حذف البند ${b.item_code}`}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Variation Orders */}
        {activeTab === 'vo' && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="text-sm font-black text-slate-900">أوامر التغيير والملاحق</h3>
              <button
                type="button"
                onClick={() => {
                  setVoTitle('');
                  setVoAmountDelta(0);
                  setVoDaysDelta(0);
                  setVoDesc('');
                  setVoApproveNow(false);
                  setIsVoOpen(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> أمر تغيير جديد
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3">الرقم</th>
                    <th className="p-3">العنوان</th>
                    <th className="p-3 text-center">الأثر المالي</th>
                    <th className="p-3 text-center">الأثر الزمني (أيام)</th>
                    <th className="p-3 text-center">الحالة</th>
                    <th className="p-3 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(project.variation_orders || []).map((vo: any) => (
                    <tr key={vo.id}>
                      <td className="p-3 font-mono font-bold">{vo.vo_number}</td>
                      <td className="p-3 font-bold text-slate-800">{vo.title}</td>
                      <td className="p-3 text-center font-mono font-bold">
                        {Number(vo.amount_delta).toLocaleString()} {curr}
                      </td>
                      <td className="p-3 text-center font-mono">{vo.days_delta}</td>
                      <td className="p-3 text-center">
                        <StatusBadge status={vo.status} />
                      </td>
                      <td className="p-3 text-left">
                        <div className="flex justify-end gap-1">
                          {vo.status === 'draft' && (
                            <>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() =>
                                  runAction(() => projectsApi.submitVariationOrder(vo.id))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 text-blue-700 font-bold"
                              >
                                <Send className="w-3 h-3" /> إرسال
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() =>
                                  runAction(() => projectsApi.approveVariationOrder(vo.id))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-bold"
                              >
                                <CheckCircle2 className="w-3 h-3" /> اعتماد
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: Site Material Issues */}
        {activeTab === 'materials' && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="text-sm font-black text-slate-900">صرف وإرجاع مواد الموقع</h3>
              <button
                type="button"
                onClick={() => {
                  setMatWarehouseId(project.site_warehouse_id || warehouses[0]?.id || '');
                  setMatIssueType('issue');
                  setMatProductId(products[0]?.id || '');
                  setMatQty(1);
                  setMatNotes('');
                  setIsMatOpen(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> إذن صرف / إرجاع مواد
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="p-3">رقم الإذن</th>
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">النوع</th>
                    <th className="p-3">المستودع</th>
                    <th className="p-3 text-center">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {materialIssues.map((mi) => (
                    <tr key={mi.id}>
                      <td className="p-3 font-mono font-bold">{mi.issue_number}</td>
                      <td className="p-3 font-mono">{String(mi.issue_date).slice(0, 10)}</td>
                      <td className="p-3">
                        {mi.issue_type === 'issue' ? 'صرف للموقع' : 'مرتجع من الموقع'}
                      </td>
                      <td className="p-3">{mi.warehouse_name}</td>
                      <td className="p-3 text-center">
                        <StatusBadge status={mi.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal: Add Phase */}
        <Modal
          isOpen={isPhaseOpen}
          onClose={() => setIsPhaseOpen(false)}
          title="إضافة مرحلة مشروع"
          maxWidth="md"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await projectsApi.addPhase(project.id, {
                  phase_code: phaseCode,
                  name: phaseName,
                  budget_amount: Number(phaseBudget) || 0,
                });
                setIsPhaseOpen(false);
              });
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">كود المرحلة *</label>
              <input
                type="text"
                required
                value={phaseCode}
                onChange={(e) => setPhaseCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم المرحلة *</label>
              <input
                type="text"
                required
                value={phaseName}
                onChange={(e) => setPhaseName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                الميزانية ({curr})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={phaseBudget}
                onChange={(e) => setPhaseBudget(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsPhaseOpen(false)}
                className="px-4 py-2 text-xs bg-slate-100 rounded-xl"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl"
              >
                حفظ
              </button>
            </div>
          </form>
        </Modal>

        {/* Modal: Progress Log */}
        <Modal
          isOpen={isProgressOpen}
          onClose={() => setIsProgressOpen(false)}
          title="تسجيل تقرير إنجاز ميداني"
          maxWidth="md"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await projectsApi.addProgressLog(project.id, {
                  phase_id: logPhaseId || null,
                  completion_percent: Number(logPercent),
                  work_summary: logSummary,
                  issues_and_risks: logRisks || undefined,
                });
                setIsProgressOpen(false);
              });
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                المرحلة (اختياري — إذا تُرك فارغاً يحدّث نسبة المشروع الكلية)
              </label>
              <select
                value={logPhaseId}
                onChange={(e) => setLogPhaseId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              >
                <option value="">نسبة إنجاز المشروع الكلية</option>
                {(project.phases || []).map((ph) => (
                  <option key={ph.id} value={ph.id}>
                    {ph.phase_code} — {ph.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نسبة الإنجاز (%) *</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                required
                value={logPercent}
                onChange={(e) => setLogPercent(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ملخص الأعمال المنجزة *
              </label>
              <textarea
                rows={3}
                required
                value={logSummary}
                onChange={(e) => setLogSummary(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">عوائق أو مخاطر</label>
              <input
                type="text"
                value={logRisks}
                onChange={(e) => setLogRisks(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsProgressOpen(false)}
                className="px-4 py-2 text-xs bg-slate-100 rounded-xl"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl"
              >
                حفظ
              </button>
            </div>
          </form>
        </Modal>

        {/* Modal: BOQ Item */}
        <Modal
          isOpen={isBoqOpen}
          onClose={() => setIsBoqOpen(false)}
          title="إضافة بند لجدول الكميات (BOQ)"
          maxWidth="lg"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await projectsApi.addBoqItem(project.id, {
                  phase_id: boqPhaseId || null,
                  item_code: boqCode,
                  description: boqDesc,
                  unit_name: boqUnitName,
                  contract_quantity: Number(boqQty),
                  unit_price: Number(boqPrice),
                  estimated_unit_cost: Number(boqEstCost),
                });
                setIsBoqOpen(false);
              });
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">كود البند *</label>
                <input
                  type="text"
                  required
                  value={boqCode}
                  onChange={(e) => setBoqCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المرحلة</label>
                <select
                  value={boqPhaseId}
                  onChange={(e) => setBoqPhaseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs"
                >
                  <option value="">عام</option>
                  {(project.phases || []).map((ph) => (
                    <option key={ph.id} value={ph.id}>
                      {ph.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">وصف البند *</label>
              <input
                type="text"
                required
                value={boqDesc}
                onChange={(e) => setBoqDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الوحدة</label>
                <input
                  type="text"
                  value={boqUnitName}
                  onChange={(e) => setBoqUnitName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الكمية *</label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={boqQty}
                  onChange={(e) => setBoqQty(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">سعر العقد</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={boqPrice}
                  onChange={(e) => setBoqPrice(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">التكلفة المقدرة</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={boqEstCost}
                  onChange={(e) => setBoqEstCost(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsBoqOpen(false)}
                className="px-4 py-2 text-xs bg-slate-100 rounded-xl"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl"
              >
                حفظ
              </button>
            </div>
          </form>
        </Modal>

        {/* Modal: Variation Order */}
        <Modal
          isOpen={isVoOpen}
          onClose={() => setIsVoOpen(false)}
          title="إنشاء أمر تغيير / ملحق عقد"
          maxWidth="md"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runAction(async () => {
                const createdVo = await projectsApi.createVariationOrder(project.id, {
                  title: voTitle,
                  amount_delta: Number(voAmountDelta),
                  days_delta: Number(voDaysDelta) || 0,
                  description: voDesc || undefined,
                });
                if (voApproveNow && createdVo?.id) {
                  await projectsApi.approveVariationOrder(createdVo.id);
                }
                setIsVoOpen(false);
              });
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                عنوان أمر التغيير *
              </label>
              <input
                type="text"
                required
                value={voTitle}
                onChange={(e) => setVoTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  الأثر المالي (+/-) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={voAmountDelta}
                  onChange={(e) => setVoAmountDelta(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  تعديل المدة (أيام)
                </label>
                <input
                  type="number"
                  value={voDaysDelta}
                  onChange={(e) => setVoDaysDelta(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">التفاصيل</label>
              <textarea
                rows={2}
                value={voDesc}
                onChange={(e) => setVoDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={voApproveNow}
                onChange={(e) => setVoApproveNow(e.target.checked)}
              />
              اعتماد مباشر وتحديث قيمة العقد
            </label>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsVoOpen(false)}
                className="px-4 py-2 text-xs bg-slate-100 rounded-xl"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl"
              >
                حفظ
              </button>
            </div>
          </form>
        </Modal>

        {/* Modal: Site Material Issue */}
        <Modal
          isOpen={isMatOpen}
          onClose={() => setIsMatOpen(false)}
          title="صرف / إرجاع مواد على المشروع"
          maxWidth="md"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await projectsApi.createMaterialIssue({
                  project_id: project.id,
                  warehouse_id: matWarehouseId,
                  issue_type: matIssueType,
                  notes: matNotes || undefined,
                  items: [{ product_id: matProductId, quantity: Number(matQty) }],
                });
                setIsMatOpen(false);
              });
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">نوع الحركة</label>
                <select
                  value={matIssueType}
                  onChange={(e) => setMatIssueType(e.target.value as 'issue' | 'return')}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs"
                >
                  <option value="issue">صرف مواد للمشروع</option>
                  <option value="return">مرتجع مواد للمستودع</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المستودع *</label>
                <select
                  required
                  value={matWarehouseId}
                  onChange={(e) => setMatWarehouseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الصنف *</label>
                <select
                  required
                  value={matProductId}
                  onChange={(e) => setMatProductId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الكمية *</label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={matQty}
                  onChange={(e) => setMatQty(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
              <input
                type="text"
                value={matNotes}
                onChange={(e) => setMatNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsMatOpen(false)}
                className="px-4 py-2 text-xs bg-slate-100 rounded-xl"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl"
              >
                تنفيذ وترحيل القيد
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </ModuleGuard>
  );
};