// pages/settings/sections/PharmaSafetySection.tsx
import React from 'react';
import { ShieldAlert, RefreshCw, CheckCircle2, Save, Ban, Bell, Sparkles } from 'lucide-react';
import { useModuleSettings } from '../hooks/useModuleSettings';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';

const KEYS = [
  'pharma_safety_enabled',
  'pharma_interaction_block_severity',
  'pharma_interaction_require_override_reason',
  'pharma_check_duplicate_ingredient',
  'pharma_check_therapeutic_duplication',
  'pharma_check_allergies',
  'pharma_check_contraindications',
  'pharma_warn_pregnancy',
  'pharma_warn_black_box',
  'pharma_require_prescription_flag',
  'pharma_enforce_prescription',
  'pharma_ingredient_match_similarity',
  'pharma_auto_check_on_pos',
  'pharma_log_all_checks',
];

const DEFAULTS: Record<string, any> = {
  pharma_safety_enabled: true,
  pharma_interaction_block_severity: 'major',
  pharma_interaction_require_override_reason: true,
  pharma_check_duplicate_ingredient: true,
  pharma_check_therapeutic_duplication: true,
  pharma_check_allergies: true,
  pharma_check_contraindications: true,
  pharma_warn_pregnancy: true,
  pharma_warn_black_box: true,
  pharma_require_prescription_flag: true,
  pharma_enforce_prescription: false,
  pharma_ingredient_match_similarity: 0.6,
  pharma_auto_check_on_pos: true,
  pharma_log_all_checks: true,
};

export const PharmaSafetySection: React.FC = () => {
  const s = useModuleSettings(KEYS);
  const v = { ...DEFAULTS, ...s.values };

  if (s.isLoading) return <LoadingSpinner message="جاري تحميل إعدادات السلامة الدوائية..." fullHeight />;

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

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            السلامة الدوائية والتفاعلات
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            قواعد الحظر عند الصرف، أنواع الفحوصات، ودقة مطابقة أسماء المواد الفعالة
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

      {/* الحظر */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-2">
          <Ban className="w-4 h-4 text-rose-600" />
          <h4 className="text-xs font-black text-slate-900">سياسة الحظر والتجاوز</h4>
        </div>
        <Toggle k="pharma_safety_enabled" label="تفعيل فحص السلامة الدوائية" />
        <Toggle k="pharma_auto_check_on_pos" label="فحص تلقائي قبل إتمام البيع في نقاط البيع" />
        <Toggle k="pharma_interaction_require_override_reason" label="اشتراط سبب موثّق عند تجاوز التحذير" />
        <Toggle k="pharma_log_all_checks" label="تسجيل كل الفحوصات (حتى السليمة) للتدقيق" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              حظر الصرف عند درجة خطورة
            </label>
            <select
              disabled={!s.canManage}
              value={v.pharma_interaction_block_severity}
              onChange={(e) => s.setValue('pharma_interaction_block_severity', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs disabled:bg-slate-100"
            >
              <option value="contraindicated">ممنوع فقط (الأقل تقييداً)</option>
              <option value="major">خطير وأعلى (موصى به)</option>
              <option value="moderate">متوسط وأعلى (الأكثر تقييداً)</option>
              <option value="never">لا حظر — تحذير فقط</option>
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              التجاوز يتطلب صلاحية <span className="font-mono">pharma.override_interaction</span>
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              حد التشابه لمطابقة الأسماء (0.3 – 1)
            </label>
            <input
              type="number"
              step="0.05"
              min="0.3"
              max="1"
              disabled={!s.canManage}
              value={v.pharma_ingredient_match_similarity ?? ''}
              onChange={(e) =>
                s.setValue('pharma_ingredient_match_similarity',
                  e.target.value === '' ? undefined : Number(e.target.value))
              }
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              يُستخدم في فحص الحساسية ومطابقة موانع الاستعمال
            </p>
          </div>
        </div>
      </div>

      {/* أنواع الفحوصات */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-2">
          <Bell className="w-4 h-4 text-indigo-600" />
          <h4 className="text-xs font-black text-slate-900">أنواع الفحوصات المفعّلة</h4>
        </div>
        <Toggle k="pharma_check_duplicate_ingredient" label="تكرار نفس المادة الفعالة (خطر الجرعة الزائدة)" />
        <Toggle k="pharma_check_therapeutic_duplication" label="تكرار نفس الفئة العلاجية ATC" />
        <Toggle k="pharma_check_allergies" label="حساسية المريض المسجّلة" />
        <Toggle k="pharma_check_contraindications" label="موانع الاستعمال مقابل أمراض المريض" />
        <Toggle k="pharma_warn_pregnancy" label="تحذيرات الحمل والرضاعة (فئة D / X)" />
        <Toggle k="pharma_warn_black_box" label="تحذير الصندوق الأسود (Black Box)" />
        <Toggle k="pharma_require_prescription_flag" label="تنبيه الأدوية التي تتطلب وصفة / الخاضعة للرقابة" />
        <Toggle k="pharma_enforce_prescription" label="منع صرف الدواء الذي يتطلب وصفة دون وصفة صالحة" />
        <p className="text-[10px] text-slate-500">
          عند التفعيل، لا يمكن تجاوز نقص الوصفة أو انتهاء صلاحيتها حتى بصلاحية تجاوز التفاعلات.
        </p>
      </div>

      {/* ملاحظة الربط */}
      <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <p className="text-[11px] text-blue-800 leading-relaxed">
          <strong>ملاحظة:</strong> قواعد التفاعل تُستورد من الكتالوج العالمي وتُراجَع من صفحة
          «السلامة الدوائية» في قسم المبيعات والمخزون. تفعيل الوحدة نفسها يتم من قسم
          «الأنشطة والوحدات» — الوحدة باسم <span className="font-mono">pharma_safety</span>.
        </p>
      </div>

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

export default PharmaSafetySection;