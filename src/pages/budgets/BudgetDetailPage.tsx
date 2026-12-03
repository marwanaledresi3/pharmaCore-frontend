// pages/budgets/BudgetDetailPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight, RefreshCw, Plus, Trash2, Send, Calculator,
  TrendingUp, TrendingDown, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { budgetsApi } from '../../api/budgetsApi';
import { accountsApi } from '../../api/accountsApi';
import { costCentersApi } from '../../api/costCentersApi';
import { Budget, BudgetItem, BudgetItemType, BudgetStatus } from '../../types/budgets';
import { Account } from '../../types';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { navigateTab } from '../../utils/navigateTab';

const ITEM_TYPE_LABELS: Record<BudgetItemType, string> = {
  revenue: 'إيراد',
  expense: 'مصروف',
  capital: 'رأسمالي',
  transfer: 'تحويل',
};

const BUDGET_STATUS_LABELS: Record<BudgetStatus, string> = {
  draft: 'مسودة',
  pending_approval: 'بانتظار الاعتماد',
  approved: 'معتمدة',
  rejected: 'مرفوضة',
  active: 'نشطة',
  closed: 'مغلقة',
};

interface BudgetDetailPageProps {
  budgetIdOverride?: string;
  onBack?: () => void;
}

export const BudgetDetailPage: React.FC<BudgetDetailPageProps> = ({
  budgetIdOverride,
  onBack,
}) => {
  const id = budgetIdOverride;
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [budget, setBudget] = useState<Budget | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [costCenters, setCostCenters] = useState<any[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [isItemOpen, setIsItemOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [itemForm, setItemForm] = useState({
    item_name: '',
    item_type: 'expense' as BudgetItemType,
    account_id: '',
    cost_center_id: '',
    budgeted_amount: '',
    notes: '',
  });

  const goBack = () => {
    if (onBack) onBack();
    else navigateTab('budgets');
  };
  
  const loadData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const [b, accRes, ccRes] = await Promise.all([
        budgetsApi.getOne(id),
        accountsApi.list().catch(() => []),
        costCentersApi.list().catch(() => []),
      ]);
      setBudget(b);
      const allAccs: Account[] = Array.isArray(accRes) ? accRes : (accRes as any)?.items || [];
      setAccounts(allAccs.filter((a) => !a.children || a.children.length === 0));
      const allCc = Array.isArray(ccRes) ? ccRes : (ccRes as any)?.items || [];
      setCostCenters(allCc);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل الميزانية');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const canEdit = budget && ['draft', 'rejected', 'pending_approval'].includes(budget.status);
  const canSubmit = budget && ['draft', 'rejected'].includes(budget.status);

  const handleSubmit = async () => {
    if (!budget) return;
    if (!window.confirm('إرسال الميزانية للاعتماد؟')) return;
    setActionLoading(true);
    try {
      const res: any = await budgetsApi.submit(budget.id);
      if (res?.auto_approved) {
        window.alert('تم اعتماد الميزانية تلقائياً وتفعيلها.');
      } else {
        window.alert('تم إرسال الميزانية إلى مركز الموافقات.');
      }
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'فشل الإرسال');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budget) return;
    if (!itemForm.item_name.trim()) {
      setFormError('اسم البند مطلوب');
      return;
    }
    if (!itemForm.account_id && !itemForm.cost_center_id) {
      setFormError('يجب ربط البند بحساب محاسبي أو مركز تكلفة');
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      await budgetsApi.addItem(budget.id, {
        item_name: itemForm.item_name.trim(),
        item_type: itemForm.item_type,
        account_id: itemForm.account_id || null,
        cost_center_id: itemForm.cost_center_id || null,
        budgeted_amount: itemForm.budgeted_amount ? Number(itemForm.budgeted_amount) : 0,
        notes: itemForm.notes.trim() || null,
        sort_order: (budget.items?.length || 0) + 1,
      });
      setIsItemOpen(false);
      setItemForm({
        item_name: '', item_type: 'expense', account_id: '',
        cost_center_id: '', budgeted_amount: '', notes: '',
      });
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إضافة البند');
    } finally {
      setFormLoading(false);
    }
  };

  const handleRemoveItem = async (item: BudgetItem) => {
    if (!budget) return;
    if (!window.confirm(`حذف البند "${item.item_name}"؟`)) return;
    setActionLoading(true);
    try {
      await budgetsApi.removeItem(budget.id, item.id);
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'فشل الحذف');
    } finally {
      setActionLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="جاري تحميل الميزانية..." fullHeight />;
  }

  if (error || !budget) {
    return (
      <div dir="rtl" className="space-y-4">
        <ErrorAlert error={error || 'الميزانية غير موجودة'} onRetry={loadData} />
        <button
          onClick={goBack}
          className="px-4 py-2 text-xs bg-slate-100 rounded-xl"
        >
          العودة للقائمة
        </button>
      </div>
    );
  }

  const items = budget.items || [];
  const totalBudgeted = items.reduce((s, i) => s + Number(i.budgeted_amount || 0), 0);
  const totalActual = items.reduce((s, i) => s + Number(i.actual_amount || 0), 0);
  const totalVariance = totalBudgeted - totalActual;
  const execPercent = totalBudgeted > 0 ? Math.round((totalActual / totalBudgeted) * 100) : 0;

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            onClick={goBack}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl mt-1"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">{budget.name}</h1>
              <StatusBadge status={budget.status} />
            </div>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              {budget.budget_number} • {budget.fiscal_year_code} •{' '}
              {String(budget.start_date).slice(0, 10)} → {String(budget.end_date).slice(0, 10)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          {canSubmit && (
            <button
              onClick={handleSubmit}
              disabled={actionLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl"
            >
              <Send className="w-4 h-4" /> إرسال للاعتماد
            </button>
          )}
          {canEdit && (
            <button
              onClick={() => setIsItemOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl"
            >
              <Plus className="w-4 h-4" /> بند جديد
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-bold text-slate-500">المخطط</div>
          <div className="mt-2 text-xl font-black text-slate-900 font-mono">
            {totalBudgeted.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400">{budget.currency_code || baseCurrency}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-bold text-slate-500">الفعلي</div>
          <div className="mt-2 text-xl font-black text-slate-900 font-mono">
            {totalActual.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400">{budget.currency_code || baseCurrency}</div>
        </div>
        <div className={`bg-white rounded-2xl border p-4 shadow-xs ${totalVariance >= 0 ? 'border-emerald-200' : 'border-rose-200'}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">الانحراف</span>
            {totalVariance >= 0
              ? <TrendingUp className="w-4 h-4 text-emerald-500" />
              : <TrendingDown className="w-4 h-4 text-rose-500" />}
          </div>
          <div className={`mt-2 text-xl font-black font-mono ${totalVariance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {totalVariance >= 0 ? '+' : ''}{totalVariance.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400">
            {totalVariance >= 0 ? 'وفر' : 'تجاوز'}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">نسبة التنفيذ</span>
            {execPercent > 100
              ? <AlertTriangle className="w-4 h-4 text-rose-500" />
              : <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
          </div>
          <div className="mt-2 text-xl font-black text-slate-900">{execPercent}%</div>
          <div className="mt-1.5 w-full bg-slate-200 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full ${execPercent > 100 ? 'bg-rose-500' : execPercent > 90 ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${Math.min(execPercent, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/75">
          <h2 className="text-sm font-bold text-slate-800">بنود الميزانية ({items.length})</h2>
        </div>
        {items.length === 0 ? (
          <EmptyState
            title="لا توجد بنود"
            description={canEdit ? 'أضف بنود الميزانية لربطها بالحسابات ومراكز التكلفة' : 'لم تُضف بنود لهذه الميزانية'}
            icon={<Calculator className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600 font-bold">
                  <th className="py-3 px-3">البند</th>
                  <th className="py-3 px-3">النوع</th>
                  <th className="py-3 px-3">الحساب</th>
                  <th className="py-3 px-3">مركز التكلفة</th>
                  <th className="py-3 px-3 text-center">المخطط</th>
                  <th className="py-3 px-3 text-center">الفعلي</th>
                  <th className="py-3 px-3 text-center">الانحراف</th>
                  <th className="py-3 px-3 text-center">التنفيذ</th>
                  {canEdit && <th className="py-3 px-3 text-left">إجراءات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const budgeted = Number(item.budgeted_amount || 0);
                  const actual = Number(item.actual_amount || 0);
                  const variance = budgeted - actual;
                  const pct = budgeted > 0 ? Math.round((actual / budgeted) * 100) : 0;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{item.item_name}</div>
                        {item.notes && (
                          <div className="text-[10px] text-slate-500 truncate max-w-[200px]">{item.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          item.item_type === 'revenue'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}>
                          {ITEM_TYPE_LABELS[item.item_type]}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {item.account_code ? (
                          <span className="font-mono">{item.account_code} — {item.account_name}</span>
                        ) : '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {item.cost_center_code || '—'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-900">
                        {budgeted.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-900">
                        {actual.toLocaleString()}
                      </td>
                      <td className={`py-3 px-3 text-center font-mono font-bold ${variance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {variance >= 0 ? '+' : ''}{variance.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <div className="w-14 bg-slate-200 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full ${pct > 100 ? 'bg-rose-500' : pct > 90 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                          <span className="text-[9px] text-slate-500 font-mono">{pct}%</span>
                        </div>
                      </td>
                      {canEdit && (
                        <td className="py-3 px-3 text-left">
                          <button
                            onClick={() => handleRemoveItem(item)}
                            disabled={actionLoading}
                            title="حذف"
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 bg-slate-50 font-black text-slate-900">
                  <td colSpan={4} className="py-3 px-3">الإجمالي</td>
                  <td className="py-3 px-3 text-center font-mono">{totalBudgeted.toLocaleString()}</td>
                  <td className="py-3 px-3 text-center font-mono">{totalActual.toLocaleString()}</td>
                  <td className={`py-3 px-3 text-center font-mono ${totalVariance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {totalVariance >= 0 ? '+' : ''}{totalVariance.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-center font-mono">{execPercent}%</td>
                  {canEdit && <td />}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Add Item Modal */}
      <Modal
        isOpen={isItemOpen}
        onClose={() => setIsItemOpen(false)}
        title="إضافة بند ميزانية"
        maxWidth="2xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleAddItem} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">اسم البند *</label>
            <input
              type="text"
              required
              value={itemForm.item_name}
              onChange={(e) => setItemForm({ ...itemForm, item_name: e.target.value })}
              placeholder="مثال: مصروفات التسويق"
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">النوع</label>
              <select
                value={itemForm.item_type}
                onChange={(e) => setItemForm({ ...itemForm, item_type: e.target.value as BudgetItemType })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                {Object.entries(ITEM_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المبلغ المخطط</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={itemForm.budgeted_amount}
                onChange={(e) => setItemForm({ ...itemForm, budgeted_amount: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الحساب المحاسبي</label>
            <select
              value={itemForm.account_id}
              onChange={(e) => setItemForm({ ...itemForm, account_id: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">-- بدون حساب --</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>{acc.code} — {acc.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">مركز التكلفة</label>
            <select
              value={itemForm.cost_center_id}
              onChange={(e) => setItemForm({ ...itemForm, cost_center_id: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">-- بدون مركز تكلفة --</option>
              {costCenters.map((cc: any) => (
                <option key={cc.id} value={cc.id}>{cc.code} — {cc.name}</option>
              ))}
            </select>
            <p className="text-[10px] text-amber-700 mt-1">
              * يجب اختيار حساب محاسبي أو مركز تكلفة على الأقل
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
            <textarea
              value={itemForm.notes}
              onChange={(e) => setItemForm({ ...itemForm, notes: e.target.value })}
              rows={2}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIsItemOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'إضافة'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};