// pages/pharma/PharmaSafetyPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert, RefreshCw, Download, Search, Sparkles, CheckCircle2,
  XCircle, Link2, AlertTriangle, Pill, Eye, FileSearch, ListChecks, Ban,
} from 'lucide-react';
import { pharmaApi } from '../../api/pharmaApi';
import {
  PharmaInteractionRule, PharmaUnresolved, PharmaSafetyCheck, PharmaIngredient,
  PharmaUnresolvedStatus, PharmaSeverity, PharmaCheckDecision, PharmaCheckSource,
  PHARMA_SEVERITY_LABELS, PHARMA_SEVERITY_CLASSES, PHARMA_ACTION_LABELS,
  PHARMA_EVIDENCE_LABELS, PHARMA_DECISION_LABELS, PHARMA_DECISION_CLASSES,
  PHARMA_SOURCE_LABELS, PHARMA_UNRESOLVED_LABELS, PHARMA_ALERT_KIND_LABELS,
} from '../../types/pharma';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { exportToCsv } from '../../components/common/PrintPreviewModal';
import { useAuth } from '../../context/AuthContext';

type Tab = 'unresolved' | 'rules' | 'checks';
const LIST_LIMIT = 100;

export const PharmaSafetyPage: React.FC = () => {
  const { hasPermission, isOwner } = useAuth();
  const canResolve = isOwner || hasPermission('pharma.unresolved.resolve');
  const canIngest  = isOwner || hasPermission('pharma.ingest');

  const [tab, setTab] = useState<Tab>('unresolved');

  const [unresolved, setUnresolved] = useState<PharmaUnresolved[]>([]);
  const [rules, setRules] = useState<PharmaInteractionRule[]>([]);
  const [checks, setChecks] = useState<PharmaSafetyCheck[]>([]);

  const [uStatus, setUStatus] = useState<PharmaUnresolvedStatus>('pending');
  const [uSearch, setUSearch] = useState('');
  const [rSeverity, setRSeverity] = useState<'' | PharmaSeverity>('');
  const [rSearch, setRSearch] = useState('');
  const [cDecision, setCDecision] = useState<'' | PharmaCheckDecision>('');
  const [cSource, setCSource] = useState<'' | PharmaCheckSource>('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Resolve modal
  const [resolveTarget, setResolveTarget] = useState<PharmaUnresolved | null>(null);
  const [ingQuery, setIngQuery] = useState('');
  const [ingResults, setIngResults] = useState<PharmaIngredient[]>([]);
  const [ingSearching, setIngSearching] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<string>('');
  const [resolveError, setResolveError] = useState<string | null>(null);

  // Ingest modal
  const [isIngestOpen, setIsIngestOpen] = useState(false);
  const [minSimilarity, setMinSimilarity] = useState('0.45');
  const [ingestLoading, setIngestLoading] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);

  // Check detail modal
  const [detail, setDetail] = useState<PharmaSafetyCheck | null>(null);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (tab === 'unresolved') {
        const res = await pharmaApi.unresolved({
          status: uStatus,
          search: uSearch || undefined,
          limit: LIST_LIMIT,
        });
        setUnresolved(res || []);
      } else if (tab === 'rules') {
        const res = await pharmaApi.rules({
          severity: rSeverity || undefined,
          search: rSearch || undefined,
          limit: LIST_LIMIT,
        });
        setRules(res || []);
      } else {
        const res = await pharmaApi.checks({
          decision: cDecision || undefined,
          source_type: cSource || undefined,
          limit: LIST_LIMIT,
        });
        setChecks(res || []);
      }
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل بيانات السلامة الدوائية');
    } finally {
      setIsLoading(false);
    }
  }, [tab, uStatus, uSearch, rSeverity, rSearch, cDecision, cSource]);

  useEffect(() => { loadData(); }, [loadData]);

  // بحث المواد الفعالة (debounce)
  useEffect(() => {
    if (!resolveTarget) return;
    const q = ingQuery.trim();
    if (q.length < 2) { setIngResults([]); return; }
    let cancelled = false;
    setIngSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await pharmaApi.ingredients(q);
        if (!cancelled) setIngResults(res || []);
      } catch {
        if (!cancelled) setIngResults([]);
      } finally {
        if (!cancelled) setIngSearching(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [ingQuery, resolveTarget]);

  const openResolve = (u: PharmaUnresolved) => {
    setResolveTarget(u);
    setIngQuery(u.best_guess_name || u.raw_name);
    setSelectedIngredient(u.best_guess_ingredient_id || '');
    setResolveError(null);
  };

  const submitResolve = async () => {
    if (!resolveTarget) return;
    if (!selectedIngredient) { setResolveError('يرجى اختيار المادة الفعالة الصحيحة'); return; }
    setActionLoading(true);
    setResolveError(null);
    try {
      const res = await pharmaApi.resolve(resolveTarget.id, { ingredient_id: selectedIngredient });
      setResolveTarget(null);
      showToast(`تم الربط وإعادة الاستيراد — قواعد جديدة: ${res?.ingest?.rules_upserted ?? 0}`);
      await loadData();
    } catch (err: any) {
      setResolveError(err?.message || 'فشل ربط المادة');
    } finally {
      setActionLoading(false);
    }
  };

  const ignoreUnresolved = async (u: PharmaUnresolved) => {
    if (!window.confirm(`تجاهل الاسم "${u.raw_name}"؟ لن يُستخدم في فحص التفاعلات.`)) return;
    setActionLoading(true);
    try {
      await pharmaApi.resolve(u.id, { ignore: true });
      showToast('تم تعليم الاسم كـ مُتجاهَل');
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'فشل التجاهل');
    } finally {
      setActionLoading(false);
    }
  };

  const runIngest = async () => {
    setIngestLoading(true);
    setIngestError(null);
    try {
      const res = await pharmaApi.ingest({ min_similarity: Number(minSimilarity) || 0.45 });
      setIsIngestOpen(false);
      showToast(
        `تم فحص ${res.products_scanned} منتج — قواعد: ${res.rules_upserted}، غير محلول: ${res.unresolved}`
      );
      await loadData();
    } catch (err: any) {
      setIngestError(err?.message || 'فشل الاستيراد');
    } finally {
      setIngestLoading(false);
    }
  };

  const handleExport = () => {
    if (tab === 'unresolved') {
      exportToCsv(unresolved.map(u => ({
        'الاسم الخام': u.raw_name,
        'المنتج': u.product_name,
        'المادة الفعالة': u.active_ingredient || '',
        'أقرب تخمين': u.best_guess_name || '',
        'درجة التشابه': u.best_guess_score ? Number(u.best_guess_score).toFixed(2) : '',
        'الحالة': PHARMA_UNRESOLVED_LABELS[u.status],
      })), 'pharma-unresolved');
    } else if (tab === 'rules') {
      exportToCsv(rules.map(r => ({
        'المادة أ': r.ingredient_a || r.atc_a || '',
        'المادة ب': r.ingredient_b || r.atc_b || '',
        'الخطورة': PHARMA_SEVERITY_LABELS[r.severity],
        'الإجراء': PHARMA_ACTION_LABELS[r.action],
        'الدليل': PHARMA_EVIDENCE_LABELS[r.evidence_level],
        'المصدر': r.source || '',
        'الوصف': r.description_ar || r.description || '',
      })), 'pharma-rules');
    } else {
      exportToCsv(checks.map(c => ({
        'رقم الفحص': c.check_number,
        'التاريخ': String(c.performed_at).slice(0, 16).replace('T', ' '),
        'المصدر': PHARMA_SOURCE_LABELS[c.source_type],
        'أعلى خطورة': c.max_severity ? PHARMA_SEVERITY_LABELS[c.max_severity] : '',
        'القرار': PHARMA_DECISION_LABELS[c.decision],
        'المنفذ': c.performed_by_name || '',
        'المتجاوز': c.overridden_by_name || '',
        'سبب التجاوز': c.override_reason || '',
      })), 'pharma-checks');
    }
  };

  const currentCount =
    tab === 'unresolved' ? unresolved.length : tab === 'rules' ? rules.length : checks.length;

  const highSeverityRules = rules.filter(r => ['contraindicated', 'major'].includes(r.severity)).length;
  const blockedChecks = checks.filter(c => c.decision === 'blocked').length;
  const overriddenChecks = checks.filter(c => c.decision === 'overridden').length;

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-7 h-7 text-rose-600" />
            السلامة الدوائية
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            مراجعة التفاعلات المستوردة من الكتالوج العالمي، وإدارة قواعد التفاعل، وسجل الفحوصات والإقرارات
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={currentCount === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> تصدير CSV
          </button>
          {canIngest && (
            <button
              type="button"
              onClick={() => { setIngestError(null); setIsIngestOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
            >
              <Sparkles className="w-4 h-4" /> استيراد من الكتالوج
            </button>
          )}
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700">بانتظار المراجعة</span>
            <FileSearch className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-700">
            {tab === 'unresolved' && uStatus === 'pending' ? unresolved.length : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700">قواعد عالية الخطورة</span>
            <Ban className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-700">
            {tab === 'rules' ? highSeverityRules : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">فحوصات محجوبة</span>
            <XCircle className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {tab === 'checks' ? blockedChecks : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">تجاوزات موثّقة</span>
            <AlertTriangle className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {tab === 'checks' ? overriddenChecks : '—'}
          </div>
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('unresolved')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'unresolved' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <FileSearch className="w-3.5 h-3.5" /> غير المحلول
          </button>
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'rules' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Pill className="w-3.5 h-3.5" /> قواعد التفاعل
          </button>
          <button
            type="button"
            onClick={() => setTab('checks')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'checks' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" /> سجل الفحوصات
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'unresolved' && (
            <>
              <select
                value={uStatus}
                onChange={(e) => setUStatus(e.target.value as PharmaUnresolvedStatus)}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              >
                <option value="pending">بانتظار المراجعة</option>
                <option value="resolved">تم الربط</option>
                <option value="ignored">مُتجاهَل</option>
              </select>
              <div className="relative">
                <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={uSearch}
                  onChange={(e) => setUSearch(e.target.value)}
                  placeholder="بحث..."
                  className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-40"
                />
              </div>
            </>
          )}
          {tab === 'rules' && (
            <>
              <select
                value={rSeverity}
                onChange={(e) => setRSeverity(e.target.value as any)}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              >
                <option value="">كل الدرجات</option>
                {Object.entries(PHARMA_SEVERITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <div className="relative">
                <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={rSearch}
                  onChange={(e) => setRSearch(e.target.value)}
                  placeholder="بحث بمادة..."
                  className="rounded-xl border border-slate-300 pr-8 pl-3 py-1.5 text-xs w-40"
                />
              </div>
            </>
          )}
          {tab === 'checks' && (
            <>
              <select
                value={cDecision}
                onChange={(e) => setCDecision(e.target.value as any)}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              >
                <option value="">كل القرارات</option>
                {Object.entries(PHARMA_DECISION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <select
                value={cSource}
                onChange={(e) => setCSource(e.target.value as any)}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              >
                <option value="">كل المصادر</option>
                {Object.entries(PHARMA_SOURCE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </>
          )}
          <button
            type="button"
            onClick={loadData}
            disabled={isLoading}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {/* Content */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : currentCount === 0 ? (
          <EmptyState
            title={
              tab === 'unresolved' ? 'لا توجد أسماء غير محلولة'
              : tab === 'rules' ? 'لا توجد قواعد تفاعل'
              : 'لا توجد فحوصات مسجّلة'
            }
            description={
              tab === 'rules'
                ? 'شغّل «استيراد من الكتالوج» لتوليد القواعد من global_products.drug_interactions'
                : 'لا توجد بيانات مطابقة للفلاتر الحالية'
            }
            icon={<ShieldAlert className="w-8 h-8" />}
          />
        ) : (
          <div className="overflow-x-auto">
            {/* ── Unresolved ── */}
            {tab === 'unresolved' && (
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-3">الاسم الخام</th>
                    <th className="py-3 px-3">المنتج في الكتالوج</th>
                    <th className="py-3 px-3">أقرب تخمين</th>
                    <th className="py-3 px-3 text-center">التشابه</th>
                    <th className="py-3 px-3 text-center">الحالة</th>
                    <th className="py-3 px-3 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {unresolved.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-900">{u.raw_name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{u.normalized_name}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="text-slate-700">{u.product_name}</div>
                        <div className="text-[10px] text-slate-500">{u.active_ingredient || '—'}</div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">{u.best_guess_name || '—'}</td>
                      <td className="py-3.5 px-3 text-center font-mono">
                        {u.best_guess_score ? Number(u.best_guess_score).toFixed(2) : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          u.status === 'pending'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : u.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {PHARMA_UNRESOLVED_LABELS[u.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-left">
                        {u.status === 'pending' && canResolve && (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => openResolve(u)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                            >
                              <Link2 className="w-3 h-3" /> ربط
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => ignoreUnresolved(u)}
                              title="تجاهل"
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* ── Rules ── */}
            {tab === 'rules' && (
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-3">التفاعل</th>
                    <th className="py-3 px-3 text-center">الخطورة</th>
                    <th className="py-3 px-3">الإجراء</th>
                    <th className="py-3 px-3 text-center">الدليل</th>
                    <th className="py-3 px-3">الوصف</th>
                    <th className="py-3 px-3">المصدر</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rules.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-900">
                          {r.rule_type === 'class'
                            ? `فئة ${r.atc_a} ⟷ فئة ${r.atc_b}`
                            : `${r.ingredient_a} ⟷ ${r.ingredient_b}`}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {r.rule_type === 'class' ? 'قاعدة فئة ATC' : 'قاعدة مادة فعالة'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${PHARMA_SEVERITY_CLASSES[r.severity]}`}>
                          {PHARMA_SEVERITY_LABELS[r.severity]}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 font-bold">
                        {PHARMA_ACTION_LABELS[r.action]}
                      </td>
                      <td className="py-3.5 px-3 text-center text-[10px] text-slate-600">
                        {PHARMA_EVIDENCE_LABELS[r.evidence_level]}
                      </td>
                      <td className="py-3.5 px-3 max-w-[280px]">
                        <div className="text-[11px] text-slate-600 line-clamp-2">
                          {r.description_ar || r.description || r.mechanism || '—'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[10px] text-slate-500 font-mono">
                        {r.source || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* ── Checks ── */}
            {tab === 'checks' && (
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-3">رقم الفحص</th>
                    <th className="py-3 px-3">التاريخ</th>
                    <th className="py-3 px-3">المصدر</th>
                    <th className="py-3 px-3 text-center">التنبيهات</th>
                    <th className="py-3 px-3 text-center">أعلى خطورة</th>
                    <th className="py-3 px-3 text-center">القرار</th>
                    <th className="py-3 px-3">المنفذ / المتجاوز</th>
                    <th className="py-3 px-3 text-left">تفاصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {checks.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-900">{c.check_number}</td>
                      <td className="py-3.5 px-3 text-slate-600 font-mono text-[11px]">
                        {String(c.performed_at).slice(0, 16).replace('T', ' ')}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">
                        {PHARMA_SOURCE_LABELS[c.source_type]}
                      </td>
                      <td className="py-3.5 px-3 text-center font-bold text-slate-700">
                        {c.result?.summary?.alert_count ?? 0}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {c.max_severity ? (
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${PHARMA_SEVERITY_CLASSES[c.max_severity]}`}>
                            {PHARMA_SEVERITY_LABELS[c.max_severity]}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${PHARMA_DECISION_CLASSES[c.decision]}`}>
                          {PHARMA_DECISION_LABELS[c.decision]}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="text-slate-700">{c.performed_by_name || '—'}</div>
                        {c.overridden_by_name && (
                          <div className="text-[10px] text-amber-700">تجاوز: {c.overridden_by_name}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-left">
                        <button
                          type="button"
                          onClick={() => setDetail(c)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          title="عرض التنبيهات"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {currentCount >= LIST_LIMIT && (
        <p className="text-[10px] text-slate-500 text-center">
          يتم عرض أول {LIST_LIMIT} سجل — استخدم الفلاتر أو البحث لتضييق النتائج
        </p>
      )}

      {/* ═══ Resolve Modal ═══ */}
      <Modal
        isOpen={!!resolveTarget}
        onClose={() => setResolveTarget(null)}
        title="ربط اسم دواء بمادة فعالة"
        maxWidth="2xl"
      >
        {resolveError && <ErrorAlert error={resolveError} className="mb-4" />}
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
            <div className="font-black text-slate-900">{resolveTarget?.raw_name}</div>
            <div className="text-[11px] text-slate-600 mt-1">
              من منتج: <span className="font-bold">{resolveTarget?.product_name}</span>
            </div>
            {resolveTarget?.active_ingredient && (
              <div className="text-[11px] text-slate-500 mt-0.5">
                المادة الفعالة للمنتج: {resolveTarget.active_ingredient}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ابحث عن المادة الفعالة الصحيحة *
            </label>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={ingQuery}
                onChange={(e) => setIngQuery(e.target.value)}
                placeholder="حرفان على الأقل..."
                className="w-full rounded-xl border border-slate-300 pr-9 pl-3 p-2.5 text-xs"
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
            {ingSearching ? (
              <div className="p-4 text-center text-xs text-slate-500">جاري البحث...</div>
            ) : ingResults.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">لا توجد نتائج</div>
            ) : (
              ingResults.map((i) => (
                <label
                  key={i.id}
                  className={`flex items-center justify-between gap-2 p-2.5 cursor-pointer text-xs ${
                    selectedIngredient === i.id ? 'bg-emerald-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="ingredient"
                      checked={selectedIngredient === i.id}
                      onChange={() => setSelectedIngredient(i.id)}
                    />
                    <div>
                      <div className="font-bold text-slate-900">{i.display_name}</div>
                      {i.display_name_ar && (
                        <div className="text-[10px] text-slate-500">{i.display_name_ar}</div>
                      )}
                    </div>
                  </div>
                  {i.score !== undefined && (
                    <span className="font-mono text-[10px] text-slate-500">
                      {Number(i.score).toFixed(2)}
                    </span>
                  )}
                </label>
              ))
            )}
          </div>

          <div className="rounded-xl bg-blue-50 border border-blue-200 p-2.5 text-[11px] text-blue-800">
            عند التأكيد سيُعاد استيراد تفاعلات هذا المنتج فقط، وتُولَّد القاعدة الجديدة آلياً.
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setResolveTarget(null)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button
              type="button"
              disabled={actionLoading || !selectedIngredient}
              onClick={submitResolve}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl disabled:opacity-50"
            >
              {actionLoading ? 'جاري الربط...' : 'تأكيد الربط'}
            </button>
          </div>
        </div>
      </Modal>

      {/* ═══ Ingest Modal ═══ */}
      <Modal
        isOpen={isIngestOpen}
        onClose={() => setIsIngestOpen(false)}
        title="استيراد التفاعلات من الكتالوج العالمي"
        maxWidth="lg"
      >
        {ingestError && <ErrorAlert error={ingestError} className="mb-4" />}
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            يقرأ الحقل <span className="font-mono">global_products.drug_interactions</span> ويحوّل
            أسماء الأدوية النصية إلى مواد فعالة موحّدة، ثم يبني مصفوفة قواعد التفاعل.
            الأسماء التي لا تُحلّ تُسجَّل في تبويب «غير المحلول» لمراجعتها يدوياً.
          </p>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              حد التشابه الأدنى (0.3 – 1)
            </label>
            <input
              type="number"
              step="0.05"
              min="0.3"
              max="1"
              value={minSimilarity}
              onChange={(e) => setMinSimilarity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              قيمة أقل = مطابقات أكثر لكن دقة أقل. القيمة الموصى بها 0.45
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsIngestOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button
              type="button"
              disabled={ingestLoading}
              onClick={runIngest}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl disabled:opacity-50"
            >
              {ingestLoading ? 'جاري الاستيراد...' : 'بدء الاستيراد'}
            </button>
          </div>
        </div>
      </Modal>

      {/* ═══ Check Detail Modal ═══ */}
      <Modal
        isOpen={!!detail}
        onClose={() => setDetail(null)}
        title={`تفاصيل الفحص ${detail?.check_number || ''}`}
        maxWidth="3xl"
      >
        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="rounded-xl bg-slate-50 p-2.5">
                <div className="text-slate-500">المصدر</div>
                <div className="font-bold text-slate-900">{PHARMA_SOURCE_LABELS[detail.source_type]}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5">
                <div className="text-slate-500">القرار</div>
                <div className="font-bold text-slate-900">{PHARMA_DECISION_LABELS[detail.decision]}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5">
                <div className="text-slate-500">المنفذ</div>
                <div className="font-bold text-slate-900">{detail.performed_by_name || '—'}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5">
                <div className="text-slate-500">عدد المنتجات</div>
                <div className="font-bold text-slate-900">{detail.product_ids?.length || 0}</div>
              </div>
            </div>

            {detail.override_reason && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                <div className="text-xs font-black text-amber-900">
                  سبب التجاوز — {detail.overridden_by_name}
                </div>
                <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">{detail.override_reason}</p>
              </div>
            )}

            <div className="max-h-[45vh] overflow-y-auto space-y-2">
              {(detail.result?.alerts || []).length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">لا توجد تنبيهات في هذا الفحص</div>
              ) : (
                detail.result.alerts.map((a) => (
                  <div key={a.alert_key} className={`rounded-xl border p-3 ${PHARMA_SEVERITY_CLASSES[a.severity]}`}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black">{a.title}</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-white/70">
                        {PHARMA_ALERT_KIND_LABELS[a.kind]}
                      </span>
                      {a.blocking && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-600 text-white">
                          مانع
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] mt-1 opacity-90">
                      {a.name_a}{a.name_b ? ` ⟷ ${a.name_b}` : ''}
                    </div>
                    {a.detail && <p className="text-[11px] mt-1 leading-relaxed">{a.detail}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PharmaSafetyPage;