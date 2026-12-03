// pages/crm/ActivitiesPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar, RefreshCw, Plus, Phone, Mail, Users, CheckCircle2,
  Clock, MapPin, XCircle, UserX, Filter, Presentation, ListTodo,
} from 'lucide-react';
import { crmApi, ActivityFilters } from '../../api/crmApi';
import {
  CrmActivity, ActivityType, ActivityStatus, Lead, SalesOpportunity,
} from '../../types/crm';
import { Customer } from '../../types';
import { customersApi } from '../../api/customersApi';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';

const TYPE_LABELS: Record<ActivityType, string> = {
  call: 'مكالمة',
  meeting: 'اجتماع',
  email: 'بريد إلكتروني',
  task: 'مهمة',
  demo: 'عرض تجريبي',
  presentation: 'عرض تقديمي',
  follow_up: 'متابعة',
  other: 'أخرى',
};

const TYPE_ICONS: Record<ActivityType, React.ReactNode> = {
  call: <Phone className="w-4 h-4" />,
  meeting: <Users className="w-4 h-4" />,
  email: <Mail className="w-4 h-4" />,
  task: <ListTodo className="w-4 h-4" />,
  demo: <Presentation className="w-4 h-4" />,
  presentation: <Presentation className="w-4 h-4" />,
  follow_up: <Clock className="w-4 h-4" />,
  other: <Calendar className="w-4 h-4" />,
};

const TYPE_COLORS: Record<ActivityType, string> = {
  call: 'bg-blue-50 text-blue-700 border-blue-200',
  meeting: 'bg-purple-50 text-purple-700 border-purple-200',
  email: 'bg-amber-50 text-amber-700 border-amber-200',
  task: 'bg-slate-50 text-slate-700 border-slate-200',
  demo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  presentation: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  follow_up: 'bg-teal-50 text-teal-700 border-teal-200',
  other: 'bg-slate-50 text-slate-700 border-slate-200',
};

const STATUS_LABELS: Record<ActivityStatus, string> = {
  scheduled: 'مجدول',
  completed: 'مكتمل',
  cancelled: 'ملغي',
  no_show: 'لم يحضر',
};

const STATUS_COLORS: Record<ActivityStatus, string> = {
  scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-50 text-slate-600 border-slate-200',
  no_show: 'bg-rose-50 text-rose-700 border-rose-200',
};

type LinkMode = 'lead' | 'opportunity' | 'customer';

export const ActivitiesPage: React.FC = () => {
  const { user } = useAuth();

  const [activities, setActivities] = useState<CrmActivity[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [opportunities, setOpportunities] = useState<SalesOpportunity[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [filters, setFilters] = useState<ActivityFilters>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [linkMode, setLinkMode] = useState<LinkMode>('lead');
  const [form, setForm] = useState({
    activity_type: 'call' as ActivityType,
    activity_date: new Date().toISOString().slice(0, 16),
    duration_minutes: '',
    subject: '',
    description: '',
    location: '',
    linked_id: '',
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [actsRes, leadsRes, oppsRes, custsRes] = await Promise.all([
        crmApi.activities.list({ ...filters, limit: 100 }),
        crmApi.leads.list({ limit: 100 }).catch(() => ({ items: [] as Lead[] })),
        crmApi.opportunities.list({ status: 'open', limit: 100 }).catch(() => ({ items: [] as SalesOpportunity[] })),
        customersApi.list({ is_active: true, limit: 100 }).catch(() => ({ items: [] as Customer[] })),
      ]);
      setActivities(actsRes.items || []);
      setLeads(leadsRes.items || []);
      setOpportunities(oppsRes.items || []);
      setCustomers(custsRes.items || []);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل الأنشطة');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setLinkMode('lead');
    setForm({
      activity_type: 'call',
      activity_date: new Date().toISOString().slice(0, 16),
      duration_minutes: '',
      subject: '',
      description: '',
      location: '',
      linked_id: '',
    });
    setFormError(null);
    setIsCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim()) {
      setFormError('عنوان النشاط مطلوب');
      return;
    }
    if (!form.linked_id) {
      setFormError('يجب ربط النشاط بعميل محتمل أو فرصة أو عميل');
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      await crmApi.activities.create({
        activity_type: form.activity_type,
        activity_date: new Date(form.activity_date).toISOString(),
        duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null,
        subject: form.subject.trim(),
        description: form.description.trim() || null,
        location: form.location.trim() || null,
        lead_id: linkMode === 'lead' ? form.linked_id : null,
        opportunity_id: linkMode === 'opportunity' ? form.linked_id : null,
        customer_id: linkMode === 'customer' ? form.linked_id : null,
        assigned_to: (user as any)?.id || null,
      });
      setIsCreateOpen(false);
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء النشاط');
    } finally {
      setFormLoading(false);
    }
  };

  const runAction = async (fn: () => Promise<any>, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setActionLoading(true);
    try {
      await fn();
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ العملية');
    } finally {
      setActionLoading(false);
    }
  };

  const linkedName = (a: CrmActivity) =>
    a.lead_name || a.opportunity_name || a.customer_name || '—';

  const isOverdue = (a: CrmActivity) =>
    a.status === 'scheduled' && new Date(a.activity_date) < new Date();

  // KPIs
  const scheduledCount = activities.filter(a => a.status === 'scheduled').length;
  const overdueCount = activities.filter(isOverdue).length;
  const completedCount = activities.filter(a => a.status === 'completed').length;

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">أنشطة CRM</h1>
          <p className="text-xs text-slate-500 mt-1">
            المكالمات والاجتماعات والمهام ومتابعة العملاء
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
        >
          <Plus className="w-4 h-4" /> نشاط جديد
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">مجدولة</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{scheduledCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-600">متأخرة</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600">{overdueCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600">مكتملة</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600">{completedCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <select
          value={filters.activity_type || ''}
          onChange={(e) => setFilters({ ...filters, activity_type: e.target.value || undefined })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">كل الأنواع</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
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

      {/* Timeline / Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري تحميل الأنشطة..." fullHeight />
        ) : activities.length === 0 ? (
          <EmptyState
            title="لا توجد أنشطة"
            description="ابدأ بتسجيل مكالمة أو اجتماع أو مهمة متابعة"
            icon={<Calendar className="w-8 h-8" />}
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.map((a) => (
              <div
                key={a.id}
                className={`p-4 hover:bg-slate-50/50 transition ${isOverdue(a) ? 'bg-rose-50/30' : ''}`}
              >
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className={`flex-shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center ${TYPE_COLORS[a.activity_type]}`}>
                    {TYPE_ICONS[a.activity_type]}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900">{a.subject}</h3>
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[a.status]}`}>
                        {STATUS_LABELS[a.status]}
                      </span>
                      {isOverdue(a) && (
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                          متأخر
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span className="font-mono">
                        {new Date(a.activity_date).toLocaleString('ar-EG', {
                          year: 'numeric', month: '2-digit', day: '2-digit',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                      <span>• {linkedName(a)}</span>
                      {a.duration_minutes && <span>• {a.duration_minutes} دقيقة</span>}
                      {a.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {a.location}
                        </span>
                      )}
                      {a.assigned_to_name && <span>• {a.assigned_to_name}</span>}
                    </div>

                    {a.description && (
                      <p className="mt-2 text-xs text-slate-600 line-clamp-2">{a.description}</p>
                    )}
                    {a.outcome && (
                      <p className="mt-1 text-[11px] text-emerald-700">
                        <strong>النتيجة:</strong> {a.outcome}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {a.status === 'scheduled' && (
                      <>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => runAction(() =>
                            crmApi.activities.update(a.id, { status: 'completed' })
                          )}
                          title="إكمال"
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => runAction(() =>
                            crmApi.activities.update(a.id, { status: 'no_show' })
                          )}
                          title="لم يحضر"
                          className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => runAction(
                            () => crmApi.activities.update(a.id, { status: 'cancelled' }),
                            'إلغاء هذا النشاط؟'
                          )}
                          title="إلغاء"
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="نشاط جديد"
        maxWidth="2xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreate} className="space-y-4">
          {/* نوع النشاط */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">نوع النشاط *</label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(TYPE_LABELS) as ActivityType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm({ ...form, activity_type: t })}
                  className={`flex flex-col items-center gap-1 px-2 py-2.5 text-[10px] font-bold rounded-xl border-2 ${
                    form.activity_type === t
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {TYPE_ICONS[t]}
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {/* الربط */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">مرتبط بـ *</label>
            <div className="grid grid-cols-3 gap-2 mb-2">
              {([
                ['lead', 'عميل محتمل'],
                ['opportunity', 'فرصة بيعية'],
                ['customer', 'عميل'],
              ] as [LinkMode, string][]).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => { setLinkMode(mode); setForm({ ...form, linked_id: '' }); }}
                  className={`px-3 py-2 text-xs font-bold rounded-xl border-2 ${
                    linkMode === mode
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <select
              required
              value={form.linked_id}
              onChange={(e) => setForm({ ...form, linked_id: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            >
              <option value="">-- اختر --</option>
              {linkMode === 'lead' && leads.map(l => (
                <option key={l.id} value={l.id}>{l.full_name}{l.company_name ? ` — ${l.company_name}` : ''}</option>
              ))}
              {linkMode === 'opportunity' && opportunities.map(o => (
                <option key={o.id} value={o.id}>{o.opportunity_number} — {o.opportunity_name}</option>
              ))}
              {linkMode === 'customer' && customers.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">العنوان *</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="مثال: مكالمة متابعة عرض السعر"
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">التاريخ والوقت *</label>
              <input
                type="datetime-local"
                required
                value={form.activity_date}
                onChange={(e) => setForm({ ...form, activity_date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المدة (دقائق)</label>
              <input
                type="number"
                min="1"
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المكان</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="اختياري..."
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">التفاصيل</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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