// pages/settings/sections/UxGovernanceSection.tsx
import React, { useEffect, useState } from 'react';
import { Shield, BellRing, Palette, Save, CheckCircle2 } from 'lucide-react';
import { companyApi } from '../../../api/companyApi';
import { analyticsApi } from '../../../api/analyticsApi';
import type { UserPreferences } from '../../../types/analytics';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';

export const UxGovernanceSection: React.FC = () => {
  const [companySettings, setCompanySettings] = useState<Record<string, any>>({});
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([companyApi.getSettings(), analyticsApi.getMyPreferences()])
      .then(([s, p]) => {
        if (!cancelled) {
          setCompanySettings(s || {});
          setPrefs(p);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || 'فشل تحميل الإعدادات');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setSetting = (key: string, val: any) => {
    setCompanySettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const keysToSave = [
        'modules_allow_self_toggle',
        'modules_auto_enable_dependencies',
        'modules_hide_disabled_in_sidebar',
        'ui_theme_mode',
        'ui_brand_primary_color',
        'ui_table_density',
        'ui_enable_command_palette',
        'ui_enable_keyboard_shortcuts',
        'ui_show_inline_accounting_hints',
        'ui_dashboard_auto_refresh_sec',
        'accounting_cost_center_enabled',
        'accounting_cost_center_required_on_expenses',
        'accounting_cost_center_required_on_pl',
        'accounting_block_posting_closed_period',
        'governance_notify_owner_sensitive_actions',
        'governance_require_cancel_reason',
        'alerts_budget_warning_percent',
        'alerts_contract_expiry_days',
        'alerts_billing_due_days_ahead',
      ];
      const payload: Record<string, any> = {};
      for (const k of keysToSave) {
        if (companySettings[k] !== undefined) payload[k] = companySettings[k];
      }

      await Promise.all([
        Object.keys(payload).length ? companyApi.updateSettings(payload) : Promise.resolve(),
        prefs ? analyticsApi.updateMyPreferences(prefs) : Promise.resolve(),
      ]);
      setSavedMsg('تم حفظ إعدادات التحكم وتجربة المستخدم بنجاح');
    } catch (e: any) {
      setError(e.message || 'فشل حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="جاري تحميل إعدادات التحكم..." />;

  return (
    <div dir="rtl" className="space-y-6">
      {error && <ErrorAlert error={error} />}
      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="w-4 h-4" /> {savedMsg}
        </div>
      )}

      {/* 1) تفضيلات المستخدم الشخصية */}
      {prefs && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-black text-slate-900">تفضيلاتي الشخصية (حسابك الحالي)</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">المظهر</label>
              <select
                value={prefs.theme_mode}
                onChange={(e) => setPrefs({ ...prefs, theme_mode: e.target.value as any })}
                className="w-full rounded-xl border border-slate-300 p-2"
              >
                <option value="system">تلقائي حسب النظام</option>
                <option value="light">فاتح (Light)</option>
                <option value="dark">داكن (Dark)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">كثافة الجداول</label>
              <select
                value={prefs.table_density}
                onChange={(e) => setPrefs({ ...prefs, table_density: e.target.value as any })}
                className="w-full rounded-xl border border-slate-300 p-2"
              >
                <option value="comfortable">مريح</option>
                <option value="compact">مضغوط (صفوف أكثر)</option>
                <option value="spacious">واسع</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">اللغة</label>
              <select
                value={prefs.language}
                onChange={(e) => setPrefs({ ...prefs, language: e.target.value as any })}
                className="w-full rounded-xl border border-slate-300 p-2"
              >
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-6 text-xs pt-1">
            <label className="inline-flex items-center gap-2 font-bold text-slate-700">
              <input
                type="checkbox"
                checked={prefs.shortcuts_enabled}
                onChange={(e) => setPrefs({ ...prefs, shortcuts_enabled: e.target.checked })}
              />
              تفعيل اختصارات لوحة المفاتيح (Ctrl+K)
            </label>
            <label className="inline-flex items-center gap-2 font-bold text-slate-700">
              <input
                type="checkbox"
                checked={prefs.sound_enabled}
                onChange={(e) => setPrefs({ ...prefs, sound_enabled: e.target.checked })}
              />
              تفعيل أصوات التفاعل الخفيفة
            </label>
          </div>
        </div>
      )}

      {/* 2) الحوكمة والرقابة المالية */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-black text-slate-900">الحوكمة والرقابة ومراكز التكلفة (إعدادات الشركة)</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {[
            ['accounting_cost_center_enabled', 'تفعيل نظام مراكز التكلفة'],
            ['accounting_cost_center_required_on_expenses', 'إلزام اختيار مركز تكلفة عند تسجيل المصروفات'],
            ['accounting_cost_center_required_on_pl', 'إلزام مركز تكلفة في قيود الإيرادات والمصروفات'],
            ['accounting_block_posting_closed_period', 'منع الترحيل في الفترات المالية المقفلة'],
            ['governance_notify_owner_sensitive_actions', 'تنبيه المالك عند العمليات الحساسة (حذف/إلغاء ترحيل)'],
            ['governance_require_cancel_reason', 'إلزام إدخال سبب عند إلغاء أي مستند'],
            ['modules_hide_disabled_in_sidebar', 'إخفاء الوحدات المعطّلة تلقائياً من القائمة الجانبية'],
            ['ui_show_inline_accounting_hints', 'إظهار تلميحات الأثر المحاسبي للمستخدم'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(companySettings[key])}
                onChange={(e) => setSetting(key, e.target.checked)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 3) التنبيهات الذكية */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BellRing className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-black text-slate-900">التنبيهات الذكية والمؤشرات</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">تحذير تجاوز الميزانية (%)</label>
            <input
              type="number"
              min={1}
              max={100}
              value={companySettings.alerts_budget_warning_percent ?? 85}
              onChange={(e) => setSetting('alerts_budget_warning_percent', Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">التنبيه قبل انتهاء العقود (أيام)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={companySettings.alerts_contract_expiry_days ?? 30}
              onChange={(e) => setSetting('alerts_contract_expiry_days', Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">تحديث اللوحة التلقائي (ثانية)</label>
            <input
              type="number"
              min={0}
              max={3600}
              value={companySettings.ui_dashboard_auto_refresh_sec ?? 60}
              onChange={(e) => setSetting('ui_dashboard_auto_refresh_sec', Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2 font-mono"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs"
        >
          <Save className="w-4 h-4" />
          {saving ? 'جاري الحفظ...' : 'حفظ جميع الإعدادات'}
        </button>
      </div>
    </div>
  );
};