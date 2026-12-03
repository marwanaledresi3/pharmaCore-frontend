// pages/crm/LeadsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, RefreshCw, Plus, Search, Filter, Phone, Mail,
  Building2, Calendar, Star, ArrowUpRight, Trash2, Edit2,
} from 'lucide-react';
import { crmApi, LeadFilters } from '../../api/crmApi';
import { Lead, LeadStatus, LeadPriority, LeadSource } from '../../types/crm';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';

const STATUS_COLORS: Record<LeadStatus, string> = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  contacted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  qualified: 'bg-purple-50 text-purple-700 border-purple-200',
  unqualified: 'bg-slate-50 text-slate-700 border-slate-200',
  nurturing: 'bg-amber-50 text-amber-700 border-amber-200',
  converted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  qualified: 'مؤهّل',
  unqualified: 'غير مؤهّل',
  nurturing: 'تغذية',
  converted: 'تم التحويل',
  lost: 'خسارة',
};

const PRIORITY_LABELS: Record<LeadPriority, string> = {
  low: 'منخفضة',
  medium: 'متوسطة',
  high: 'عالية',
  urgent: 'عاجلة',
};

const SOURCE_LABELS: Record<LeadSource, string> = {
  website: 'الموقع',
  referral: 'إحالة',
  cold_call: 'اتصال بارد',
  event: 'فعالية',
  social_media: 'وسائل التواصل',
  advertisement: 'إعلان',
  email_campaign: 'حملة بريدية',
  partner: 'شريك',
  other: 'أخرى',
};

export const LeadsPage: React.FC = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filters, setFilters] = useState<LeadFilters>({});
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form state
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    company_name: '',
    email: '',
    phone: '',
    mobile: '',
    lead_source: 'website' as LeadSource,
    priority: 'medium' as LeadPriority,
    notes: '',
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await crmApi.leads.list({
        ...filters,
        search: search || undefined,
        limit: 50,
      });
      setLeads(res.items || []);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل العملاء المحتملين');
    } finally {
      setIsLoading(false);
    }
  }, [filters, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);
    try {
      await crmApi.leads.create({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim() || null,
        company_name: form.company_name.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        mobile: form.mobile.trim() || null,
        lead_source: form.lead_source,
        priority: form.priority,
        notes: form.notes.trim() || null,
      });
      setIsCreateOpen(false);
      setForm({
        first_name: '', last_name: '', company_name: '',
        email: '', phone: '', mobile: '',
        lead_source: 'website', priority: 'medium', notes: '',
      });
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء العميل المحتمل');
    } finally {
      setFormLoading(false);
    }
  };

  const handleConvert = async (lead: Lead) => {
    if (!window.confirm(`تحويل "${lead.full_name}" إلى عميل؟`)) return;
    try {
      await crmApi.leads.convert(lead.id);
      await loadData();
      window.alert('تم التحويل بنجاح');
    } catch (err: any) {
      window.alert(err?.message || 'فشل التحويل');
    }
  };

  const handleDelete = async (lead: Lead) => {
    if (!window.confirm(`حذف "${lead.full_name}"؟`)) return;
    try {
      await crmApi.leads.remove(lead.id);
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'فشل الحذف');
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            العملاء المحتملون
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة Leads وتحويلها إلى عملاء فعليين
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
        >
          <Plus className="w-4 h-4" /> عميل محتمل جديد
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو الشركة أو البريد..."
            className="w-full rounded-xl border border-slate-300 pr-9 pl-3 py-2 text-xs"
          />
        </div>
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
          value={filters.priority || ''}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">كل الأولويات</option>
          {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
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
        ) : leads.length === 0 ? (
          <EmptyState
            title="لا يوجد عملاء محتملون"
            description="ابدأ بإضافة Lead جديد لتتبع فرص المبيعات"
            icon={<Users className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-3">الاسم</th>
                  <th className="py-3 px-3">الشركة</th>
                  <th className="py-3 px-3">التواصل</th>
                  <th className="py-3 px-3">المصدر</th>
                  <th className="py-3 px-3 text-center">الأولوية</th>
                  <th className="py-3 px-3 text-center">الحالة</th>
                  <th className="py-3 px-3 text-center">النتيجة</th>
                  <th className="py-3 px-3 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-900">{lead.full_name}</div>
                      {lead.job_title && (
                        <div className="text-[10px] text-slate-500">{lead.job_title}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-slate-700">
                      {lead.company_name || '—'}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex flex-col gap-0.5">
                        {lead.email && (
                          <a href={`mailto:${lead.email}`} className="flex items-center gap-1 text-slate-600 hover:text-indigo-600">
                            <Mail className="w-3 h-3" />
                            <span className="truncate max-w-[150px]">{lead.email}</span>
                          </a>
                        )}
                        {(lead.phone || lead.mobile) && (
                          <a href={`tel:${lead.phone || lead.mobile}`} className="flex items-center gap-1 text-slate-600 hover:text-indigo-600">
                            <Phone className="w-3 h-3" />
                            <span>{lead.phone || lead.mobile}</span>
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-600">
                      {SOURCE_LABELS[lead.lead_source] || lead.lead_source}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {PRIORITY_LABELS[lead.priority]}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[lead.lead_status]}`}>
                        {STATUS_LABELS[lead.lead_status]}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        <span className="font-bold text-slate-900">{lead.lead_score}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-left">
                      <div className="flex items-center justify-end gap-1">
                        {lead.lead_status !== 'converted' && (
                          <button
                            type="button"
                            onClick={() => handleConvert(lead)}
                            title="تحويل إلى عميل"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(lead)}
                          title="حذف"
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="إضافة عميل محتمل"
        maxWidth="2xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الاسم الأول *</label>
              <input
                type="text"
                required
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الاسم الأخير</label>
              <input
                type="text"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">اسم الشركة</label>
            <input
              type="text"
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">البريد الإلكتروني</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الهاتف</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المصدر</label>
              <select
                value={form.lead_source}
                onChange={(e) => setForm({ ...form, lead_source: e.target.value as LeadSource })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                {Object.entries(SOURCE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الأولوية</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as LeadPriority })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
              >
                {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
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