// pages/purchaseRequests/PurchaseRequestsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ClipboardList,
  Plus,
  RefreshCw,
  Eye,
} from 'lucide-react';

import { purchaseRequestsApi } from '../../api/purchaseRequestsApi';

import type {
  PurchaseRequest,
  PurchaseRequestPriority,
  PurchaseRequestStatus,
} from '../../types/purchaseRequests';

import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { useAuth } from '../../context/AuthContext';
import { CreatePurchaseRequestModal } from './CreatePurchaseRequestModal';
import { PurchaseRequestDetailPage } from './PurchaseRequestDetailPage';
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_COLORS,
  PRIORITY_COLORS,
} from './constants';

interface PaginationType {
  page: number;
  limit: number;
  total: number;
}

type ViewMode = 'list' | 'detail';

export const PurchaseRequestsPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  // ─── View ───
  const [view, setView] = useState<ViewMode>('list');
  const [detailId, setDetailId] = useState<string | null>(null);

  // ─── Data ───
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    page: 1,
    limit: 15,
    total: 0,
  });
  const [statusFilter, setStatusFilter] = useState<PurchaseRequestStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<PurchaseRequestPriority | 'all'>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ─── Create Modal ───
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // ════════════════════════════════════════════════════════════════════
  // Load
  // ════════════════════════════════════════════════════════════════════
  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await purchaseRequestsApi.list({
          status: statusFilter === 'all' ? undefined : statusFilter,
          priority: priorityFilter === 'all' ? undefined : priorityFilter,
          search: search.trim() || undefined,
          page,
          limit: pagination.limit,
        });
        setRequests(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل طلبات الشراء');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, priorityFilter, search, pagination.limit]
  );

  useEffect(() => {
    if (view !== 'list') return;
    loadData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, priorityFilter, view]);

  // ─── Deep link: قراءة pending_purchase_request_id ───
  useEffect(() => {
    const pendingId = sessionStorage.getItem('pending_purchase_request_id');
    if (pendingId) {
      sessionStorage.removeItem('pending_purchase_request_id');
      setDetailId(pendingId);
      setView('detail');
    }
  }, []);

  // ════════════════════════════════════════════════════════════════════
  // Open detail
  // ════════════════════════════════════════════════════════════════════
  const openDetail = (pr: PurchaseRequest) => {
    setDetailId(pr.id);
    setView('detail');
  };

  const closeDetail = () => {
    setView('list');
    setDetailId(null);
    loadData(pagination.page);
  };

  // ════════════════════════════════════════════════════════════════════
  // Render: Detail view
  // ════════════════════════════════════════════════════════════════════
  if (view === 'detail' && detailId) {
    return (
      <PurchaseRequestDetailPage
        requestId={detailId}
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            طلبات الشراء الداخلية
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة طلبات الأقسام والفروع، مراجعتها واعتمادها، ثم تحويلها إلى RFQ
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
            <Plus className="w-4 h-4" /> طلب شراء جديد
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600">الحالة:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600">الأولوية:</span>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">جميع الأولويات</option>
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData(1)}
            placeholder="بحث برقم الطلب أو الغرض..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>
      

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل طلبات الشراء..." fullHeight />
        ) : requests.length === 0 ? (
          <EmptyState
            title="لا توجد طلبات شراء"
            description="ابدأ بإنشاء أول طلب شراء داخلي لطلب احتياجاتك."
            actionLabel="إنشاء طلب شراء"
            onAction={() => setIsCreateOpen(true)}
            icon={<ClipboardList className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم الطلب</th>
                    <th className="py-3 px-4">التاريخ</th>
                    <th className="py-3 px-4">مقدم الطلب</th>
                    <th className="py-3 px-4">القسم / الفرع</th>
                    <th className="py-3 px-4 text-center">الأولوية</th>
                    <th className="py-3 px-4 text-center">الإجمالي التقديري</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((pr) => (
                    <tr key={pr.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-900 font-mono">
                        {pr.request_number}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono">
                        {String(pr.request_date).slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {pr.requested_by_name || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {[pr.department_name, pr.branch_name].filter(Boolean).join(' / ') || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${PRIORITY_COLORS[pr.priority]}`}>
                          {PRIORITY_OPTIONS.find((o) => o.value === pr.priority)?.label || pr.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold font-mono text-slate-900">
                        {Number(pr.estimated_total || 0).toLocaleString()} {baseCurrency}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${STATUS_COLORS[pr.status]}`}>
                          {STATUS_OPTIONS.find((o) => o.value === pr.status)?.label || pr.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-left">
                        <button
                          type="button"
                          onClick={() => openDetail(pr)}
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

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* Create Modal */}
      {/* ══════════════════════════════════════════════════════════════ */}
      <CreatePurchaseRequestModal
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