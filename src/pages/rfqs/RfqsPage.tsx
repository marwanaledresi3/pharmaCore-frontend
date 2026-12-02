// pages/rfqs/RfqsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Eye,
  Search as SearchIcon,
} from 'lucide-react';

import { rfqsApi } from '../../api/rfqsApi';
import type { Rfq, RfqStatus } from '../../types/rfqs';

import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { useAuth } from '../../context/AuthContext';
import { CreateRfqModal } from './CreateRfqModal';
import { RfqDetailPage } from './RfqDetailPage';
import { RFQ_STATUS_OPTIONS, RFQ_STATUS_COLORS } from './constants';

interface PaginationType {
  page: number;
  limit: number;
  total: number;
}

type ViewMode = 'list' | 'detail';

export const RfqsPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  // ─── View ───
  const [view, setView] = useState<ViewMode>('list');
  const [detailId, setDetailId] = useState<string | null>(null);

  // ─── Data ───
  const [rfqs, setRfqs] = useState<Rfq[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 15, total: 0 });
  const [statusFilter, setStatusFilter] = useState<RfqStatus | 'all'>('all');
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
        const res = await rfqsApi.list({
          status: statusFilter === 'all' ? undefined : statusFilter,
          search: search.trim() || undefined,
          page,
          limit: pagination.limit,
        });
        setRfqs(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل طلبات عروض الأسعار');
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

  // ─── Deep link: قراءة pending_rfq_id ───
  useEffect(() => {
    const pendingId = sessionStorage.getItem('pending_rfq_id');
    if (pendingId) {
      sessionStorage.removeItem('pending_rfq_id');
      setDetailId(pendingId);
      setView('detail');
    }
  }, []);

  const openDetail = (rfq: Rfq) => {
    setDetailId(rfq.id);
    setView('detail');
  };

  const closeDetail = () => {
    setView('list');
    setDetailId(null);
  };

  // ════════════════════════════════════════════════════════════════════
  // Render: Detail view
  // ════════════════════════════════════════════════════════════════════
  if (view === 'detail' && detailId) {
    return (
      <RfqDetailPage
        rfqId={detailId}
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
            طلبات عروض الأسعار (RFQ)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة عروض الموردين، تقييمها، وترسية العرض الفائز وتحويله إلى أمر شراء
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
            <Plus className="w-4 h-4" /> RFQ جديد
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
            {RFQ_STATUS_OPTIONS.map((o) => (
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
            placeholder="بحث برقم RFQ أو العنوان..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pr-9 pl-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل طلبات عروض الأسعار..." fullHeight />
        ) : rfqs.length === 0 ? (
          <EmptyState
            title="لا توجد طلبات عروض أسعار"
            description="ابدأ بإنشاء RFQ جديد لدعوة الموردين لتقديم عروضهم."
            actionLabel="إنشاء RFQ"
            onAction={() => setIsCreateOpen(true)}
            icon={<FileSpreadsheet className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم RFQ</th>
                    <th className="py-3 px-4">العنوان</th>
                    <th className="py-3 px-4">طلب الشراء</th>
                    <th className="py-3 px-4">التاريخ</th>
                    <th className="py-3 px-4 text-center">البنود</th>
                    <th className="py-3 px-4 text-center">العروض</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rfqs.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-900 font-mono">
                        {r.rfq_number}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 max-w-[220px] truncate" title={r.title}>
                        {r.title}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                        {r.purchase_request_number || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono">
                        {String(r.rfq_date).slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono">
                        {r.items_count ?? r.items?.length ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono">
                        <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                          {r.quotes_count ?? r.quotes?.length ?? 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${RFQ_STATUS_COLORS[r.status]}`}>
                          {RFQ_STATUS_OPTIONS.find((o) => o.value === r.status)?.label || r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-left">
                        <button
                          type="button"
                          onClick={() => openDetail(r)}
                          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                          title="عرض التفاصيل"
                        >
                          <Eye className="w-4 h-4" />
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

      <CreateRfqModal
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