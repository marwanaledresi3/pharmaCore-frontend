// pages/services/WorkOrdersPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ClipboardCheck,
  Plus,
  Eye,
  RefreshCw,
  Search,
  Send,
  Play,
  PauseCircle,
  CheckCircle2,
  Receipt,
  Lock,
  XCircle,
  Clock,
  Package,
} from 'lucide-react';
import { servicesApi } from '../../api/servicesApi';
import { customersApi } from '../../api/customersApi';
import { productsApi } from '../../api/productsApi';
import { warehousesApi } from '../../api/warehousesApi';
import { request, normalizeList } from '../../api/client';
import { Pagination as PaginationType, Product, Warehouse } from '../../types';
import {
  BILLING_MODE_LABELS,
  ServiceContract,
  WORK_ORDER_TYPE_LABELS,
  WorkOrder,
  WorkOrderBillingMode,
  WorkOrderPriority,
  WorkOrderStatus,
  WorkOrderType,
} from '../../types/services';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const WorkOrdersPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManage = isOwner || hasPermission('services.work_orders.manage');
  const canApproveTs = isOwner || hasPermission('services.timesheets.approve');
  const canIssueMat = isOwner || hasPermission('services.materials.issue');
  const canInvoice = isOwner || hasPermission('services.work_orders.invoice');
  const currency = company?.currency_code || 'YER';

  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });

  // Reference Data
  const [contracts, setContracts] = useState<ServiceContract[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; full_name: string }>>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'' | WorkOrderStatus>('');
  const [typeFilter, setTypeFilter] = useState<'' | WorkOrderType>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [woType, setWoType] = useState<WorkOrderType>('service_delivery');
  const [contractId, setContractId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [assignedEmpId, setAssignedEmpId] = useState('');
  const [priority, setPriority] = useState<WorkOrderPriority>('normal');
  const [billingMode, setBillingMode] = useState<WorkOrderBillingMode>('time_and_material');
  const [estHours, setEstHours] = useState('2');
  const [fixedFeeAmt, setFixedFeeAmt] = useState('0');
  const [taxRate, setTaxRate] = useState('15');
  const [description, setDescription] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Workspace Modal
  const [selectedWo, setSelectedWo] = useState<WorkOrder | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'timesheets' | 'materials' | 'summary'>('timesheets');
  const [busy, setBusy] = useState(false);

  // Add Timesheet Form
  const [tsEmpId, setTsEmpId] = useState('');
  const [tsHours, setTsHours] = useState('1');
  const [tsCostRate, setTsCostRate] = useState('0');
  const [tsBillRate, setTsBillRate] = useState('0');
  const [tsBillable, setTsBillable] = useState(true);
  const [tsAutoApprove, setTsAutoApprove] = useState(true);
  const [tsDesc, setTsDesc] = useState('');

  // Add Material Form
  const [matProdId, setMatProdId] = useState('');
  const [matWhId, setMatWhId] = useState('');
  const [matQty, setMatQty] = useState('1');
  const [matBillPrice, setMatBillPrice] = useState('0');
  const [matBillable, setMatBillable] = useState(true);
  const [matAutoIssue, setMatAutoIssue] = useState(true);

  const loadRefs = useCallback(async () => {
    try {
      const [cRes, custRes, empRes, pRes, wRes] = await Promise.all([
        servicesApi.listContracts({ status: 'active', limit: 100 }).catch(() => ({ items: [] })),
        customersApi.list({ limit: 100 }).catch(() => ({ items: [] })),
        request('/employees', { params: { limit: 100 } }).then(normalizeList<any>).catch(() => ({ items: [] })),
        productsApi.list({ limit: 100 }).catch(() => ({ items: [] })),
        warehousesApi.list().catch(() => []),
      ]);
      setContracts(cRes.items || []);
      setCustomers(custRes.items || []);
      setEmployees(empRes.items || []);
      setProducts((pRes.items || []).filter((p) => p.item_type !== 'service'));
      setWarehouses(Array.isArray(wRes) ? wRes : (wRes as any)?.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadOrders = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await servicesApi.listWorkOrders({
          status: statusFilter || undefined,
          work_order_type: typeFilter || undefined,
          search: search.trim() || undefined,
          page,
          limit: 20,
        });
        setOrders(res.items);
        setPagination(res.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل أوامر العمل');
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, typeFilter, search]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  const openWorkspace = async (woId: string) => {
    const full = await servicesApi.getWorkOrder(woId);
    setSelectedWo(full);
    setWorkspaceTab('timesheets');
    setTsEmpId(full.assigned_employee_id || employees[0]?.id || '');
    setMatProdId(products[0]?.id || '');
    setMatWhId(warehouses[0]?.id || '');
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!title.trim()) {
      setCreateError('عنوان أمر العمل مطلوب');
      return;
    }
    setCreateLoading(true);
    try {
      const created = await servicesApi.createWorkOrder({
        title: title.trim(),
        description: description.trim() || undefined,
        work_order_type: woType,
        service_contract_id: contractId || null,
        customer_id: customerId || null,
        assigned_employee_id: assignedEmpId || null,
        priority,
        billing_mode: billingMode,
        estimated_hours: Number(estHours || 0),
        billable_amount: billingMode === 'fixed_fee' ? Number(fixedFeeAmt || 0) : 0,
        tax_rate: Number(taxRate || 0),
      });
      setIsCreateOpen(false);
      await loadOrders(1);
      await openWorkspace(created.id);
    } catch (err: any) {
      setCreateError(err?.message || 'فشل إنشاء أمر العمل');
    } finally {
      setCreateLoading(false);
    }
  };

  const runLifecycle = async (
    action: 'submit' | 'schedule' | 'start' | 'hold' | 'complete' | 'invoice' | 'close' | 'cancel'
  ) => {
    if (!selectedWo) return;
    if (action === 'invoice' && !window.confirm('فوترة أمر العمل وإصدار فاتورة العميل والقيد المحاسبي؟')) return;
    if (action === 'cancel' && !window.confirm('إلغاء أمر العمل؟')) return;

    setBusy(true);
    try {
      let updated: WorkOrder;
      if (action === 'submit') updated = await servicesApi.submitWorkOrder(selectedWo.id);
      else if (action === 'schedule') updated = await servicesApi.scheduleWorkOrder(selectedWo.id);
      else if (action === 'start') updated = await servicesApi.startWorkOrder(selectedWo.id);
      else if (action === 'hold') updated = await servicesApi.holdWorkOrder(selectedWo.id);
      else if (action === 'complete') updated = await servicesApi.completeWorkOrder(selectedWo.id);
      else if (action === 'invoice') updated = await servicesApi.invoiceWorkOrder(selectedWo.id);
      else if (action === 'close') updated = await servicesApi.closeWorkOrder(selectedWo.id);
      else updated = await servicesApi.cancelWorkOrder(selectedWo.id);

      setSelectedWo(updated);
      await loadOrders(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ الإجراء');
    } finally {
      setBusy(false);
    }
  };

  const handleAddTimesheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWo || !tsEmpId) return;
    try {
      const res: any = await servicesApi.addTimesheet(selectedWo.id, {
        employee_id: tsEmpId,
        hours_worked: Number(tsHours),
        hourly_cost_rate: Number(tsCostRate || 0),
        hourly_bill_rate: Number(tsBillRate || 0),
        is_billable: tsBillable,
        auto_approve: canApproveTs ? tsAutoApprove : false,
        description: tsDesc.trim() || undefined,
      });
      setSelectedWo(res.work_order || (await servicesApi.getWorkOrder(selectedWo.id)));
      setTsDesc('');
      await loadOrders(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'فشل تسجيل ساعات العمل');
    }
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWo || !matProdId || !matWhId) return;
    try {
      const updated = await servicesApi.addMaterial(selectedWo.id, {
        product_id: matProdId,
        warehouse_id: matWhId,
        quantity: Number(matQty),
        unit_bill_price: Number(matBillPrice || 0),
        is_billable: matBillable,
        auto_issue: matAutoIssue,
      });
      setSelectedWo(updated);
      await loadOrders(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'فشل إضافة/صرف قطعة الغيار');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-emerald-600" />
            أوامر العمل وتذاكر الخدمة
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            متابعة تذاكر الصيانة والخدمات، تسجيل ساعات الفنيين وقطع الغيار، وفوترة الأعمال المنجزة
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setTitle('');
              setDescription('');
              setContractId('');
              setCustomerId(customers[0]?.id || '');
              setAssignedEmpId(employees[0]?.id || '');
              setCreateError(null);
              setIsCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> أمر عمل جديد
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
              placeholder="بحث برقم الأمر أو العميل..."
              className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-52"
            />
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل الأنواع</option>
            {Object.entries(WORK_ORDER_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
            <option value="">كل الحالات</option>
            <option value="draft">مسودة</option>
            <option value="scheduled">مجدول</option>
            <option value="in_progress">قيد التنفيذ</option>
            <option value="on_hold">معلق</option>
            <option value="completed">مكتمل</option>
            <option value="invoiced">مفوتر</option>
            <option value="closed">مغلق</option>
          </select>
        </div>

        <button type="button" onClick={() => loadOrders(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadOrders(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل أوامر العمل..." fullHeight />
        ) : orders.length === 0 ? (
          <EmptyState
            title="لا توجد أوامر عمل"
            description="أنشئ أمر عمل جديد لجدولة الخدمة وتسجيل الساعات والمواد."
            actionLabel={canManage ? 'إنشاء أمر عمل' : undefined}
            onAction={canManage ? () => setIsCreateOpen(true) : undefined}
            icon={<ClipboardCheck className="w-8 h-8" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">الرقم</th>
                    <th className="py-3 px-4">أمر العمل / العميل</th>
                    <th className="py-3 px-4">نمط الفوترة</th>
                    <th className="py-3 px-4 text-center">الساعات / التكلفة</th>
                    <th className="py-3 px-4 text-center">القيمة القابلة للفوترة</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">فتح</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-mono font-bold">
                        {w.work_order_number}
                        <div className="text-[10px] text-slate-400">{String(w.work_order_date).slice(0, 10)}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{w.title}</div>
                        <div className="text-[10px] text-slate-500">
                          {w.customer_name || '-'} {w.contract_number ? `• عقد: ${w.contract_number}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-700">{BILLING_MODE_LABELS[w.billing_mode]}</span>
                        <div className="text-[10px] text-slate-400">{WORK_ORDER_TYPE_LABELS[w.work_order_type]}</div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono">
                        {Number(w.actual_hours)} س • {Number(w.total_actual_cost).toLocaleString()} {w.currency_code || currency}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-black text-emerald-700">
                        {Number(w.total_billable).toLocaleString()} {w.currency_code || currency}
                      </td>
                      <td className="py-3.5 px-4 text-center"><StatusBadge status={w.status} /></td>
                      <td className="py-3.5 px-4 text-left">
                        <button
                          type="button"
                          onClick={() => openWorkspace(w.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                        >
                          <Eye className="w-3.5 h-3.5" /> إدارة الأمر
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadOrders} />
          </>
        )}
      </div>

      {/* Create Work Order Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إنشاء أمر عمل / تذكرة خدمة" maxWidth="4xl">
        {createError && <ErrorAlert error={createError} className="mb-4" />}
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">العنوان *</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">نوع الخدمة</label>
              <select value={woType} onChange={(e) => setWoType(e.target.value as WorkOrderType)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                {Object.entries(WORK_ORDER_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">عقد الخدمة المرتبط (اختياري)</label>
              <select
                value={contractId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setContractId(cid);
                  const found = contracts.find((c) => c.id === cid);
                  if (found) {
                    setCustomerId(found.customer_id);
                    setBillingMode('covered_by_contract');
                  }
                }}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                <option value="">-- بدون عقد (أمر مستقل) --</option>
                {contracts.map((c) => <option key={c.id} value={c.id}>{c.contract_number} - {c.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">العميل</label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- اختر العميل --</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">الفني / المسؤول المكلف</label>
              <select value={assignedEmpId} onChange={(e) => setAssignedEmpId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                <option value="">-- غير معين --</option>
                {employees.map((em) => <option key={em.id} value={em.id}>{em.full_name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">نمط الفوترة</label>
              <select value={billingMode} onChange={(e) => setBillingMode(e.target.value as WorkOrderBillingMode)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {Object.entries(BILLING_MODE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">الأولوية</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as WorkOrderPriority)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                <option value="low">منخفضة</option>
                <option value="normal">عادية</option>
                <option value="high">عالية</option>
                <option value="urgent">عاجلة</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">الساعات التقديرية</label>
              <input type="number" step="0.5" min="0" value={estHours} onChange={(e) => setEstHours(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">نسبة الضريبة %</label>
              <input type="number" step="0.1" min="0" max="100" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>

          {billingMode === 'fixed_fee' && (
            <div>
              <label className="block text-xs font-bold mb-1">مبلغ الأتعاب الثابتة ({currency}) *</label>
              <input type="number" step="0.01" min="0" value={fixedFeeAmt} onChange={(e) => setFixedFeeAmt(e.target.value)} className="w-full sm:w-56 rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">وصف العمل المطلوب</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={createLoading} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl">
              {createLoading ? 'جاري الحفظ...' : 'حفظ أمر العمل'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Work Order Workspace Modal */}
      {selectedWo && (
        <Modal
          isOpen={!!selectedWo}
          onClose={() => setSelectedWo(null)}
          title={`${selectedWo.work_order_number} — ${selectedWo.title}`}
          maxWidth="5xl"
        >
          <div className="space-y-4 text-xs">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div><span className="text-slate-400 block">الحالة</span><StatusBadge status={selectedWo.status} /></div>
              <div><span className="text-slate-400 block">الساعات الفعلية</span><span className="font-mono font-bold">{Number(selectedWo.actual_hours)} ساعة</span></div>
              <div><span className="text-slate-400 block">التكلفة الفعلية</span><span className="font-mono font-bold text-amber-800">{Number(selectedWo.total_actual_cost).toLocaleString()} {currency}</span></div>
              <div><span className="text-slate-400 block">إجمالي الفوترة</span><span className="font-mono font-black text-emerald-700">{Number(selectedWo.total_billable).toLocaleString()} {currency}</span></div>
              <div><span className="text-slate-400 block">الفاتورة</span><span className="font-mono font-bold">{selectedWo.invoice_number || '-'}</span></div>
            </div>

            {/* Tabs + Lifecycle Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex gap-1.5">
                {[
                  { id: 'timesheets', label: `ساعات العمل (${selectedWo.timesheets?.length || 0})`, icon: <Clock className="w-3.5 h-3.5" /> },
                  { id: 'materials', label: `قطع الغيار (${selectedWo.materials?.length || 0})`, icon: <Package className="w-3.5 h-3.5" /> },
                  { id: 'summary', label: 'التفاصيل المحاسبية', icon: <Receipt className="w-3.5 h-3.5" /> },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setWorkspaceTab(t.id as any)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold ${
                      workspaceTab === t.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {canManage && ['draft', 'returned_for_edit'].includes(selectedWo.status) && (
                  <>
                    <button type="button" disabled={busy} onClick={() => runLifecycle('submit')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white font-bold rounded-xl">
                      <Send className="w-3.5 h-3.5" /> إرسال للموافقة
                    </button>
                    <button type="button" disabled={busy} onClick={() => runLifecycle('schedule')} className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-xl">
                      جدولة
                    </button>
                  </>
                )}
                {canManage && ['draft', 'scheduled', 'on_hold'].includes(selectedWo.status) && (
                  <button type="button" disabled={busy} onClick={() => runLifecycle('start')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl">
                    <Play className="w-3.5 h-3.5" /> بدء العمل
                  </button>
                )}
                {canManage && ['scheduled', 'in_progress'].includes(selectedWo.status) && (
                  <button type="button" disabled={busy} onClick={() => runLifecycle('hold')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-100 text-amber-800 font-bold rounded-xl">
                    <PauseCircle className="w-3.5 h-3.5" /> تعليق
                  </button>
                )}
                {canManage && ['scheduled', 'in_progress', 'on_hold'].includes(selectedWo.status) && (
                  <button type="button" disabled={busy} onClick={() => runLifecycle('complete')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-700 text-white font-bold rounded-xl">
                    <CheckCircle2 className="w-3.5 h-3.5" /> إنهاء التنفيذ
                  </button>
                )}
                {canInvoice && selectedWo.status === 'completed' && Number(selectedWo.total_billable) > 0 && !['covered_by_contract', 'non_billable'].includes(selectedWo.billing_mode) && (
                  <button type="button" disabled={busy} onClick={() => runLifecycle('invoice')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white font-bold rounded-xl">
                    <Receipt className="w-3.5 h-3.5" /> فوترة العميل
                  </button>
                )}
                {canManage && ['completed', 'invoiced'].includes(selectedWo.status) && (
                  <button type="button" disabled={busy} onClick={() => runLifecycle('close')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-800 text-white font-bold rounded-xl">
                    <Lock className="w-3.5 h-3.5" /> إغلاق
                  </button>
                )}
                {canManage && ['draft', 'scheduled'].includes(selectedWo.status) && (
                  <button type="button" disabled={busy} onClick={() => runLifecycle('cancel')} className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 text-rose-700 font-bold rounded-xl">
                    <XCircle className="w-3.5 h-3.5" /> إلغاء
                  </button>
                )}
              </div>
            </div>

            {/* Tab: Timesheets */}
            {workspaceTab === 'timesheets' && (
              <div className="space-y-3">
                {canManage && !['invoiced', 'closed', 'cancelled'].includes(selectedWo.status) && (
                  <form onSubmit={handleAddTimesheet} className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 items-end">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-600 mb-1">الموظف / الفني</label>
                      <select required value={tsEmpId} onChange={(e) => setTsEmpId(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 bg-white">
                        {employees.map((em) => <option key={em.id} value={em.id}>{em.full_name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">الساعات *</label>
                      <input type="number" step="0.25" min="0.25" required value={tsHours} onChange={(e) => setTsHours(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">تكلفة/س</label>
                      <input type="number" step="0.01" min="0" value={tsCostRate} onChange={(e) => setTsCostRate(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">فوترة/س</label>
                      <input type="number" step="0.01" min="0" value={tsBillRate} onChange={(e) => setTsBillRate(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
                    </div>
                    <button type="submit" className="px-3 py-2 bg-emerald-600 text-white font-bold rounded-lg">+ تسجيل ساعات</button>
                  </form>
                )}

                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-right">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr>
                        <th className="p-2.5">الموظف</th>
                        <th className="p-2.5 text-center">التاريخ</th>
                        <th className="p-2.5 text-center">الساعات</th>
                        <th className="p-2.5 text-center">التكلفة / الفوترة</th>
                        <th className="p-2.5 text-center">الحالة</th>
                        <th className="p-2.5 text-left">اعتماد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedWo.timesheets || []).map((t) => (
                        <tr key={t.id}>
                          <td className="p-2.5 font-bold">{t.employee_name}</td>
                          <td className="p-2.5 text-center font-mono">{String(t.work_date).slice(0, 10)}</td>
                          <td className="p-2.5 text-center font-mono font-bold">{Number(t.hours_worked)} س</td>
                          <td className="p-2.5 text-center font-mono">
                            {Number(t.total_cost).toLocaleString()} / {Number(t.total_billable).toLocaleString()}
                          </td>
                          <td className="p-2.5 text-center"><StatusBadge status={t.status} /></td>
                          <td className="p-2.5 text-left">
                            {t.status === 'draft' && canApproveTs && (
                              <div className="flex justify-end gap-1">
                                <button type="button" onClick={async () => setSelectedWo(await servicesApi.approveTimesheet(t.id))} className="px-2 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold">اعتماد</button>
                                <button type="button" onClick={async () => setSelectedWo(await servicesApi.rejectTimesheet(t.id))} className="px-2 py-1 bg-rose-50 text-rose-700 rounded text-[10px] font-bold">رفض</button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab: Materials */}
            {workspaceTab === 'materials' && (
              <div className="space-y-3">
                {canIssueMat && !['invoiced', 'closed', 'cancelled'].includes(selectedWo.status) && (
                  <form onSubmit={handleAddMaterial} className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 items-end">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-600 mb-1">قطعة الغيار / المادة</label>
                      <select required value={matProdId} onChange={(e) => setMatProdId(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 bg-white">
                        {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">المستودع</label>
                      <select required value={matWhId} onChange={(e) => setMatWhId(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 bg-white">
                        {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">الكمية *</label>
                      <input type="number" step="0.001" min="0.001" required value={matQty} onChange={(e) => setMatQty(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">سعر البيع</label>
                      <input type="number" step="0.01" min="0" value={matBillPrice} onChange={(e) => setMatBillPrice(e.target.value)} className="w-full rounded-lg border border-slate-300 p-1.5 font-mono bg-white" />
                    </div>
                    <button type="submit" className="px-3 py-2 bg-emerald-600 text-white font-bold rounded-lg">+ صرف مادة</button>
                  </form>
                )}

                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-right">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                      <tr>
                        <th className="p-2.5">المادة</th>
                        <th className="p-2.5">المستودع</th>
                        <th className="p-2.5 text-center">الكمية</th>
                        <th className="p-2.5 text-center">التكلفة / الفوترة</th>
                        <th className="p-2.5 text-center">الحالة</th>
                        <th className="p-2.5 text-left">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedWo.materials || []).map((m) => (
                        <tr key={m.id}>
                          <td className="p-2.5 font-bold">{m.product_name}</td>
                          <td className="p-2.5">{m.warehouse_name}</td>
                          <td className="p-2.5 text-center font-mono font-bold">{Number(m.quantity)}</td>
                          <td className="p-2.5 text-center font-mono">
                            {Number(m.total_cost).toLocaleString()} / {Number(m.total_billable).toLocaleString()}
                          </td>
                          <td className="p-2.5 text-center"><StatusBadge status={m.status} /></td>
                          <td className="p-2.5 text-left">
                            {m.status === 'draft' && canIssueMat && (
                              <button type="button" onClick={async () => setSelectedWo(await servicesApi.issueMaterial(m.id))} className="px-2.5 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold">
                                صرف من المخزون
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

            {/* Tab: Accounting Summary */}
            {workspaceTab === 'summary' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block">تكلفة العمالة</span>
                  <span className="font-mono font-bold text-base">{Number(selectedWo.labor_cost).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block">تكلفة قطع الغيار</span>
                  <span className="font-mono font-bold text-base">{Number(selectedWo.materials_cost).toLocaleString()} {currency}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block">قيد التكلفة / قيد الإيراد</span>
                  <span className="font-mono font-bold">{selectedWo.cost_journal_entry_number || '-'} / {selectedWo.revenue_journal_entry_number || '-'}</span>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default WorkOrdersPage;