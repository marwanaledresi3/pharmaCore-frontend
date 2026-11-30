import React, { useState, useEffect, useCallback } from 'react';
import {
  Scale,
  Plus,
  RefreshCw,
  Printer,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  FolderKanban,
} from 'lucide-react';
import { journalEntriesApi } from '../api/journalEntriesApi';
import { accountsApi } from '../api/accountsApi';
import { costCentersApi } from '../api/costCentersApi';
import { projectsApi } from '../api/projectsApi';
import { JournalEntry, Account, CostCenter, Pagination as PaginationType } from '../types';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';
import { Pagination } from '../components/common/Pagination';
import { PrintPreviewModal } from '../components/common/PrintPreviewModal';
import { useAuth } from '../context/AuthContext';

interface ProjectOption {
  id: string;
  name: string;
  project_number?: string;
}

const SOURCE_TYPE_LABELS: Record<string, string> = {
  manual: 'يدوي',
  adjustment: 'تسوية',
  sales: 'مبيعات',
  sales_invoice: 'فاتورة مبيعات',
  sale_cogs: 'تكلفة مبيعات',
  sales_payment: 'تحصيل مبيعات',
  purchase: 'مشتريات',
  purchase_invoice: 'فاتورة مشتريات',
  purchase_payment: 'سداد مشتريات',
  goods_receipt: 'استلام مخزني',
  payment: 'سند دفع/قبض',
  expense: 'مصروف',
  sale_return: 'مرتجع مبيعات',
  purchase_return: 'مرتجع مشتريات',
  credit_note: 'إشعار دائن',
  debit_note: 'إشعار مدين',
  payroll: 'رواتب',
  depreciation: 'إهلاك أصول',
  asset_disposal: 'استبعاد أصل',
  asset_purchase: 'شراء أصل',
  asset_maintenance: 'صيانة أصل',
  custody: 'عهدة',
  custody_settlement: 'تسوية عهدة',
  advance: 'سلفة',
  advance_payment: 'سداد سلفة',
  cash_transfer: 'تحويل نقدي',
  cash_transfer_dispatch: 'إرسال تحويل نقدي',
  cash_transfer_receipt: 'استلام تحويل نقدي',
  bank_transaction: 'حركة بنكية',
  bank_opening: 'رصيد افتتاحي بنكي',
  cash_register_opening: 'رصيد افتتاحي صندوق',
  cheque: 'شيك',
  cash_shift_variance: 'فروق وردية صندوق',
  bank_reconciliation: 'تسوية بنكية',
  manufacturing: 'تصنيع',
  production_order: 'أمر إنتاج',
  material_issue: 'صرف مواد إنتاج',
  production_receipt: 'استلام إنتاج',
  scrap: 'سكراب / تالف',
  service_contract: 'عقد خدمة',
  work_order: 'أمر عمل',
  project_cost: 'تكلفة مشروع',
  progress_claim: 'مستخلص',
  subcontractor_bill: 'فاتورة مقاول باطن',
  period_closing: 'إقفال فترة مالية',
};

export const JournalEntriesPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 15, total: 0 });
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Postable accounts, cost centers & projects
  const [postableAccounts, setPostableAccounts] = useState<Account[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [tbCostCenterId, setTbCostCenterId] = useState<string>('');
  const [tbProjectId, setTbProjectId] = useState<string>('');

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [description, setDescription] = useState('قيد تسوية يدوي');
  const [lines, setLines] = useState<
    Array<{
      account_id: string;
      cost_center_id: string;
      debit: number;
      credit: number;
      description: string;
    }>
  >([]);

  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Details Modal
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Print Modal
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  // Trial Balance Modal
  const [isTbOpen, setIsTbOpen] = useState(false);
  const [trialBalanceData, setTrialBalanceData] = useState<any[]>([]);
  const [tbLoading, setTbLoading] = useState(false);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const statusParam = statusFilter === 'all' ? undefined : statusFilter;
        const sourceParam = sourceFilter === 'all' ? undefined : sourceFilter;

        const [entriesRes, accountsRes, ccRes, projRes] = await Promise.all([
          journalEntriesApi.list({
            status: statusParam,
            source_type: sourceParam,
            project_id: projectFilter || undefined,
            page,
            limit: 15,
          } as any),
          accountsApi.listPostable(),
          costCentersApi.list({ is_active: true, is_postable: true }).catch(() => []),
          projectsApi?.listProjects
            ? projectsApi.listProjects({ page, limit: 20  }).catch(() => null)
            : Promise.resolve(null),
        ]);

        setEntries(entriesRes.items);
        setPagination(entriesRes.pagination);
        setPostableAccounts(accountsRes);
        setCostCenters(Array.isArray(ccRes) ? ccRes : (ccRes as any)?.items || []);

        if (projRes) {
          const projList = Array.isArray(projRes)
            ? projRes
            : (projRes as any)?.items || (projRes as any)?.data?.items || [];
          setProjects(projList);
        }
      } catch (err: any) {
        setError(err.message || 'فشل تحميل القيود اليومية');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, sourceFilter, projectFilter]
  );

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const getProjectLabel = (item: any): string | null => {
    if (item?.project_name) {
      return item.project_number ? `${item.project_number} — ${item.project_name}` : item.project_name;
    }
    if (item?.project_id) {
      const found = projects.find((p) => p.id === item.project_id);
      if (found) {
        return found.project_number ? `${found.project_number} — ${found.name}` : found.name;
      }
    }
    return null;
  };

  const openCreateModal = () => {
    const acc1 = postableAccounts[0]?.id || '';
    const acc2 = postableAccounts[1]?.id || acc1;

    setEntryDate(new Date().toISOString().slice(0, 10));
    setSelectedProjectId(projectFilter || '');
    setDescription('قيد تسوية يدوي');
    setLines([
      { account_id: acc1, cost_center_id: '', debit: 1000, credit: 0, description: 'طرف مدين' },
      { account_id: acc2, cost_center_id: '', debit: 0, credit: 1000, description: 'طرف دائن' },
    ]);
    setFormError(null);
    setIsCreateOpen(true);
  };

  const addLine = () => {
    const firstAcc = postableAccounts[0]?.id || '';
    setLines((prev) => [
      ...prev,
      { account_id: firstAcc, cost_center_id: '', debit: 0, credit: 0, description: '' },
    ]);
  };

  const removeLine = (idx: number) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateLine = (idx: number, field: string, val: any) => {
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, [field]: val } : l))
    );
  };

  const totalDebit = lines.reduce((acc, l) => acc + (Number(l.debit) || 0), 0);
  const totalCredit = lines.reduce((acc, l) => acc + (Number(l.credit) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBalanced) {
      setFormError('القيد غير متوازن! يجب أن يتساوى إجمالي المدين مع إجمالي الدائن تماماً.');
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      await journalEntriesApi.create({
        entry_date: entryDate,
        project_id: selectedProjectId || null,
        description,
        lines: lines.map((l) => ({
          account_id: l.account_id,
          cost_center_id: l.cost_center_id || null,
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          description: l.description,
        })),
      } as any);
      setIsCreateOpen(false);
      loadData(1);
    } catch (err: any) {
      setFormError(err.message || 'فشل إنشاء القيد اليومي');
    } finally {
      setFormLoading(false);
    }
  };

  const openDetailsModal = async (entry: JournalEntry) => {
    setSelectedEntry(entry);
    setIsDetailsOpen(true);
    try {
      const detailed = await journalEntriesApi.getOne(entry.id);
      setSelectedEntry(detailed);
    } catch {
      //
    }
  };

  const handlePostEntry = async () => {
    if (!selectedEntry) return;
    if (!window.confirm('هل أنت متأكد من ترحيل القيد إلى دفاتر الأستاذ نهائياً؟')) return;
    setActionLoading(true);
    try {
      await journalEntriesApi.post(selectedEntry.id);
      setIsDetailsOpen(false);
      loadData(pagination.page);
    } catch (err: any) {
      alert(err.message || 'فشل ترحيل القيد');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnpostEntry = async () => {
    if (!selectedEntry) return;
    if (!window.confirm('هل أنت متأكد من إلغاء ترحيل هذا القيد وإعادته كمسودة؟')) return;
    setActionLoading(true);
    try {
      await journalEntriesApi.unpost(selectedEntry.id);
      setIsDetailsOpen(false);
      loadData(pagination.page);
    } catch (err: any) {
      alert(err.message || 'فشل إلغاء ترحيل القيد');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا القيد؟')) return;
    try {
      await journalEntriesApi.delete(id);
      loadData(pagination.page);
    } catch (err: any) {
      alert(err.message || 'فشل حذف القيد (لا يمكن حذف القيود المرحّلة)');
    }
  };

  const fetchTrialBalance = async (costCenterId: string, projectId: string = tbProjectId) => {
    setTbLoading(true);
    try {
      const res = await journalEntriesApi.getTrialBalance({
        cost_center_id: costCenterId || undefined,
        project_id: projectId || undefined,
      } as any);
      setTrialBalanceData(Array.isArray(res) ? res : []);
    } catch {
      setTrialBalanceData([]);
    } finally {
      setTbLoading(false);
    }
  };

  const openTrialBalanceModal = async () => {
    const initialProj = projectFilter || '';
    setTbProjectId(initialProj);
    setIsTbOpen(true);
    await fetchTrialBalance(tbCostCenterId, initialProj);
  };

  const getCostCenterLabel = (line: any): string => {
    if (line.cost_center_code && line.cost_center_name) {
      return `${line.cost_center_code} - ${line.cost_center_name}`;
    }
    if (line.cost_center_name) return line.cost_center_name;
    if (line.cost_center_id) {
      const found = costCenters.find((c) => c.id === line.cost_center_id);
      if (found) return `${found.code} - ${found.name}`;
    }
    return '-';
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">سجل القيود اليومية</h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة القيود المالية الآلية واليدوية، مراكز التكلفة والمشاريع، ترحيل العمليات، وميزان المراجعة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openTrialBalanceModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs transition"
          >
            <Scale className="w-4 h-4" />
            ميزان المراجعة
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            إنشاء قيد يدوي
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">الحالة:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">جميع القيود</option>
              <option value="posted">القيود المرحّلة فقط</option>
              <option value="pending_approval">بانتظار الاعتماد</option>
              <option value="draft">المسودات غير المرحّلة</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">المصدر:</span>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">جميع المصادر</option>
              {Object.entries(SOURCE_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {projects.length > 0 && (
            <div className="flex items-center gap-1.5">
              <FolderKanban className="w-4 h-4 text-slate-400" />
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="">جميع المشاريع</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.project_number ? `${p.project_number} — ${p.name}` : p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => loadData(pagination.page)}
          disabled={isLoading}
          className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition"
          title="تحديث"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      {/* Entries Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري جلب القيود اليومية..." fullHeight />
        ) : entries.length === 0 ? (
          <EmptyState
            title="لا توجد قيود مسجلة"
            description="يتم توليد القيود تلقائياً عند العمليات المالية والتصنيع، أو يمكنك إنشاء قيد يدوي."
            icon={<Scale className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم القيد</th>
                    <th className="py-3 px-4">التاريخ</th>
                    <th className="py-3 px-4">البيان والشرح</th>
                    <th className="py-3 px-4">المشروع</th>
                    <th className="py-3 px-4 text-center">المصدر</th>
                    <th className="py-3 px-4 text-center">إجمالي المدين</th>
                    <th className="py-3 px-4 text-center">إجمالي الدائن</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entries.map((e: any) => {
                    const projLabel = getProjectLabel(e);
                    return (
                      <tr key={e.id} className="hover:bg-slate-50/50 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          #{e.entry_number_display || e.entry_number}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-mono">
                          {String(e.entry_date).slice(0, 10)}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-800">{e.description}</td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-[160px] truncate" title={projLabel || undefined}>
                          {projLabel ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {projLabel}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700 font-semibold">
                            {SOURCE_TYPE_LABELS[e.source_type || 'manual'] || e.source_type || 'يدوي'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-emerald-700">
                          {Number(e.total_debit || 0).toLocaleString()} {baseCurrency}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-900">
                          {Number(e.total_credit || 0).toLocaleString()} {baseCurrency}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <StatusBadge status={e.status} />
                        </td>
                        <td className="py-3.5 px-4 text-left">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openDetailsModal(e)}
                              title="عرض أطراف القيد"
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {e.status === 'draft' && (
                              <button
                                type="button"
                                onClick={() => handleDeleteEntry(e.id)}
                                title="حذف القيد"
                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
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

      {/* Create Journal Entry Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إنشاء قيد محاسبي يدوي" maxWidth="5xl">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className={`grid grid-cols-1 ${projects.length > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ القيد *</label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
              />
            </div>

            {projects.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المشروع (اختياري)</label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs"
                >
                  <option value="">-- بدون مشروع --</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.project_number ? `${p.project_number} — ${p.name}` : p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">بيان وشرح القيد *</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
            </div>
          </div>

          {/* Lines Table */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className="text-xs font-bold text-slate-800">أطراف القيد المحاسبي</h4>
              <button
                type="button"
                onClick={addLine}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة طرف
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5 min-w-[180px]">الحساب المالي</th>
                    <th className="p-2.5 min-w-[150px]">مركز التكلفة</th>
                    <th className="p-2.5 text-center w-28">مدين ({baseCurrency})</th>
                    <th className="p-2.5 text-center w-28">دائن ({baseCurrency})</th>
                    <th className="p-2.5 min-w-[140px]">البيان الخاص بالطرف</th>
                    <th className="p-2.5 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lines.map((l, idx) => (
                    <tr key={idx}>
                      <td className="p-2">
                        <select
                          required
                          value={l.account_id}
                          onChange={(e) => updateLine(idx, 'account_id', e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                        >
                          {postableAccounts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.code} - {a.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <select
                          value={l.cost_center_id}
                          onChange={(e) => updateLine(idx, 'cost_center_id', e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                        >
                          <option value="">-- بدون مركز تكلفة --</option>
                          {costCenters.map((cc) => (
                            <option key={cc.id} value={cc.id}>
                              {cc.code} - {cc.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={l.debit}
                          onChange={(e) => updateLine(idx, 'debit', Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-300 p-1 text-xs text-center font-mono"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={l.credit}
                          onChange={(e) => updateLine(idx, 'credit', Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-300 p-1 text-xs text-center font-mono"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={l.description}
                          onChange={(e) => updateLine(idx, 'description', e.target.value)}
                          placeholder="شرح البند"
                          className="w-full rounded-lg border border-slate-300 p-1 text-xs"
                        />
                      </td>
                      <td className="p-2 text-center">
                        {lines.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Balance check indicator */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 mt-2 text-xs">
              <div className="flex flex-wrap gap-4 font-mono font-bold">
                <span>
                  إجمالي المدين: <span className="text-emerald-700">{totalDebit.toFixed(2)}</span>
                </span>
                <span>
                  إجمالي الدائن: <span className="text-slate-900">{totalCredit.toFixed(2)}</span>
                </span>
                <span>
                  الفرق:{' '}
                  <span
                    className={isBalanced ? 'text-emerald-600' : 'text-rose-600 font-black'}
                  >
                    {Math.abs(totalDebit - totalCredit).toFixed(2)}
                  </span>
                </span>
              </div>
              <div>
                {isBalanced ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    القيد متوازن وجاهز
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-100 px-2.5 py-0.5 rounded-full">
                    <XCircle className="w-3.5 h-3.5" />
                    القيد غير متوازن
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={formLoading || !isBalanced}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50"
            >
              {formLoading ? 'جاري الحفظ...' : 'حفظ القيد كمسودة'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      {selectedEntry && (
        <Modal
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          title={`تفاصيل القيد المحاسبي: #${selectedEntry.entry_number_display || selectedEntry.entry_number}`}
          maxWidth="5xl"
        >
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">البيان</span>
                <span className="font-bold text-slate-900 text-sm">{selectedEntry.description}</span>
              </div>
              {getProjectLabel(selectedEntry) && (
                <div>
                  <span className="text-slate-400 block mb-0.5">المشروع</span>
                  <span className="font-bold text-indigo-700 text-sm">
                    {getProjectLabel(selectedEntry)}
                  </span>
                </div>
              )}
              <div>
                <span className="text-slate-400 block mb-0.5">المصدر</span>
                <span className="font-semibold text-slate-800">
                  {SOURCE_TYPE_LABELS[selectedEntry.source_type || 'manual'] || selectedEntry.source_type || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">التاريخ</span>
                <span className="font-mono text-slate-800">
                  {String(selectedEntry.entry_date).slice(0, 10)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">الحالة</span>
                <StatusBadge status={selectedEntry.status} />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">رمز الحساب</th>
                    <th className="p-2.5">اسم الحساب</th>
                    <th className="p-2.5">مركز التكلفة</th>
                    <th className="p-2.5 text-center">مدين</th>
                    <th className="p-2.5 text-center">دائن</th>
                    <th className="p-2.5">البيان</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(selectedEntry.lines || []).map((l, idx) => (
                    <tr key={idx}>
                      <td className="p-2.5 font-mono font-bold text-slate-800">{l.account_code}</td>
                      <td className="p-2.5 font-semibold text-slate-900">{l.account_name}</td>
                      <td className="p-2.5 text-slate-600">{getCostCenterLabel(l)}</td>
                      <td className="p-2.5 text-center font-mono font-bold text-emerald-700">
                        {Number(l.debit || 0) > 0 ? Number(l.debit).toLocaleString() : '-'}
                      </td>
                      <td className="p-2.5 text-center font-mono font-bold text-slate-800">
                        {Number(l.credit || 0) > 0 ? Number(l.credit).toLocaleString() : '-'}
                      </td>
                      <td className="p-2.5 text-slate-500">{l.description || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsPrintOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <Printer className="w-4 h-4" />
                طباعة سند القيد
              </button>

              <div className="flex items-center gap-2">
                {selectedEntry.status !== 'posted' ? (
                  <button
                    type="button"
                    onClick={handlePostEntry}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {actionLoading ? 'جاري الترحيل...' : 'ترحيل القيد نهائياً'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleUnpostEntry}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg"
                  >
                    <XCircle className="w-4 h-4" />
                    {actionLoading ? 'جاري الإلغاء...' : 'إلغاء الترحيل'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Trial Balance Modal */}
      <Modal isOpen={isTbOpen} onClose={() => setIsTbOpen(false)} title="ميزان المراجعة المحاسبي" maxWidth="4xl">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">مركز التكلفة:</span>
                <select
                  value={tbCostCenterId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setTbCostCenterId(nextId);
                    fetchTrialBalance(nextId, tbProjectId);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">جميع مراكز التكلفة</option>
                  {costCenters.map((cc) => (
                    <option key={cc.id} value={cc.id}>
                      {cc.code} - {cc.name}
                    </option>
                  ))}
                </select>
              </div>

              {projects.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">المشروع:</span>
                  <select
                    value={tbProjectId}
                    onChange={(e) => {
                      const nextProj = e.target.value;
                      setTbProjectId(nextProj);
                      fetchTrialBalance(tbCostCenterId, nextProj);
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">جميع المشاريع</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.project_number ? `${p.project_number} — ${p.name}` : p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {tbLoading ? (
            <LoadingSpinner message="جاري احتساب ميزان المراجعة من كافة القيود المرحّلة..." />
          ) : trialBalanceData.length === 0 ? (
            <p className="text-center py-6 text-xs text-slate-400">لا توجد بيانات لميزان المراجعة</p>
          ) : (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">رمز الحساب</th>
                    <th className="p-2.5">اسم الحساب</th>
                    <th className="p-2.5 text-center">مجموع المدين</th>
                    <th className="p-2.5 text-center">مجموع الدائن</th>
                    <th className="p-2.5 text-center">الرصيد النهائي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trialBalanceData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2.5 font-mono font-bold text-slate-800">{row.code}</td>
                      <td className="p-2.5 font-semibold text-slate-900">{row.name}</td>
                      <td className="p-2.5 text-center font-mono font-bold text-emerald-700">
                        {Number(row.total_debit || 0).toLocaleString()}
                      </td>
                      <td className="p-2.5 text-center font-mono font-bold text-slate-800">
                        {Number(row.total_credit || 0).toLocaleString()}
                      </td>
                      <td className="p-2.5 text-center font-mono font-black text-blue-700">
                        {Number(row.balance || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsTbOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl"
            >
              إغلاق
            </button>
          </div>
        </div>
      </Modal>

      {/* Print Voucher Modal */}
      {selectedEntry && (
        <PrintPreviewModal
          isOpen={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          title="سند قيد محاسبي يومي"
          documentType="قيد يومية"
          documentNumber={selectedEntry.entry_number_display || selectedEntry.entry_number}
          documentDate={String(selectedEntry.entry_date).slice(0, 10)}
          partyTitle="البيان والشرح"
          partyName={selectedEntry.description}
          currencyCode={baseCurrency}
          company={company}
          summary={[
            ...(getProjectLabel(selectedEntry)
              ? [{ label: 'المشروع', value: getProjectLabel(selectedEntry)! }]
              : []),
            {
              label: 'إجمالي طرف المدين',
              value: Number(selectedEntry.total_debit || 0),
            },
            {
              label: 'إجمالي طرف الدائن',
              value: Number(selectedEntry.total_credit || 0),
              isTotal: true,
            },
          ]}
        />
      )}
    </div>
  );
};