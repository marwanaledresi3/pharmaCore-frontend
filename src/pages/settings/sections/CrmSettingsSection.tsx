// pages/settings/sections/CrmSettingsSection.tsx
import React from 'react';
import { Target, RefreshCw, CheckCircle2, Save, Users, Bell, Hash } from 'lucide-react';
import { useModuleSettings } from '../hooks/useModuleSettings';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';

const KEYS = [
  'crm_enabled',
  'crm_default_lead_source',
  'crm_lead_auto_assignment',
  'crm_lead_assignment_method',
  'crm_lead_score_enabled',
  'crm_lead_score_hot_threshold',
  'crm_lead_score_warm_threshold',
  'crm_lead_score_cold_threshold',
  'crm_opportunity_auto_close_days',
  'crm_activity_reminder_enabled',
  'crm_activity_reminder_minutes_before',
  'crm_follow_up_default_days',
  'crm_convert_lead_auto_create_customer',
  'crm_duplicate_detection_enabled',
  'crm_numbering_lead_prefix',
  'crm_numbering_opportunity_prefix',
  'crm_notify_on_new_lead',
  'crm_notify_on_stage_change',
  'crm_lost_reason_required',
];

const DEFAULTS: Record<string, any> = {
  crm_enabled: false,
  crm_default_lead_source: 'website',
  crm_lead_auto_assignment: true,
  crm_lead_assignment_method: 'round_robin',
  crm_lead_score_enabled: true,
  crm_lead_score_hot_threshold: 80,
  crm_lead_score_warm_threshold: 50,
  crm_lead_score_cold_threshold: 20,
  crm_opportunity_auto_close_days: 90,
  crm_activity_reminder_enabled: true,
  crm_activity_reminder_minutes_before: 30,
  crm_follow_up_default_days: 7,
  crm_convert_lead_auto_create_customer: true,
  crm_duplicate_detection_enabled: true,
  crm_numbering_lead_prefix: 'LD-',
  crm_numbering_opportunity_prefix: 'OPP-',
  crm_notify_on_new_lead: true,
  crm_notify_on_stage_change: true,
  crm_lost_reason_required: true,
};

const SOURCE_LABELS: Record<string, string> = {
  website: 'الموقع الإلكتروني',
  referral: 'إحالة',
  cold_call: 'اتصال بارد',
  event: 'فعالية',
  social_media: 'وسائل التواصل',
  advertisement: 'إعلان',
  email_campaign: 'حملة بريدية',
  partner: 'شريك',
  other: 'أخرى',
};

export const CrmSettingsSection: React.FC = () => {
  const s = useModuleSettings(KEYS);
  const v = { ...DEFAULTS, ...s.values };

  if (s.isLoading) return <LoadingSpinner message="جاري تحميل إعدادات CRM..." fullHeight />;

  const Toggle = ({ k, label }: { k: string; label: string }) => (
    <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
      <span className="text-xs font-bold text-slate-700">{label}</span>
      <input
        type="checkbox"
        disabled={!s.canManage}
        checked={Boolean(v[k])}
        onChange={(e) => s.setValue(k, e.target.checked)}
        className="w-4 h-4 accent-emerald-600"
      />
    </label>
  );

  const Num = ({ k, label, min = 0, max = 365 }: { k: string; label: string; min?: number; max?: number }) => (
    <div>
      <label className="block text-xs font-bold text-slate-700 mb-1">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        disabled={!s.canManage}
        value={v[k] ?? ''}
        onChange={(e) => s.setValue(k, e.target.value === '' ? undefined : Number(e.target.value))}
        className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
      />
    </div>
  );

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Target className="w-5 h-5 text-emerald-600" />
            إعدادات إدارة علاقات العملاء (CRM)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            العملاء المحتملون، الفرص البيعية، الأنشطة، وقواعد التقييم والتحويل
          </p>
        </div>
        <button
          type="button"
          onClick={s.load}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
        >
          <RefreshCw className="w-3.5 h-3.5" /> تحديث
        </button>
      </div>

      {s.error && <ErrorAlert error={s.error} onRetry={s.load} />}
      {s.successMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{s.successMsg}</span>
        </div>
      )}

      {/* عام */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-2">
          <Users className="w-4 h-4 text-indigo-600" />
          <h4 className="text-xs font-black text-slate-900">العملاء المحتملون (Leads)</h4>
        </div>
        <Toggle k="crm_enabled" label="تفعيل ميزات CRM الإضافية" />
        <Toggle k="crm_lead_auto_assignment" label="التوزيع التلقائي للعملاء المحتملين" />
        <Toggle k="crm_duplicate_detection_enabled" label="كشف العملاء المكررين (بريد/هاتف)" />
        <Toggle k="crm_convert_lead_auto_create_customer" label="إنشاء عميل تلقائياً عند تحويل Lead" />
        <Toggle k="crm_lost_reason_required" label="اشتراط سبب الخسارة عند إغلاق فرصة" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المصدر الافتراضي للـ Lead</label>
            <select
              disabled={!s.canManage}
              value={v.crm_default_lead_source}
              onChange={(e) => s.setValue('crm_default_lead_source', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs disabled:bg-slate-100"
            >
              {Object.entries(SOURCE_LABELS).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">طريقة التوزيع</label>
            <select
              disabled={!s.canManage}
              value={v.crm_lead_assignment_method}
              onChange={(e) => s.setValue('crm_lead_assignment_method', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs disabled:bg-slate-100"
            >
              <option value="round_robin">دوري (Round Robin)</option>
              <option value="manual">يدوي</option>
              <option value="territory">حسب المنطقة</option>
            </select>
          </div>
          <Num k="crm_follow_up_default_days" label="أيام المتابعة الافتراضية" max={365} />
          <Num k="crm_opportunity_auto_close_days" label="إغلاق الفرص الخاملة بعد (يوم)" max={365} />
        </div>
      </div>

      {/* Lead Score */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-2">
          <Target className="w-4 h-4 text-amber-600" />
          <h4 className="text-xs font-black text-slate-900">تقييم العملاء (Lead Score)</h4>
        </div>
        <Toggle k="crm_lead_score_enabled" label="تفعيل حساب Lead Score تلقائياً" />
        <div className="grid grid-cols-3 gap-3 pt-3">
          <Num k="crm_lead_score_hot_threshold" label="حد Hot 🔥" max={100} />
          <Num k="crm_lead_score_warm_threshold" label="حد Warm 🌤" max={100} />
          <Num k="crm_lead_score_cold_threshold" label="حد Cold ❄️" max={100} />
        </div>
      </div>

      {/* الإشعارات */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-2">
          <Bell className="w-4 h-4 text-blue-600" />
          <h4 className="text-xs font-black text-slate-900">التذكيرات والإشعارات</h4>
        </div>
        <Toggle k="crm_activity_reminder_enabled" label="تذكير قبل الأنشطة المجدولة" />
        <Toggle k="crm_notify_on_new_lead" label="إشعار عند Lead جديد" />
        <Toggle k="crm_notify_on_stage_change" label="إشعار عند تغيير مرحلة الفرصة" />
        <div className="pt-3">
          <Num k="crm_activity_reminder_minutes_before" label="التذكير قبل النشاط بـ (دقيقة)" max={1440} />
        </div>
      </div>

      {/* الترقيم */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-3">
          <Hash className="w-4 h-4 text-slate-600" />
          <h4 className="text-xs font-black text-slate-900">الترقيم</h4>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">بادئة أرقام Leads</label>
            <input
              type="text"
              maxLength={10}
              disabled={!s.canManage}
              value={v.crm_numbering_lead_prefix}
              onChange={(e) => s.setValue('crm_numbering_lead_prefix', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">بادئة أرقام الفرص</label>
            <input
              type="text"
              maxLength={10}
              disabled={!s.canManage}
              value={v.crm_numbering_opportunity_prefix}
              onChange={(e) => s.setValue('crm_numbering_opportunity_prefix', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
            />
          </div>
        </div>
      </div>

      {/* Save */}
      {s.canManage && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={s.isSaving}
            onClick={() => s.save(DEFAULTS)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {s.isSaving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
          </button>
        </div>
      )}
    </div>
  );
};