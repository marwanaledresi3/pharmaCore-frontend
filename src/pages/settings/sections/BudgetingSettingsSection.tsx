// pages/settings/sections/BudgetingSettingsSection.tsx
import React from 'react';
import { Calculator, RefreshCw, CheckCircle2, Save, AlertTriangle, Hash, CheckSquare } from 'lucide-react';
import { useModuleSettings } from '../hooks/useModuleSettings';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';

const KEYS = [
  'budgeting_enabled',
  'budgeting_fiscal_year_required',
  'budgeting_default_period_type',
  'budgeting_distribution_method',
  'budgeting_allow_negative_variance',
  'budgeting_variance_alert_threshold',
  'budgeting_variance_block_threshold',
  'budgeting_require_approval',
  'budgeting_copy_from_previous',
  'budgeting_numbering_prefix',
];

const DEFAULTS: Record<string, any> = {
  budgeting_enabled: false,
  budgeting_fiscal_year_required: true,
  budgeting_default_period_type: 'annual',
  budgeting_distribution_method: 'equal',
  budgeting_allow_negative_variance: false,
  budgeting_variance_alert_threshold: 90,
  budgeting_variance_block_threshold: 100,
  budgeting_require_approval: true,
  budgeting_copy_from_previous: true,
  budgeting_numbering_prefix: 'BDG-',
};

export const BudgetingSettingsSection: React.FC = () => {
  const s = useModuleSettings(KEYS);
  const v = { ...DEFAULTS, ...s.values };

  if (s.isLoading) return <LoadingSpinner message="جاري تحميل إعدادات الميزانيات..." fullHeight />;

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

  const alertPct = Number(v.budgeting_variance_alert_threshold ?? 90);
  const blockPct = Number(v.budgeting_variance_block_threshold ?? 100);
  const thresholdsInvalid = alertPct > blockPct;

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-600" />
            إعدادات الميزانيات والتخطيط المالي
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            قواعد إنشاء الميزانيات، التوزيع الشهري، حدود التنبيه، والاعتماد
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
          <Calculator className="w-4 h-4 text-indigo-600" />
          <h4 className="text-xs font-black text-slate-900">القواعد العامة</h4>
        </div>
        <Toggle k="budgeting_enabled" label="تفعيل ميزات الميزانيات الإضافية" />
        <Toggle k="budgeting_fiscal_year_required" label="اشتراط ربط الميزانية بسنة مالية" />
        <Toggle k="budgeting_allow_negative_variance" label="السماح بتجاوز الميزانية (انحراف سالب)" />
        <Toggle k="budgeting_copy_from_previous" label="السماح بنسخ ميزانية العام السابق" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">نوع الفترة الافتراضي</label>
            <select
              disabled={!s.canManage}
              value={v.budgeting_default_period_type}
              onChange={(e) => s.setValue('budgeting_default_period_type', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs disabled:bg-slate-100"
            >
              <option value="annual">سنوي</option>
              <option value="quarterly">ربع سنوي</option>
              <option value="monthly">شهري</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">طريقة التوزيع الشهري</label>
            <select
              disabled={!s.canManage}
              value={v.budgeting_distribution_method}
              onChange={(e) => s.setValue('budgeting_distribution_method', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs disabled:bg-slate-100"
            >
              <option value="equal">متساوي (1/12 لكل شهر)</option>
              <option value="front_loaded">مُقدَّم (أشهر أولى أعلى)</option>
              <option value="back_loaded">مُؤخَّر (أشهر أخيرة أعلى)</option>
              <option value="custom">يدوي مخصص</option>
            </select>
          </div>
        </div>
      </div>

      {/* حدود الانحراف */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <h4 className="text-xs font-black text-slate-900">حدود التنبيه والحظر</h4>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">تنبيه عند تنفيذ (%)</label>
            <input
              type="number"
              min={1}
              max={100}
              disabled={!s.canManage}
              value={v.budgeting_variance_alert_threshold ?? ''}
              onChange={(e) => s.setValue('budgeting_variance_alert_threshold', e.target.value === '' ? undefined : Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
            />
            <p className="text-[10px] text-amber-700 mt-1">يظهر تحذير أصفر عند بلوغ هذه النسبة</p>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">حظر التجاوز عند (%)</label>
            <input
              type="number"
              min={1}
              max={100}
              disabled={!s.canManage}
              value={v.budgeting_variance_block_threshold ?? ''}
              onChange={(e) => s.setValue('budgeting_variance_block_threshold', e.target.value === '' ? undefined : Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
            />
            <p className="text-[10px] text-rose-700 mt-1">يمنع الصرف فوق هذه النسبة (إن كان التجاوز غير مسموح)</p>
          </div>
        </div>
        {thresholdsInvalid && (
          <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-[11px] font-bold text-rose-700">
            ⚠️ حد التنبيه يجب أن يكون أقل من أو يساوي حد الحظر
          </div>
        )}
      </div>

      {/* الاعتماد والترقيم */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-2">
          <CheckSquare className="w-4 h-4 text-blue-600" />
          <h4 className="text-xs font-black text-slate-900">الاعتماد والترقيم</h4>
        </div>
        <Toggle k="budgeting_require_approval" label="اشتراط اعتماد الميزانية قبل تفعيلها" />
        <p className="text-[10px] text-slate-500 pb-2">
          مسار الموافقة يُدار من قسم «الموافقات والاعتمادات» — نوع المستند: <span className="font-mono">project_budget</span>
        </p>
        <div className="pt-2">
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
            <Hash className="w-3 h-3" /> بادئة أرقام الميزانيات
          </label>
          <input
            type="text"
            maxLength={10}
            disabled={!s.canManage}
            value={v.budgeting_numbering_prefix}
            onChange={(e) => s.setValue('budgeting_numbering_prefix', e.target.value)}
            className="w-full sm:w-64 rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
          />
        </div>
      </div>

      {/* Save */}
      {s.canManage && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={s.isSaving || thresholdsInvalid}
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