// pages/reports/components/CostCentersPnlView.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FolderTree, RefreshCw, Download } from 'lucide-react';
import { costingReportsApi } from '../../../api/costingReportsApi';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';
import { EmptyState } from '../../../components/common/EmptyState';
import { exportToCsv } from '../../../components/common/PrintPreviewModal';
import { useAuth } from '../../../context/AuthContext';

const TYPE_LABELS: Record<string, string> = {
  general: 'عام',
  department: 'قسم',
  project: 'مشروع',
  production_line: 'خط إنتاج',
  service_contract: 'عقد خدمة',
  branch: 'فرع',
};

export const CostCentersPnlView: React.FC = () => {
  const { company } = useAuth();
  const currency = company?.currency_code || 'YER';

  const [rows, setRows] = useState<any[]>([]);
  const [centerType, setCenterType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await costingReportsApi.costCentersPnl({
        center_type: centerType || undefined,
      });
      setRows(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل تقرير أرباح مراكز التكلفة');
    } finally {
      setLoading(false);
    }
  }, [centerType]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.revenue += Number(r.total_revenue || 0);
        acc.cost += Number(r.total_cost || 0);
        acc.profit += Number(r.net_profit || 0);
        return acc;
      },
      { revenue: 0, cost: 0, profit: 0 }
    );
  }, [rows]);

  const handleExport = () => {
    exportToCsv(
      rows.map((r) => ({
        الكود: r.code,
        المركز: r.name,
        النوع: TYPE_LABELS[r.center_type] || r.center_type,
        الإيرادات: Number(r.total_revenue || 0),
        التكاليف: Number(r.total_cost || 0),
        'صافي الربح': Number(r.net_profit || 0),
      })),
      'cost_centers_pnl'
    );
  };

  return (
    <div dir="rtl" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-2">
          <select
            value={centerType}
            onChange={(e) => setCenterType(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
          >
            <option value="">كل أنواع المراكز</option>
            {Object.entries(TYPE_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>{lbl}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={loadData}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-bold text-slate-500">إجمالي إيرادات المراكز</div>
          <div className="text-lg font-black font-mono text-emerald-700 mt-1">
            {totals.revenue.toLocaleString()} {currency}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-bold text-slate-500">إجمالي تكاليف المراكز</div>
          <div className="text-lg font-black font-mono text-rose-600 mt-1">
            {totals.cost.toLocaleString()} {currency}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-bold text-slate-500">صافي نتيجة المراكز</div>
          <div className={`text-lg font-black font-mono mt-1 ${totals.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
            {totals.profit.toLocaleString()} {currency}
          </div>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <LoadingSpinner message="جاري حساب ربحية مراكز التكلفة..." />
        ) : rows.length === 0 ? (
          <EmptyState
            title="لا توجد بيانات"
            description="لا توجد قيود مرحّلة مرتبطة بمراكز تكلفة حتى الآن."
            icon={<FolderTree className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">الكود</th>
                  <th className="p-3">مركز التكلفة</th>
                  <th className="p-3">النوع</th>
                  <th className="p-3 text-center">الإيرادات</th>
                  <th className="p-3 text-center">التكاليف والمصروفات</th>
                  <th className="p-3 text-center">صافي الربح / الخسارة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, idx) => {
                  const profit = Number(r.net_profit || 0);
                  return (
                    <tr key={r.cost_center_id || r.id || r.code || idx} className="hover:bg-slate-50/50">
                      <td className="p-3 font-mono font-bold text-slate-900">{r.code}</td>
                      <td className="p-3 font-bold text-slate-800">{r.name}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {TYPE_LABELS[r.center_type] || r.center_type}
                        </span>
                      </td>
                      <td className="p-3 text-center font-mono text-emerald-700 font-semibold">
                        {Number(r.total_revenue || 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-center font-mono text-rose-600 font-semibold">
                        {Number(r.total_cost || 0).toLocaleString()}
                      </td>
                      <td className={`p-3 text-center font-mono font-black ${profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {profit.toLocaleString()} {currency}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};