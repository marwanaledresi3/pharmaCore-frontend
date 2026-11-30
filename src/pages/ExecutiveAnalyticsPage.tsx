// pages/ExecutiveAnalyticsPage.tsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  TrendingUp,
  RefreshCw,
  Download,
  Scale,
  FileBarChart2,
  Clock,
  FolderTree,
  Package,
  Factory,
  HardHat,
  Briefcase,
} from 'lucide-react';
import { analyticsApi } from '../api/analyticsApi';
import { costCentersApi } from '../api/costCentersApi';
import { warehousesApi } from '../api/warehousesApi';
import { Warehouse } from '../types';
import { CostCenter } from '../types/costCenters';
import {
  AgingReport,
  CostCenterPnlRow,
  ExecutiveKpi,
  IncomeStatementReport,
  InventoryValuationRow,
  ManufacturingVarianceRow,
  TrialBalanceReport,
} from '../types/analytics';
import { ProjectFinancialSummary } from '../types/projects';
import { ServiceContractProfitability } from '../types/services';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { exportToCsv } from '../components/common/PrintPreviewModal';

type ReportTabId =
  | 'trial_balance'
  | 'income_statement'
  | 'aging'
  | 'cost_centers_pnl'
  | 'inventory_valuation'
  | 'manufacturing_variance'
  | 'projects_profitability'
  | 'services_profitability';

export const ExecutiveAnalyticsPage: React.FC = () => {
  const { hasPermission, hasModule, isOwner, company } = useAuth();
  const currency = company?.currency_code || 'YER';

  const can = useCallback(
    (perm: string, mod?: string) => {
      if (mod && !hasModule(mod)) return false;
      return isOwner || hasPermission(perm);
    },
    [hasModule, hasPermission, isOwner]
  );

  const availableTabs = useMemo(() => {
    const tabs: Array<{ id: ReportTabId; label: string; icon: React.ReactNode }> = [];
    if (can('reports.financial.view')) {
      tabs.push({ id: 'trial_balance', label: 'ميزان المراجعة', icon: <Scale className="w-3.5 h-3.5" /> });
      tabs.push({ id: 'income_statement', label: 'قائمة الدخل', icon: <FileBarChart2 className="w-3.5 h-3.5" /> });
    }
    if (can('reports.aging.view')) {
      tabs.push({ id: 'aging', label: 'أعمار الذمم', icon: <Clock className="w-3.5 h-3.5" /> });
    }
    if (can('reports.cost_centers.view', 'cost_centers')) {
      tabs.push({ id: 'cost_centers_pnl', label: 'أرباح مراكز التكلفة', icon: <FolderTree className="w-3.5 h-3.5" /> });
    }
    if (can('reports.inventory.view', 'inventory')) {
      tabs.push({ id: 'inventory_valuation', label: 'تقييم المخزون', icon: <Package className="w-3.5 h-3.5" /> });
    }
    if (can('reports.manufacturing.view', 'manufacturing')) {
      tabs.push({ id: 'manufacturing_variance', label: 'انحرافات التصنيع', icon: <Factory className="w-3.5 h-3.5" /> });
    }
    if (can('reports.projects.view', 'projects_contracting')) {
      tabs.push({ id: 'projects_profitability', label: 'ربحية المشاريع', icon: <HardHat className="w-3.5 h-3.5" /> });
    }
    if (can('reports.services.view', 'services')) {
      tabs.push({ id: 'services_profitability', label: 'ربحية العقود والخدمات', icon: <Briefcase className="w-3.5 h-3.5" /> });
    }
    return tabs;
  }, [can]);

  const [activeTab, setActiveTab] = useState<ReportTabId>(availableTabs[0]?.id || 'trial_balance');
  const [kpi, setKpi] = useState<ExecutiveKpi | null>(null);

  // Filters
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const [fromDate, setFromDate] = useState(yearStart);
  const [toDate, setToDate] = useState(today);
  const [costCenterId, setCostCenterId] = useState('');
  const [agingPartyType, setAgingPartyType] = useState<'customer' | 'supplier'>('customer');
  const [warehouseId, setWarehouseId] = useState('');
  const [expiringDays, setExpiringDays] = useState('');

  // References
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  // Report Payloads
  const [tbReport, setTbReport] = useState<TrialBalanceReport | null>(null);
  const [isReport, setIsReport] = useState<IncomeStatementReport | null>(null);
  const [agingReport, setAgingReport] = useState<AgingReport | null>(null);
  const [ccPnl, setCcPnl] = useState<CostCenterPnlRow[]>([]);
  const [invVal, setInvVal] = useState<{ rows: InventoryValuationRow[]; totals: any } | null>(null);
  const [mfgVariance, setMfgVariance] = useState<ManufacturingVarianceRow[]>([]);
  const [projProfit, setProjProfit] = useState<ProjectFinancialSummary[]>([]);
  const [srvProfit, setSrvProfit] = useState<ServiceContractProfitability[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      costCentersApi.list({ is_active: true }).catch(() => []),
      warehousesApi.list().catch(() => []),
      analyticsApi.getExecutiveKpi().catch(() => null),
    ]).then(([cc, wh, k]) => {
      setCostCenters(cc);
      setWarehouses(Array.isArray(wh) ? wh : (wh as any)?.items || []);
      if (k) setKpi(k);
    });
  }, []);

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.id === activeTab)) {
      setActiveTab(availableTabs[0].id);
    }
  }, [availableTabs, activeTab]);

  const loadTabReport = useCallback(async () => {
    if (!availableTabs.length) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const k = await analyticsApi.getExecutiveKpi().catch(() => null);
      if (k) setKpi(k);

      if (activeTab === 'trial_balance') {
        setTbReport(
          await analyticsApi.getTrialBalance({
            from_date: fromDate,
            to_date: toDate,
            cost_center_id: costCenterId || undefined,
          })
        );
      } else if (activeTab === 'income_statement') {
        setIsReport(
          await analyticsApi.getIncomeStatement({
            from_date: fromDate,
            to_date: toDate,
            cost_center_id: costCenterId || undefined,
          })
        );
      } else if (activeTab === 'aging') {
        setAgingReport(
          await analyticsApi.getAging({
            party_type: agingPartyType,
            as_of_date: toDate,
          })
        );
      } else if (activeTab === 'cost_centers_pnl') {
        setCcPnl(await analyticsApi.getCostCentersPnl());
      } else if (activeTab === 'inventory_valuation') {
        setInvVal(
          await analyticsApi.getInventoryValuation({
            warehouse_id: warehouseId || undefined,
            expiring_within_days: expiringDays ? Number(expiringDays) : undefined,
          })
        );
      } else if (activeTab === 'manufacturing_variance') {
        setMfgVariance(
          await analyticsApi.getManufacturingVariance({
            date_from: fromDate,
            date_to: toDate,
          })
        );
      } else if (activeTab === 'projects_profitability') {
        setProjProfit(await analyticsApi.getProjectsProfitability());
      } else if (activeTab === 'services_profitability') {
        setSrvProfit(await analyticsApi.getServicesProfitability());
      }
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل التقرير');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, availableTabs.length, fromDate, toDate, costCenterId, agingPartyType, warehouseId, expiringDays]);

  useEffect(() => {
    loadTabReport();
  }, [loadTabReport]);

  const handleExport = () => {
    if (activeTab === 'trial_balance' && tbReport) {
      exportToCsv(tbReport.rows as any[], 'trial_balance');
    } else if (activeTab === 'aging' && agingReport) {
      exportToCsv(agingReport.rows as any[], `aging_${agingPartyType}`);
    } else if (activeTab === 'cost_centers_pnl') {
      exportToCsv(ccPnl as any[], 'cost_centers_pnl');
    } else if (activeTab === 'inventory_valuation' && invVal) {
      exportToCsv(invVal.rows as any[], 'inventory_valuation');
    } else if (activeTab === 'manufacturing_variance') {
      exportToCsv(mfgVariance as any[], 'manufacturing_variance');
    } else if (activeTab === 'projects_profitability') {
      exportToCsv(projProfit as any[], 'projects_profitability');
    } else if (activeTab === 'services_profitability') {
      exportToCsv(srvProfit as any[], 'services_profitability');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-emerald-600" />
            التحليلات التنفيذية والتقارير المالية
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            مؤشرات السيولة والأداء الشهري والتقارير التحليلية المتكاملة لجميع قطاعات المنشأة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
          >
            <Download className="w-4 h-4" /> تصدير CSV
          </button>
          <button
            type="button"
            onClick={loadTabReport}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Executive KPI Cards */}
      {kpi && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
            <span className="text-[11px] font-bold text-emerald-800 block mb-1">إجمالي السيولة (نقد + بنوك)</span>
            <span className="text-lg font-black font-mono text-emerald-700">
              {Number(kpi.total_liquid_funds).toLocaleString()} {currency}
            </span>
          </div>
          <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
            <span className="text-[11px] font-bold text-blue-800 block mb-1">ذمم العملاء (AR)</span>
            <span className="text-lg font-black font-mono text-blue-700">
              {Number(kpi.accounts_receivable).toLocaleString()} {currency}
            </span>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
            <span className="text-[11px] font-bold text-rose-800 block mb-1">ذمم الموردين (AP)</span>
            <span className="text-lg font-black font-mono text-rose-700">
              {Number(kpi.accounts_payable).toLocaleString()} {currency}
            </span>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
            <span className="text-[11px] font-bold text-amber-800 block mb-1">تقييم المخزون الحالي</span>
            <span className="text-lg font-black font-mono text-amber-800">
              {Number(kpi.inventory_valuation).toLocaleString()} {currency}
            </span>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
            <span className="text-[11px] font-bold text-indigo-800 block mb-1">صافي ربح الشهر (MTD)</span>
            <span className={`text-lg font-black font-mono ${Number(kpi.mtd_net_profit) >= 0 ? 'text-indigo-700' : 'text-rose-700'}`}>
              {Number(kpi.mtd_net_profit).toLocaleString()} {currency}
            </span>
          </div>
        </div>
      )}

      {/* Tabs + Dynamic Filters */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {availableTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition ${
                activeTab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          {['trial_balance', 'income_statement', 'manufacturing_variance'].includes(activeTab) && (
            <>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 font-mono" />
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 font-mono" />
            </>
          )}
          {['trial_balance', 'income_statement'].includes(activeTab) && (
            <select value={costCenterId} onChange={(e) => setCostCenterId(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5">
              <option value="">كل مراكز التكلفة</option>
              {costCenters.map((cc) => (
                <option key={cc.id} value={cc.id}>{cc.code} - {cc.name}</option>
              ))}
            </select>
          )}
          {activeTab === 'aging' && (
            <>
              <select value={agingPartyType} onChange={(e) => setAgingPartyType(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5">
                <option value="customer">أعمار ذمم العملاء (AR)</option>
                <option value="supplier">أعمار ذمم الموردين (AP)</option>
              </select>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 font-mono" />
            </>
          )}
          {activeTab === 'inventory_valuation' && (
            <>
              <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5">
                <option value="">كل المستودعات</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
              <input type="number" min={0} placeholder="تنتهي خلال (أيام)" value={expiringDays} onChange={(e) => setExpiringDays(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 w-40 font-mono" />
            </>
          )}
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadTabReport} />}

      {/* Report Body */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري احتساب التقرير..." fullHeight />
        ) : activeTab === 'trial_balance' && tbReport ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr>
                  <th className="p-3">الكود</th>
                  <th className="p-3">الحساب</th>
                  <th className="p-3 text-center">افتتاحي (مدين/دائن)</th>
                  <th className="p-3 text-center">حركة مدين</th>
                  <th className="p-3 text-center">حركة دائن</th>
                  <th className="p-3 text-center">ختامي مدين</th>
                  <th className="p-3 text-center">ختامي دائن</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tbReport.rows.map((r) => (
                  <tr key={r.account_id}>
                    <td className="p-3 font-mono font-bold">{r.account_code}</td>
                    <td className="p-3 font-bold">{r.account_name}</td>
                    <td className="p-3 text-center font-mono text-slate-500">
                      {Number(r.opening_debit).toLocaleString()} / {Number(r.opening_credit).toLocaleString()}
                    </td>
                    <td className="p-3 text-center font-mono">{Number(r.period_debit).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono">{Number(r.period_credit).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono font-bold text-emerald-700">{Number(r.closing_debit).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono font-bold text-rose-700">{Number(r.closing_credit).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 font-black font-mono border-t-2 border-slate-300">
                <tr>
                  <td colSpan={3} className="p-3 text-right font-sans">الإجماليات</td>
                  <td className="p-3 text-center">{tbReport.totals.period_debit.toLocaleString()}</td>
                  <td className="p-3 text-center">{tbReport.totals.period_credit.toLocaleString()}</td>
                  <td className="p-3 text-center text-emerald-700">{tbReport.totals.closing_debit.toLocaleString()}</td>
                  <td className="p-3 text-center text-rose-700">{tbReport.totals.closing_credit.toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : activeTab === 'income_statement' && isReport ? (
          <div className="p-5 space-y-5 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                <span className="text-emerald-800 font-bold block">إجمالي الإيرادات</span>
                <span className="text-xl font-black font-mono text-emerald-700">{isReport.totals.total_revenue.toLocaleString()} {currency}</span>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <span className="text-amber-800 font-bold block">مجمل الربح (بعد التكلفة)</span>
                <span className="text-xl font-black font-mono text-amber-800">{isReport.totals.gross_profit.toLocaleString()} {currency}</span>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
                <span className="text-indigo-800 font-bold block">صافي الربح / الخسارة</span>
                <span className={`text-xl font-black font-mono ${isReport.totals.net_profit >= 0 ? 'text-indigo-700' : 'text-rose-700'}`}>
                  {isReport.totals.net_profit.toLocaleString()} {currency}
                </span>
              </div>
            </div>
            <table className="w-full text-right">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr><th className="p-2.5">الكود</th><th className="p-2.5">الحساب</th><th className="p-2.5">النوع</th><th className="p-2.5 text-left">الصافي</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...isReport.revenues, ...isReport.cogs, ...isReport.expenses].map((r) => (
                  <tr key={r.account_id}>
                    <td className="p-2.5 font-mono font-bold">{r.account_code}</td>
                    <td className="p-2.5 font-bold">{r.account_name}</td>
                    <td className="p-2.5">{r.account_type}</td>
                    <td className="p-2.5 text-left font-mono font-bold">{Number(r.net_amount).toLocaleString()} {currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'aging' && agingReport ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr>
                  <th className="p-3">الطرف</th>
                  <th className="p-3 text-center">الإجمالي المستحق</th>
                  <th className="p-3 text-center">غير متأخر</th>
                  <th className="p-3 text-center">1-30 يوم</th>
                  <th className="p-3 text-center">31-60 يوم</th>
                  <th className="p-3 text-center">61-90 يوم</th>
                  <th className="p-3 text-center">+90 يوم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agingReport.rows.map((r) => (
                  <tr key={r.party_id}>
                    <td className="p-3 font-bold">{r.party_name}</td>
                    <td className="p-3 text-center font-mono font-black">{Number(r.total_due).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono text-emerald-700">{Number(r.current_bucket).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono">{Number(r.days_1_30).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono text-amber-700">{Number(r.days_31_60).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono text-orange-700">{Number(r.days_61_90).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono font-bold text-rose-700">{Number(r.days_over_90).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'cost_centers_pnl' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr><th className="p-3">الكود</th><th className="p-3">المركز</th><th className="p-3 text-center">الإيراد</th><th className="p-3 text-center">التكلفة</th><th className="p-3 text-center">صافي الربح</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ccPnl.map((r) => (
                  <tr key={r.cost_center_id}>
                    <td className="p-3 font-mono font-bold">{r.code}</td>
                    <td className="p-3 font-bold">{r.name}</td>
                    <td className="p-3 text-center font-mono text-emerald-700">{Number(r.total_revenue).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono text-amber-800">{Number(r.total_cost).toLocaleString()}</td>
                    <td className={`p-3 text-center font-mono font-black ${Number(r.net_profit) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {Number(r.net_profit).toLocaleString()} {currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'inventory_valuation' && invVal ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr><th className="p-3">المستودع</th><th className="p-3">الصنف</th><th className="p-3">الدفعة / الصلاحية</th><th className="p-3 text-center">الكمية</th><th className="p-3 text-center">التكلفة</th><th className="p-3 text-center">الإجمالي</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invVal.rows.map((r) => (
                  <tr key={r.batch_id}>
                    <td className="p-3">{r.warehouse_name}</td>
                    <td className="p-3 font-bold">{r.product_name} <span className="font-mono text-slate-400">({r.sku})</span></td>
                    <td className="p-3 font-mono">{r.batch_number} • {r.expiry_date ? String(r.expiry_date).slice(0, 10) : 'بدون صلاحية'}</td>
                    <td className="p-3 text-center font-mono">{Number(r.quantity)}</td>
                    <td className="p-3 text-center font-mono">{Number(r.unit_cost).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono font-black text-emerald-700">{Number(r.total_value).toLocaleString()} {currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'manufacturing_variance' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr><th className="p-3">الأمر</th><th className="p-3">المنتج</th><th className="p-3 text-center">المخطط</th><th className="p-3 text-center">الفعلي</th><th className="p-3 text-center">الانحراف</th><th className="p-3 text-center">الحالة</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mfgVariance.map((r) => (
                  <tr key={r.production_order_id}>
                    <td className="p-3 font-mono font-bold">{r.order_number}</td>
                    <td className="p-3 font-bold">{r.product_name}</td>
                    <td className="p-3 text-center font-mono">{Number(r.planned_total_cost).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono">{Number(r.actual_total_cost).toLocaleString()}</td>
                    <td className={`p-3 text-center font-mono font-black ${Number(r.cost_variance) <= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {Number(r.cost_variance).toLocaleString()}
                    </td>
                    <td className="p-3 text-center"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'projects_profitability' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr><th className="p-3">المشروع</th><th className="p-3 text-center">العقد المعدل</th><th className="p-3 text-center">الإيراد الفعلي</th><th className="p-3 text-center">التكلفة الفعلية</th><th className="p-3 text-center">الربح الفعلي</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projProfit.map((r) => (
                  <tr key={r.project_id}>
                    <td className="p-3 font-bold">{r.name} <span className="font-mono text-slate-400">({r.project_number})</span></td>
                    <td className="p-3 text-center font-mono">{Number(r.revised_contract_value).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono text-indigo-700">{Number(r.actual_revenue).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono text-amber-800">{Number(r.actual_cost).toLocaleString()}</td>
                    <td className={`p-3 text-center font-mono font-black ${Number(r.actual_profit) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{Number(r.actual_profit).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr><th className="p-3">العقد</th><th className="p-3 text-center">أوامر العمل / الساعات</th><th className="p-3 text-center">الإيراد</th><th className="p-3 text-center">التكلفة</th><th className="p-3 text-center">الربح التقديري</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {srvProfit.map((r) => (
                  <tr key={r.contract_id}>
                    <td className="p-3 font-bold">{r.title} <span className="font-mono text-slate-400">({r.contract_number})</span></td>
                    <td className="p-3 text-center font-mono">{r.completed_work_orders}/{r.total_work_orders} • {Number(r.total_hours_logged)} س</td>
                    <td className="p-3 text-center font-mono text-indigo-700">{Number(r.billed_revenue).toLocaleString()}</td>
                    <td className="p-3 text-center font-mono text-amber-800">{Math.max(Number(r.gl_cost), Number(r.work_orders_direct_cost)).toLocaleString()}</td>
                    <td className={`p-3 text-center font-mono font-black ${Number(r.estimated_profit) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{Number(r.estimated_profit).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExecutiveAnalyticsPage;