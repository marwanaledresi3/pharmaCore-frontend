// pages/CostCentersPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  FolderTree,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  BarChart2,
  List,
  Search,
} from 'lucide-react';
import { costCentersApi } from '../api/costCentersApi';
import {
  COST_CENTER_TYPE_LABELS,
  CostCenter,
  CostCenterSummaryRow,
  CostCenterType,
} from '../types/costCenters';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';

export const CostCentersPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManage = isOwner || hasPermission('cost_centers.manage');
  const currencyCode = company?.currency_code || 'YER';

  const [viewMode, setViewMode] = useState<'tree' | 'flat' | 'report'>('tree');
  const [treeItems, setTreeItems] = useState<CostCenter[]>([]);
  const [flatItems, setFlatItems] = useState<CostCenter[]>([]);
  const [reportRows, setReportRows] = useState<CostCenterSummaryRow[]>([]);

  const [typeFilter, setTypeFilter] = useState<'' | CostCenterType>('');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [parentId, setParentId] = useState('');
  const [centerType, setCenterType] = useState<CostCenterType>('general');
  const [isPostable, setIsPostable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [flat, tree] = await Promise.all([
        costCentersApi.list({
          center_type: typeFilter || undefined,
          search: search.trim() || undefined,
          tree: false,
        }),
        costCentersApi.list({
          center_type: typeFilter || undefined,
          search: search.trim() || undefined,
          tree: true,
        }),
      ]);
      setFlatItems(flat);
      setTreeItems(tree);

      if (viewMode === 'report') {
        const rep = await costCentersApi.getSummaryReport({
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        });
        setReportRows(rep);
      }
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل مراكز التكلفة');
    } finally {
      setIsLoading(false);
    }
  }, [typeFilter, search, viewMode, dateFrom, dateTo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = (defaultParentId = '') => {
    setEditingId(null);
    setCode('');
    setName('');
    setNameEn('');
    setParentId(defaultParentId);
    setCenterType('general');
    setIsPostable(true);
    setIsActive(true);
    setNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEdit = (cc: CostCenter) => {
    setEditingId(cc.id);
    setCode(cc.code);
    setName(cc.name);
    setNameEn(cc.name_en || '');
    setParentId(cc.parent_id || '');
    setCenterType(cc.center_type);
    setIsPostable(cc.is_postable);
    setIsActive(cc.is_active);
    setNotes(cc.notes || '');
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
        parent_id: parentId || null,
        center_type: centerType,
        is_postable: isPostable,
        is_active: isActive,
        notes: notes.trim() || null,
      };
      if (editingId) {
        await costCentersApi.update(editingId, payload);
      } else {
        await costCentersApi.create(payload);
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'فشل حفظ مركز التكلفة');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (cc: CostCenter) => {
    if (!window.confirm(`هل تريد حذف مركز التكلفة (${cc.name})؟`)) return;
    try {
      await costCentersApi.remove(cc.id);
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'تعذر حذف مركز التكلفة');
    }
  };

  const renderTreeNodes = (nodes: CostCenter[], level = 0): React.ReactNode => {
    return nodes.map((node) => (
      <React.Fragment key={node.id}>
        <tr className="hover:bg-slate-50/70">
          <td className="py-3 px-4 font-mono font-bold text-slate-900">
            <span style={{ paddingRight: `${level * 20}px` }} className="inline-flex items-center gap-1.5">
              {level > 0 && <span className="text-slate-300">└─</span>}
              {node.code}
            </span>
          </td>
          <td className="py-3 px-4 font-bold text-slate-900">
            {node.name}
            {node.name_en && <div className="text-[10px] text-slate-400">{node.name_en}</div>}
          </td>
          <td className="py-3 px-4 text-slate-700">
            {COST_CENTER_TYPE_LABELS[node.center_type] || node.center_type}
          </td>
          <td className="py-3 px-4 text-center">
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                node.is_postable ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {node.is_postable ? 'قابل للترحيل' : 'مركز رئيسي'}
            </span>
          </td>
          <td className="py-3 px-4 text-center">
            <StatusBadge status={node.is_active ? 'active' : 'inactive'} />
          </td>
          {canManage && (
            <td className="py-3 px-4 text-left">
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => openCreate(node.id)}
                  title="إضافة مركز فرعي"
                  className="px-2 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
                >
                  + فرعي
                </button>
                <button type="button" onClick={() => openEdit(node)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                  <Edit3 className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => handleDelete(node)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </td>
          )}
        </tr>
        {node.children && node.children.length > 0 && renderTreeNodes(node.children, level + 1)}
      </React.Fragment>
    ));
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FolderTree className="w-6 h-6 text-emerald-600" />
            مراكز التكلفة والتحليل المالي
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            هيكلة مراكز التكلفة الهرمية للأقسام والمشاريع وخطوط الإنتاج وتحليل مصروفاتها وإيراداتها
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => openCreate('')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> مركز تكلفة جديد
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode('tree')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl ${
              viewMode === 'tree' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" /> العرض الشجري
          </button>
          <button
            type="button"
            onClick={() => setViewMode('flat')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl ${
              viewMode === 'flat' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <List className="w-3.5 h-3.5" /> القائمة
          </button>
          <button
            type="button"
            onClick={() => setViewMode('report')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl ${
              viewMode === 'report' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" /> التقرير التحليلي
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'report' ? (
            <>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
            </>
          ) : (
            <>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              >
                <option value="">كل الأنواع</option>
                {Object.entries(COST_CENTER_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="بحث بالكود أو الاسم..."
                  className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-44"
                />
              </div>
            </>
          )}
          <button type="button" onClick={loadData} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : viewMode === 'report' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">الكود</th>
                  <th className="py-3 px-4">مركز التكلفة</th>
                  <th className="py-3 px-4">النوع</th>
                  <th className="py-3 px-4 text-center">عدد الحركات</th>
                  <th className="py-3 px-4 text-center">إجمالي المدين</th>
                  <th className="py-3 px-4 text-center">إجمالي الدائن</th>
                  <th className="py-3 px-4 text-center">الصافي ({currencyCode})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-mono font-bold">{row.code}</td>
                    <td className="py-3 px-4 font-bold">{row.name}</td>
                    <td className="py-3 px-4">{COST_CENTER_TYPE_LABELS[row.center_type]}</td>
                    <td className="py-3 px-4 text-center font-mono">{row.lines_count}</td>
                    <td className="py-3 px-4 text-center font-mono text-emerald-700 font-bold">
                      {Number(row.total_debit).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-rose-700 font-bold">
                      {Number(row.total_credit).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-black">
                      {Number(row.net_balance).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : flatItems.length === 0 ? (
          <EmptyState
            title="لا توجد مراكز تكلفة"
            description="أضف مراكز التكلفة لربطها بالقيود والمصروفات والأوامر الإنتاجية."
            actionLabel={canManage ? 'إضافة مركز تكلفة' : undefined}
            onAction={canManage ? () => openCreate('') : undefined}
            icon={<FolderTree className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">الكود</th>
                  <th className="py-3 px-4">الاسم</th>
                  <th className="py-3 px-4">النوع</th>
                  <th className="py-3 px-4 text-center">الترحيل</th>
                  <th className="py-3 px-4 text-center">الحالة</th>
                  {canManage && <th className="py-3 px-4 text-left">إجراءات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {viewMode === 'tree'
                  ? renderTreeNodes(treeItems)
                  : renderTreeNodes(flatItems)}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'تعديل مركز التكلفة' : 'إضافة مركز تكلفة جديد'}
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الكود *</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="مثال: CC-101"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">النوع</label>
              <select
                value={centerType}
                onChange={(e) => setCenterType(e.target.value as CostCenterType)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                {Object.entries(COST_CENTER_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الاسم بالعربية *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الاسم بالإنجليزية</label>
              <input type="text" value={nameEn} onChange={(e) => setNameEn(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">مركز التكلفة الأب (اختياري)</label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">-- مركز رئيسي (بدون أب) --</option>
              {flatItems
                .filter((i) => i.id !== editingId)
                .map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.code} - {i.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex items-center gap-6 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isPostable} onChange={(e) => setIsPostable(e.target.checked)} />
              يسمح بالترحيل عليه مباشرة
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              نشط
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
          </div>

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

export default CostCentersPage;