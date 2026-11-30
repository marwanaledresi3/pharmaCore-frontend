// pages/reports/components/ProjectsSummaryView.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { HardHat, RefreshCw, Download } from 'lucide-react';
import { costingReportsApi } from '../../../api/costingReportsApi';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';
import { EmptyState } from '../../../components/common/EmptyState';
import { StatusBadge } from '../../../components/common/Badge';
import { exportToCsv } from '../../../components/common/PrintPreviewModal';
import { useAuth } from '../../../context/AuthContext';

export const ProjectsSummaryView: React.FC = () => {
  const { company } = useAuth();
  const currency = company?.currency_code || 'YER';

  const [rows, setRows] = useState<any[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await costingReportsApi.projectsSummary({
        status: status || undefined,
      });
      setRows(data);
    } catch (err: any) {
      setError(err.message || 'فشل تحميل تقرير ربحية المشاريع');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExport = () => {
    exportToCsv(
      rows.map((r) => ({
        'رقم المشروع': r.project_number,
        المشروع: r.name,
        'العقد المعدل': Number(r.revised_contract_value || 0),
        الميزانية: Number(r.estimated_budget_cost || 0),
        'المستخلصات المفوترة': Number(r.billed_gross || 0),
        'التكلفة الفعلية': Number(r.actual_cost || 0),
        'صافي الربح': Number(r.actual_profit || 0),
        'انحراف/متبقي الميزانية': Number(r.remaining_budget || 0),
      })),
      'projects_financial_summary'
    );
  };

  return (
    <div dir="rtl" className="space-y-4">
      <div className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
          <option value="">كل المشاريع</option>
          <option value="active">نشطة</option>
          <option value="completed">مكتملة</option>
          <option value="closed">مقفلة</option>
        </select>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button type="button" onClick={loadData} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <LoadingSpinner message="جاري تحميل ملخص المشاريع..." />
        ) : rows.length === 0 ? (
          <EmptyState
            title="لا توجد مشاريع"
            description="أنشئ مشاريع في وحدة المقاولات لمتابعة ميزانياتها وربحيتها هنا."
            icon={<HardHat className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">المشروع</th>
                  <th className="p-3 text-center">الإنجاز</th>
                  <th className="p-3 text-center">العقد المعدل</th>
                  <th className="p-3 text-center">المستخلصات</th>
                  <th className="p-3 text-center">محجوز الضمان</th>
                  <th className="p-3 text-center">التكلفة الفعلية</th>
                  <th className="p-3 text-center">متبقي الميزانية</th>
                  <th className="p-3 text-center">صافي الربح</th>
                  <th className="p-3 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const profit = Number(r.actual_profit || 0);
                  const remBudget = Number(r.remaining_budget || 0);
                  return (
                    <tr key={r.project_id} className="hover:bg-slate-50/50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{r.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">{r.project_number}</div>
                      </td>
                      <td className="p-3 text-center font-mono font-bold">{r.completion_percent}%</td>
                      <td className="p-3 text-center font-mono">{Number(r.revised_contract_value || 0).toLocaleString()}</td>
                      <td className="p-3 text-center font-mono text-blue-700 font-bold">{Number(r.billed_gross || 0).toLocaleString()}</td>
                      <td className="p-3 text-center font-mono text-amber-700">{Number(r.customer_retention_held || 0).toLocaleString()}</td>
                      <td className="p-3 text-center font-mono text-rose-600">{Number(r.actual_cost || 0).toLocaleString()}</td>
                      <td className={`p-3 text-center font-mono font-bold ${remBudget < 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                        {remBudget.toLocaleString()}
                      </td>
                      <td className={`p-3 text-center font-mono font-black ${profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {profit.toLocaleString()} {currency}
                      </td>
                      <td className="p-3 text-center"><StatusBadge status={r.status} /></td>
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