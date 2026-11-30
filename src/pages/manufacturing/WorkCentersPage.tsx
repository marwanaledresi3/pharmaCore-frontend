// pages/manufacturing/WorkCentersPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Wrench,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { manufacturingApi } from '../../api/manufacturingApi';
import { costCentersApi } from '../../api/costCentersApi';
import { branchesApi } from '../../api/branchesApi';
import { accountsApi } from '../../api/accountsApi';
import { CostCenter } from '../../types/costCenters';
import { Account } from '../../types';
import {
  WORK_CENTER_TYPE_LABELS,
  WorkCenter,
  WorkCenterType,
} from '../../types/manufacturing';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';

export const WorkCentersPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManage = isOwner || hasPermission('manufacturing.work_centers.manage');
  const currency = company?.currency_code || 'YER';

  const [items, setItems] = useState<WorkCenter[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  const [typeFilter, setTypeFilter] = useState<'' | WorkCenterType>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [wcType, setWcType] = useState<WorkCenterType>('machine');
  const [branchId, setBranchId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [hourlyLaborRate, setHourlyLaborRate] = useState<string>('0');
  const [hourlyOverheadRate, setHourlyOverheadRate] = useState<string>('0');
  const [capacityPerHour, setCapacityPerHour] = useState<string>('1');
  const [wipAccountId, setWipAccountId] = useState('');
  const [overheadAccountId, setOverheadAccountId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const [ccRes, brRes, accRes] = await Promise.all([
        costCentersApi.list({ is_active: true, is_postable: true }).catch(() => []),
        branchesApi.list().catch(() => []),
        accountsApi.listPostable().catch(() => []),
      ]);
      setCostCenters(ccRes);
      setBranches(Array.isArray(brRes) ? brRes : (brRes as any)?.items || []);
      setAccounts(accRes);
    } catch {
      /* ignore */
    }
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await manufacturingApi.listWorkCenters({
        work_center_type: typeFilter || undefined,
        search: search.trim() || undefined,
      });
      setItems(data);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل مراكز العمل');
    } finally {
      setIsLoading(false);
    }
  }, [typeFilter, search]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setCode(`WC-${Math.floor(100 + Math.random() * 900)}`);
    setName('');
    setNameEn('');
    setWcType('machine');
    setBranchId('');
    setCostCenterId('');
    setHourlyLaborRate('0');
    setHourlyOverheadRate('0');
    setCapacityPerHour('1');
    setWipAccountId('');
    setOverheadAccountId('');
    setIsActive(true);
    setNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = (wc: WorkCenter) => {
    setEditingId(wc.id);
    setCode(wc.code);
    setName(wc.name);
    setNameEn(wc.name_en || '');
    setWcType(wc.work_center_type);
    setBranchId(wc.branch_id || '');
    setCostCenterId(wc.cost_center_id || '');
    setHourlyLaborRate(String(wc.hourly_labor_rate ?? 0));
    setHourlyOverheadRate(String(wc.hourly_overhead_rate ?? 0));
    setCapacityPerHour(String(wc.capacity_per_hour ?? 1));
    setWipAccountId(wc.wip_account_id || '');
    setOverheadAccountId(wc.overhead_account_id || '');
    setIsActive(wc.is_active);
    setNotes(wc.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!code.trim() || !name.trim()) {
      setFormError('الكود والاسم مطلوبان');
      return;
    }

    setFormLoading(true);
    try {
      const payload = {
        code: code.trim(),
        name: name.trim(),
        name_en: nameEn.trim() || null,
        work_center_type: wcType,
        branch_id: branchId || null,
        cost_center_id: costCenterId || null,
        hourly_labor_rate: Number(hourlyLaborRate || 0),
        hourly_overhead_rate: Number(hourlyOverheadRate || 0),
        capacity_per_hour: Number(capacityPerHour || 1),
        wip_account_id: wipAccountId || null,
        overhead_account_id: overheadAccountId || null,
        is_active: isActive,
        notes: notes.trim() || null,
      };
      if (editingId) {
        await manufacturingApi.updateWorkCenter(editingId, payload);
      } else {
        await manufacturingApi.createWorkCenter(payload);
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'فشل حفظ مركز العمل');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (wc: WorkCenter) => {
    if (!window.confirm(`هل تريد حذف مركز العمل (${wc.name})؟`)) return;
    try {
      await manufacturingApi.deleteWorkCenter(wc.id);
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'تعذر حذف مركز العمل');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Wrench className="w-6 h-6 text-emerald-600" />
            مراكز العمل وخطوط الإنتاج
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            تعريف الآلات وخطوط الإنتاج ومحطات العمل مع معدلات التكلفة بالساعة وربطها بمراكز التكلفة
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> مركز عمل جديد
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالكود أو الاسم..."
              className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-52"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
          >
            <option value="">كل أنواع مراكز العمل</option>
            {Object.entries(WORK_CENTER_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <button type="button" onClick={loadData} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل مراكز العمل..." fullHeight />
        ) : items.length === 0 ? (
          <EmptyState
            title="لا توجد مراكز عمل"
            description="أضف خطوط الإنتاج والآلات لاحتساب تكاليف التشغيل والعمالة في قوائم المواد."
            actionLabel={canManage ? 'إضافة مركز عمل' : undefined}
            onAction={canManage ? openCreate : undefined}
            icon={<Wrench className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">الكود</th>
                  <th className="py-3 px-4">الاسم</th>
                  <th className="py-3 px-4">النوع</th>
                  <th className="py-3 px-4">مركز التكلفة</th>
                  <th className="py-3 px-4 text-center">معدل العمالة/س</th>
                  <th className="py-3 px-4 text-center">المصاريف الصناعية/س</th>
                  <th className="py-3 px-4 text-center">الحالة</th>
                  {canManage && <th className="py-3 px-4 text-left">إجراءات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((wc) => (
                  <tr key={wc.id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{wc.code}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {wc.name}
                      {wc.branch_name && <div className="text-[10px] text-slate-400">فرع: {wc.branch_name}</div>}
                    </td>
                    <td className="py-3.5 px-4">{WORK_CENTER_TYPE_LABELS[wc.work_center_type]}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {wc.cost_center_name ? `${wc.cost_center_code} - ${wc.cost_center_name}` : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-emerald-700">
                      {Number(wc.hourly_labor_rate).toLocaleString()} {currency}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-indigo-700">
                      {Number(wc.hourly_overhead_rate).toLocaleString()} {currency}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={wc.is_active ? 'active' : 'inactive'} />
                    </td>
                    {canManage && (
                      <td className="py-3.5 px-4 text-left">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => openEdit(wc)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => handleDelete(wc)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'تعديل مركز العمل' : 'إضافة مركز عمل جديد'}
        maxWidth="3xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الكود *</label>
              <input type="text" required value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الاسم بالعربية *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">النوع</label>
              <select value={wcType} onChange={(e) => setWcType(e.target.value as WorkCenterType)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                {Object.entries(WORK_CENTER_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">معدل العمالة / ساعة ({currency})</label>
              <input type="number" step="0.01" min="0" value={hourlyLaborRate} onChange={(e) => setHourlyLaborRate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">معدل المصاريف الصناعية / ساعة</label>
              <input type="number" step="0.01" min="0" value={hourlyOverheadRate} onChange={(e) => setHourlyOverheadRate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الطاقة الإنتاجية / ساعة</label>
              <input type="number" step="0.001" min="0.001" value={capacityPerHour} onChange={(e) => setCapacityPerHour(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مركز التكلفة المرتبط</label>
              <select value={costCenterId} onChange={(e) => setCostCenterId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- بدون --</option>
                {costCenters.map((cc) => (
                  <option key={cc.id} value={cc.id}>{cc.code} - {cc.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الفرع</label>
              <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- بدون --</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">حساب الإنتاج تحت التشغيل (WIP)</label>
              <select value={wipAccountId} onChange={(e) => setWipAccountId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- الافتراضي (1135) --</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">حساب المصاريف الصناعية المحملة</label>
              <select value={overheadAccountId} onChange={(e) => setOverheadAccountId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- الافتراضي (5122) --</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            مركز العمل نشط
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default WorkCentersPage;