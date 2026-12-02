// pages/paymentGroups/PaymentGroupsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  RefreshCw,
  Eye,
  Search as SearchIcon,
  Wallet,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

import { paymentGroupsApi } from '../../api/paymentGroupsApi';
import type {
  PaymentGroup,
  PaymentGroupStatus,
} from '../../types/paymentGroups';

import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { useAuth } from '../../context/AuthContext';
import { CreatePaymentGroupModal } from './CreatePaymentGroupModal';
import { PaymentGroupDetailPage } from './PaymentGroupDetailPage';
import {
  PG_STATUS_OPTIONS,
  PG_STATUS_LABELS,
  PG_STATUS_COLORS,
  PG_DIRECTION_LABELS,
  PG_DIRECTION_COLORS,
  fmt,
} from './constants';

interface PaginationType {
  page: number;
  limit: number;
  total: number;
}

type ViewMode = 'list' | 'detail';

export const PaymentGroupsPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  // ─── View ───
  const [view, setView] = useState<ViewMode>('list');
  const [detailId, setDetailId] = useState<string | null>(null);

  // ─── Data ───
  const [groups, setGroups] = useState<PaymentGroup[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 15, total: 0 });
  const [statusFilter, setStatusFilter] = useState<PaymentGroupStatus | 'all'>('all');
  const [directionFilter, setDirectionFilter] = useState<'all' | 'in' | 'out'>('all');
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
        const res = await paymentGroupsApi.list({
          status: statusFilter === 'all' ? undefined : statusFilter,
          direction: directionFilter === 'all' ? undefined : directionFilter,
          search: search.trim() || undefined,
          page,
          limit: pagination.limit,
        });
        setGroups(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل مجموعات الدفع');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, directionFilter, search, pagination.limit]
  );

  useEffect(() => {
    if (view !== 'list') return;
    loadData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, directionFilter, view]);

  const handleOpenDetail = (id: string) => {
    setDetailId(id);
    setView('detail');
  };

  const handleBackToList = () => {
    setDetailId(null);
    setView('list');
    loadData(pagination.page);
  };

  const handleCreated = (newId: string) => {
    setIsCreateOpen(false);
    handleOpenDetail(newId);
  };

  // ─── Render Detail ───
  if (view === 'detail' && detailId) {
    return <PaymentGroupDetailPage id={detailId} onBack={handleBackToList} />;
  }

  // ─── Render List ───
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5">
            <Wallet className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">مجموعات الدفع المختلط</h1>
            <p className="text-sm text-slate-500">
              سداد فاتورة واحدة أو عدة فواتير بوسائل دفع متعددة (نقدي + بنكي + شيك +...)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadData(pagination.page)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-600 hover:bg-slate-50 transition flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="text-sm">تحديث</span>
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span className="text-sm font-medium">مجموعة جديدة</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-slate-500 mb-1">بحث</label>
            <div className="relative">
              <SearchIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData(1)}
                placeholder="رقم المجموعة، ملاحظات..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3 text-sm text-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          {/* Direction */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">الاتجاه</label>
            <select
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value as any)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 outline-none"
            >
              <option value="all">الكل</option>
              <option value="in">تحصيل (قبض)</option>
              <option value="out">صرف</option>
            </select>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">الحالة</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 outline-none"
            >
              {PG_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <LoadingSpinner message="جاري تحميل مجموعات الدفع..." />
      ) : error ? (
        <ErrorAlert message={error} onRetry={() => loadData(1)} />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={<Wallet className="w-12 h-12" />}
          title="لا توجد مجموعات دفع"
          description="ابدأ بإنشاء مجموعة دفع مختلط لسداد فاتورة بوسائل متعددة"
          onAction={() => setIsCreateOpen(true)}
        />
      ) : (
        <>
          {/* Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-right font-medium">رقم المجموعة</th>
                    <th className="px-4 py-3 text-right font-medium">التاريخ</th>
                    <th className="px-4 py-3 text-right font-medium">الاتجاه</th>
                    <th className="px-4 py-3 text-right font-medium">الطرف</th>
                    <th className="px-4 py-3 text-right font-medium">الإجمالي</th>
                    <th className="px-4 py-3 text-right font-medium">البنود</th>
                    <th className="px-4 py-3 text-right font-medium">الحالة</th>
                    <th className="px-4 py-3 text-center font-medium">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groups.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {g.group_number}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {g.group_date}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${
                            PG_DIRECTION_COLORS[g.direction]
                          }`}
                        >
                          {g.direction === 'in' ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {PG_DIRECTION_LABELS[g.direction]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {g.customer_name || g.supplier_name || '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {fmt(g.total_amount)}{' '}
                        <span className="text-xs text-slate-400">{g.currency_code || baseCurrency}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {g.line_count ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            PG_STATUS_COLORS[g.status]
                          }`}
                        >
                          {PG_STATUS_LABELS[g.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleOpenDetail(g.id)}
                          className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition"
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
          </div>

          {/* Pagination */}
          {pagination.total > pagination.limit && (
            <Pagination
              currentPage={pagination.page}
              totalPages={Math.ceil(pagination.total / pagination.limit)}
              onPageChange={(p) => loadData(p)}
            />
          )}
        </>
      )}

      {/* Create Modal */}
      <CreatePaymentGroupModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  );
};
