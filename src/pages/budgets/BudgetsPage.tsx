// pages/budgets/BudgetsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Calculator, RefreshCw, Plus, FileText, TrendingUp, TrendingDown,
  Send, Trash2, Eye,
} from 'lucide-react';
import { budgetsApi, BudgetFilters } from '../../api/budgetsApi';
import { Budget, BudgetStatus, BudgetType } from '../../types/budgets';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { navigateTab } from '../../utils/navigateTab';

const STATUS_LABELS: Record<BudgetStatus, string> = {
  draft: 'مسودة',
  pending_approval: 'بانتظار الاعتماد',
  approved: 'معتمدة',
  rejected: 'مرفوضة',
  active: 'نشطة',
  closed: 'مغلقة',
};

const TYPE_LABELS: Record<BudgetType, string> = {
  operational: 'تشغيلية',
  capital: 'رأسمالية',
  project: 'مشروع',
  department: 'قسم',
};

export const BudgetsPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [filters, setFilters] = useState<BudgetFilters>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    budget_type: 'operational' as BudgetType,
    start_date: '',
    end_date: '',
    total_budget: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await budgetsApi.list({ ...filters, limit: 50 });
      setBudgets(res.items || []);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل الميزانيات');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);
    try {
      await budgetsApi.create({
        name: form.name.trim(),
        fiscal_year_id: '', // TODO: load fiscal years
        budget_type: form.budget_type,
        start_date: form.start_date,
        end_date: form.end_date,
        total_budget: form.total_budget ? Number(form.total_budget) : 0,
        notes: form.notes.trim() || null,
      });
      setIsCreateOpen(false);
      setForm({
        name: '', budget_type: 'operational',
        start_date: '', end_date: '', total_budget: '', notes: '',
      });
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء الميزانية');
    } finally {
      setFormLoading(false);
    }
  };

  const handleSubmit = async (budget: Budget) => {
    if (!window.confirm(`إرسال الميزانية "${budget.name}" للاعتماد؟`)) return;
    try {
      await budgetsApi.submit(budget.id);
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'فشل الإرسال');
    }
  };

  const handleDelete = async (budget: Budget) => {
    if (!window.confirm(`حذف الميزانية "${budget.name}"؟`)) return;
    try {
      await budgetsApi.remove(budget.id);
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'فشل الحذف');
    }
  };

  const getExecutionPercent = (budget: Budget) => {
    if (!budget.total_budgeted || budget.total_budgeted === 0) return 0;
    return Math.round((budget.total_actual / budget.total_budgeted) * 100);
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">الميزانيات</h1>
          <p className="text-xs text-slate-500 mt-1">التخطيط المالي ومتابعة الانحرافات</p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
        >
          <Plus className="w-4 h-4" /> ميزانية جديدة
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <select
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">كل الحالات</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select
          value={filters.budget_type || ''}
          onChange={(e) => setFilters({ ...filters, budget_type: e.target.value || undefined })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">كل الأنواع</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={loadData}
          disabled={isLoading}
          className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : budgets.length === 0 ? (
          <EmptyState
            title="لا توجد ميزانيات"
            description="ابدأ بإنشاء ميزانية جديدة للتخطيط المالي"
            icon={<Calculator className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-3">رقم الميزانية</th>
                  <th className="py-3 px-3">الاسم</th>
                  <th className="py-3 px-3">النوع</th>
                  <th className="py-3 px-3">السنة المالية</th>
                  <th className="py-3 px-3 text-center">المخطط</th>
                  <th className="py-3 px-3 text-center">الفعلي</th>
                  <th className="py-3 px-3 text-center">الانحراف</th>
                  <th className="py-3 px-3 text-center">الحالة</th>
                  <th className="py-3 px-3 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {budgets.map((b) => {
                  const exec = getExecutionPercent(b);
                  const variance = b.total_budgeted - b.total_actual;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                        {b.budget_number}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-slate-800">{b.name}</td>
                      <td className="py-3.5 px-3 text-slate-600">
                        {TYPE_LABELS[b.budget_type]}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 font-mono">
                        {b.fiscal_year_code}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-900">
                        {Number(b.total_budgeted).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-900">
                        {Number(b.total_actual).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className={`font-mono font-bold ${variance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {variance >= 0 ? '+' : ''}{variance.toLocaleString()}
                          </span>
                          <div className="w-16 bg-slate-200 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full ${exec > 100 ? 'bg-rose-500' : exec > 90 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                              style={{ width: `${Math.min(exec, 100)}%` }}
                            />
                          </div>
                          <span className="text-[9px] text-slate-500">{exec}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3.5 px-3 text-left">
                        <div className="flex items-center justify-end gap-1">
                          {['draft', 'rejected'].includes(b.status) && (
                            <button
                              type="button"
                              onClick={() => handleSubmit(b)}
                              title="إرسال للاعتماد"
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
  type="button"
  onClick={() => navigateTab('budget-detail', { budgetId: b.id })}
  title="عرض التفاصيل"
  className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
>
  <Eye className="w-3.5 h-3.5" />
</button>
                          {['draft', 'rejected'].includes(b.status) && (
                            <button
                              type="button"
                              onClick={() => handleDelete(b)}
                              title="حذف"
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="ميزانية جديدة"
        maxWidth="2xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">اسم الميزانية *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">النوع</label>
              <select
                value={form.budget_type}
                onChange={(e) => setForm({ ...form, budget_type: e.target.value as BudgetType })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">إجمالي الميزانية</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.total_budget}
                onChange={(e) => setForm({ ...form, total_budget: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ البداية *</label>
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ النهاية *</label>
              <input
                type="date"
                required
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};