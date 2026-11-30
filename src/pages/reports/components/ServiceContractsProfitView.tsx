// pages/reports/components/ServiceContractsProfitView.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, RefreshCw, Download } from 'lucide-react';
import { costingReportsApi } from '../../../api/costingReportsApi';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';
import { EmptyState } from '../../../components/common/EmptyState';
import { StatusBadge } from '../../../components/common/Badge';
import { exportToCsv } from '../../../components/common/PrintPreviewModal';
import { useAuth } from '../../../context/AuthContext';

export const ServiceContractsProfitView: React.FC = () => {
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
      const data = await costingReportsApi.serviceContractsProfitability({
        status: status || undefined,
      });
      setRows(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل تقرير ربحية عقود الخدمات');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getRowCost = (r: any) =>
    Math.max(Number(r.gl_cost || 0), Number(r.work_orders_direct_cost || 0));

  const handleExport = () => {
    exportToCsv(
      rows.map((r) => ({
        'رقم العقد': r.contract_number,
        العنوان: r.title,
        'أوامر العمل': r.total_work_orders ?? 0,
        'الساعات المسجلة': Number(r.total_hours_logged || 0),
        'الإيراد المفوتر': Number(r.billed_revenue || 0),
        التكاليف: getRowCost(r),
        'الربح التقديري': Number(r.estimated_profit || 0),
      })),
      'service_contracts_profitability'
    );
  };

  return (
    <div dir="rtl" className="space-y-4">
      <div className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
          <option value="">كل العقود</option>
          <option value="active">نشطة</option>
          <option value="completed">مكتملة</option>
          <option value="expired">منتهية</option>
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
          <LoadingSpinner message="جاري تحليل ربحية العقود..." />
        ) : rows.length === 0 ? (
          <EmptyState
            title="لا توجد عقود خدمات"
            description="ستظهر هنا ربحية عقود الصيانة والاشتراكات مقارنة بساعات العمل وتكاليفها."
            icon={<Briefcase className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">العقد</th>
                  <th className="p-3 text-center">أوامر العمل</th>
                  <th className="p-3 text-center">الساعات (مسجل / مشمول)</th>
                  <th className="p-3 text-center">الإيراد المفوتر</th>
                  <th className="p-3 text-center">التكاليف</th>
                  <th className="p-3 text-center">الربح المقدر</th>
                  <th className="p-3 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, idx) => {
                  const profit = Number(r.estimated_profit || 0);
                  return (
                    <tr key={r.contract_id || r.contract_number || idx} className="hover:bg-slate-50/50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{r.title}</div>
                        <div className="text-[10px] font-mono text-slate-400">{r.contract_number}</div>
                      </td>
                      <td className="p-3 text-center font-mono">
                        {r.completed_work_orders ?? 0} / {r.total_work_orders ?? 0}
                      </td>
                      <td className="p-3 text-center font-mono">
                        {Number(r.total_hours_logged || 0)} / {Number(r.included_hours || 0)}
                      </td>
                      <td className="p-3 text-center font-mono text-blue-700 font-bold">
                        {Number(r.billed_revenue || 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-center font-mono text-rose-600">
                        {getRowCost(r).toLocaleString()}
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