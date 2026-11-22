// pages/approvals/ApprovalWorkflowsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  GitBranch,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { approvalsApi } from '../../api/approvalsApi';
import { request, normalizeList } from '../../api/client';
import { Pagination as PaginationType } from '../../types';
import {
  APPROVAL_DOCUMENT_TYPE_LABELS,
  ApprovalDocumentType,
  ApprovalWorkflow,
  ApprovalWorkflowCondition,
  ApprovalWorkflowStep,
  ApproverType,
  ConditionField,
  ConditionOperator,
} from '../../types/approvals';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const ApprovalWorkflowsPage: React.FC = () => {
  const [workflows, setWorkflows] = useState<ApprovalWorkflow[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [users, setUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [roles, setRoles] = useState<Array<{ id: string; name: string }>>([]);

  const [docTypeFilter, setDocTypeFilter] = useState<'' | ApprovalDocumentType>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [documentType, setDocumentType] = useState<ApprovalDocumentType>('purchase_order');
  const [priority, setPriority] = useState<number>(100);
  const [allowSelfApproval, setAllowSelfApproval] = useState(false);
  const [onResubmitMode, setOnResubmitMode] = useState<'restart' | 'resume_from_returned_step'>('restart');
  const [isActive, setIsActive] = useState(true);
  const [conditions, setConditions] = useState<ApprovalWorkflowCondition[]>([]);
  const [steps, setSteps] = useState<ApprovalWorkflowStep[]>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [uRes, rRes] = await Promise.all([
        request('/users', { params: { limit: 100 } }).then(normalizeList<any>).catch(() => ({ items: [] })),
        request('/roles', { params: { limit: 100 } }).then(normalizeList<any>).catch(() => ({ items: [] })),
      ]);
      setUsers(uRes.items || []);
      setRoles(rRes.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadWorkflows = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await approvalsApi.listWorkflows({
          document_type: docTypeFilter || undefined,
          page,
          limit: 20,
        });
        setWorkflows(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل قوالب الموافقات');
      } finally {
        setIsLoading(false);
      }
    },
    [docTypeFilter]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadWorkflows(1);
  }, [loadWorkflows]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setCode('');
    setDocumentType('purchase_order');
    setPriority(100);
    setAllowSelfApproval(false);
    setOnResubmitMode('restart');
    setIsActive(true);
    setConditions([]);
    setSteps([
      {
        step_order: 1,
        step_name: 'اعتماد المدير المباشر',
        execution_mode: 'sequential',
        parallel_completion_rule: 'all',
        approver_type: 'direct_manager',
        sla_hours: 24,
      },
    ]);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = async (wfId: string) => {
    setFormError(null);
    try {
      const wf = await approvalsApi.getWorkflow(wfId);
      setEditingId(wf.id);
      setName(wf.name);
      setCode(wf.code || '');
      setDocumentType(wf.document_type);
      setPriority(wf.priority);
      setAllowSelfApproval(wf.allow_self_approval);
      setOnResubmitMode(wf.on_resubmit_mode);
      setIsActive(wf.is_active);
      setConditions(wf.conditions || []);
      setSteps(wf.steps || []);
      setIsModalOpen(true);
    } catch (err: any) {
      window.alert(err?.message || 'فشل تحميل القالب');
    }
  };

  const addCondition = () => {
    setConditions((prev) => [
      ...prev,
      { field_name: 'amount', operator: 'gte', value_json: 0 },
    ]);
  };

  const addStep = () => {
    const nextOrder = steps.length > 0 ? Math.max(...steps.map((s) => s.step_order)) + 1 : 1;
    setSteps((prev) => [
      ...prev,
      {
        step_order: nextOrder,
        step_name: `المرحلة ${nextOrder}`,
        execution_mode: 'sequential',
        parallel_completion_rule: 'all',
        approver_type: 'role',
        approver_role_id: roles[0]?.id || null,
        sla_hours: 24,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('اسم القالب مطلوب');
      return;
    }
    if (steps.length === 0) {
      setFormError('يجب إضافة خطوة موافقة واحدة على الأقل');
      return;
    }

    setFormLoading(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim() || null,
        document_type: documentType,
        priority: Number(priority || 100),
        allow_self_approval: allowSelfApproval,
        on_resubmit_mode: onResubmitMode,
        is_active: isActive,
        conditions,
        steps,
      };
      if (editingId) {
        await approvalsApi.updateWorkflow(editingId, payload);
      } else {
        await approvalsApi.createWorkflow(payload);
      }
      setIsModalOpen(false);
      await loadWorkflows(pagination.page);
    } catch (err: any) {
      setFormError(err?.message || 'فشل حفظ قالب الموافقة');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا القالب؟')) return;
    try {
      await approvalsApi.deleteWorkflow(id);
      await loadWorkflows(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر حذف القالب');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-indigo-600" />
            إعداد قوالب ومسارات الموافقات
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            تعريف شروط التطبيق وخطوات الاعتماد (متسلسلة / متوازية / هجينة) لكل نوع مستند في النظام
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
        >
          <Plus className="w-4 h-4" /> قالب موافقة جديد
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <select
          value={docTypeFilter}
          onChange={(e) => setDocTypeFilter(e.target.value as any)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">كل أنواع المستندات</option>
          {Object.entries(APPROVAL_DOCUMENT_TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>

        <button type="button" onClick={() => loadWorkflows(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadWorkflows(pagination.page)} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل القوالب..." fullHeight />
        ) : workflows.length === 0 ? (
          <EmptyState
            title="لا توجد قوالب موافقات"
            description="أنشئ قوالب الموافقات لتحديد من يعتمد أوامر الشراء والمصروفات والتحويلات."
            actionLabel="إنشاء أول قالب"
            onAction={openCreate}
            icon={<ShieldCheck className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">الاسم</th>
                    <th className="py-3 px-4">نوع المستند</th>
                    <th className="py-3 px-4 text-center">الأولوية</th>
                    <th className="py-3 px-4 text-center">الشروط / الخطوات</th>
                    <th className="py-3 px-4 text-center">اعتماد النفس</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workflows.map((wf) => (
                    <tr key={wf.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {wf.name}
                        {wf.code && <div className="text-[10px] font-mono text-slate-400">{wf.code}</div>}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-indigo-700">
                        {APPROVAL_DOCUMENT_TYPE_LABELS[wf.document_type] || wf.document_type}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono">{wf.priority}</td>
                      <td className="py-3.5 px-4 text-center font-mono">
                        {wf.conditions_count ?? 0} شرط • {wf.steps_count ?? 0} خطوة
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {wf.allow_self_approval ? 'مسموح' : 'ممنوع'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={wf.is_active ? 'active' : 'inactive'} />
                      </td>
                      <td className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => openEdit(wf.id)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => handleDelete(wf.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadWorkflows} />
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'تعديل قالب الموافقة' : 'إنشاء قالب موافقة جديد'}
        maxWidth="5xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم القالب *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع المستند *</label>
              <select
                disabled={Boolean(editingId)}
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value as ApprovalDocumentType)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs disabled:bg-slate-100"
              >
                {Object.entries(APPROVAL_DOCUMENT_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الأولوية (الأصغر أولاً)</label>
              <input type="number" min={1} value={priority} onChange={(e) => setPriority(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <input type="checkbox" checked={allowSelfApproval} onChange={(e) => setAllowSelfApproval(e.target.checked)} />
              السماح باعتماد الموظف لطلبه
            </label>
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              القالب نشط
            </label>
            <div>
              <span className="font-bold text-slate-700 ml-2">عند الإعادة للتعديل:</span>
              <select value={onResubmitMode} onChange={(e) => setOnResubmitMode(e.target.value as any)} className="rounded-lg border border-slate-300 p-1 text-xs">
                <option value="restart">إعادة المسار من البداية</option>
                <option value="resume_from_returned_step">الاستئناف من خطوة الإرجاع</option>
              </select>
            </div>
          </div>

          {/* Conditions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800">شروط التطبيق (اختياري)</h4>
              <button type="button" onClick={addCondition} className="text-xs font-bold text-indigo-600 hover:underline">
                + إضافة شرط
              </button>
            </div>
            {conditions.map((c, idx) => (
              <div key={idx} className="grid grid-cols-4 gap-2 items-center bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs">
                <select
                  value={c.field_name}
                  onChange={(e) => {
                    const next = [...conditions];
                    next[idx] = { ...next[idx], field_name: e.target.value as ConditionField };
                    setConditions(next);
                  }}
                  className="rounded-lg border border-slate-300 p-1.5"
                >
                  <option value="amount">المبلغ (amount)</option>
                  <option value="discount_rate">نسبة الخصم (discount_rate)</option>
                  <option value="difference_amount">فرق الجرد (difference_amount)</option>
                  <option value="payment_type">نوع الدفع (payment_type)</option>
                  <option value="branch_id">الفرع (branch_id)</option>
                  <option value="department_id">القسم (department_id)</option>
                  <option value="category">التصنيف (category)</option>
                </select>
                <select
                  value={c.operator}
                  onChange={(e) => {
                    const next = [...conditions];
                    next[idx] = { ...next[idx], operator: e.target.value as ConditionOperator };
                    setConditions(next);
                  }}
                  className="rounded-lg border border-slate-300 p-1.5"
                >
                  <option value="gte">أكبر أو يساوي (&gt;=)</option>
                  <option value="gt">أكبر من (&gt;)</option>
                  <option value="lte">أقل أو يساوي (&lt;=)</option>
                  <option value="lt">أقل من (&lt;)</option>
                  <option value="eq">يساوي (=)</option>
                  <option value="neq">لا يساوي (!=)</option>
                </select>
                <input
                  type="text"
                  value={typeof c.value_json === 'object' ? JSON.stringify(c.value_json) : String(c.value_json ?? '')}
                  onChange={(e) => {
                    const next = [...conditions];
                    const val = e.target.value;
                    next[idx] = { ...next[idx], value_json: !isNaN(Number(val)) && val !== '' ? Number(val) : val };
                    setConditions(next);
                  }}
                  placeholder="القيمة..."
                  className="rounded-lg border border-slate-300 p-1.5 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setConditions(conditions.filter((_, i) => i !== idx))}
                  className="text-rose-600 font-bold text-left pl-2"
                >
                  حذف
                </button>
              </div>
            ))}
          </div>

          {/* Steps */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800">خطوات الاعتماد *</h4>
              <button type="button" onClick={addStep} className="text-xs font-bold text-emerald-600 hover:underline">
                + إضافة خطوة
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {steps.map((s, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center">
                    <input
                      type="number"
                      min={1}
                      value={s.step_order}
                      onChange={(e) => {
                        const next = [...steps];
                        next[idx] = { ...next[idx], step_order: Number(e.target.value) };
                        setSteps(next);
                      }}
                      className="rounded-lg border border-slate-300 p-1.5 font-mono text-center"
                      title="ترتيب الخطوة"
                    />
                    <input
                      type="text"
                      required
                      value={s.step_name}
                      onChange={(e) => {
                        const next = [...steps];
                        next[idx] = { ...next[idx], step_name: e.target.value };
                        setSteps(next);
                      }}
                      placeholder="اسم المرحلة..."
                      className="sm:col-span-2 rounded-lg border border-slate-300 p-1.5"
                    />
                    <select
                      value={s.execution_mode}
                      onChange={(e) => {
                        const next = [...steps];
                        next[idx] = { ...next[idx], execution_mode: e.target.value as any };
                        setSteps(next);
                      }}
                      className="rounded-lg border border-slate-300 p-1.5"
                    >
                      <option value="sequential">متسلسل</option>
                      <option value="parallel">متوازٍ</option>
                    </select>
                    <select
                      value={s.approver_type}
                      onChange={(e) => {
                        const next = [...steps];
                        next[idx] = { ...next[idx], approver_type: e.target.value as ApproverType };
                        setSteps(next);
                      }}
                      className="rounded-lg border border-slate-300 p-1.5"
                    >
                      <option value="direct_manager">المدير المباشر</option>
                      <option value="department_manager">مدير القسم</option>
                      <option value="branch_manager">مدير الفرع</option>
                      <option value="role">دور وظيفي</option>
                      <option value="user">مستخدم محدد</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setSteps(steps.filter((_, i) => i !== idx))}
                      className="text-rose-600 font-bold text-left"
                    >
                      حذف
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    {s.approver_type === 'role' && (
                      <select
                        value={s.approver_role_id || ''}
                        onChange={(e) => {
                          const next = [...steps];
                          next[idx] = { ...next[idx], approver_role_id: e.target.value || null };
                          setSteps(next);
                        }}
                        className="rounded-lg border border-slate-300 p-1.5"
                      >
                        <option value="">-- اختر الدور --</option>
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    )}
                    {s.approver_type === 'user' && (
                      <select
                        value={s.approver_user_id || ''}
                        onChange={(e) => {
                          const next = [...steps];
                          next[idx] = { ...next[idx], approver_user_id: e.target.value || null };
                          setSteps(next);
                        }}
                        className="rounded-lg border border-slate-300 p-1.5"
                      >
                        <option value="">-- اختر المستخدم --</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                      </select>
                    )}
                    {s.execution_mode === 'parallel' && (
                      <select
                        value={s.parallel_completion_rule}
                        onChange={(e) => {
                          const next = [...steps];
                          next[idx] = { ...next[idx], parallel_completion_rule: e.target.value as any };
                          setSteps(next);
                        }}
                        className="rounded-lg border border-slate-300 p-1.5"
                      >
                        <option value="all">موافقة الجميع</option>
                        <option value="any_one">يكفي موافقة أي واحد</option>
                      </select>
                    )}
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={s.min_amount ?? ''}
                      onChange={(e) => {
                        const next = [...steps];
                        next[idx] = { ...next[idx], min_amount: e.target.value ? Number(e.target.value) : null };
                        setSteps(next);
                      }}
                      placeholder="حد أدنى للمبلغ (اختياري)"
                      className="rounded-lg border border-slate-300 p-1.5 font-mono"
                    />
                    <input
                      type="number"
                      min={1}
                      value={s.sla_hours ?? ''}
                      onChange={(e) => {
                        const next = [...steps];
                        next[idx] = { ...next[idx], sla_hours: e.target.value ? Number(e.target.value) : null };
                        setSteps(next);
                      }}
                      placeholder="مهلة SLA بالساعات"
                      className="rounded-lg border border-slate-300 p-1.5 font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ القالب'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ApprovalWorkflowsPage;