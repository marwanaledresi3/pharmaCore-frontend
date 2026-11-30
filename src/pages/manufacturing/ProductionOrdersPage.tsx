// pages/manufacturing/ProductionOrdersPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Factory,
  Plus,
  Eye,
  RefreshCw,
  Search,
  Send,
  CheckCircle2,
  Play,
  Lock,
  XCircle,
  PackageMinus,
  Users,
  PackagePlus,
  Layers,
  Trash2,
} from 'lucide-react';
import { manufacturingApi } from '../../api/manufacturingApi';
import { productsApi } from '../../api/productsApi';
import { warehousesApi } from '../../api/warehousesApi';
import { costCentersApi } from '../../api/costCentersApi';
import { accountsApi } from '../../api/accountsApi';
import { request, normalizeList } from '../../api/client';
import { Account, Pagination as PaginationType, Product, Warehouse } from '../../types';
import { CostCenter } from '../../types/costCenters';
import {
  Bom,
  COST_CATEGORY_LABELS,
  CostCategory,
  ManufacturingSummary,
  OUTPUT_TYPE_LABELS,
  PRODUCTION_PRIORITY_LABELS,
  ProductionOrder,
  ProductionOrderStatus,
  ProductionOutputType,
  ProductionPriority,
  WorkCenter,
} from '../../types/manufacturing';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const ProductionOrdersPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManage = isOwner || hasPermission('manufacturing.orders.manage');
  const canApprove = isOwner || hasPermission('manufacturing.orders.approve');
  const canIssue = isOwner || hasPermission('manufacturing.consume_issue');
  const canReceive = isOwner || hasPermission('manufacturing.receive_output');
  const currency = company?.currency_code || 'YER';

  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [summary, setSummary] = useState<ManufacturingSummary | null>(null);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });

  // Reference Data
  const [products, setProducts] = useState<Product[]>([]);
  const [boms, setBoms] = useState<Bom[]>([]);
  const [workCenters, setWorkCenters] = useState<WorkCenter[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; full_name: string }>>([]);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'' | ProductionOrderStatus>('');
  const [priorityFilter, setPriorityFilter] = useState<'' | ProductionPriority>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Order Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [productId, setProductId] = useState('');
  const [bomId, setBomId] = useState('');
  const [workCenterId, setWorkCenterId] = useState('');
  const [costCenterId, setCostCenterId] = useState('');
  const [sourceWhId, setSourceWhId] = useState('');
  const [targetWhId, setTargetWhId] = useState('');
  const [plannedQty, setPlannedQty] = useState<string>('10');
  const [priority, setPriority] = useState<ProductionPriority>('normal');
  const [plannedStart, setPlannedStart] = useState('');
  const [plannedEnd, setPlannedEnd] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Order Workspace Modal
  const [selectedOrder, setSelectedOrder] = useState<ProductionOrder | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<
    'materials' | 'consumptions' | 'labor' | 'outputs' | 'qc'
  >('materials');
  const [actionBusy, setActionBusy] = useState(false);

  // Sub-modals inside workspace
  const [isConsModalOpen, setIsConsModalOpen] = useState(false);
  const [consType, setConsType] = useState<'issue' | 'return'>('issue');
  const [consWhId, setConsWhId] = useState('');
  const [consAutoPost, setConsAutoPost] = useState(true);
  const [consItems, setConsItems] = useState<
    Array<{ order_material_id?: string | null; product_id: string; batch_id?: string | null; quantity: number }>
  >([]);

  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logCategory, setLogCategory] = useState<CostCategory>('direct_labor');
  const [logWcId, setLogWcId] = useState('');
  const [logEmpId, setLogEmpId] = useState('');
  const [logHours, setLogHours] = useState<string>('1');
  const [logRate, setLogRate] = useState<string>('0');
  const [logAmount, setLogAmount] = useState<string>('');
  const [logOffsetAccId, setLogOffsetAccId] = useState('');
  const [logAutoPost, setLogAutoPost] = useState(true);

  const [isOutputModalOpen, setIsOutputModalOpen] = useState(false);
  const [outType, setOutType] = useState<ProductionOutputType>('finished_good');
  const [outWhId, setOutWhId] = useState('');
  const [outQty, setOutQty] = useState<string>('1');
  const [outBatchNum, setOutBatchNum] = useState('');
  const [outExpiry, setOutExpiry] = useState('');
  const [outUnitCost, setOutUnitCost] = useState<string>('0');
  const [outRequiresQc, setOutRequiresQc] = useState(false);
  const [outAutoPost, setOutAutoPost] = useState(true);

  const loadRefs = useCallback(async () => {
    try {
      const [pRes, bRes, wcRes, whRes, ccRes, accRes, empRes] = await Promise.all([
        productsApi.list({ limit: 100 }).catch(() => ({ items: [] })),
        manufacturingApi.listBoms({ status: 'active', limit: 100 }).catch(() => ({ items: [] })),
        manufacturingApi.listWorkCenters({ is_active: true }).catch(() => []),
        warehousesApi.list().catch(() => []),
        costCentersApi.list({ is_active: true, is_postable: true }).catch(() => []),
        accountsApi.listPostable().catch(() => []),
        request('/employees', { params: { limit: 100 } }).then(normalizeList<any>).catch(() => ({ items: [] })),
      ]);
      setProducts((pRes.items || []).filter((p) => p.item_type !== 'service'));
      setBoms(bRes.items || []);
      setWorkCenters(wcRes);
      setWarehouses(Array.isArray(whRes) ? whRes : (whRes as any)?.items || []);
      setCostCenters(ccRes);
      setAccounts(accRes);
      setEmployees(empRes.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadOrders = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const [listRes, sumRes] = await Promise.all([
          manufacturingApi.listOrders({
            status: statusFilter || undefined,
            priority: priorityFilter || undefined,
            search: search.trim() || undefined,
            page,
            limit: 20,
          }),
          manufacturingApi.getSummary().catch(() => null),
        ]);
        setOrders(listRes.items);
        setPagination(listRes.pagination);
        if (sumRes) setSummary(sumRes);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل أوامر الإنتاج');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, priorityFilter, search]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  const refreshOrder = async (orderId: string) => {
    const full = await manufacturingApi.getOrder(orderId);
    setSelectedOrder(full);
    await loadOrders(pagination.page);
  };

  const openCreateModal = () => {
    const firstProd = products[0]?.id || '';
    const rawWh = warehouses.find((w) => w.warehouse_type === 'raw_materials')?.id || warehouses[0]?.id || '';
    const fgWh = warehouses.find((w) => w.warehouse_type === 'finished_goods')?.id || warehouses[0]?.id || '';
    setProductId(firstProd);
    const matchingBom = boms.find((b) => b.product_id === firstProd && b.is_default) || boms.find((b) => b.product_id === firstProd);
    setBomId(matchingBom?.id || '');
    setWorkCenterId(matchingBom?.default_work_center_id || workCenters[0]?.id || '');
    setCostCenterId('');
    setSourceWhId(rawWh);
    setTargetWhId(fgWh);
    setPlannedQty('10');
    setPriority('normal');
    setPlannedStart('');
    setPlannedEnd('');
    setOrderNotes('');
    setCreateError(null);
    setIsCreateOpen(true);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!productId || !sourceWhId || !targetWhId || Number(plannedQty) <= 0) {
      setCreateError('يرجى تحديد المنتج والمستودعات والكمية المطلوبة');
      return;
    }
    setCreateLoading(true);
    try {
      const created = await manufacturingApi.createOrder({
        product_id: productId,
        bom_id: bomId || null,
        work_center_id: workCenterId || null,
        cost_center_id: costCenterId || null,
        source_warehouse_id: sourceWhId,
        target_warehouse_id: targetWhId,
        planned_quantity: Number(plannedQty),
        priority,
        planned_start_date: plannedStart || null,
        planned_end_date: plannedEnd || null,
        notes: orderNotes.trim() || null,
      });
      setIsCreateOpen(false);
      await loadOrders(1);
      setSelectedOrder(created);
      setWorkspaceTab('materials');
    } catch (err: any) {
      setCreateError(err?.message || 'فشل إنشاء أمر الإنتاج');
    } finally {
      setCreateLoading(false);
    }
  };

  const runOrderLifecycleAction = async (
    action: 'populate' | 'submit' | 'approve' | 'release' | 'close' | 'cancel'
  ) => {
    if (!selectedOrder) return;
    if (action === 'cancel' && !window.confirm('هل تريد إلغاء أمر الإنتاج؟')) return;
    if (action === 'close' && !window.confirm('إغلاق أمر الإنتاج نهائياً؟')) return;

    setActionBusy(true);
    try {
      let updated: ProductionOrder;
      if (action === 'populate') updated = await manufacturingApi.populateOrderMaterials(selectedOrder.id);
      else if (action === 'submit') updated = await manufacturingApi.submitOrder(selectedOrder.id);
      else if (action === 'approve') updated = await manufacturingApi.approveOrder(selectedOrder.id);
      else if (action === 'release') updated = await manufacturingApi.releaseOrder(selectedOrder.id);
      else if (action === 'close') updated = await manufacturingApi.closeOrder(selectedOrder.id);
      else updated = await manufacturingApi.cancelOrder(selectedOrder.id);

      setSelectedOrder(updated);
      await loadOrders(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ الإجراء');
    } finally {
      setActionBusy(false);
    }
  };

  // Open Consumption Modal pre-filled with remaining required materials
  const openConsumptionModal = (type: 'issue' | 'return') => {
    if (!selectedOrder) return;
    setConsType(type);
    setConsWhId(selectedOrder.source_warehouse_id);
    setConsAutoPost(true);
    const initial = (selectedOrder.materials || [])
      .map((m) => {
        const rem = Math.max(0, Number(m.required_quantity) - Number(m.issued_quantity) + Number(m.returned_quantity));
        return {
          order_material_id: m.id,
          product_id: m.product_id,
          batch_id: null,
          quantity: type === 'issue' ? (rem > 0 ? rem : Number(m.required_quantity)) : 1,
        };
      })
      .slice(0, 10);

    setConsItems(
      initial.length > 0
        ? initial
        : [{ order_material_id: null, product_id: products[0]?.id || '', batch_id: null, quantity: 1 }]
    );
    setIsConsModalOpen(true);
  };

  const handleSaveConsumption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await manufacturingApi.createConsumption(selectedOrder.id, {
        consumption_type: consType,
        warehouse_id: consWhId || selectedOrder.source_warehouse_id,
        auto_post: consAutoPost,
        items: consItems.filter((i) => i.product_id && i.quantity > 0),
      });
      setIsConsModalOpen(false);
      await refreshOrder(selectedOrder.id);
    } catch (err: any) {
      window.alert(err?.message || 'فشل تسجيل حركة المواد');
    }
  };

  const handleSaveLaborLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await manufacturingApi.createLaborOverheadLog(selectedOrder.id, {
        cost_category: logCategory,
        work_center_id: logWcId || selectedOrder.work_center_id || null,
        employee_id: logEmpId || null,
        hours_worked: Number(logHours || 0),
        hourly_rate: Number(logRate || 0),
        amount: logAmount ? Number(logAmount) : undefined,
        offset_account_id: logOffsetAccId || null,
        auto_post: logAutoPost,
      });
      setIsLogModalOpen(false);
      await refreshOrder(selectedOrder.id);
    } catch (err: any) {
      window.alert(err?.message || 'فشل تسجيل التكلفة');
    }
  };

  const handleSaveOutput = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await manufacturingApi.createOutput(selectedOrder.id, {
        output_type: outType,
        warehouse_id: outWhId || selectedOrder.target_warehouse_id,
        quantity: Number(outQty),
        batch_number: outBatchNum.trim() || null,
        expiry_date: outExpiry || null,
        unit_cost: Number(outUnitCost || 0),
        requires_qc: outRequiresQc,
        auto_post: outRequiresQc ? false : outAutoPost,
      });
      setIsOutputModalOpen(false);
      await refreshOrder(selectedOrder.id);
    } catch (err: any) {
      window.alert(err?.message || 'فشل تسجيل توريد الإنتاج');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Factory className="w-6 h-6 text-emerald-600" />
            أوامر الإنتاج والتصنيع
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            تخطيط أوامر الإنتاج، صرف المواد الخام، تحميل العمالة والمصاريف الصناعية، وتوريد المنتج التام
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> أمر إنتاج جديد
          </button>
        )}
      </div>

      {/* KPI Summary */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
            <span className="text-[11px] font-bold text-indigo-800 block mb-1">أوامر قيد التنفيذ</span>
            <span className="text-2xl font-black font-mono text-indigo-700">{summary.active_orders}</span>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
            <span className="text-[11px] font-bold text-emerald-800 block mb-1">أوامر مكتملة / مغلقة</span>
            <span className="text-2xl font-black font-mono text-emerald-700">{summary.completed_orders}</span>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-[11px] font-bold text-slate-600 block mb-1">الكمية المنتجة</span>
            <span className="text-2xl font-black font-mono text-slate-900">
              {Number(summary.total_produced_qty).toLocaleString()}
            </span>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
            <span className="text-[11px] font-bold text-amber-800 block mb-1">إجمالي تكلفة التصنيع</span>
            <span className="text-xl font-black font-mono text-amber-800">
              {Number(summary.total_production_cost).toLocaleString()} {currency}
            </span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث برقم الأمر أو المنتج..."
              className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-52"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل الحالات</option>
            <option value="draft">مسودة</option>
            <option value="pending_approval">بانتظار الاعتماد</option>
            <option value="approved">معتمد</option>
            <option value="released">مُطلق للتنفيذ</option>
            <option value="in_progress">قيد التنفيذ</option>
            <option value="completed">مكتمل</option>
            <option value="closed">مغلق</option>
            <option value="cancelled">ملغي</option>
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل الأولويات</option>
            {Object.entries(PRODUCTION_PRIORITY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <button type="button" onClick={() => loadOrders(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadOrders(pagination.page)} />}

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل أوامر الإنتاج..." fullHeight />
        ) : orders.length === 0 ? (
          <EmptyState
            title="لا توجد أوامر إنتاج"
            description="أنشئ أمر إنتاج جديد لبدء دورة التصنيع واحتساب التكاليف الفعلية."
            actionLabel={canManage ? 'إنشاء أول أمر إنتاج' : undefined}
            onAction={canManage ? openCreateModal : undefined}
            icon={<Factory className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم الأمر</th>
                    <th className="py-3 px-4">المنتج المصنّع</th>
                    <th className="py-3 px-4 text-center">التقدم (المنتج / المخطط)</th>
                    <th className="py-3 px-4 text-center">إجمالي التكلفة</th>
                    <th className="py-3 px-4 text-center">الأولوية</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">مساحة العمل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => {
                    const pct = Math.min(100, Math.round((Number(o.produced_quantity) / Number(o.planned_quantity || 1)) * 100));
                    return (
                      <tr key={o.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {o.order_number}
                          <div className="text-[10px] text-slate-400">{String(o.order_date).slice(0, 10)}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{o.product_name}</div>
                          <div className="text-[10px] text-slate-500">
                            {o.bom_number ? `BOM: ${o.bom_number}` : 'بدون BOM'} • {o.target_warehouse_name}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="font-mono font-bold text-slate-800">
                            {Number(o.produced_quantity)} / {Number(o.planned_quantity)} ({pct}%)
                          </div>
                          <div className="w-28 h-1.5 bg-slate-200 rounded-full mx-auto mt-1 overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-black text-emerald-700">
                          {Number(o.total_production_cost || 0).toLocaleString()} {currency}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold">
                          {PRODUCTION_PRIORITY_LABELS[o.priority]}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="py-3.5 px-4 text-left">
                          <button
                            type="button"
                            onClick={async () => {
                              const full = await manufacturingApi.getOrder(o.id);
                              setSelectedOrder(full);
                              setWorkspaceTab('materials');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                          >
                            <Eye className="w-3.5 h-3.5" /> فتح الأمر
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadOrders} />
          </>
        )}
      </div>

      {/* Create Order Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إنشاء أمر إنتاج جديد" maxWidth="4xl">
        {createError && <ErrorAlert error={createError} className="mb-4" />}
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">المنتج المراد تصنيعه *</label>
              <select
                required
                value={productId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setProductId(pid);
                  const mb = boms.find((b) => b.product_id === pid && b.is_default) || boms.find((b) => b.product_id === pid);
                  setBomId(mb?.id || '');
                }}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="">-- اختر المنتج --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الكمية المخططة *</label>
              <input type="number" step="0.001" min="0.001" required value={plannedQty} onChange={(e) => setPlannedQty(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">قائمة المواد (BOM)</label>
              <select value={bomId} onChange={(e) => setBomId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- تلقائي (الافتراضية) / بدون --</option>
                {boms
                  .filter((b) => !productId || b.product_id === productId)
                  .map((b) => (
                    <option key={b.id} value={b.id}>{b.bom_number} {b.name ? `- ${b.name}` : ''}</option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مركز العمل</label>
              <select value={workCenterId} onChange={(e) => setWorkCenterId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- اختر --</option>
                {workCenters.map((wc) => (
                  <option key={wc.id} value={wc.id}>{wc.code} - {wc.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مركز التكلفة</label>
              <select value={costCenterId} onChange={(e) => setCostCenterId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- بدون --</option>
                {costCenters.map((cc) => (
                  <option key={cc.id} value={cc.id}>{cc.code} - {cc.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مستودع سحب المواد الخام *</label>
              <select required value={sourceWhId} onChange={(e) => setSourceWhId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مستودع استلام المنتج التام *</label>
              <select required value={targetWhId} onChange={(e) => setTargetWhId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الأولوية</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as ProductionPriority)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                {Object.entries(PRODUCTION_PRIORITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ البدء المخطط</label>
              <input type="date" value={plannedStart} onChange={(e) => setPlannedStart(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الانتهاء المخطط</label>
              <input type="date" value={plannedEnd} onChange={(e) => setPlannedEnd(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
            <textarea rows={2} value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={createLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {createLoading ? 'جاري الإنشاء...' : 'إنشاء أمر الإنتاج'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Order Workspace Modal */}
      {selectedOrder && (
        <Modal
          isOpen={!!selectedOrder}
          onClose={() => setSelectedOrder(null)}
          title={`أمر الإنتاج: ${selectedOrder.order_number} — ${selectedOrder.product_name}`}
          maxWidth="5xl"
        >
          <div className="space-y-5">
            {/* Summary Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block">الحالة</span>
                <StatusBadge status={selectedOrder.status} />
              </div>
              <div>
                <span className="text-slate-400 block">الكمية (منتج / مخطط)</span>
                <span className="font-mono font-black text-slate-900">
                  {Number(selectedOrder.produced_quantity)} / {Number(selectedOrder.planned_quantity)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">تكلفة المواد</span>
                <span className="font-mono font-bold text-slate-800">{Number(selectedOrder.actual_material_cost).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">تكلفة العمالة</span>
                <span className="font-mono font-bold text-slate-800">{Number(selectedOrder.actual_labor_cost).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">المصاريف الصناعية</span>
                <span className="font-mono font-bold text-slate-800">{Number(selectedOrder.actual_overhead_cost).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">تكلفة الوحدة الفعلية</span>
                <span className="font-mono font-black text-emerald-700">
                  {Number(selectedOrder.unit_production_cost || 0).toFixed(2)} {currency}
                </span>
              </div>
            </div>

            {/* Lifecycle Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'materials', label: `المواد المطلوبة (${selectedOrder.materials?.length || 0})`, icon: <Layers className="w-3.5 h-3.5" /> },
                  { id: 'consumptions', label: `الصرف والإرجاع (${selectedOrder.consumptions?.length || 0})`, icon: <PackageMinus className="w-3.5 h-3.5" /> },
                  { id: 'labor', label: `العمالة والمصاريف (${selectedOrder.labor_overhead_logs?.length || 0})`, icon: <Users className="w-3.5 h-3.5" /> },
                  { id: 'outputs', label: `توريد الإنتاج (${selectedOrder.outputs?.length || 0})`, icon: <PackagePlus className="w-3.5 h-3.5" /> },
                  { id: 'qc', label: `الجودة (${selectedOrder.quality_inspections?.length || 0})`, icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWorkspaceTab(t.id as any)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      workspaceTab === t.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {canManage && ['draft', 'returned_for_edit'].includes(selectedOrder.status) && (
                  <button type="button" disabled={actionBusy} onClick={() => runOrderLifecycleAction('submit')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-xl">
                    <Send className="w-3.5 h-3.5" /> إرسال للاعتماد
                  </button>
                )}
                {canApprove && selectedOrder.status === 'draft' && (
                  <button type="button" disabled={actionBusy} onClick={() => runOrderLifecycleAction('approve')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-xl">
                    <CheckCircle2 className="w-3.5 h-3.5" /> اعتماد مباشر
                  </button>
                )}
                {canManage && selectedOrder.status === 'approved' && (
                  <button type="button" disabled={actionBusy} onClick={() => runOrderLifecycleAction('release')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-xl">
                    <Play className="w-3.5 h-3.5" /> إطلاق للتنفيذ
                  </button>
                )}
                {canManage && ['released', 'in_progress', 'completed'].includes(selectedOrder.status) && (
                  <button type="button" disabled={actionBusy} onClick={() => runOrderLifecycleAction('close')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-slate-800 text-white rounded-xl">
                    <Lock className="w-3.5 h-3.5" /> إغلاق الأمر
                  </button>
                )}
                {canManage && ['draft', 'approved', 'released'].includes(selectedOrder.status) && (
                  <button type="button" disabled={actionBusy} onClick={() => runOrderLifecycleAction('cancel')} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-rose-50 text-rose-700 rounded-xl">
                    <XCircle className="w-3.5 h-3.5" /> إلغاء
                  </button>
                )}
              </div>
            </div>

            {/* Tab 1: Materials */}
            {workspaceTab === 'materials' && (
              <div className="space-y-3">
                {canManage && selectedOrder.bom_id && ['draft', 'approved'].includes(selectedOrder.status) && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => runOrderLifecycleAction('populate')}
                      className="px-3 py-1.5 text-xs font-bold bg-indigo-50 text-indigo-700 rounded-xl hover:bg-indigo-100"
                    >
                      إعادة احتساب المواد من BOM
                    </button>
                  </div>
                )}
                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr>
                        <th className="p-2.5">المادة الخام</th>
                        <th className="p-2.5">المستودع</th>
                        <th className="p-2.5 text-center">المطلوب</th>
                        <th className="p-2.5 text-center">المصروف</th>
                        <th className="p-2.5 text-center">المرتجع</th>
                        <th className="p-2.5 text-center">التكلفة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedOrder.materials || []).map((m) => (
                        <tr key={m.id}>
                          <td className="p-2.5 font-bold">{m.product_name} <span className="text-slate-400 font-mono">({m.product_sku})</span></td>
                          <td className="p-2.5">{m.warehouse_name}</td>
                          <td className="p-2.5 text-center font-mono font-bold">{Number(m.required_quantity)}</td>
                          <td className="p-2.5 text-center font-mono text-emerald-700 font-bold">{Number(m.issued_quantity)}</td>
                          <td className="p-2.5 text-center font-mono text-amber-700">{Number(m.returned_quantity)}</td>
                          <td className="p-2.5 text-center font-mono">{Number(m.total_cost).toLocaleString()} {currency}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 2: Consumptions */}
            {workspaceTab === 'consumptions' && (
              <div className="space-y-3">
                {canIssue && ['approved', 'released', 'in_progress'].includes(selectedOrder.status) && (
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => openConsumptionModal('issue')} className="px-3 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-xl">
                      + صرف مواد خام
                    </button>
                    <button type="button" onClick={() => openConsumptionModal('return')} className="px-3 py-1.5 text-xs font-bold bg-amber-100 text-amber-900 rounded-xl">
                      + إرجاع مواد خام
                    </button>
                  </div>
                )}
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  {(selectedOrder.consumptions || []).map((c) => (
                    <div key={c.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold">{c.consumption_number}</span>
                        <span className={`mx-2 px-2 py-0.5 rounded text-[10px] font-bold ${c.consumption_type === 'issue' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                          {c.consumption_type === 'issue' ? 'صرف' : 'مرتجع'}
                        </span>
                        <span className="text-slate-500">{c.warehouse_name} • {String(c.consumption_date).slice(0, 10)}</span>
                        {c.journal_entry_number && <span className="mr-2 font-mono text-emerald-700">قيد: {c.journal_entry_number}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={c.status} />
                        {c.status === 'draft' && canIssue && (
                          <button
                            type="button"
                            onClick={async () => {
                              await manufacturingApi.postConsumption(c.id);
                              await refreshOrder(selectedOrder.id);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold bg-emerald-600 text-white rounded-lg"
                          >
                            ترحيل للمخزون والحسابات
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 3: Labor & Overhead */}
            {workspaceTab === 'labor' && (
              <div className="space-y-3">
                {canManage && ['approved', 'released', 'in_progress'].includes(selectedOrder.status) && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setLogCategory('direct_labor');
                        setLogWcId(selectedOrder.work_center_id || '');
                        setLogEmpId('');
                        setLogHours('1');
                        setLogRate('0');
                        setLogAmount('');
                        setLogOffsetAccId('');
                        setLogAutoPost(true);
                        setIsLogModalOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-xl"
                    >
                      + تسجيل تكلفة عمالة / مصاريف صناعية
                    </button>
                  </div>
                )}
                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr>
                        <th className="p-2.5">التاريخ</th>
                        <th className="p-2.5">الفئة</th>
                        <th className="p-2.5">الساعات × المعدل</th>
                        <th className="p-2.5 text-center">المبلغ</th>
                        <th className="p-2.5 text-center">الحالة</th>
                        <th className="p-2.5 text-left">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedOrder.labor_overhead_logs || []).map((l) => (
                        <tr key={l.id}>
                          <td className="p-2.5 font-mono">{String(l.log_date).slice(0, 10)}</td>
                          <td className="p-2.5 font-bold">{COST_CATEGORY_LABELS[l.cost_category]}</td>
                          <td className="p-2.5 font-mono">{Number(l.hours_worked)} س × {Number(l.hourly_rate)}</td>
                          <td className="p-2.5 text-center font-mono font-bold">{Number(l.amount).toLocaleString()} {currency}</td>
                          <td className="p-2.5 text-center"><StatusBadge status={l.status} /></td>
                          <td className="p-2.5 text-left">
                            {l.status === 'draft' && canManage && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await manufacturingApi.postLaborOverheadLog(l.id);
                                  await refreshOrder(selectedOrder.id);
                                }}
                                className="px-2.5 py-1 text-[11px] font-bold bg-emerald-600 text-white rounded-lg"
                              >
                                ترحيل
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 4: Outputs */}
            {workspaceTab === 'outputs' && (
              <div className="space-y-3">
                {canReceive && ['approved', 'released', 'in_progress', 'completed'].includes(selectedOrder.status) && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const rem = Math.max(1, Number(selectedOrder.planned_quantity) - Number(selectedOrder.produced_quantity));
                        setOutType('finished_good');
                        setOutWhId(selectedOrder.target_warehouse_id);
                        setOutQty(String(rem));
                        setOutBatchNum('');
                        setOutExpiry('');
                        setOutUnitCost('0');
                        setOutRequiresQc(false);
                        setOutAutoPost(true);
                        setIsOutputModalOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-xl"
                    >
                      + توريد منتج تام / هالك
                    </button>
                  </div>
                )}
                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr>
                        <th className="p-2.5">الرقم</th>
                        <th className="p-2.5">النوع</th>
                        <th className="p-2.5 text-center">الكمية</th>
                        <th className="p-2.5 text-center">التكلفة</th>
                        <th className="p-2.5 text-center">الجودة</th>
                        <th className="p-2.5 text-center">الحالة</th>
                        <th className="p-2.5 text-left">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedOrder.outputs || []).map((o) => (
                        <tr key={o.id}>
                          <td className="p-2.5 font-mono font-bold">{o.output_number}</td>
                          <td className="p-2.5 font-bold">{OUTPUT_TYPE_LABELS[o.output_type]}</td>
                          <td className="p-2.5 text-center font-mono font-bold">{Number(o.quantity)}</td>
                          <td className="p-2.5 text-center font-mono">{Number(o.total_cost).toLocaleString()} {currency}</td>
                          <td className="p-2.5 text-center"><StatusBadge status={o.qc_status} /></td>
                          <td className="p-2.5 text-center"><StatusBadge status={o.status} /></td>
                          <td className="p-2.5 text-left">
                            {o.status === 'draft' && canReceive && o.qc_status !== 'pending' && o.qc_status !== 'failed' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await manufacturingApi.postOutput(o.id);
                                  await refreshOrder(selectedOrder.id);
                                }}
                                className="px-2.5 py-1 text-[11px] font-bold bg-emerald-600 text-white rounded-lg"
                              >
                                ترحيل للمخزون
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 5: QC */}
            {workspaceTab === 'qc' && (
              <div className="rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                    <tr>
                      <th className="p-2.5">رقم الفحص</th>
                      <th className="p-2.5">التاريخ</th>
                      <th className="p-2.5 text-center">مفحوص / مقبول / مرفوض</th>
                      <th className="p-2.5 text-center">النتيجة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(selectedOrder.quality_inspections || []).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-slate-400">لا توجد فحوصات جودة مسجلة لهذا الأمر</td>
                      </tr>
                    ) : (
                      (selectedOrder.quality_inspections || []).map((q) => (
                        <tr key={q.id}>
                          <td className="p-2.5 font-mono font-bold">{q.inspection_number}</td>
                          <td className="p-2.5 font-mono">{String(q.inspection_date).slice(0, 10)}</td>
                          <td className="p-2.5 text-center font-mono">
                            {q.inspected_quantity} / {q.passed_quantity} / {q.failed_quantity}
                          </td>
                          <td className="p-2.5 text-center"><StatusBadge status={q.result} /></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Consumption Modal */}
      <Modal isOpen={isConsModalOpen} onClose={() => setIsConsModalOpen(false)} title={consType === 'issue' ? 'صرف مواد خام للإنتاج' : 'إرجاع مواد خام للمستودع'} maxWidth="3xl">
        <form onSubmit={handleSaveConsumption} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المستودع</label>
              <select value={consWhId} onChange={(e) => setConsWhId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 pt-5">
              <input type="checkbox" checked={consAutoPost} onChange={(e) => setConsAutoPost(e.target.checked)} />
              ترحيل فوري للمخزون والقيود
            </label>
          </div>
          <div className="space-y-2">
            {consItems.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  required
                  value={it.product_id}
                  onChange={(e) => {
                    const next = [...consItems];
                    next[idx] = { ...next[idx], product_id: e.target.value };
                    setConsItems(next);
                  }}
                  className="col-span-7 rounded-lg border border-slate-300 p-2 text-xs"
                >
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={it.quantity}
                  onChange={(e) => {
                    const next = [...consItems];
                    next[idx] = { ...next[idx], quantity: Number(e.target.value) };
                    setConsItems(next);
                  }}
                  className="col-span-4 rounded-lg border border-slate-300 p-2 text-xs font-mono text-center"
                />
                <button type="button" onClick={() => setConsItems(consItems.filter((_, i) => i !== idx))} className="col-span-1 text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsConsModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">حفظ</button>
          </div>
        </form>
      </Modal>

      {/* Labor/Overhead Modal */}
      <Modal isOpen={isLogModalOpen} onClose={() => setIsLogModalOpen(false)} title="تسجيل تكلفة عمالة / مصاريف صناعية">
        <form onSubmit={handleSaveLaborLog} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">فئة التكلفة *</label>
            <select value={logCategory} onChange={(e) => setLogCategory(e.target.value as CostCategory)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
              {Object.entries(COST_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مركز العمل</label>
              <select value={logWcId} onChange={(e) => setLogWcId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                <option value="">-- بدون --</option>
                {workCenters.map((wc) => <option key={wc.id} value={wc.id}>{wc.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الموظف (اختياري)</label>
              <select value={logEmpId} onChange={(e) => setLogEmpId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                <option value="">-- بدون --</option>
                {employees.map((em) => <option key={em.id} value={em.id}>{em.full_name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الساعات</label>
              <input type="number" step="0.1" min="0" value={logHours} onChange={(e) => setLogHours(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الأجر / ساعة</label>
              <input type="number" step="0.01" min="0" value={logRate} onChange={(e) => setLogRate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المبلغ المباشر</label>
              <input type="number" step="0.01" min="0" value={logAmount} onChange={(e) => setLogAmount(e.target.value)} placeholder="يحسب تلقائياً" className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الحساب المقابل (اختياري — الافتراضي 5122)</label>
            <select value={logOffsetAccId} onChange={(e) => setLogOffsetAccId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
              <option value="">-- الافتراضي (5122) --</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={logAutoPost} onChange={(e) => setLogAutoPost(e.target.checked)} />
            ترحيل فوري إلى حساب WIP
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsLogModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">حفظ</button>
          </div>
        </form>
      </Modal>

      {/* Output Modal */}
      <Modal isOpen={isOutputModalOpen} onClose={() => setIsOutputModalOpen(false)} title="توريد منتج تام / هالك">
        <form onSubmit={handleSaveOutput} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع التوريد *</label>
              <select value={outType} onChange={(e) => setOutType(e.target.value as ProductionOutputType)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {Object.entries(OUTPUT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المستودع المستلم *</label>
              <select value={outWhId} onChange={(e) => setOutWhId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الكمية *</label>
              <input type="number" step="0.001" min="0.001" required value={outQty} onChange={(e) => setOutQty(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تكلفة الوحدة (0 = تلقائي من WIP)</label>
              <input type="number" step="0.01" min="0" value={outUnitCost} onChange={(e) => setOutUnitCost(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رقم التشغيلة (اختياري)</label>
              <input type="text" value={outBatchNum} onChange={(e) => setOutBatchNum(e.target.value)} placeholder="يولّد تلقائياً" className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                تاريخ الصلاحية {selectedOrder?.product_track_expiry && outType !== 'scrap' ? '*' : '(اختياري)'}
              </label>
              <input
                type="date"
                required={Boolean(selectedOrder?.product_track_expiry && outType !== 'scrap')}
                value={outExpiry}
                onChange={(e) => setOutExpiry(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono"
              />
            </div>
          </div>
          <div className="space-y-2 text-xs font-bold text-slate-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={outRequiresQc} onChange={(e) => setOutRequiresQc(e.target.checked)} />
              يخضع لفحص الجودة (QC) قبل الترحيل للمخزون
            </label>
            {!outRequiresQc && (
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={outAutoPost} onChange={(e) => setOutAutoPost(e.target.checked)} />
                ترحيل فوري للمخزون وتقفيل حساب WIP
              </label>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsOutputModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">حفظ التوريد</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProductionOrdersPage;