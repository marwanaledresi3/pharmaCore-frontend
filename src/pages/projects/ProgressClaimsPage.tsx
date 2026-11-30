// pages/projects/ProgressClaimsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Eye,
  Send,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { projectsApi } from '../../api/projectsApi';
import { Pagination as PaginationType } from '../../types';
import {
  ProgressClaim,
  ProgressClaimItem,
  Project,
} from '../../types/projects';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const ProgressClaimsPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManage = isOwner || hasPermission('projects.claims.manage');
  const canPost = isOwner || hasPermission('projects.claims.post');
  const currency = company?.currency_code || 'YER';

  const [claims, setClaims] = useState<ProgressClaim[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });

  const [projectFilter, setProjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Details Modal
  const [selectedClaim, setSelectedClaim] = useState<ProgressClaim | null>(null);

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedProjectObj, setSelectedProjectObj] = useState<Project | null>(null);
  const [projectId, setProjectId] = useState('');
  const [claimType, setClaimType] = useState<'interim' | 'final'>('interim');
  const [claimDate, setClaimDate] = useState(new Date().toISOString().slice(0, 10));
  const [taxRate, setTaxRate] = useState('0');
  const [advDeduction, setAdvDeduction] = useState<string>('');
  const [retAmount, setRetAmount] = useState<string>('');
  const [otherDeductions, setOtherDeductions] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<ProgressClaimItem[]>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const pRes = await projectsApi.listProjects({ limit: 100 });
      setProjects(pRes.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadClaims = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await projectsApi.listClaims({
          project_id: projectFilter || undefined,
          status: statusFilter || undefined,
          page,
          limit: 20,
        });
        setClaims(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل مستخلصات العملاء');
      } finally {
        setIsLoading(false);
      }
    },
    [projectFilter, statusFilter]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadClaims(1);
  }, [loadClaims]);

  const handleSelectProjectForClaim = async (pid: string) => {
    setProjectId(pid);
    if (!pid) {
      setSelectedProjectObj(null);
      setItems([]);
      return;
    }
    try {
      const full = await projectsApi.getProject(pid);
      setSelectedProjectObj(full);
      const boqItems = (full.boq_items || []).map((b) => ({
        boq_item_id: b.id,
        description: b.description,
        unit_price: Number(b.unit_price),
        previous_quantity: Number(b.billed_quantity || 0),
        current_quantity: Math.max(0, Number(b.contract_quantity) - Number(b.billed_quantity || 0)),
      }));
      const nonZero = boqItems.filter((x) => x.current_quantity > 0);
      setItems(
        nonZero.length > 0
          ? nonZero
          : [{ description: 'دفعة أعمال مستخلصة', unit_price: 0, previous_quantity: 0, current_quantity: 1 }]
      );
      setAdvDeduction('');
      setRetAmount('');
    } catch {
      /* ignore */
    }
  };

  const openCreateModal = async () => {
    setFormError(null);
    setClaimType('interim');
    setClaimDate(new Date().toISOString().slice(0, 10));
    setTaxRate('0');
    setOtherDeductions('0');
    setNotes('');
    const firstProj = projects.find((p) => p.customer_id) || projects[0];
    setIsCreateOpen(true);
    if (firstProj) {
      await handleSelectProjectForClaim(firstProj.id);
    }
  };

  const grossCurrent = items.reduce(
    (sum, it) => sum + Number(it.current_quantity || 0) * Number(it.unit_price || 0),
    0
  );
  const calcAdv =
    advDeduction !== ''
      ? Number(advDeduction)
      : Math.round(((grossCurrent * Number(selectedProjectObj?.advance_payment_percent || 0)) / 100) * 100) / 100;
  const calcRet =
    retAmount !== ''
      ? Number(retAmount)
      : Math.round(((grossCurrent * Number(selectedProjectObj?.retention_percent || 0)) / 100) * 100) / 100;
  const earned = Math.max(0, grossCurrent - Number(otherDeductions || 0));
  const calcTax = Math.round(((earned * Number(taxRate || 0)) / 100) * 100) / 100;
  const netReceivable = Math.round((earned - calcAdv - calcRet + calcTax) * 100) / 100;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const validItems = items.filter((i) => Number(i.current_quantity) > 0);
    if (!projectId || validItems.length === 0) {
      setFormError('يجب تحديد المشروع وإدخال كمية حالية أكبر من صفر لبند واحد على الأقل');
      return;
    }

    setFormLoading(true);
    try {
      await projectsApi.createClaim({
        project_id: projectId,
        claim_type: claimType,
        claim_date: claimDate,
        tax_rate: Number(taxRate || 0),
        advance_deduction: advDeduction !== '' ? Number(advDeduction) : null,
        retention_amount: retAmount !== '' ? Number(retAmount) : null,
        other_deductions: Number(otherDeductions || 0),
        notes: notes.trim() || undefined,
        items: validItems,
      });
      setIsCreateOpen(false);
      await loadClaims(1);
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء المستخلص');
    } finally {
      setFormLoading(false);
    }
  };

  const handleAction = async (action: 'submit' | 'post' | 'cancel', claim: ProgressClaim) => {
    if (action === 'post' && !window.confirm(`ترحيل المستخلص (${claim.claim_number})؟ سيتم إنشاء فاتورة عميل وقيد محاسبي تلقائياً.`)) return;
    if (action === 'cancel' && !window.confirm(`إلغاء المستخلص (${claim.claim_number})؟`)) return;
    try {
      if (action === 'submit') await projectsApi.submitClaim(claim.id);
      else if (action === 'post') await projectsApi.postClaim(claim.id);
      else await projectsApi.cancelClaim(claim.id);
      setSelectedClaim(null);
      await loadClaims(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ الإجراء');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
            مستخلصات العملاء (IPC)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إصدار المستخلصات الجارية والختامية من جدول الكميات واحتساب محجوز الضمان والدفعة المقدمة والفوترة التلقائية
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> مستخلص عميل جديد
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل المشاريع</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.project_number} - {p.name}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل الحالات</option>
            <option value="draft">مسودة</option>
            <option value="pending_approval">بانتظار الاعتماد</option>
            <option value="approved">معتمد</option>
            <option value="posted">مرحّل</option>
            <option value="cancelled">ملغي</option>
          </select>
        </div>

        <button type="button" onClick={() => loadClaims(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadClaims(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل المستخلصات..." fullHeight />
        ) : claims.length === 0 ? (
          <EmptyState
            title="لا توجد مستخلصات عملاء"
            description="أنشئ مستخلصاً لاحتساب الأعمال المنفذة وإصدار فاتورة للعميل."
            actionLabel={canManage ? 'إنشاء مستخلص' : undefined}
            onAction={canManage ? openCreateModal : undefined}
            icon={<FileSpreadsheet className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم المستخلص</th>
                    <th className="py-3 px-4">المشروع / العميل</th>
                    <th className="py-3 px-4 text-center">الإجمالي الحالي</th>
                    <th className="py-3 px-4 text-center">الاستقطاعات</th>
                    <th className="py-3 px-4 text-center">الصافي المستحق</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {claims.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-mono font-bold">
                        {c.claim_number} <span className="text-slate-400">(#{c.claim_sequence})</span>
                        <div className="text-[10px] text-slate-400">{String(c.claim_date).slice(0, 10)}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{c.project_name}</div>
                        <div className="text-[10px] text-slate-500">{c.customer_name}</div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold">
                        {Number(c.gross_current_amount).toLocaleString()} {c.currency_code || currency}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-amber-700">
                        {(Number(c.retention_amount) + Number(c.advance_deduction) + Number(c.other_deductions)).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-black text-emerald-700">
                        {Number(c.net_receivable_amount).toLocaleString()} {c.currency_code || currency}
                      </td>
                      <td className="py-3.5 px-4 text-center"><StatusBadge status={c.status} /></td>
                      <td className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={async () => setSelectedClaim(await projectsApi.getClaim(c.id))}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canManage && ['draft', 'returned_for_edit'].includes(c.status) && (
                            <button type="button" onClick={() => handleAction('submit', c)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg" title="إرسال للاعتماد">
                              <Send className="w-4 h-4" />
                            </button>
                          )}
                          {canPost && ['draft', 'approved'].includes(c.status) && (
                            <button type="button" onClick={() => handleAction('post', c)} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg" title="ترحيل وفوترة">
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadClaims} />
          </>
        )}
      </div>

      {/* Create Claim Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إنشاء مستخلص عميل جديد" maxWidth="5xl">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المشروع *</label>
              <select required value={projectId} onChange={(e) => handleSelectProjectForClaim(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                <option value="">-- اختر المشروع --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.project_number} - {p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع المستخلص</label>
              <select value={claimType} onChange={(e) => setClaimType(e.target.value as any)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                <option value="interim">مستخلص جاري</option>
                <option value="final">مستخلص ختامي</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ المستخلص</label>
              <input type="date" value={claimDate} onChange={(e) => setClaimDate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr>
                  <th className="p-2">الوصف</th>
                  <th className="p-2 w-24 text-center">سابقاً</th>
                  <th className="p-2 w-28 text-center">الحالي *</th>
                  <th className="p-2 w-28 text-center">السعر</th>
                  <th className="p-2 w-28 text-center">الإجمالي</th>
                  <th className="p-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="p-1.5">
                      <input
                        type="text"
                        required
                        value={it.description}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setItems(next);
                        }}
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
                      />
                    </td>
                    <td className="p-1.5 text-center font-mono text-slate-500">{Number(it.previous_quantity)}</td>
                    <td className="p-1.5">
                      <input
                        type="number"
                        step="0.001"
                        min="0"
                        value={it.current_quantity}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...next[idx], current_quantity: Number(e.target.value) };
                          setItems(next);
                        }}
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs font-mono text-center"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={it.unit_price}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...next[idx], unit_price: Number(e.target.value) };
                          setItems(next);
                        }}
                        className="w-full rounded-lg border border-slate-300 p-1.5 text-xs font-mono text-center"
                      />
                    </td>
                    <td className="p-1.5 text-center font-mono font-bold">
                      {(Number(it.current_quantity || 0) * Number(it.unit_price || 0)).toLocaleString()}
                    </td>
                    <td className="p-1.5 text-center">
                      <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-rose-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={() => setItems((prev) => [...prev, { description: 'بند أعمال إضافي', unit_price: 0, previous_quantity: 0, current_quantity: 1 }])}
            className="text-xs font-bold text-indigo-600 hover:underline"
          >
            + إضافة بند للمستخلص
          </button>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">استقطاع دفعة مقدمة</label>
              <input type="number" step="0.01" min="0" placeholder={String(calcAdv)} value={advDeduction} onChange={(e) => setAdvDeduction(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">محجوز ضمان الأعمال</label>
              <input type="number" step="0.01" min="0" placeholder={String(calcRet)} value={retAmount} onChange={(e) => setRetAmount(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">خصومات أخرى</label>
              <input type="number" step="0.01" min="0" value={otherDeductions} onChange={(e) => setOtherDeductions(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">نسبة الضريبة %</label>
              <input type="number" step="0.1" min="0" max="100" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
            <span className="font-bold text-emerald-900">صافي المبلغ المستحق للفوترة (Net Receivable):</span>
            <span className="text-lg font-black font-mono text-emerald-700">{netReceivable.toLocaleString()} {currency}</span>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ المستخلص'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      {selectedClaim && (
        <Modal isOpen={!!selectedClaim} onClose={() => setSelectedClaim(null)} title={`تفاصيل المستخلص: ${selectedClaim.claim_number}`} maxWidth="4xl">
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div><span className="text-slate-400 block">المشروع</span><span className="font-bold">{selectedClaim.project_name}</span></div>
              <div><span className="text-slate-400 block">العميل</span><span className="font-bold">{selectedClaim.customer_name}</span></div>
              <div><span className="text-slate-400 block">الفاتورة / القيد</span><span className="font-mono font-bold">{selectedClaim.invoice_number || '-'} / {selectedClaim.journal_entry_number || '-'}</span></div>
              <div><span className="text-slate-400 block">الصافي</span><span className="font-mono font-black text-emerald-700">{Number(selectedClaim.net_receivable_amount).toLocaleString()} {currency}</span></div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-right">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                  <tr>
                    <th className="p-2.5">البند</th>
                    <th className="p-2.5 text-center">سابق</th>
                    <th className="p-2.5 text-center">حالي</th>
                    <th className="p-2.5 text-center">تراكمي</th>
                    <th className="p-2.5 text-center">القيمة الحالية</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(selectedClaim.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2.5 font-bold">{it.description}</td>
                      <td className="p-2.5 text-center font-mono">{Number(it.previous_quantity)}</td>
                      <td className="p-2.5 text-center font-mono font-bold text-indigo-700">{Number(it.current_quantity)}</td>
                      <td className="p-2.5 text-center font-mono">{Number(it.cumulative_quantity)}</td>
                      <td className="p-2.5 text-center font-mono font-bold">{Number(it.current_amount).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              {canManage && ['draft', 'returned_for_edit'].includes(selectedClaim.status) && (
                <button type="button" onClick={() => handleAction('cancel', selectedClaim)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 text-rose-700 font-bold rounded-xl">
                  <XCircle className="w-3.5 h-3.5" /> إلغاء
                </button>
              )}
              {canPost && ['draft', 'approved'].includes(selectedClaim.status) && (
                <button type="button" onClick={() => handleAction('post', selectedClaim)} className="inline-flex items-center gap-1 px-4 py-1.5 bg-emerald-600 text-white font-bold rounded-xl">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ترحيل وإنشاء فاتورة العميل
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ProgressClaimsPage;