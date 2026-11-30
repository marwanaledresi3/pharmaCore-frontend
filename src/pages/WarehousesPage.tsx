import React, { useState, useEffect, useMemo } from 'react';
import {
  Warehouse as WarehouseIcon,
  Search,
  Plus,
  RefreshCw,
  Layers,
  MapPin,
  AlertTriangle,
  Edit2,
} from 'lucide-react';
import { warehousesApi } from '../api/warehousesApi';
import { productsApi } from '../api/productsApi';
import { Warehouse, Batch, Product } from '../types';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { EmptyState } from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';

const WAREHOUSE_TYPE_LABELS: Record<string, string> = {
  general: 'عام',
  raw_materials: 'مواد خام',
  wip: 'تحت التشغيل (WIP)',
  finished_goods: 'منتجات تامة',
  scrap: 'سكراب / تالف',
  quarantine: 'حجر / فحص جودة',
};

export const WarehousesPage: React.FC = () => {
  const { company } = useAuth();
  const currency = company?.currency_code || 'YER';

  const [tab, setTab] = useState<'warehouses' | 'batches'>('warehouses');

  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Warehouse modal
  const [isAddWhOpen, setIsAddWhOpen] = useState(false);
  const [isEditWhOpen, setIsEditWhOpen] = useState(false);
  const [selectedWh, setSelectedWh] = useState<Warehouse | null>(null);
  const [whName, setWhName] = useState('');
  const [whCode, setWhCode] = useState('');
  const [whType, setWhType] = useState('general');
  const [whLocation, setWhLocation] = useState('');
  const [whIsActive, setWhIsActive] = useState(true);

  // Batch modal
  const [isAddBatchOpen, setIsAddBatchOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [batchQty, setBatchQty] = useState<number | string>(1);
  const [batchCost, setBatchCost] = useState<number | string>(0);

  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [whRes, batchRes, prodRes] = await Promise.all([
        warehousesApi.list(),
        warehousesApi.listBatches({ expiring_soon: expiringOnly || undefined }),
        productsApi.list({ limit: 100 }),
      ]);

      const list = Array.isArray(whRes) ? whRes : (whRes as any)?.items || [];
      setWarehouses(list);
      setBatches(Array.isArray(batchRes) ? batchRes : (batchRes as any)?.items || []);
      setProducts(Array.isArray(prodRes) ? prodRes : (prodRes as any)?.items || []);
    } catch (err: any) {
      setError(err.message || 'فشل تحميل بيانات المستودعات والمخزون');
      setWarehouses([]);
      setBatches([]);
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiringOnly]);

  const filteredWarehouses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return warehouses;
    return warehouses.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        (w.code && w.code.toLowerCase().includes(q)) ||
        (w.location && w.location.toLowerCase().includes(q))
    );
  }, [warehouses, searchTerm]);

  const filteredBatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return batches;
    return batches.filter(
      (b) =>
        b.batch_number.toLowerCase().includes(q) ||
        (b.product_name && b.product_name.toLowerCase().includes(q)) ||
        (b.sku && b.sku.toLowerCase().includes(q)) ||
        (b.warehouse_name && b.warehouse_name.toLowerCase().includes(q))
    );
  }, [batches, searchTerm]);

  const openAddWhModal = () => {
    setWhName('');
    setWhCode('');
    setWhType('general');
    setWhLocation('');
    setWhIsActive(true);
    setFormError(null);
    setIsAddWhOpen(true);
  };

  const openEditWhModal = (wh: Warehouse) => {
    setSelectedWh(wh);
    setWhName(wh.name);
    setWhCode(wh.code || '');
    setWhType(wh.warehouse_type || 'general');
    setWhLocation(wh.location || '');
    setWhIsActive(wh.is_active ?? true);
    setFormError(null);
    setIsEditWhOpen(true);
  };

  const handleAddWhSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whName.trim()) {
      setFormError('اسم المستودع مطلوب');
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      await warehousesApi.create({
        name: whName.trim(),
        code: whCode.trim() || undefined,
        warehouse_type: whType,
        location: whLocation.trim() || undefined,
      } as any);
      setIsAddWhOpen(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'فشل إضافة المستودع');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditWhSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWh) return;
    if (!whName.trim()) {
      setFormError('اسم المستودع مطلوب');
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      await (warehousesApi as any).update(selectedWh.id, {
        name: whName.trim(),
        code: whCode.trim() || undefined,
        warehouse_type: whType,
        location: whLocation.trim() || undefined,
        is_active: whIsActive,
      });
      setIsEditWhOpen(false);
      setSelectedWh(null);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'فشل تحديث المستودع');
    } finally {
      setFormLoading(false);
    }
  };

  const handleAddBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !selectedWarehouseId || !batchNumber.trim()) {
      setFormError('يرجى اختيار الصنف والمستودع وإدخال رقم التشغيلة');
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      await warehousesApi.createBatch({
        product_id: selectedProductId,
        warehouse_id: selectedWarehouseId,
        batch_number: batchNumber.trim(),
        expiry_date: expiryDate ? expiryDate.slice(0, 10) : null,
        quantity: Number(batchQty) || 1,
        cost_price: Number(batchCost) || 0,
      } as any);
      setIsAddBatchOpen(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'فشل إضافة الدفعة');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">المستودعات والدفعات</h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة مواقع التخزين، أنواع المستودعات، تشغيلات المنتجات (Batches)، وتتبع تواريخ الصلاحية
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={isLoading}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition"
            title="تحديث"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          {tab === 'warehouses' ? (
            <button
              type="button"
              onClick={openAddWhModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              إضافة مستودع جديد
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSelectedProductId(products[0]?.id || '');
                setSelectedWarehouseId(warehouses[0]?.id || '');
                setBatchNumber(`B-${Math.floor(1000 + Math.random() * 9000)}`);
                setExpiryDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
                setBatchQty(10);
                setBatchCost(0);
                setFormError(null);
                setIsAddBatchOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              تسجيل تشغيلة/دفعة جديدة
            </button>
          )}
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setTab('warehouses')}
            className={`pb-2 text-xs font-bold border-b-2 transition ${
              tab === 'warehouses'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            المستودعات ومواقع التخزين ({filteredWarehouses.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('batches')}
            className={`pb-2 text-xs font-bold border-b-2 transition ${
              tab === 'batches'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            الدفعات وتواريخ الصلاحية ({filteredBatches.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={tab === 'warehouses' ? 'بحث باسم أو رمز المستودع...' : 'بحث برقم الدفعة أو الصنف...'}
              className="w-full rounded-xl border border-slate-200 bg-white pr-9 pl-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
            />
            <Search className="absolute right-2.5 top-2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {tab === 'batches' && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="exp_filter"
                checked={expiringOnly}
                onChange={(e) => setExpiringOnly(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
              />
              <label htmlFor="exp_filter" className="text-xs font-semibold text-slate-700 cursor-pointer">
                قريبة الانتهاء فقط (خلال 90 يوم)
              </label>
            </div>
          )}
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {/* Content */}
      {isLoading ? (
        <LoadingSpinner message="جاري تحميل المستودعات والمخزون..." fullHeight />
      ) : tab === 'warehouses' ? (
        filteredWarehouses.length === 0 ? (
          <EmptyState
            title="لا توجد مستودعات مطابقة"
            description="أضف مستودعاً جديداً أو غيّر معايير البحث."
            actionLabel="إضافة مستودع جديد"
            onAction={openAddWhModal}
            icon={<WarehouseIcon className="w-8 h-8" />}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredWarehouses.map((wh) => (
              <div
                key={wh.id}
                className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs hover:border-slate-300 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                      <WarehouseIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-bold text-slate-900">{wh.name}</h3>
                        {wh.code && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            {wh.code}
                          </span>
                        )}
                      </div>
                      <span className="inline-block text-[10px] font-semibold text-emerald-700 bg-emerald-50/70 px-2 py-0.5 rounded mt-1">
                        {WAREHOUSE_TYPE_LABELS[wh.warehouse_type || 'general'] || wh.warehouse_type}
                      </span>
                      {wh.location ? (
                        <span className="flex items-center gap-1 text-[11px] text-slate-400 mt-1">
                          <MapPin className="w-3 h-3" />
                          {wh.location}
                        </span>
                      ) : (
                        <span className="block text-[11px] text-slate-400 mt-1">بدون موقع محدد</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <StatusBadge status={wh.is_active ? 'active' : 'inactive'} />
                    {(warehousesApi as any).update && (
                      <button
                        type="button"
                        onClick={() => openEditWhModal(wh)}
                        title="تعديل المستودع"
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>تاريخ الإنشاء:</span>
                  <span className="font-mono">
                    {wh.created_at ? new Date(wh.created_at).toLocaleDateString('ar-EG') : '-'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Batches Table */
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {filteredBatches.length === 0 ? (
            <EmptyState
              title="لا توجد دفعات مسجلة"
              description="يتم تسجيل الدفعات تلقائياً عند الاستلام أو الإنتاج أو يمكنك تسجيلها يدوياً."
              icon={<Layers className="w-8 h-8" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم التشغيلة (Batch #)</th>
                    <th className="py-3 px-4">اسم الصنف</th>
                    <th className="py-3 px-4">المستودع</th>
                    <th className="py-3 px-4 text-center">تاريخ الانتهاء</th>
                    <th className="py-3 px-4 text-center">الكمية المتوفرة</th>
                    <th className="py-3 px-4 text-center">سعر التكلفة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBatches.map((b) => {
                    const expiry = b.expiry_date ? new Date(b.expiry_date) : null;
                    const isExpired = expiry && expiry.getTime() < Date.now();
                    const isExpiringSoon =
                      expiry && !isExpired && expiry.getTime() - Date.now() < 90 * 24 * 60 * 60 * 1000;

                    return (
                      <tr key={b.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          {b.batch_number}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {b.product_name || 'منتج'}
                          {b.sku && <span className="text-slate-400 mr-1.5 font-mono">({b.sku})</span>}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {b.warehouse_name || 'المستودع الرئيسي'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 font-mono px-2 py-0.5 rounded-md font-semibold text-[11px] ${
                              isExpired
                                ? 'bg-rose-100 text-rose-800'
                                : isExpiringSoon
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {(isExpired || isExpiringSoon) && <AlertTriangle className="w-3 h-3" />}
                            {b.expiry_date ? String(b.expiry_date).slice(0, 10) : '-'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-emerald-700 font-mono">
                          {b.quantity}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-slate-700">
                          {Number(b.cost_price || 0).toFixed(2)} {currency}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Warehouse Modal */}
      <Modal isOpen={isAddWhOpen} onClose={() => setIsAddWhOpen(false)} title="إضافة مستودع جديد">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleAddWhSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم المستودع *</label>
              <input
                type="text"
                required
                value={whName}
                onChange={(e) => setWhName(e.target.value)}
                placeholder="مثال: المستودع المركزي، مخزن المواد الخام"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الرمز</label>
              <input
                type="text"
                value={whCode}
                onChange={(e) => setWhCode(e.target.value)}
                placeholder="WH-01"
                dir="ltr"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع المستودع</label>
              <select
                value={whType}
                onChange={(e) => setWhType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {Object.entries(WAREHOUSE_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الموقع أو العنوان</label>
              <input
                type="text"
                value={whLocation}
                onChange={(e) => setWhLocation(e.target.value)}
                placeholder="مثال: الطابق الأرضي، المنطقة الصناعية"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddWhOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl"
            >
              {formLoading ? 'جاري الحفظ...' : 'حفظ المستودع'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Warehouse Modal */}
      <Modal isOpen={isEditWhOpen} onClose={() => setIsEditWhOpen(false)} title="تعديل المستودع">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleEditWhSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم المستودع *</label>
              <input
                type="text"
                required
                value={whName}
                onChange={(e) => setWhName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الرمز</label>
              <input
                type="text"
                value={whCode}
                onChange={(e) => setWhCode(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع المستودع</label>
              <select
                value={whType}
                onChange={(e) => setWhType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {Object.entries(WAREHOUSE_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الموقع أو العنوان</label>
              <input
                type="text"
                value={whLocation}
                onChange={(e) => setWhLocation(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="wh_active"
              checked={whIsActive}
              onChange={(e) => setWhIsActive(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
            />
            <label htmlFor="wh_active" className="text-xs font-bold text-slate-700">
              مستودع نشط
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditWhOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl"
            >
              {formLoading ? 'جاري الحفظ...' : 'تحديث المستودع'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Batch Modal */}
      <Modal isOpen={isAddBatchOpen} onClose={() => setIsAddBatchOpen(false)} title="تسجيل تشغيلة (Batch) جديدة">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleAddBatchSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الصنف *</label>
            <select
              required
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المستودع المستلم *</label>
            <select
              required
              value={selectedWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رقم التشغيلة (Batch No) *</label>
              <input
                type="text"
                required
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ انتهاء الصلاحية</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الكمية *</label>
              <input
                type="number"
                required
                min="1"
                value={batchQty}
                onChange={(e) => setBatchQty(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">سعر التكلفة للوحدة ({currency})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={batchCost}
                onChange={(e) => setBatchCost(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddBatchOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl"
            >
              {formLoading ? 'جاري الحفظ...' : 'حفظ التشغيلة'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};