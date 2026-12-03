// pages/settings/sections/PosSettingsSection.tsx
import React from 'react';
import { Store, RefreshCw, CheckCircle2, Save, Banknote, Percent, Hash, ShieldCheck } from 'lucide-react';
import { useModuleSettings } from '../hooks/useModuleSettings';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';

const KEYS = [
  'pos_enabled',
  'pos_require_shift',
  'pos_allowed_payment_methods',
  'pos_default_payment_method',
  'pos_allow_mixed_payment',
  'pos_print_receipt_auto',
  'pos_allow_returns',
  'pos_return_within_days',
  'pos_max_discount_rate',
  'pos_discount_require_approval_above',
  'pos_numbering_prefix',
  'pos_session_numbering_prefix',
  'pos_barcode_search_enabled',
  'pos_promotions_enabled',
  'pos_drawer_variance_tolerance',
];

const DEFAULTS: Record<string, any> = {
  pos_enabled: false,
  pos_require_shift: true,
  pos_allowed_payment_methods: ['cash', 'card', 'wallet'],
  pos_default_payment_method: 'cash',
  pos_allow_mixed_payment: true,
  pos_print_receipt_auto: true,
  pos_allow_returns: true,
  pos_return_within_days: 14,
  pos_max_discount_rate: 20,
  pos_discount_require_approval_above: 10,
  pos_numbering_prefix: 'POS-',
  pos_session_numbering_prefix: 'SES-',
  pos_barcode_search_enabled: true,
  pos_promotions_enabled: true,
  pos_drawer_variance_tolerance: 5,
};

const PAYMENT_METHODS: Array<{ key: string; label: string }> = [
  { key: 'cash', label: 'نقدي' },
  { key: 'card', label: 'بطاقة' },
  { key: 'wallet', label: 'محفظة إلكترونية' },
];

export const PosSettingsSection: React.FC = () => {
  const s = useModuleSettings(KEYS);
  const v = { ...DEFAULTS, ...s.values };
  const allowedMethods: string[] = Array.isArray(v.pos_allowed_payment_methods)
    ? v.pos_allowed_payment_methods
    : DEFAULTS.pos_allowed_payment_methods;

  if (s.isLoading) return <LoadingSpinner message="جاري تحميل إعدادات نقاط البيع..." fullHeight />;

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

  const Num = ({ k, label, min = 0, max = 100, step = '1' }: { k: string; label: string; min?: number; max?: number; step?: string }) => (
    <div>
      <label className="block text-xs font-bold text-slate-700 mb-1">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        disabled={!s.canManage}
        value={v[k] ?? ''}
        onChange={(e) => s.setValue(k, e.target.value === '' ? undefined : Number(e.target.value))}
        className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
      />
    </div>
  );

  const toggleMethod = (key: string, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...allowedMethods, key]))
      : allowedMethods.filter((m) => m !== key);
    if (next.length === 0) return; // يجب بقاء طريقة واحدة على الأقل
    s.setValue('pos_allowed_payment_methods', next);
    if (!next.includes(v.pos_default_payment_method)) {
      s.setValue('pos_default_payment_method', next[0]);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Store className="w-5 h-5 text-emerald-600" />
            إعدادات نقاط البيع (POS)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            طرق الدفع، الخصومات، المرتجعات، ومطابقة الدرج النقدي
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

      {/* الدفع */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-2">
          <Banknote className="w-4 h-4 text-emerald-600" />
          <h4 className="text-xs font-black text-slate-900">الدفع والجلسات</h4>
        </div>
        <Toggle k="pos_enabled" label="تفعيل ميزات POS الإضافية" />
        <Toggle k="pos_require_shift" label="اشتراط وردية مفتوحة قبل البيع" />
        <Toggle k="pos_allow_mixed_payment" label="السماح بالدفع المختلط" />
        <Toggle k="pos_print_receipt_auto" label="طباعة الإيصال تلقائياً بعد البيع" />
        <Toggle k="pos_barcode_search_enabled" label="تفعيل البحث بالباركود" />
        <Toggle k="pos_promotions_enabled" label="تفعيل العروض والخصومات اللحظية" />

        <div className="pt-3">
          <label className="block text-xs font-bold text-slate-700 mb-2">طرق الدفع المسموحة *</label>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => {
              const checked = allowedMethods.includes(m.key);
              return (
                <label
                  key={m.key}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                    checked
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!s.canManage}
                    checked={checked}
                    onChange={(e) => toggleMethod(m.key, e.target.checked)}
                  />
                  {m.label}
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">طريقة الدفع الافتراضية</label>
            <select
              disabled={!s.canManage}
              value={v.pos_default_payment_method}
              onChange={(e) => s.setValue('pos_default_payment_method', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs disabled:bg-slate-100"
            >
              {PAYMENT_METHODS.filter((m) => allowedMethods.includes(m.key)).map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
          </div>
          <Num k="pos_drawer_variance_tolerance" label="هامش الفرق المسموح في الدرج" max={1000} step="0.01" />
        </div>
      </div>

      {/* الخصومات والمرتجعات */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-2">
          <Percent className="w-4 h-4 text-rose-600" />
          <h4 className="text-xs font-black text-slate-900">الخصومات والمرتجعات</h4>
        </div>
        <Toggle k="pos_allow_returns" label="السماح بالمرتجعات من شاشة البيع" />
        <div className="grid grid-cols-3 gap-3 pt-3">
          <Num k="pos_max_discount_rate" label="الحد الأقصى للخصم (%)" max={100} />
          <Num k="pos_discount_require_approval_above" label="خصم يحتاج موافقة فوق (%)" max={100} />
          <Num k="pos_return_within_days" label="مدة السماح بالإرجاع (يوم)" max={365} />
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
            <label className="block text-xs font-bold text-slate-700 mb-1">بادئة أرقام المعاملات</label>
            <input
              type="text"
              maxLength={10}
              disabled={!s.canManage}
              value={v.pos_numbering_prefix}
              onChange={(e) => s.setValue('pos_numbering_prefix', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">بادئة أرقام الجلسات</label>
            <input
              type="text"
              maxLength={10}
              disabled={!s.canManage}
              value={v.pos_session_numbering_prefix}
              onChange={(e) => s.setValue('pos_session_numbering_prefix', e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono disabled:bg-slate-100"
            />
          </div>
        </div>
      </div>

      {/* تنبيه ربط الصندوق */}
      <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <p className="text-[11px] text-blue-800 leading-relaxed">
          <strong>ملاحظة:</strong> الصناديق والورديات تُدار من قسم «البنوك والصناديق».
          إعدادات اشتراط الوردية واعتماد الإغلاق لكل صندوق موجودة في بطاقة الصندوق نفسه
          (require_shift / require_shift_close_approval).
        </p>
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