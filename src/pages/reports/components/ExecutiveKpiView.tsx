// pages/reports/components/ExecutiveKpiView.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Landmark, Wallet, TrendingUp, Package, Users } from 'lucide-react';
import { costingReportsApi } from '../../../api/costingReportsApi';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';
import { useAuth } from '../../../context/AuthContext';

export const ExecutiveKpiView: React.FC = () => {
  const { company } = useAuth();
  const currency = company?.currency_code || 'YER';

  const [kpi, setKpi] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await costingReportsApi.executiveKpi();
      setKpi(data);
    } catch (err: any) {
      setError(err.message || 'فشل تحميل المؤشرات التنفيذية');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSpinner message="جاري تحميل المؤشرات المالية التنفيذية..." />;
  if (error) return <ErrorAlert error={error} onRetry={loadData} />;
  if (!kpi) return null;

  const cards = [
    {
      label: 'إجمالي السيولة (صناديق + بنوك)',
      value: Number(kpi.total_liquid_funds || 0),
      sub: `صناديق: ${Number(kpi.cash_balance || 0).toLocaleString()} | بنوك: ${Number(kpi.bank_balance || 0).toLocaleString()}`,
      icon: <Wallet className="w-5 h-5 text-emerald-600" />,
      color: 'text-emerald-700',
    },
    {
      label: 'ذمم العملاء المستحقة (AR)',
      value: Number(kpi.accounts_receivable || 0),
      sub: 'فواتير مبيعات ومستخلصات غير محصلة',
      icon: <Users className="w-5 h-5 text-blue-600" />,
      color: 'text-blue-700',
    },
    {
      label: 'ذمم الموردين ومقاولي الباطن (AP)',
      value: Number(kpi.accounts_payable || 0),
      sub: 'التزامات قائمة غير مسددة',
      icon: <Landmark className="w-5 h-5 text-rose-600" />,
      color: 'text-rose-600',
    },
    {
      label: 'تقييم المخزون الفعلي',
      value: Number(kpi.inventory_valuation || 0),
      sub: 'خامات + بضائع + منتجات تامة',
      icon: <Package className="w-5 h-5 text-amber-600" />,
      color: 'text-slate-900',
    },
    {
      label: 'صافي ربح الشهر الحالي (MTD)',
      value: Number(kpi.mtd_net_profit || 0),
      sub: `إيراد: ${Number(kpi.mtd_revenue || 0).toLocaleString()} | مصروف: ${Number(kpi.mtd_expense || 0).toLocaleString()}`,
      icon: <TrendingUp className="w-5 h-5 text-emerald-600" />,
      color: Number(kpi.mtd_net_profit || 0) >= 0 ? 'text-emerald-700' : 'text-rose-600',
    },
  ];

  return (
    <div dir="rtl" className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-slate-900">الملخص المالي التنفيذي اللحظي</h3>
        <button type="button" onClick={loadData} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl border border-slate-200 bg-white">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{c.label}</span>
              <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center">{c.icon}</div>
            </div>
            <div className={`text-xl font-black font-mono ${c.color}`}>
              {c.value.toLocaleString()} {currency}
            </div>
            <div className="text-[11px] text-slate-400">{c.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
};