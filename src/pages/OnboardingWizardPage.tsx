// pages/OnboardingWizardPage.tsx
import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Package,
  TrendingUp,
  ShoppingCart,
  Warehouse,
  FolderKanban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Loader2,
  SkipForward,
} from 'lucide-react';
import {
  onboardingApi,
  CompanyBusinessProfile,
  IndustryProfileTemplate,
} from '../api/onboardingApi';
import { authApi, PublicIndustry } from '../api/authApi';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

interface OnboardingWizardPageProps {
  onCompleted?: () => void;
  onSkipped?: () => void;
}

const STEPS = [
  { id: 1, title: 'الأنشطة والحجم', icon: Briefcase },
  { id: 2, title: 'طبيعة العمليات', icon: Building2 },
  { id: 3, title: 'المنتجات والتسعير', icon: Package },
  { id: 4, title: 'تحقيق الإيرادات', icon: TrendingUp },
  { id: 5, title: 'الشراء والتوريد', icon: ShoppingCart },
  { id: 6, title: 'المخزون والإنتاج', icon: Warehouse },
  { id: 7, title: 'المشاريع والعقود', icon: FolderKanban },
];

const toggleInArray = (arr: string[], item: string): string[] =>
  arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

export const OnboardingWizardPage: React.FC<OnboardingWizardPageProps> = ({
  onCompleted,
  onSkipped,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<number>(1);
  const [industries, setIndustries] = useState<PublicIndustry[]>([]);
  const [templates, setTemplates] = useState<IndustryProfileTemplate[]>([]);
  const [secondaryIndustries, setSecondaryIndustries] = useState<string[]>([]);
  const [profile, setProfile] = useState<Partial<CompanyBusinessProfile>>({
    business_size: 'small',
    operation_model: 'mixed',
    has_multiple_branches: false,
    uses_multi_currency: false,
    uses_cost_centers: false,
    requires_approval_workflows: false,
    offering_type: 'goods',
    uses_global_catalog: false,
    default_pricing_policy: 'auto_markup',
    default_markup_percentage: 20,
    tax_enabled: true,
    default_tax_rate: 15,
    revenue_models: ['direct_sales'],
    accepted_payment_methods: ['cash', 'bank'],
    uses_delivery_notes: false,
    procurement_models: ['direct_purchase'],
    requires_po_approval: false,
    tracks_inventory: true,
    has_multiple_warehouses: false,
    inventory_valuation_method: 'fifo',
    allow_negative_inventory: false,
    tracks_batches: false,
    tracks_expiry: false,
    manufacturing_mode: 'none',
    requires_manufacturing_qc: false,
    project_management_mode: 'none',
    uses_service_contracts: false,
    uses_work_orders: false,
    default_retention_percent: 10,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [stateRes, indList] = await Promise.all([
          onboardingApi.getState(),
          authApi.getIndustries().catch(() => [] as PublicIndustry[]),
        ]);

        if (stateRes?.profile) {
          setProfile(stateRes.profile);
          setStep(Math.min(Math.max(stateRes.current_step || 1, 1), 7));
        }
        if (Array.isArray(stateRes?.templates)) {
          setTemplates(stateRes.templates);
        }
        if (Array.isArray(stateRes?.company_industries)) {
          setSecondaryIndustries(
            stateRes.company_industries
              .filter((c) => !c.is_primary)
              .map((c) => c.industry_id)
          );
        }
        setIndustries(indList);
      } catch (err: any) {
        setError(err.message || 'تعذر تحميل إعدادات تهيئة الشركة');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const updateField = <K extends keyof CompanyBusinessProfile>(
    key: K,
    value: CompanyBusinessProfile[K]
  ) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplySmartTemplate = async (industryId?: string | null, industryCode?: string) => {
    setError(null);
    setSaving(true);
    try {
      const res = await onboardingApi.applyTemplate({
        industry_id: industryId || undefined,
        industry_code: industryCode,
      });
      if (res?.profile) {
        setProfile(res.profile);
      }
    } catch (err: any) {
      setError(err.message || 'فشل تطبيق القالب الذكي');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    setError(null);
    setSaving(true);
    try {
      await onboardingApi.saveStep({
        step,
        data: profile,
        secondary_industry_ids: step === 1 ? secondaryIndustries : undefined,
      });
      if (step < 7) {
        setStep(step + 1);
      }
    } catch (err: any) {
      setError(err.message || 'فشل حفظ بيانات الخطوة');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    setError(null);
    setSaving(true);
    try {
      await onboardingApi.complete(profile);
      if (onCompleted) {
        onCompleted();
      } else {
        window.location.href = '/';
      }
    } catch (err: any) {
      setError(err.message || 'فشل تطبيق نموذج الشركة');
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    setSaving(true);
    try {
      await onboardingApi.skip();
      if (onSkipped) {
        onSkipped();
      } else {
        window.location.href = '/';
      }
    } catch (err: any) {
      setError(err.message || 'تعذر التخطي');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-950">
        <LoadingSpinner size="lg" message="جاري تجهيز معالج تعريف الشركة..." />
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-radial from-slate-900 via-slate-950 to-slate-950 px-4 py-8 text-white font-sans"
    >
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-400 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>التهيئة الذكية للنظام</span>
            </div>
            <h1 className="text-2xl font-black text-white">تعريف نموذج عمل الشركة</h1>
            <p className="text-sm text-slate-400 mt-1">
              أجب على هذه الخطوات السريعة لنضبط لك الوحدات والمستودعات والإعدادات المحاسبية تلقائياً.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800 transition cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>تخطي الآن والإكمال لاحقاً</span>
          </button>
        </div>

        {/* Stepper */}
        <div className="mb-6 grid grid-cols-7 gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = s.id === step;
            const isDone = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition cursor-pointer ${
                  isActive
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : isDone
                    ? 'border-emerald-500/30 bg-slate-900/80 text-emerald-400'
                    : 'border-slate-800 bg-slate-900/50 text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4 mb-1" />
                <span className="text-[11px] font-bold leading-tight hidden sm:block">
                  {s.title}
                </span>
                <span className="text-[10px] sm:hidden">{s.id}</span>
              </button>
            );
          })}
        </div>

        {/* Main Card */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl">
          {error && <ErrorAlert error={error} className="mb-5" />}

          {/* STEP 1: الأنشطة والحجم */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-white mb-1">1. الأنشطة التي تمارسها الشركة</h2>
                <p className="text-xs text-slate-400">
                  اختيار القالب الذكي يعبّئ باقي الخطوات تلقائياً بما يناسب نشاطك (ويمكنك تعديل أي خيار لاحقاً).
                </p>
              </div>

              {templates.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-emerald-400 mb-2">
                    قوالب ذكية سريعة حسب النشاط
                  </label>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {templates.map((tpl) => {
                      const active = profile.source_template_id === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleApplySmartTemplate(tpl.industry_id, tpl.industry_code)}
                          className={`text-right rounded-2xl border p-3.5 transition cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/10'
                              : 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                          }`}
                        >
                          <div className="font-bold text-sm text-white">{tpl.template_name}</div>
                          {tpl.description && (
                            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                              {tpl.description}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    النشاط الرئيسي
                  </label>
                  <select
                    value={profile.primary_industry_id || ''}
                    onChange={(e) => updateField('primary_industry_id', e.target.value || null)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="">-- اختر النشاط الرئيسي --</option>
                    {industries.map((ind) => (
                      <option key={ind.id} value={ind.id}>
                        {ind.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    حجم المنشأة
                  </label>
                  <select
                    value={profile.business_size || 'small'}
                    onChange={(e) =>
                      updateField('business_size', e.target.value as CompanyBusinessProfile['business_size'])
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="micro">متناهية الصغر (1-5 موظفين)</option>
                    <option value="small">صغيرة (6-25 موظفاً)</option>
                    <option value="medium">متوسطة (26-100 موظف)</option>
                    <option value="enterprise">كبيرة (+100 موظف)</option>
                  </select>
                </div>
              </div>

              {industries.length > 1 && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">
                    أنشطة إضافية تمارسها الشركة (اختياري)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {industries
                      .filter((i) => i.id !== profile.primary_industry_id)
                      .map((ind) => {
                        const selected = secondaryIndustries.includes(ind.id);
                        return (
                          <button
                            key={ind.id}
                            type="button"
                            onClick={() =>
                              setSecondaryIndustries((prev) => toggleInArray(prev, ind.id))
                            }
                            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                              selected
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                : 'border-slate-700 bg-slate-800/60 text-slate-300'
                            }`}
                          >
                            {ind.name}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: طبيعة العمليات */}
          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-white">2. طبيعة عمليات الشركة</h2>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">
                  نموذج التعامل التجاري
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'b2c', label: 'للجمهور مباشرة (B2C)' },
                    { id: 'b2b', label: 'لشركات وتجار (B2B)' },
                    { id: 'mixed', label: 'مختلط (B2B & B2C)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateField('operation_model', opt.id as CompanyBusinessProfile['operation_model'])
                      }
                      className={`rounded-xl border p-3 text-xs font-bold transition cursor-pointer ${
                        profile.operation_model === opt.id
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-800/50 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { key: 'has_multiple_branches', label: 'لدينا أكثر من فرع (تعدد الفروع)' },
                  { key: 'uses_multi_currency', label: 'نتعامل بأكثر من عملة (تعدد العملات)' },
                  { key: 'uses_cost_centers', label: 'نستخدم مراكز التكلفة لتحليل الربحية' },
                  { key: 'requires_approval_workflows', label: 'تطبيق مسار موافقات إدارية على المستندات' },
                ].map((item) => {
                  const k = item.key as keyof CompanyBusinessProfile;
                  const checked = Boolean(profile[k]);
                  return (
                    <label
                      key={item.key}
                      className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 cursor-pointer hover:border-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => updateField(k, e.target.checked as any)}
                        className="h-4 w-4 accent-emerald-500"
                      />
                      <span className="text-sm text-slate-200">{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: المنتجات والخدمات والتسعير */}
          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-white">3. المنتجات والخدمات وسياسة التسعير</h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'goods', label: 'سلع تجارية' },
                  { id: 'services', label: 'خدمات واستشارات' },
                  { id: 'manufactured_goods', label: 'منتجات مصنّعة' },
                  { id: 'hybrid', label: 'سلع وخدمات معاً' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      updateField('offering_type', opt.id as CompanyBusinessProfile['offering_type'])
                    }
                    className={`rounded-xl border p-3 text-xs font-bold transition cursor-pointer ${
                      profile.offering_type === opt.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-700 bg-slate-800/50 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    سياسة التسعير الافتراضية
                  </label>
                  <select
                    value={profile.default_pricing_policy || 'auto_markup'}
                    onChange={(e) =>
                      updateField(
                        'default_pricing_policy',
                        e.target.value as CompanyBusinessProfile['default_pricing_policy']
                      )
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="auto_markup">تلقائي من التكلفة + هامش ربح</option>
                    <option value="fixed">أسعار ثابتة يدوياً</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    نسبة هامش الربح الافتراضية (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step={0.5}
                    value={profile.default_markup_percentage ?? 20}
                    onChange={(e) => updateField('default_markup_percentage', Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <label className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(profile.tax_enabled)}
                    onChange={(e) => updateField('tax_enabled', e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span className="text-sm text-slate-200">تطبيق ضريبة القيمة المضافة على المبيعات</span>
                </label>

                {profile.tax_enabled && (
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      نسبة الضريبة الافتراضية (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={profile.default_tax_rate ?? 15}
                      onChange={(e) => updateField('default_tax_rate', Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profile.uses_global_catalog)}
                  onChange={(e) => updateField('uses_global_catalog', e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span className="text-sm text-slate-200">
                  ربط المنتجات بالكتالوج المرجعي العالمي (مثل الأدوية والباركود الموحد)
                </span>
              </label>
            </div>
          )}

          {/* STEP 4: طريقة تحقيق الإيرادات */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-white">4. كيف تحقق الشركة إيراداتها؟</h2>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">
                  قنوات ونماذج الإيراد (يمكن اختيار أكثر من خيار)
                </label>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {[
                    { id: 'pos_cash', label: 'نقاط بيع وكاشير (POS)' },
                    { id: 'direct_sales', label: 'فواتير مبيعات مباشرة' },
                    { id: 'credit_invoices', label: 'مبيعات آجلة ومتابعة ذمم العملاء' },
                    { id: 'sales_orders', label: 'دورة أوامر البيع والحجز المسبق' },
                    { id: 'service_contracts', label: 'عقود خدمة واشتراكات دورية' },
                    { id: 'work_orders', label: 'أوامر عمل وصيانة (بالساعة والمواد)' },
                    { id: 'progress_claims', label: 'مستخلصات مشاريع ومقاولات' },
                  ].map((opt) => {
                    const selected = (profile.revenue_models || []).includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateField('revenue_models', toggleInArray(profile.revenue_models || [], opt.id))
                        }
                        className={`text-right rounded-xl border p-3 text-xs font-bold transition cursor-pointer ${
                          selected
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-700 bg-slate-800/50 text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">
                  وسائل التحصيل والدفع المقبولة
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {[
                    { id: 'cash', label: 'نقدي (صندوق)' },
                    { id: 'bank', label: 'حوالات وبنوك' },
                    { id: 'cheque', label: 'شيكات' },
                    { id: 'credit', label: 'آجل (ذمم)' },
                  ].map((m) => {
                    const selected = (profile.accepted_payment_methods || []).includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          updateField(
                            'accepted_payment_methods',
                            toggleInArray(profile.accepted_payment_methods || [], m.id)
                          )
                        }
                        className={`rounded-xl border px-4 py-2 text-xs font-bold transition cursor-pointer ${
                          selected
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-700 bg-slate-800/50 text-slate-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profile.uses_delivery_notes)}
                  onChange={(e) => updateField('uses_delivery_notes', e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span className="text-sm text-slate-200">
                  تفعيل أذون التسليم وتأكيد الاستلام برمز QR قبل/مع الفوترة
                </span>
              </label>
            </div>
          )}

          {/* STEP 5: الشراء والتوريد */}
          {step === 5 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-white">5. طريقة الشراء والتوريد</h2>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'direct_purchase', label: 'فواتير شراء محلية مباشرة' },
                  { id: 'purchase_orders', label: 'أوامر شراء رسمية للموردين' },
                  { id: 'goods_receipt_first', label: 'سند استلام مخزني قبل اعتماد الفاتورة' },
                  { id: 'import', label: 'استيراد وشحن خارجي' },
                  { id: 'subcontracting', label: 'التعاقد مع مقاولي باطن' },
                  { id: 'b2b_network', label: 'الطلب الإلكتروني عبر شبكة الشركات (B2B)' },
                ].map((opt) => {
                  const selected = (profile.procurement_models || []).includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateField(
                          'procurement_models',
                          toggleInArray(profile.procurement_models || [], opt.id)
                        )
                      }
                      className={`text-right rounded-xl border p-3 text-xs font-bold transition cursor-pointer ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-800/50 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profile.requires_po_approval)}
                  onChange={(e) => updateField('requires_po_approval', e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span className="text-sm text-slate-200">
                  إلزامية اعتماد أوامر الشراء قبل إرسالها للمورد
                </span>
              </label>
            </div>
          )}

          {/* STEP 6: المخزون والإنتاج */}
          {step === 6 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-white">6. طبيعة المخزون والإنتاج</h2>

              <label className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profile.tracks_inventory)}
                  onChange={(e) => updateField('tracks_inventory', e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span className="text-sm font-bold text-white">الشركة تدير مخزوناً فعلياً ومستودعات</span>
              </label>

              {profile.tracks_inventory && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      طريقة تقييم المخزون
                    </label>
                    <select
                      value={profile.inventory_valuation_method || 'fifo'}
                      onChange={(e) =>
                        updateField(
                          'inventory_valuation_method',
                          e.target.value as CompanyBusinessProfile['inventory_valuation_method']
                        )
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
                    >
                      <option value="fifo">الوارد أولاً صادر أولاً (FIFO)</option>
                      <option value="average">المتوسط المرجح للتكلفة</option>
                      <option value="lifo">الوارد أخيراً صادر أولاً (LIFO)</option>
                    </select>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    {[
                      { key: 'has_multiple_warehouses', label: 'تعدد المستودعات والتحويلات بينها' },
                      { key: 'tracks_batches', label: 'تتبع أرقام التشغيلات والدفعات (Batches)' },
                      { key: 'tracks_expiry', label: 'تتبع تواريخ الصلاحية والانتهاء' },
                      { key: 'allow_negative_inventory', label: 'السماح بالبيع مع رصيد مخزني سالب' },
                    ].map((item) => {
                      const k = item.key as keyof CompanyBusinessProfile;
                      return (
                        <label key={item.key} className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(profile[k])}
                            onChange={(e) => updateField(k, e.target.checked as any)}
                            className="h-4 w-4 accent-emerald-500"
                          />
                          <span className="text-xs text-slate-200">{item.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-800 space-y-3">
                <label className="block text-xs font-bold text-slate-300">
                  مستوى عمليات التصنيع والإنتاج
                </label>
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    { id: 'none', label: 'لا يوجد تصنيع' },
                    { id: 'simple_assembly', label: 'تجميع وتعبئة بسيطة' },
                    { id: 'full_mfg', label: 'تصنيع متكامل (BOM + WIP)' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        updateField(
                          'manufacturing_mode',
                          m.id as CompanyBusinessProfile['manufacturing_mode']
                        )
                      }
                      className={`rounded-xl border p-3 text-xs font-bold transition cursor-pointer ${
                        profile.manufacturing_mode === m.id
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-800/50 text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {profile.manufacturing_mode !== 'none' && (
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(profile.requires_manufacturing_qc)}
                      onChange={(e) => updateField('requires_manufacturing_qc', e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    <span className="text-xs text-slate-200">
                      تفعيل فحص الجودة (QC) لمخرجات الإنتاج قبل التوريد للمستودع
                    </span>
                  </label>
                )}
              </div>
            </div>
          )}

          {/* STEP 7: المشاريع والعقود */}
          {step === 7 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-white">7. طريقة إدارة المشاريع والعقود</h2>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">
                  نمط إدارة المشاريع
                </label>
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    { id: 'none', label: 'لا نعمل بنظام المشاريع' },
                    { id: 'contracting_boq', label: 'مقاولات (BOQ + مستخلصات)' },
                    { id: 'internal_projects', label: 'مشاريع داخلية وتكاليف' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        updateField(
                          'project_management_mode',
                          p.id as CompanyBusinessProfile['project_management_mode']
                        )
                      }
                      className={`rounded-xl border p-3 text-xs font-bold transition cursor-pointer ${
                        profile.project_management_mode === p.id
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-800/50 text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {profile.project_management_mode === 'contracting_boq' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    نسبة محجوز ضمان الأعمال الافتراضية (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={profile.default_retention_percent ?? 10}
                    onChange={(e) => updateField('default_retention_percent', Number(e.target.value))}
                    className="w-48 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <label className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(profile.uses_service_contracts)}
                    onChange={(e) => updateField('uses_service_contracts', e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span className="text-sm text-slate-200">إدارة عقود الخدمة والصيانة الدورية (SLA)</span>
                </label>

                <label className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(profile.uses_work_orders)}
                    onChange={(e) => updateField('uses_work_orders', e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span className="text-sm text-slate-200">إصدار أوامر عمل للفنيين وتتبع ساعات العمل</span>
                </label>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200 leading-relaxed">
                عند الضغط على <strong>اعتماد وتجهيز النظام</strong>، سيقوم النظام بتفعيل الوحدات المناسبة لنموذج شركتك وضبط السياسات المحاسبية والمخزنية تلقائياً، ويمكنك تعديلها في أي وقت من الإعدادات.
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-5">
            <button
              type="button"
              disabled={step === 1 || saving}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
              <span>السابق</span>
            </button>

            <div className="text-xs text-slate-400">
              الخطوة {step} من {STEPS.length}
            </div>

            {step < 7 ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 disabled:opacity-60 cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>حفظ والتالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleComplete}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>اعتماد وتجهيز النظام</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};