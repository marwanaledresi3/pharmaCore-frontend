// pages/reports/components/ManufacturingVarianceView.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { Factory, RefreshCw, Download } from 'lucide-react';
import { costingReportsApi } from '../../../api/costingReportsApi';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';
import { EmptyState } from '../../../components/common/EmptyState';
import { StatusBadge } from '../../../components/common/Badge';
import { exportToCsv } from '../../../components/common/PrintPreviewModal';
import { useAuth } from '../../../context/AuthContext';

export const ManufacturingVarianceView: React.FC = () => {
  const { company } = useAuth();
  const currency = company?.currency_code || 'YER';

  const [rows, setRows] = useState<any[]>([]);
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await costingReportsApi.manufacturingVariance({
        status: status || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      setRows(data);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل تقرير انحرافات تكاليف التصنيع');
    } finally {
      setLoading(false);
    }
  }, [status, dateFrom, dateTo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExport = () => {
    exportToCsv(
      rows.map((r) => ({
        'رقم الأمر': r.order_number,
        التاريخ: r.order_date ? String(r.order_date).slice(0, 10) : '',
        المنتج: r.product_name,
        'المخطط / المنجز': `${r.planned_quantity} / ${r.produced_quantity}`,
        'التكلفة المعيارية': Number(r.planned_total_cost || 0),
        'التكلفة الفعلية': Number(r.actual_total_cost || 0),
        الانحراف: Number(r.cost_variance || 0),
        'تكلفة الوحدة': Number(r.unit_production_cost || 0),
      })),
      'manufacturing_cost_variance'
    );
  };

  return (
    <div dir="rtl" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل الحالات</option>
            <option value="in_progress">قيد التصنيع</option>
            <option value="completed">مكتمل</option>
            <option value="closed">مقفل</option>
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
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
          <button type="button" onClick={loadData} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <LoadingSpinner message="جاري تحليل تكاليف التصنيع..." />
        ) : rows.length === 0 ? (
          <EmptyState
            title="لا توجد أوامر إنتاج"
            description="ستظهر هنا مقارنة التكلفة المعيارية (BOM) بالتكلفة الفعلية بمجرد تشغيل أوامر الإنتاج."
            icon={<Factory className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3">الأمر</th>
                  <th className="p-3">المنتج</th>
                  <th className="p-3 text-center">المنتج / المخطط</th>
                  <th className="p-3 text-center">مواد (فعلية / مقدرة)</th>
                  <th className="p-3 text-center">إجمالي مقدر</th>
                  <th className="p-3 text-center">إجمالي فعلي</th>
                  <th className="p-3 text-center">الانحراف</th>
                  <th className="p-3 text-center">تكلفة الوحدة</th>
                  <th className="p-3 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const variance = Number(r.cost_variance || 0);
                  return (
                    <tr key={r.production_order_id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-mono font-bold text-slate-900">{r.order_number}</td>
                      <td className="p-3 font-bold text-slate-800">{r.product_name}</td>
                      <td className="p-3 text-center font-mono">
                        {r.produced_quantity} / {r.planned_quantity}
                      </td>
                      <td className="p-3 text-center font-mono text-[11px]">
                        {Number(r.actual_material_cost || 0).toLocaleString()} / {Number(r.planned_material_cost || 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-center font-mono">{Number(r.planned_total_cost || 0).toLocaleString()}</td>
                      <td className="p-3 text-center font-mono font-bold">{Number(r.actual_total_cost || 0).toLocaleString()}</td>
                      <td className={`p-3 text-center font-mono font-black ${variance > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {variance > 0 ? `+${variance.toLocaleString()}` : variance.toLocaleString()} {currency}
                      </td>
                      <td className="p-3 text-center font-mono">{Number(r.unit_production_cost || 0).toLocaleString()}</td>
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