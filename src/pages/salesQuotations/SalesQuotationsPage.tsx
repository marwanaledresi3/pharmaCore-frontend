// pages/salesQuotations/SalesQuotationsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Plus,
  RefreshCw,
  Eye,
  Search as SearchIcon,
} from 'lucide-react';

import { salesQuotationsApi } from '../../api/salesQuotationsApi';
import type { SalesQuotation, SalesQuotationStatus } from '../../types/salesQuotations';

import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { useAuth } from '../../context/AuthContext';
import { CreateQuotationModal } from './CreateQuotationModal';
import { SalesQuotationDetailPage } from './SalesQuotationDetailPage';
import {
  SALES_QUOTATION_STATUS_OPTIONS,
  SALES_QUOTATION_STATUS_COLORS,
} from './constants';

interface PaginationType {
  page: number;
  limit: number;
  total: number;
}

type ViewMode = 'list' | 'detail';

export const SalesQuotationsPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  // ─── View ───
  const [view, setView] = useState<ViewMode>('list');
  const [detailId, setDetailId] = useState<string | null>(null);

  // ─── Data ───
  const [quotations, setQuotations] = useState<SalesQuotation[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 15, total: 0 });
  const [statusFilter, setStatusFilter] = useState<SalesQuotationStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ─── Create Modal ───
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await salesQuotationsApi.list({
          status: statusFilter === 'all' ? undefined : statusFilter,
          search: search.trim() || undefined,
          page,
          limit: pagination.limit,
        });
        setQuotations(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل عروض الأسعار');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, search, pagination.limit]
  );

  useEffect(() => {
    if (view !== 'list') return;
    loadData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, view]);

  // ─── Deep link: قراءة pending_quotation_id ───
  useEffect(() => {
    const pendingId = sessionStorage.getItem('pending_quotation_id');
    if (pendingId) {
      sessionStorage.removeItem('pending_quotation_id');
      setDetailId(pendingId);
      setView('detail');
    }
  }, []);

  const openDetail = (q: SalesQuotation) => {
    setDetailId(q.id);
    setView('detail');
  };

  const closeDetail = () => {
    setView('list');
    setDetailId(null);
  };

  const getPartyName = (q: SalesQuotation) =>
    q.customer_name || q.prospect_name || '—';

  // ════════════════════════════════════════════════════════════════════
  // Render: Detail view
  // ════════════════════════════════════════════════════════════════════
  if (view === 'detail' && detailId) {
    return (
      <SalesQuotationDetailPage
        quotationId={detailId}
        onBack={closeDetail}
        onChanged={() => loadData(pagination.page)}
      />
    );
  }

  // ════════════════════════════════════════════════════════════════════
  // Render: List view
  // ════════════════════════════════════════════════════════════════════
  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            عروض أسعار العملاء
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة عروض الأسعار للعملاء، مراجعتها واعتمادها، وإرسالها وتحويلها إلى أوامر بيع
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(pagination.page)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            تحديث
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" /> عرض سعر جديد
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600">الحالة:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
          >
            {SALES_QUOTATION_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px] relative">
          <SearchIcon className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData(1)}
            placeholder="بحث برقم العرض أو اسم العميل..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pr-9 pl-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل عروض الأسعار..." fullHeight />
        ) : quotations.length === 0 ? (
          <EmptyState
            title="لا توجد عروض أسعار"
            description="ابدأ بإنشاء عرض سعر جديد لأحد العملاء."
            actionLabel="إنشاء عرض سعر"
            onAction={() => setIsCreateOpen(true)}
            icon={<FileText className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم العرض</th>
                    <th className="py-3 px-4">العميل / الاحتمالي</th>
                    <th className="py-3 px-4">التاريخ</th>
                    <th className="py-3 px-4">صالح حتى</th>
                    <th className="py-3 px-4 text-center">الإجمالي</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quotations.map((q) => {
                    const expired =
                      q.status !== 'converted' &&
                      q.status !== 'cancelled' &&
                      q.status !== 'expired' &&
                      q.valid_until &&
                      new Date(q.valid_until) < new Date(new Date().toDateString());

                    return (
                      <tr key={q.id} className="hover:bg-slate-50/50 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-900 font-mono">
                          {q.quotation_number}
                          {q.revision_no > 1 && (
                            <span className="text-[10px] text-slate-400 mr-1">
                              (مراجعة {q.revision_no})
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {getPartyName(q)}
                          {!q.customer_id && q.prospect_name && (
                            <span className="block text-[10px] text-amber-600">(احتمالي)</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-mono">
                          {String(q.quotation_date).slice(0, 10)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-mono">
                          <span className={expired ? 'text-rose-600 font-bold' : ''}>
                            {String(q.valid_until).slice(0, 10)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold font-mono text-slate-900">
                          {Number(q.total || 0).toLocaleString()} {baseCurrency}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${SALES_QUOTATION_STATUS_COLORS[q.status]}`}>
                            {SALES_QUOTATION_STATUS_OPTIONS.find((o) => o.value === q.status)?.label || q.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-left">
                          <button
                            type="button"
                            onClick={() => openDetail(q)}
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                            title="عرض التفاصيل"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadData} />
          </>
        )}
      </div>

      <CreateQuotationModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={() => {
          setIsCreateOpen(false);
          loadData(1);
        }}
      />
    </div>
  );
};