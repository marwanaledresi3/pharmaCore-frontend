// pages/settings/sections/IndustrySettingsSection.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Blocks,
  Briefcase,
  CheckCircle2,
  Lock,
  RefreshCw,
  Sparkles,
  Power,
} from 'lucide-react';
import { modulesApi } from '../../../api/modulesApi';
import {
  CompanyModule,
  CompanyModulesState,
  Industry,
  MODULE_CATEGORY_LABELS,
  ModuleCategory,
} from '../../../types/modules';
import { useAuth } from '../../../context/AuthContext';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../../components/common/ErrorAlert';

export const IndustriesModulesSection: React.FC = () => {
  const { hasPermission, isOwner, refreshModules } = useAuth();
  const canManage = isOwner || hasPermission('modules.manage');

  const [state, setState] = useState<CompanyModulesState | null>(null);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [selectedPrimary, setSelectedPrimary] = useState<string>('');
  const [selectedSecondary, setSelectedSecondary] = useState<string[]>([]);
  const [applyPresets, setApplyPresets] = useState(true);

  const [isLoading, setIsLoading] = useState(true);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [savingIndustries, setSavingIndustries] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [compState, indList] = await Promise.all([
        modulesApi.getCompanyState(),
        modulesApi.listIndustries(),
      ]);
      setState(compState);
      setIndustries(indList);

      const primary = compState.primary_industry?.industry_id || indList[0]?.id || '';
      setSelectedPrimary(primary);
      setSelectedSecondary(
        compState.industries
          .filter((i) => !i.is_primary && i.industry_id !== primary)
          .map((i) => i.industry_id)
      );
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل بيانات الوحدات والأنشطة');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handleSaveIndustries = async () => {
    if (!selectedPrimary) return;
    setSavingIndustries(true);
    setError(null);
    try {
      const res = await modulesApi.setCompanyIndustries({
        primary_industry_id: selectedPrimary,
        industry_ids: Array.from(new Set([selectedPrimary, ...selectedSecondary])),
        apply_presets: applyPresets,
      });
      setState(res);
      await refreshModules();
      window.dispatchEvent(new CustomEvent('modules:updated'));
      showToast(
        applyPresets
          ? `تم تحديث نشاط المنشأة وتفعيل الوحدات الافتراضية (${res.applied_modules_count})`
          : 'تم تحديث الأنشطة التجارية بنجاح'
      );
    } catch (err: any) {
      setError(err?.message || 'فشل تحديث النشاط التجاري');
    } finally {
      setSavingIndustries(false);
    }
  };

  const handleToggleModule = async (mod: CompanyModule) => {
    if (!canManage || mod.is_core) return;
    setBusyCode(mod.code);
    setError(null);
    try {
      const next = mod.is_enabled
        ? await modulesApi.disableModule(mod.code)
        : await modulesApi.enableModule(mod.code, { auto_enable_dependencies: true });
      setState(next);
      await refreshModules();
      window.dispatchEvent(new CustomEvent('modules:updated'));
      showToast(
        mod.is_enabled ? `تم تعطيل وحدة (${mod.name})` : `تم تفعيل وحدة (${mod.name})`
      );
    } catch (err: any) {
      setError(err?.message || 'تعذر تغيير حالة الوحدة');
    } finally {
      setBusyCode(null);
    }
  };

  if (isLoading) return <LoadingSpinner message="جاري تحميل الوحدات والأنشطة..." fullHeight />;

  const categories: ModuleCategory[] = ['core', 'operational', 'industry'];

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Blocks className="w-5 h-5 text-emerald-600" />
            الأنشطة التجارية ووحدات النظام
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            تحديد نشاط المنشأة وتفعيل أو تعطيل الوحدات التشغيلية والصناعية حسب احتياج العمل
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
        >
          <RefreshCw className="w-3.5 h-3.5" /> تحديث
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {successMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Industries Configuration */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Briefcase className="w-4 h-4 text-indigo-600" />
          <h4 className="text-xs font-black text-slate-900">النشاط التجاري للمنشأة</h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              النشاط الرئيسي *
            </label>
            <select
              disabled={!canManage}
              value={selectedPrimary}
              onChange={(e) => {
                const nextPrimary = e.target.value;
                setSelectedPrimary(nextPrimary);
                setSelectedSecondary((prev) => prev.filter((id) => id !== nextPrimary));
              }}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold disabled:bg-slate-100"
            >
              {industries.map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.name} ({ind.name_en})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              أنشطة إضافية (اختياري)
            </label>
            <div className="flex flex-wrap gap-2">
              {industries
                .filter((ind) => ind.id !== selectedPrimary)
                .map((ind) => {
                  const checked = selectedSecondary.includes(ind.id);
                  return (
                    <label
                      key={ind.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        checked
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={!canManage}
                        checked={checked}
                        onChange={(e) => {
                          setSelectedSecondary((prev) =>
                            e.target.checked
                              ? [...prev, ind.id]
                              : prev.filter((id) => id !== ind.id)
                          );
                        }}
                      />
                      {ind.name}
                    </label>
                  );
                })}
            </div>
          </div>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={applyPresets}
                onChange={(e) => setApplyPresets(e.target.checked)}
              />
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              تفعيل الوحدات الافتراضية المرتبطة بالنشاط تلقائياً (دون تعطيل الوحدات المفعلة حالياً)
            </label>

            <button
              type="button"
              disabled={savingIndustries || !selectedPrimary}
              onClick={handleSaveIndustries}
              className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl disabled:opacity-50"
            >
              {savingIndustries ? 'جاري الحفظ...' : 'حفظ النشاط وتطبيق القالب'}
            </button>
          </div>
        )}
      </div>

      {/* Modules Catalog by Category */}
      {state &&
        categories.map((cat) => {
          const mods = state.modules.filter((m) => m.category === cat);
          if (mods.length === 0) return null;

          return (
            <div key={cat} className="space-y-3">
              <h4 className="text-xs font-black text-slate-700 px-1">
                {MODULE_CATEGORY_LABELS[cat]}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {mods.map((mod) => {
                  const isBusy = busyCode === mod.code;
                  return (
                    <div
                      key={mod.module_id}
                      className={`rounded-2xl border p-4 transition flex flex-col justify-between gap-3 ${
                        mod.is_enabled
                          ? 'bg-white border-emerald-200 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200 opacity-85'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-black text-slate-900">
                              {mod.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {mod.code} {mod.name_en ? `• ${mod.name_en}` : ''}
                            </div>
                          </div>

                          {mod.is_core ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                              <Lock className="w-3 h-3" /> أساسية
                            </span>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                mod.is_enabled
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {mod.is_enabled ? 'مفعلة' : 'معطلة'}
                            </span>
                          )}
                        </div>

                        {mod.dependencies?.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1">
                            {mod.dependencies.map((d) => (
                              <span
                                key={d.code}
                                className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold"
                              >
                                يعتمد على: {d.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {!mod.is_core && canManage && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleModule(mod)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
                            mod.is_enabled
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                              : 'bg-emerald-600 text-white hover:bg-emerald-500'
                          } disabled:opacity-50`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          {isBusy
                            ? 'جاري التنفيذ...'
                            : mod.is_enabled
                            ? 'تعطيل الوحدة'
                            : 'تفعيل الوحدة'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
    </div>
  );
};

export default IndustriesModulesSection;