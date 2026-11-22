// pages/approvals/ApprovalsCenterPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Eye,
  UserPlus,
  Plus,
  Send,
  FileText,
  Search,
} from 'lucide-react';
import { approvalsApi } from '../../api/approvalsApi';
import { request, normalizeList } from '../../api/client';
import { Pagination as PaginationType } from '../../types';
import {
  APPROVAL_DOCUMENT_TYPE_LABELS,
  ApprovalDashboardStats,
  ApprovalDelegation,
  ApprovalDocumentType,
  ApprovalRequest,
  ApprovalRequestStatus,
  CustomApprovalRequest,
  PendingApprovalTask,
} from '../../types/approvals';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { useAuth } from '../../context/AuthContext';

export const ApprovalsCenterPage: React.FC = () => {
  const { user, company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [activeTab, setActiveTab] = useState<'inbox' | 'requests' | 'delegations' | 'custom'>('inbox');
  const [stats, setStats] = useState<ApprovalDashboardStats | null>(null);

  // Lists
  const [inbox, setInbox] = useState<PendingApprovalTask[]>([]);
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [delegations, setDelegations] = useState<ApprovalDelegation[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomApprovalRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string }>>([]);

  // Filters
  const [docTypeFilter, setDocTypeFilter] = useState<'' | ApprovalDocumentType>('');
  const [statusFilter, setStatusFilter] = useState<'' | ApprovalRequestStatus>('');
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [search, setSearch] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Request Details & Decision Modal
  const [selectedRequest, setSelectedRequest] = useState<ApprovalRequest | null>(null);
  const [activeStepId, setActiveStepId] = useState<string | undefined>(undefined);
  const [decisionComment, setDecisionComment] = useState('');
  const [decideLoading, setDecideLoading] = useState(false);
  const [decideError, setDecideError] = useState<string | null>(null);

  // Create Delegation Modal
  const [isDelModalOpen, setIsDelModalOpen] = useState(false);
  const [delegateUserId, setDelegateUserId] = useState('');
  const [delDocType, setDelDocType] = useState<'' | ApprovalDocumentType>('');
  const [delFrom, setDelFrom] = useState(new Date().toISOString().slice(0, 16));
  const [delTo, setDelTo] = useState('');
  const [delReason, setDelReason] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Create Custom Request Modal
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState('general');
  const [customAmount, setCustomAmount] = useState<string>('0');
  const [customDesc, setCustomDesc] = useState('');
  const [customSubmitNow, setCustomSubmitNow] = useState(true);

  const loadRefs = useCallback(async () => {
    try {
      const usrRes = await request('/users', { params: { limit: 100 } })
        .then(normalizeList<any>)
        .catch(() => ({ items: [] }));
      setUsers((usrRes.items || []).filter((u: any) => u.id !== user?.id));
    } catch {
      /* ignore */
    }
  }, [user?.id]);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const dash = await approvalsApi.getDashboard().catch(() => null);
        if (dash) setStats(dash);

        if (activeTab === 'inbox') {
          const res = await approvalsApi.getInbox({
            document_type: docTypeFilter || undefined,
            only_overdue: onlyOverdue || undefined,
            page,
            limit: 20,
          });
          setInbox(res.items);
          setPagination(res.pagination);
        } else if (activeTab === 'requests') {
          const res = await approvalsApi.listRequests({
            document_type: docTypeFilter || undefined,
            status: statusFilter || undefined,
            search: search.trim() || undefined,
            page,
            limit: 20,
          });
          setRequests(res.items);
          setPagination(res.pagination);
        } else if (activeTab === 'delegations') {
          const res = await approvalsApi.listDelegations({ page, limit: 20 });
          setDelegations(res.items);
          setPagination(res.pagination);
        } else {
          const res = await approvalsApi.listCustomRequests({ page, limit: 20 });
          setCustomRequests(res.items);
          setPagination(res.pagination);
        }
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل بيانات الموافقات');
      } finally {
        setIsLoading(false);
      }
    },
    [activeTab, docTypeFilter, statusFilter, onlyOverdue, search]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const openRequestDetails = async (requestId: string, stepId?: string) => {
    setDecideError(null);
    setDecisionComment('');
    setActiveStepId(stepId);
    try {
      const full = await approvalsApi.getRequest(requestId);
      setSelectedRequest(full);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تحميل تفاصيل الطلب');
    }
  };

  const handleDecision = async (decision: 'approve' | 'reject' | 'return_for_edit') => {
    if (!selectedRequest) return;
    if (decision !== 'approve' && !decisionComment.trim()) {
      setDecideError('يرجى كتابة سبب الرفض أو الملاحظات المطلوب تعديلها');
      return;
    }
    setDecideLoading(true);
    setDecideError(null);
    try {
      await approvalsApi.decide(selectedRequest.id, {
        decision,
        step_id: activeStepId,
        comment: decisionComment.trim() || undefined,
      });
      setSelectedRequest(null);
      await loadData(pagination.page);
    } catch (err: any) {
      setDecideError(err?.message || 'تعذر تنفيذ القرار');
    } finally {
      setDecideLoading(false);
    }
  };

  const handleCancelRequest = async (id: string) => {
    if (!window.confirm('هل تريد سحب وإلغاء طلب الموافقة؟ سيعود المستند لحالة مسودة.')) return;
    try {
      await approvalsApi.cancel(id);
      setSelectedRequest(null);
      await loadData(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر إلغاء الطلب');
    }
  };

  const handleCreateDelegation = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!delegateUserId || !delFrom || !delTo) {
      setModalError('يرجى تحديد المفوض إليه وفترة التفويض');
      return;
    }
    setModalLoading(true);
    try {
      await approvalsApi.createDelegation({
        delegate_user_id: delegateUserId,
        document_type: delDocType || null,
        valid_from: new Date(delFrom).toISOString(),
        valid_to: new Date(delTo).toISOString(),
        reason: delReason.trim() || undefined,
      });
      setIsDelModalOpen(false);
      await loadData(1);
    } catch (err: any) {
      setModalError(err?.message || 'فشل إنشاء التفويض');
    } finally {
      setModalLoading(false);
    }
  };

  const handleCreateCustomRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!customTitle.trim()) {
      setModalError('عنوان الطلب مطلوب');
      return;
    }
    setModalLoading(true);
    try {
      await approvalsApi.createCustomRequest({
        title: customTitle.trim(),
        category: customCategory,
        amount: Number(customAmount || 0),
        description: customDesc.trim() || undefined,
        submit_now: customSubmitNow,
      });
      setIsCustomModalOpen(false);
      setCustomTitle('');
      setCustomDesc('');
      setCustomAmount('0');
      await loadData(1);
    } catch (err: any) {
      setModalError(err?.message || 'فشل إنشاء الطلب الخاص');
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-emerald-600" />
            مركز الموافقات والاعتمادات
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            متابعة مهام الاعتماد المعلقة، سجل الطلبات والقرارات، التفويضات، والطلبات الإدارية الخاصة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setModalError(null);
              setIsDelModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
          >
            <UserPlus className="w-4 h-4 text-blue-600" /> تفويض جديد
          </button>
          <button
            type="button"
            onClick={() => {
              setModalError(null);
              setIsCustomModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> طلب إداري خاص
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
            <span className="text-[11px] font-bold text-emerald-800 block mb-1">بانتظار قراري</span>
            <span className="text-2xl font-black font-mono text-emerald-700">{stats.my_inbox_count}</span>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
            <span className="text-[11px] font-bold text-rose-800 flex items-center gap-1 mb-1">
              <AlertTriangle className="w-3.5 h-3.5" /> متأخرة لدي
            </span>
            <span className="text-2xl font-black font-mono text-rose-700">{stats.my_overdue_count}</span>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
            <span className="text-[11px] font-bold text-amber-800 block mb-1">طلباتي المعلقة</span>
            <span className="text-2xl font-black font-mono text-amber-700">{stats.my_pending_requests}</span>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
            <span className="text-[11px] font-bold text-indigo-800 block mb-1">معادة للتعديل</span>
            <span className="text-2xl font-black font-mono text-indigo-700">{stats.my_returned_requests}</span>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-[11px] font-bold text-slate-600 block mb-1">معلقة بالشركة</span>
            <span className="text-2xl font-black font-mono text-slate-900">{stats.pending_total}</span>
          </div>
        </div>
      )}

      {/* Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'inbox', label: `صندوق الوارد (${stats?.my_inbox_count ?? inbox.length})` },
            { id: 'requests', label: 'كل الطلبات' },
            { id: 'delegations', label: 'التفويضات' },
            { id: 'custom', label: 'الطلبات الخاصة' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                activeTab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(activeTab === 'inbox' || activeTab === 'requests') && (
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value as any)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
            >
              <option value="">كل أنواع المستندات</option>
              {Object.entries(APPROVAL_DOCUMENT_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          )}
          {activeTab === 'inbox' && (
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 px-2">
              <input
                type="checkbox"
                checked={onlyOverdue}
                onChange={(e) => setOnlyOverdue(e.target.checked)}
              />
              المتأخرة فقط
            </label>
          )}
          {activeTab === 'requests' && (
            <>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              >
                <option value="">كل الحالات</option>
                <option value="pending">قيد الانتظار</option>
                <option value="approved">معتمد</option>
                <option value="returned_for_edit">معاد للتعديل</option>
                <option value="rejected">مرفوض</option>
                <option value="cancelled">ملغي</option>
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="بحث..."
                  className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-40"
                />
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => loadData(pagination.page)}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      {/* Content */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : activeTab === 'inbox' ? (
          inbox.length === 0 ? (
            <EmptyState
              title="صندوق الوارد فارغ"
              description="لا توجد طلبات موافقة معلقة بانتظار قرارك حالياً."
              icon={<CheckSquare className="w-8 h-8" />}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                      <th className="py-3 px-4">رقم الطلب</th>
                      <th className="py-3 px-4">نوع المستند</th>
                      <th className="py-3 px-4">العنوان / المستند</th>
                      <th className="py-3 px-4">الخطوة الحالية</th>
                      <th className="py-3 px-4">مقدم الطلب</th>
                      <th className="py-3 px-4 text-center">المبلغ</th>
                      <th className="py-3 px-4 text-left">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inbox.map((task) => (
                      <tr key={task.step_id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {task.request_number}
                          {task.is_overdue && (
                            <span className="mr-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                              <Clock className="w-3 h-3" /> متأخر
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-700">
                          {APPROVAL_DOCUMENT_TYPE_LABELS[task.document_type] || task.document_type}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{task.title}</div>
                          {task.document_number && (
                            <div className="text-[10px] font-mono text-slate-500">#{task.document_number}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[11px]">
                            {task.step_order}. {task.step_name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{task.requested_by_name}</td>
                        <td className="py-3.5 px-4 text-center font-mono font-black">
                          {Number(task.amount || 0).toLocaleString()} {task.currency_code || baseCurrency}
                        </td>
                        <td className="py-3.5 px-4 text-left">
                          <button
                            type="button"
                            onClick={() => openRequestDetails(task.request_id, task.step_id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                          >
                            <Eye className="w-3.5 h-3.5" /> مراجعة واتخاذ قرار
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={pagination} onPageChange={loadData} />
            </>
          )
        ) : activeTab === 'requests' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم الطلب</th>
                    <th className="py-3 px-4">النوع</th>
                    <th className="py-3 px-4">الموضوع</th>
                    <th className="py-3 px-4">مقدم الطلب</th>
                    <th className="py-3 px-4 text-center">المبلغ</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">تفاصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-mono font-bold">{r.request_number}</td>
                      <td className="py-3.5 px-4 font-bold">
                        {APPROVAL_DOCUMENT_TYPE_LABELS[r.document_type] || r.document_type}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">{r.title}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {r.document_number || ''} • مراجعة #{r.revision_count}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">{r.requested_by_name}</td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold">
                        {Number(r.amount || 0).toLocaleString()} {r.currency_code || baseCurrency}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="py-3.5 px-4 text-left">
                        <button
                          type="button"
                          onClick={() => openRequestDetails(r.id)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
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
        ) : activeTab === 'delegations' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">المفوِّض</th>
                  <th className="py-3 px-4">المفوَّض إليه</th>
                  <th className="py-3 px-4">نوع المستند</th>
                  <th className="py-3 px-4">من</th>
                  <th className="py-3 px-4">إلى</th>
                  <th className="py-3 px-4 text-center">الحالة</th>
                  <th className="py-3 px-4 text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {delegations.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 px-4 font-bold">{d.delegator_name}</td>
                    <td className="py-3 px-4 font-bold text-blue-700">{d.delegate_name}</td>
                    <td className="py-3 px-4">
                      {d.document_type ? APPROVAL_DOCUMENT_TYPE_LABELS[d.document_type] : 'جميع المستندات'}
                    </td>
                    <td className="py-3 px-4 font-mono">{new Date(d.valid_from).toLocaleString('ar-YE')}</td>
                    <td className="py-3 px-4 font-mono">{new Date(d.valid_to).toLocaleString('ar-YE')}</td>
                    <td className="py-3 px-4 text-center">
                      <StatusBadge status={d.is_active ? 'active' : 'inactive'} />
                    </td>
                    <td className="py-3 px-4 text-left">
                      {d.is_active && (
                        <button
                          type="button"
                          onClick={async () => {
                            await approvalsApi.deactivateDelegation(d.id);
                            loadData(pagination.page);
                          }}
                          className="text-rose-600 hover:underline font-bold"
                        >
                          إيقاف
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">الرقم</th>
                  <th className="py-3 px-4">العنوان</th>
                  <th className="py-3 px-4">التصنيف</th>
                  <th className="py-3 px-4 text-center">المبلغ</th>
                  <th className="py-3 px-4 text-center">الحالة</th>
                  <th className="py-3 px-4 text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customRequests.map((cr) => (
                  <tr key={cr.id}>
                    <td className="py-3 px-4 font-mono font-bold">{cr.request_number}</td>
                    <td className="py-3 px-4 font-bold">{cr.title}</td>
                    <td className="py-3 px-4">{cr.category}</td>
                    <td className="py-3 px-4 text-center font-mono">{Number(cr.amount).toLocaleString()}</td>
                    <td className="py-3 px-4 text-center">
                      <StatusBadge status={cr.status} />
                    </td>
                    <td className="py-3 px-4 text-left">
                      {['draft', 'returned_for_edit'].includes(cr.status) && (
                        <button
                          type="button"
                          onClick={async () => {
                            await approvalsApi.submitCustomRequest(cr.id);
                            loadData(pagination.page);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold"
                        >
                          <Send className="w-3 h-3" /> إرسال للاعتماد
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Request Details & Decision */}
      {selectedRequest && (
        <Modal
          isOpen={!!selectedRequest}
          onClose={() => setSelectedRequest(null)}
          title={`طلب موافقة: ${selectedRequest.request_number}`}
          maxWidth="4xl"
        >
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block">نوع المستند</span>
                <span className="font-bold">
                  {APPROVAL_DOCUMENT_TYPE_LABELS[selectedRequest.document_type] || selectedRequest.document_type}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">الموضوع</span>
                <span className="font-bold">{selectedRequest.title}</span>
              </div>
              <div>
                <span className="text-slate-400 block">المبلغ</span>
                <span className="font-mono font-black text-emerald-700">
                  {Number(selectedRequest.amount || 0).toLocaleString()} {selectedRequest.currency_code || baseCurrency}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">الحالة</span>
                <StatusBadge status={selectedRequest.status} />
              </div>
            </div>

            {/* Steps */}
            <div>
              <h4 className="text-xs font-black text-slate-800 mb-2">مسار الخطوات</h4>
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                {(selectedRequest.steps || []).map((st) => (
                  <div key={st.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-900">
                        المرحلة {st.step_order}: {st.step_name}{' '}
                        <span className="text-[10px] text-slate-400">(مراجعة #{st.revision_no})</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        المعيّن: {st.assigned_user_name || st.assigned_role_name || st.approver_type}
                        {st.delegated_from_name ? ` (مفوَّض عن ${st.delegated_from_name})` : ''}
                        {st.acted_by_name ? ` • البت بواسطة: ${st.acted_by_name}` : ''}
                      </div>
                      {st.comment && <div className="text-[11px] text-slate-700 mt-1">ملاحظة: {st.comment}</div>}
                    </div>
                    <StatusBadge status={st.status} />
                  </div>
                ))}
              </div>
            </div>

            {/* Decisions History */}
            <div>
              <h4 className="text-xs font-black text-slate-800 mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" /> سجل القرارات
              </h4>
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs max-h-40 overflow-y-auto">
                {(selectedRequest.decisions || []).map((d) => (
                  <div key={d.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold">{d.actor_name}</span>
                      {d.on_behalf_of_name && <span className="text-slate-500"> (نيابة عن {d.on_behalf_of_name})</span>}
                      <span className="mx-1.5 text-blue-700 font-bold">[{d.action}]</span>
                      {d.comment && <span className="text-slate-600">— {d.comment}</span>}
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(d.decided_at).toLocaleString('ar-YE')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Decision Action Box */}
            {selectedRequest.status === 'pending' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                {decideError && <ErrorAlert error={decideError} />}
                <textarea
                  rows={2}
                  value={decisionComment}
                  onChange={(e) => setDecisionComment(e.target.value)}
                  placeholder="أدخل ملاحظاتك أو سبب الرفض / الإعادة للتعديل..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {selectedRequest.requested_by === user?.id && (
                    <button
                      type="button"
                      onClick={() => handleCancelRequest(selectedRequest.id)}
                      className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-xl"
                    >
                      سحب وإلغاء الطلب
                    </button>
                  )}
                  <div className="flex items-center gap-2 mr-auto">
                    <button
                      type="button"
                      disabled={decideLoading}
                      onClick={() => handleDecision('return_for_edit')}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 rounded-xl"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> إعادة للتعديل
                    </button>
                    <button
                      type="button"
                      disabled={decideLoading}
                      onClick={() => handleDecision('reject')}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl"
                    >
                      <XCircle className="w-3.5 h-3.5" /> رفض
                    </button>
                    <button
                      type="button"
                      disabled={decideLoading}
                      onClick={() => handleDecision('approve')}
                      className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> موافقة واعتماد
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Modal: Create Delegation */}
      <Modal isOpen={isDelModalOpen} onClose={() => setIsDelModalOpen(false)} title="إنشاء تفويض صلاحية الموافقة">
        {modalError && <ErrorAlert error={modalError} className="mb-4" />}
        <form onSubmit={handleCreateDelegation} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المفوَّض إليه *</label>
            <select
              required
              value={delegateUserId}
              onChange={(e) => setDelegateUserId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">-- اختر الموظف / المدير البديل --</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">نطاق المستندات</label>
            <select
              value={delDocType}
              onChange={(e) => setDelDocType(e.target.value as any)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">جميع أنواع المستندات</option>
              {Object.entries(APPROVAL_DOCUMENT_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">من تاريخ/وقت *</label>
              <input type="datetime-local" required value={delFrom} onChange={(e) => setDelFrom(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">إلى تاريخ/وقت *</label>
              <input type="datetime-local" required value={delTo} onChange={(e) => setDelTo(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">السبب (إجازة / سفر)</label>
            <input type="text" value={delReason} onChange={(e) => setDelReason(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsDelModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={modalLoading} className="px-5 py-2 text-xs font-bold text-white bg-blue-600 rounded-xl">حفظ التفويض</button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create Custom Request */}
      <Modal isOpen={isCustomModalOpen} onClose={() => setIsCustomModalOpen(false)} title="إنشاء طلب إداري خاص">
        {modalError && <ErrorAlert error={modalError} className="mb-4" />}
        <form onSubmit={handleCreateCustomRequest} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الطلب *</label>
            <input type="text" required value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">التصنيف</label>
              <input type="text" value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">القيمة المالية التقديرية</label>
              <input type="number" step="0.01" min="0" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">التفاصيل</label>
            <textarea rows={3} value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={customSubmitNow} onChange={(e) => setCustomSubmitNow(e.target.checked)} />
            إرسال لمحرك الموافقات مباشرة
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCustomModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={modalLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">حفظ الطلب</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ApprovalsCenterPage;