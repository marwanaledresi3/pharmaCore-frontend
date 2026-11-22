// pages/treasury/TreasuryDashboardPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Landmark,
  Wallet,
  ArrowRightLeft,
  Clock,
  FileCheck2,
  RefreshCw,
  Download,
  FileSpreadsheet,
  CreditCard,
  ReceiptText,
} from 'lucide-react';
import { treasuryReportsApi } from '../../api/treasuryReportsApi';
import { TreasuryDashboardSummary, TreasuryLiquidityReport } from '../../types/treasury';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { exportToCsv } from '../../components/common/PrintPreviewModal';

// احذف: import { useNavigate } from 'react-router-dom';
// واجعل توقيع المكون:
interface TreasuryDashboardPageProps {
  onNavigate?: (tab: string) => void;
}

export const TreasuryDashboardPage: React.FC<TreasuryDashboardPageProps> = ({ onNavigate }) => {
  const go = (tab: string) => onNavigate?.(tab);

  const [summary, setSummary] = useState<TreasuryDashboardSummary | null>(null);
  const [liquidity, setLiquidity] = useState<TreasuryLiquidityReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sumRes, liqRes] = await Promise.all([
        treasuryReportsApi.getDashboard(),
        treasuryReportsApi.getLiquidity(),
      ]);
      setSummary(sumRes);
      setLiquidity(liqRes);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل ملخص البنوك والصناديق');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportLiquidity = () => {
    if (!liquidity) return;
    const rows = [
      ...liquidity.cash_registers.map((r) => ({
        النوع: 'صندوق نقدي',
        الاسم: r.name,
        الكود_أو_الرقم: r.code || '',
        الفرع: r.branch_name || 'الرئيسي',
        العملة: r.currency_code,
        الرصيد: Number(r.current_balance || 0),
        الحالة: r.is_active ? 'نشط' : 'موقوف',
      })),
      ...liquidity.bank_accounts.map((b) => ({
        النوع: 'حساب بنكي',
        الاسم: `${b.bank_name} — ${b.account_name}`,
        الكود_أو_الرقم: b.account_number,
        الفرع: b.branch_name || 'الرئيسي',
        العملة: b.currency_code,
        الرصيد: Number(b.current_balance || 0),
        الحالة: b.is_active ? 'نشط' : 'موقوف',
      })),
    ];
    exportToCsv(rows, 'treasury_liquidity_report');
  };

  if (isLoading) {
    return <LoadingSpinner message="جاري تحميل لوحة البنوك والصناديق..." fullHeight />;
  }

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Landmark className="w-6 h-6 text-emerald-600" />
            لوحة البنوك والصناديق
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            نظرة لحظية على السيولة النقدية والبنكية حسب العملة، الورديات، التحويلات المعلقة، والشيكات المستحقة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportLiquidity}
            disabled={!liquidity}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> تصدير تقرير السيولة
          </button>
          <button
            type="button"
            onClick={loadData}
            className="p-2 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition"
            title="تحديث"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {/* Quick Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
     
          {[
          { label: 'الحسابات البنكية', tab: 'bank-accounts', icon: Landmark, color: 'text-blue-600 bg-blue-50' },
          { label: 'الصناديق والتحويلات', tab: 'cash-registers', icon: Wallet, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'ورديات الصناديق', tab: 'cash-shifts', icon: Clock, color: 'text-amber-600 bg-amber-50' },
          { label: 'الحركات البنكية', tab: 'bank-transactions', icon: ReceiptText, color: 'text-indigo-600 bg-indigo-50' },
          { label: 'الشيكات', tab: 'cheques', icon: CreditCard, color: 'text-purple-600 bg-purple-50' },
          { label: 'التسوية البنكية', tab: 'bank-reconciliations', icon: FileSpreadsheet, color: 'text-teal-600 bg-teal-50' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => go(item.tab)}
           
              className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 hover:shadow-xs transition text-right"
            >
              <span className={`p-2 rounded-xl ${item.color}`}>
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold text-slate-800">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Totals by Currency */}
      {summary && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* إجمالي الصناديق حسب العملة */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-600" />
                  إجمالي الصناديق حسب العملة
                </h3>
              </div>
              {summary.cash_by_currency.length === 0 ? (
                <p className="text-xs text-slate-400">لا توجد صناديق نشطة</p>
              ) : (
                <div className="space-y-2">
                  {summary.cash_by_currency.map((row) => (
                    <div
                      key={row.currency_id}
                      className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/50 border border-emerald-100"
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-800">{row.code}</span>
                        <span className="text-[11px] text-slate-500 mr-2">
                          ({row.registers_count} صندوق)
                        </span>
                      </div>
                      <span className="font-mono font-black text-base text-emerald-700">
                        {Number(row.total_balance || 0).toLocaleString()} {row.symbol || row.code}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* إجمالي البنوك حسب العملة */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-blue-600" />
                  إجمالي البنوك حسب العملة
                </h3>
              </div>
              {summary.bank_by_currency.length === 0 ? (
                <p className="text-xs text-slate-400">لا توجد حسابات بنكية نشطة</p>
              ) : (
                <div className="space-y-2">
                  {summary.bank_by_currency.map((row) => (
                    <div
                      key={row.currency_id}
                      className="flex items-center justify-between p-3 rounded-xl bg-blue-50/50 border border-blue-100"
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-800">{row.code}</span>
                        <span className="text-[11px] text-slate-500 mr-2">
                          ({row.accounts_count} حساب)
                        </span>
                      </div>
                      <span className="font-mono font-black text-base text-blue-700">
                        {Number(row.total_balance || 0).toLocaleString()} {row.symbol || row.code}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Operational Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] text-slate-500 font-bold block mb-1">سندات اليوم</span>
              <span className="text-2xl font-black font-mono text-slate-900">
                {summary.counters.today_payments}
              </span>
            </div>
            <div
              onClick={() => go('/cash-registers')}
              className="cursor-pointer rounded-2xl border border-amber-200 bg-amber-50/40 p-4 hover:bg-amber-50 transition"
            >
              <span className="text-[11px] text-amber-800 font-bold flex items-center gap-1 mb-1">
                <ArrowRightLeft className="w-3.5 h-3.5" /> تحويلات قيد الإجراء
              </span>
              <span className="text-2xl font-black font-mono text-amber-700">
                {summary.counters.pending_transfers}
              </span>
            </div>
            <div
              onClick={() => go('/cash-shifts')}
              className="cursor-pointer rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 hover:bg-emerald-50 transition"
            >
              <span className="text-[11px] text-emerald-800 font-bold block mb-1">ورديات مفتوحة</span>
              <span className="text-2xl font-black font-mono text-emerald-700">
                {summary.counters.open_shifts}
              </span>
            </div>
            <div
              onClick={() => go('/cash-shifts')}
              className="cursor-pointer rounded-2xl border border-rose-200 bg-rose-50/40 p-4 hover:bg-rose-50 transition"
            >
              <span className="text-[11px] text-rose-800 font-bold block mb-1">ورديات بانتظار المراجعة</span>
              <span className="text-2xl font-black font-mono text-rose-700">
                {summary.counters.shifts_pending_review}
              </span>
            </div>
            <div
              onClick={() => go('/cheques')}
              className="cursor-pointer rounded-2xl border border-purple-200 bg-purple-50/40 p-4 hover:bg-purple-50 transition"
            >
              <span className="text-[11px] text-purple-800 font-bold flex items-center gap-1 mb-1">
                <FileCheck2 className="w-3.5 h-3.5" /> شيكات تستحق خلال 7 أيام
              </span>
              <span className="text-2xl font-black font-mono text-purple-700">
                {summary.counters.due_cheques_7d}
              </span>
            </div>
          </div>
        </>
      )}

      {/* Liquidity Summary Table */}
      {liquidity && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">تقرير السيولة المجمّع حسب العملة</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">العملة</th>
                  <th className="py-3 px-4 text-center">إجمالي الصناديق</th>
                  <th className="py-3 px-4 text-center">إجمالي البنوك</th>
                  <th className="py-3 px-4 text-left">إجمالي السيولة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {liquidity.totals_by_currency.map((t) => (
                  <tr key={t.currency_code} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {t.currency_code} {t.currency_symbol ? `(${t.currency_symbol})` : ''}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-emerald-700 font-bold">
                      {Number(t.cash_total).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-blue-700 font-bold">
                      {Number(t.bank_total).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-left font-mono font-black text-slate-900">
                      {Number(t.grand_total).toLocaleString()} {t.currency_symbol || t.currency_code}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default TreasuryDashboardPage;