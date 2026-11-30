// pages/services/ServiceContractsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Briefcase,
  Plus,
  Eye,
  RefreshCw,
  Search,
  Send,
  CheckCircle2,
  CalendarClock,
  TrendingUp,
  Receipt,
  PauseCircle,
} from 'lucide-react';
import { servicesApi } from '../../api/servicesApi';
import { customersApi } from '../../api/customersApi';
import { Pagination as PaginationType } from '../../types';
import {
  BILLING_CYCLE_LABELS,
  BillingCycle,
  ContractBillingSchedule,
  SERVICE_CONTRACT_TYPE_LABELS,
  ServiceContract,
  ServiceContractProfitability,
  ServiceContractStatus,
  ServiceContractType,
} from '../../types/services';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export const ServiceContractsPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManage = isOwner || hasPermission('services.contracts.manage');
  const canBill = isOwner || hasPermission('services.contracts.bill');
  const currency = company?.currency_code || 'YER';

  const [activeTab, setActiveTab] = useState<'contracts' | 'due_billings' | 'profitability'>('contracts');
  const [contracts, setContracts] = useState<ServiceContract[]>([]);
  const [dueBillings, setDueBillings] = useState<ContractBillingSchedule[]>([]);
  const [profitabilityRows, setProfitabilityRows] = useState<ServiceContractProfitability[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [customers, setCustomers] = useState<Array<{ id: string; name: string }>>([]);

  const [statusFilter, setStatusFilter] = useState<'' | ServiceContractStatus>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected Contract Workspace
  const [selectedContract, setSelectedContract] = useState<ServiceContract | null>(null);

  // Create Contract Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [contractType, setContractType] = useState<ServiceContractType>('maintenance');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [contractValue, setContractValue] = useState('0');
  const [periodicAmount, setPeriodicAmount] = useState('0');
  const [taxRate, setTaxRate] = useState('15');
  const [includedHours, setIncludedHours] = useState('0');
  const [overageRate, setOverageRate] = useState('0');
  const [autoGenerateSchedule, setAutoGenerateSchedule] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadRefs = useCallback(async () => {
    try {
      const cRes = await customersApi.list({ limit: 100 });
      setCustomers(cRes.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        if (activeTab === 'contracts') {
          const res = await servicesApi.listContracts({
            status: statusFilter || undefined,
            search: search.trim() || undefined,
            page,
            limit: 20,
          });
          setContracts(res.items);
          setPagination(res.pagination);
        } else if (activeTab === 'due_billings') {
          const due = await servicesApi.listDueBillings();
          setDueBillings(due);
        } else {
          const prof = await servicesApi.getProfitability();
          setProfitabilityRows(prof);
        }
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل بيانات عقود الخدمات');
      } finally {
        setIsLoading(false);
      }
    },
    [activeTab, statusFilter, search]
  );

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || !customerId) {
      setFormError('عنوان العقد والعميل مطلوبان');
      return;
    }
    setFormLoading(true);
    try {
      const created = await servicesApi.createContract({
        title: title.trim(),
        customer_id: customerId,
        contract_type: contractType,
        billing_cycle: billingCycle,
        start_date: startDate,
        end_date: endDate,
        contract_value: Number(contractValue || 0),
        periodic_amount: Number(periodicAmount || 0),
        tax_rate: Number(taxRate || 0),
        included_hours: Number(includedHours || 0),
        overage_hourly_rate: Number(overageRate || 0),
        auto_generate_schedule: autoGenerateSchedule,
      });
      setIsCreateOpen(false);
      await loadData(1);
      setSelectedContract(created);
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء عقد الخدمة');
    } finally {
      setFormLoading(false);
    }
  };

  const handleContractAction = async (
    action: 'submit' | 'activate' | 'suspend' | 'cancel' | 'generate',
    c: ServiceContract
  ) => {
    try {
      let updated: ServiceContract;
      if (action === 'submit') updated = await servicesApi.submitContract(c.id);
      else if (action === 'activate') updated = await servicesApi.activateContract(c.id);
      else if (action === 'suspend') updated = await servicesApi.suspendContract(c.id);
      else if (action === 'cancel') updated = await servicesApi.cancelContract(c.id);
      else updated = await servicesApi.generateSchedule(c.id);

      setSelectedContract(updated);
      await loadData(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ الإجراء');
    }
  };

  const handleBillInstallment = async (scheduleId: string) => {
    if (!window.confirm('إصدار فاتورة وقيد محاسبي لهذا القسط الدوري؟')) return;
    try {
      const updated = await servicesApi.postScheduleBilling(scheduleId);
      if (selectedContract) setSelectedContract(updated);
      await loadData(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'فشل إصدار الفاتورة الدورية');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-indigo-600" />
            عقود الخدمات والفوترة الدورية
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة عقود الصيانة والاشتراكات، جدولة الفوترة الدورية التلقائية، وتتبع ربحية كل عقد
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setTitle('');
              setCustomerId(customers[0]?.id || '');
              setFormError(null);
              setIsCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> عقد خدمة جديد
          </button>
        )}
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'contracts', label: 'العقود', icon: <Briefcase className="w-3.5 h-3.5" /> },
            { id: 'due_billings', label: 'فواتير دورية مستحقة', icon: <CalendarClock className="w-3.5 h-3.5" /> },
            { id: 'profitability', label: 'تقرير ربحية العقود', icon: <TrendingUp className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl ${
                activeTab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'contracts' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="بحث..."
                  className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-44"
                />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs">
                <option value="">كل الحالات</option>
                <option value="draft">مسودة</option>
                <option value="pending_approval">بانتظار الاعتماد</option>
                <option value="active">نشط</option>
                <option value="suspended">معلق</option>
                <option value="cancelled">ملغي</option>
              </select>
            </>
          )}
          <button type="button" onClick={() => loadData(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : activeTab === 'contracts' ? (
          contracts.length === 0 ? (
            <EmptyState
              title="لا توجد عقود خدمات"
              description="أنشئ عقد خدمة أو صيانة لجدولة الفوترة الدورية وربط أوامر العمل به."
              actionLabel={canManage ? 'إنشاء عقد خدمة' : undefined}
              onAction={canManage ? () => setIsCreateOpen(true) : undefined}
              icon={<Briefcase className="w-8 h-8" />}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                    <tr>
                      <th className="py-3 px-4">رقم العقد</th>
                      <th className="py-3 px-4">العنوان / العميل</th>
                      <th className="py-3 px-4">الفترة والدورة</th>
                      <th className="py-3 px-4 text-center">القيمة / الدوري</th>
                      <th className="py-3 px-4 text-center">الحالة</th>
                      <th className="py-3 px-4 text-left">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {contracts.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono font-bold">
                          {c.contract_number}
                          <div className="text-[10px] text-slate-400">{SERVICE_CONTRACT_TYPE_LABELS[c.contract_type]}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{c.title}</div>
                          <div className="text-[10px] text-slate-500">{c.customer_name}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px]">
                          {String(c.start_date).slice(0, 10)} → {String(c.end_date).slice(0, 10)}
                          <div className="text-indigo-700 font-sans font-bold">{BILLING_CYCLE_LABELS[c.billing_cycle]}</div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold">
                          {Number(c.contract_value).toLocaleString()} {c.currency_code || currency}
                          <div className="text-[10px] text-emerald-700">القسط: {Number(c.periodic_amount).toLocaleString()}</div>
                        </td>
                        <td className="py-3.5 px-4 text-center"><StatusBadge status={c.status} /></td>
                        <td className="py-3.5 px-4 text-left">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={async () => setSelectedContract(await servicesApi.getContract(c.id))}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                              title="تفاصيل وجدولة الفوترة"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canManage && ['draft', 'returned_for_edit'].includes(c.status) && (
                              <>
                                <button type="button" onClick={() => handleContractAction('submit', c)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg" title="إرسال للموافقة">
                                  <Send className="w-4 h-4" />
                                </button>
                                <button type="button" onClick={() => handleContractAction('activate', c)} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg" title="تفعيل مباشر">
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={pagination} onPageChange={loadData} />
            </>
          )
        ) : activeTab === 'due_billings' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr>
                  <th className="py-3 px-4">العقد / العميل</th>
                  <th className="py-3 px-4 text-center">القسط #</th>
                  <th className="py-3 px-4">الفترة</th>
                  <th className="py-3 px-4 text-center">تاريخ الفوترة</th>
                  <th className="py-3 px-4 text-center">الإجمالي شامل الضريبة</th>
                  <th className="py-3 px-4 text-left">إصدار الفاتورة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dueBillings.length === 0 ? (
                  <tr><td colSpan={6} className="p-8 text-center text-slate-400">لا توجد فواتير دورية مستحقة حتى تاريخ اليوم</td></tr>
                ) : (
                  dueBillings.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 px-4">
                        <div className="font-bold">{d.contract_title} <span className="font-mono text-slate-400">({d.contract_number})</span></div>
                        <div className="text-[10px] text-slate-500">{d.customer_name}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold">#{d.installment_no}</td>
                      <td className="py-3 px-4 font-mono">{String(d.period_from).slice(0, 10)} → {String(d.period_to).slice(0, 10)}</td>
                      <td className="py-3 px-4 text-center font-mono">{String(d.billing_date).slice(0, 10)}</td>
                      <td className="py-3 px-4 text-center font-mono font-black text-emerald-700">
                        {Number(d.total_amount).toLocaleString()} {d.currency_code || currency}
                      </td>
                      <td className="py-3 px-4 text-left">
                        {canBill && (
                          <button
                            type="button"
                            onClick={() => handleBillInstallment(d.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[11px] font-bold"
                          >
                            <Receipt className="w-3.5 h-3.5" /> فوترة وترحيل
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr>
                  <th className="py-3 px-4">العقد</th>
                  <th className="py-3 px-4 text-center">أوامر العمل / الساعات</th>
                  <th className="py-3 px-4 text-center">الإيراد المفوتر</th>
                  <th className="py-3 px-4 text-center">التكلفة</th>
                  <th className="py-3 px-4 text-center">الربح التقديري</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profitabilityRows.map((r) => (
                  <tr key={r.contract_id}>
                    <td className="py-3 px-4">
                      <div className="font-bold">{r.title}</div>
                      <div className="text-[10px] font-mono text-slate-400">{r.contract_number}</div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      {r.completed_work_orders}/{r.total_work_orders} أمر • {Number(r.total_hours_logged)} س
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-indigo-700">{Number(r.billed_revenue).toLocaleString()} {currency}</td>
                    <td className="py-3 px-4 text-center font-mono text-amber-800">{Math.max(Number(r.gl_cost), Number(r.work_orders_direct_cost)).toLocaleString()}</td>
                    <td className={`py-3 px-4 text-center font-mono font-black ${Number(r.estimated_profit) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {Number(r.estimated_profit).toLocaleString()} {currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Contract Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="إنشاء عقد خدمة / صيانة جديد" maxWidth="4xl">
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">عنوان العقد *</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">العميل *</label>
              <select required value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs">
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">نوع العقد</label>
              <select value={contractType} onChange={(e) => setContractType(e.target.value as ServiceContractType)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {Object.entries(SERVICE_CONTRACT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">دورة الفوترة</label>
              <select value={billingCycle} onChange={(e) => setBillingCycle(e.target.value as BillingCycle)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {Object.entries(BILLING_CYCLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">تاريخ البدء *</label>
              <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">تاريخ الانتهاء *</label>
              <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div><label className="block text-xs font-bold mb-1">قيمة العقد ({currency})</label><input type="number" step="0.01" min="0" value={contractValue} onChange={(e) => setContractValue(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
            <div><label className="block text-xs font-bold mb-1">قيمة القسط الدوري *</label><input type="number" step="0.01" min="0" value={periodicAmount} onChange={(e) => setPeriodicAmount(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
            <div><label className="block text-xs font-bold mb-1">الضريبة %</label><input type="number" step="0.1" min="0" max="100" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
            <div><label className="block text-xs font-bold mb-1">الساعات المشمولة</label><input type="number" step="0.5" min="0" value={includedHours} onChange={(e) => setIncludedHours(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
            <div><label className="block text-xs font-bold mb-1">أجر الساعة الإضافية</label><input type="number" step="0.01" min="0" value={overageRate} onChange={(e) => setOverageRate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={autoGenerateSchedule} onChange={(e) => setAutoGenerateSchedule(e.target.checked)} />
            توليد جدول الفوترة الدورية تلقائياً عند الحفظ
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ العقد'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Contract Workspace Modal */}
      {selectedContract && (
        <Modal
          isOpen={!!selectedContract}
          onClose={() => setSelectedContract(null)}
          title={`${selectedContract.contract_number} — ${selectedContract.title}`}
          maxWidth="5xl"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div><span className="text-slate-400 block">العميل</span><span className="font-bold">{selectedContract.customer_name}</span></div>
              <div><span className="text-slate-400 block">مركز التكلفة</span><span className="font-mono font-bold">{selectedContract.cost_center_code || '-'}</span></div>
              <div><span className="text-slate-400 block">قيمة القسط</span><span className="font-mono font-bold">{Number(selectedContract.periodic_amount).toLocaleString()} {currency}</span></div>
              <div><span className="text-slate-400 block">الربح التقديري</span><span className="font-mono font-black text-emerald-700">{Number(selectedContract.profitability?.estimated_profit || 0).toLocaleString()} {currency}</span></div>
              <div><span className="text-slate-400 block">الحالة</span><StatusBadge status={selectedContract.status} /></div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2">
              <h4 className="font-black text-slate-800">جدول الفوترة الدورية ({selectedContract.billing_schedules?.length || 0})</h4>
              <div className="flex gap-2">
                {canManage && ['draft', 'returned_for_edit'].includes(selectedContract.status) && (
                  <button type="button" onClick={() => handleContractAction('activate', selectedContract)} className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl">
                    تفعيل العقد
                  </button>
                )}
                {canManage && selectedContract.status === 'active' && (
                  <button type="button" onClick={() => handleContractAction('suspend', selectedContract)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-100 text-amber-800 font-bold rounded-xl">
                    <PauseCircle className="w-3.5 h-3.5" /> تعليق
                  </button>
                )}
                {canManage && !['milestone', 'on_completion'].includes(selectedContract.billing_cycle) && (
                  <button type="button" onClick={() => handleContractAction('generate', selectedContract)} className="px-3 py-1.5 bg-indigo-50 text-indigo-700 font-bold rounded-xl">
                    إعادة توليد الجدول
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-right">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                  <tr>
                    <th className="p-2.5 text-center">#</th>
                    <th className="p-2.5">الفترة</th>
                    <th className="p-2.5 text-center">تاريخ الاستحقاق</th>
                    <th className="p-2.5 text-center">الإجمالي</th>
                    <th className="p-2.5 text-center">الفاتورة</th>
                    <th className="p-2.5 text-center">الحالة</th>
                    <th className="p-2.5 text-left">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(selectedContract.billing_schedules || []).map((s) => (
                    <tr key={s.id}>
                      <td className="p-2.5 text-center font-mono font-bold">{s.installment_no}</td>
                      <td className="p-2.5 font-mono">{String(s.period_from).slice(0, 10)} → {String(s.period_to).slice(0, 10)}</td>
                      <td className="p-2.5 text-center font-mono">{String(s.billing_date).slice(0, 10)}</td>
                      <td className="p-2.5 text-center font-mono font-bold">{Number(s.total_amount).toLocaleString()}</td>
                      <td className="p-2.5 text-center font-mono">{s.invoice_number || '-'}</td>
                      <td className="p-2.5 text-center"><StatusBadge status={s.status} /></td>
                      <td className="p-2.5 text-left">
                        {canBill && s.status === 'scheduled' && selectedContract.status === 'active' && (
                          <button type="button" onClick={() => handleBillInstallment(s.id)} className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold">
                            إصدار فاتورة
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ServiceContractsPage;