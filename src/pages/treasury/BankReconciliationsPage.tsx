// pages/treasury/BankReconciliationsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Upload,
  Wand2,
  CheckCircle2,
  Link2,
  Unlink,
  RefreshCw,
} from 'lucide-react';
import { bankReconciliationsApi } from '../../api/bankReconciliationsApi';
import { bankTransactionsApi } from '../../api/bankTransactionsApi';
import {
  BankReconciliation,
  BankStatementImport,
  BankStatementLine,
  BankTransaction,
} from '../../types/treasury';
import { BankAccountSelect } from '../../components/common/BankAccountSelect';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';

const REC_STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: 'مسودة', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  in_progress: { label: 'قيد المطابقة', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  pending_approval: { label: 'بانتظار الاعتماد', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  approved: { label: 'معتمدة', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'ملغاة', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const BankReconciliationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'reconciliations' | 'imports' | 'lines'>('reconciliations');

  const [reconciliations, setReconciliations] = useState<BankReconciliation[]>([]);
  const [imports, setImports] = useState<BankStatementImport[]>([]);
  const [statementLines, setStatementLines] = useState<BankStatementLine[]>([]);
  const [bankFilter, setBankFilter] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Import Statement Modal
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [impBankId, setImpBankId] = useState<string | null>(null);
  const [impFrom, setImpFrom] = useState('');
  const [impTo, setImpTo] = useState('');
  const [impOpenBal, setImpOpenBal] = useState('0');
  const [impCloseBal, setImpCloseBal] = useState('0');
  const [impFile, setImpFile] = useState<File | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Create Reconciliation Modal
  const [isCreateRecOpen, setIsCreateRecOpen] = useState(false);
  const [recBankId, setRecBankId] = useState<string | null>(null);
  const [recFrom, setRecFrom] = useState('');
  const [recTo, setRecTo] = useState('');
  const [recStmtClose, setRecStmtClose] = useState('');
  const [recStmtOpen, setRecStmtOpen] = useState('0');
  const [recNotes, setRecNotes] = useState('');

  // Workspace Modal
  const [activeRec, setActiveRec] = useState<BankReconciliation | null>(null);
  const [wsStmtLines, setWsStmtLines] = useState<BankStatementLine[]>([]);
  const [wsBookTxs, setWsBookTxs] = useState<BankTransaction[]>([]);
  const [selStmtLineId, setSelStmtLineId] = useState<string | null>(null);
  const [selBookTxId, setSelBookTxId] = useState<string | null>(null);
  const [matchAmount, setMatchAmount] = useState<string>('');
  const [matchType, setMatchType] = useState<'exact' | 'partial' | 'one_to_many' | 'many_to_one'>('exact');
  const [wsLoading, setWsLoading] = useState(false);
  const [wsError, setWsError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (activeTab === 'reconciliations') {
        const res = await bankReconciliationsApi.list({
          bank_account_id: bankFilter || undefined,
          limit: 50,
        });
        setReconciliations(res.items);
      } else if (activeTab === 'imports') {
        const res = await bankReconciliationsApi.listImports({
          bank_account_id: bankFilter || undefined,
          limit: 50,
        });
        setImports(res.items);
      } else {
        const res = await bankReconciliationsApi.listStatementLines({
          bank_account_id: bankFilter || undefined,
          limit: 100,
        });
        setStatementLines(res.items);
      }
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل بيانات التسوية البنكية');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, bankFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!impBankId || !impFile) {
      setModalError('اختر الحساب البنكي وملف الكشف (CSV / XLSX)');
      return;
    }
    setModalLoading(true);
    try {
      const res = await bankReconciliationsApi.importStatement({
        bank_account_id: impBankId,
        period_from: impFrom,
        period_to: impTo,
        opening_balance: Number(impOpenBal || 0),
        closing_balance: Number(impCloseBal || 0),
        file: impFile,
      });
      setIsImportOpen(false);
      setImpFile(null);
      window.alert(
        `تم استيراد ${res.imported_lines} سطر بنجاح (تم تجاهل ${res.skipped_duplicates} سطر مكرر).`
      );
      setActiveTab('imports');
      await loadData();
    } catch (err: any) {
      setModalError(err?.message || 'فشل استيراد ملف كشف البنك');
    } finally {
      setModalLoading(false);
    }
  };

  const handleCreateRec = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!recBankId) {
      setModalError('اختر الحساب البنكي');
      return;
    }
    setModalLoading(true);
    try {
      const created = await bankReconciliationsApi.create({
        bank_account_id: recBankId,
        period_from: recFrom,
        period_to: recTo,
        statement_opening_balance: Number(recStmtOpen || 0),
        statement_closing_balance: Number(recStmtClose),
        notes: recNotes.trim() || undefined,
      });
      setIsCreateRecOpen(false);
      await loadData();
      await openWorkspace(created.id);
    } catch (err: any) {
      setModalError(err?.message || 'فشل إنشاء جلسة التسوية');
    } finally {
      setModalLoading(false);
    }
  };

  const openWorkspace = async (recId: string) => {
    setWsLoading(true);
    setWsError(null);
    setSelStmtLineId(null);
    setSelBookTxId(null);
    setMatchAmount('');
    try {
      const rec = await bankReconciliationsApi.getOne(recId);
      setActiveRec(rec);

      const [linesRes, txRes] = await Promise.all([
        bankReconciliationsApi.listStatementLines({
          bank_account_id: rec.bank_account_id,
          date_from: String(rec.period_from).slice(0, 10),
          date_to: String(rec.period_to).slice(0, 10),
          limit: 200,
        }),
        bankTransactionsApi.list({
          bank_account_id: rec.bank_account_id,
          status: 'posted',
          date_from: String(rec.period_from).slice(0, 10),
          date_to: String(rec.period_to).slice(0, 10),
          limit: 100,
        }),
      ]);

      setWsStmtLines(linesRes.items.filter((l) => l.match_status !== 'matched'));
      setWsBookTxs(txRes.items);
    } catch (err: any) {
      setWsError(err?.message || 'فشل تحميل مساحة عمل التسوية');
    } finally {
      setWsLoading(false);
    }
  };

  const handleAutoMatch = async () => {
    if (!activeRec) return;
    setWsLoading(true);
    setWsError(null);
    try {
      const res = await bankReconciliationsApi.autoMatch(activeRec.id);
      window.alert(`تمت مطابقة ${res.matched_count} حركة آلياً.`);
      await openWorkspace(activeRec.id);
      await loadData();
    } catch (err: any) {
      setWsError(err?.message || 'فشل المطابقة الآلية');
      setWsLoading(false);
    }
  };

  const handleManualMatch = async () => {
    if (!activeRec || (!selStmtLineId && !selBookTxId)) {
      setWsError('اختر سطر كشف بنك و/أو حركة نظام للمطابقة');
      return;
    }
    const amt = Number(matchAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setWsError('أدخل مبلغ المطابقة (> 0)');
      return;
    }
    setWsLoading(true);
    setWsError(null);
    try {
      await bankReconciliationsApi.matchItems(activeRec.id, [
        {
          statement_line_id: selStmtLineId,
          bank_transaction_id: selBookTxId,
          matched_amount: amt,
          match_type: matchType,
          match_status: 'matched',
        },
      ]);
      await openWorkspace(activeRec.id);
      await loadData();
    } catch (err: any) {
      setWsError(err?.message || 'فشل تنفيذ المطابقة');
      setWsLoading(false);
    }
  };

  const handleUnmatch = async (itemId: string) => {
    if (!activeRec) return;
    setWsLoading(true);
    try {
      await bankReconciliationsApi.unmatchItem(activeRec.id, itemId);
      await openWorkspace(activeRec.id);
      await loadData();
    } catch (err: any) {
      setWsError(err?.message || 'فشل فك المطابقة');
      setWsLoading(false);
    }
  };

  const handleApproveRec = async () => {
    if (!activeRec) return;
    const unrec = Number(activeRec.unreconciled_difference || 0);
    let exceptionReason: string | undefined;
    if (Math.abs(unrec) > 0.01) {
      const input = window.prompt(
        `يوجد فرق غير مفسر (${unrec}). إذا كنت تملك صلاحية الاستثناء، أدخل سبب اعتماد التسوية:`
      );
      if (!input || !input.trim()) return;
      exceptionReason = input.trim();
    }
    setWsLoading(true);
    setWsError(null);
    try {
      await bankReconciliationsApi.approve(activeRec.id, { exception_reason: exceptionReason });
      await openWorkspace(activeRec.id);
      await loadData();
    } catch (err: any) {
      setWsError(err?.message || 'فشل اعتماد التسوية البنكية');
      setWsLoading(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-teal-600" />
            التسوية البنكية وكشوفات البنك
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            استيراد كشوفات CSV/Excel، المطابقة الآلية والجزئية، ومراجعة الفروقات قبل الاعتماد
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setModalError(null);
              setIsImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
          >
            <Upload className="w-4 h-4 text-teal-600" /> استيراد كشف بنك
          </button>
          <button
            type="button"
            onClick={() => {
              setModalError(null);
              setIsCreateRecOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> جلسة تسوية جديدة
          </button>
        </div>
      </div>

      {/* Tabs & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('reconciliations')}
            className={`px-4 py-2 text-xs font-bold rounded-xl ${
              activeTab === 'reconciliations' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            جلسات التسوية
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('imports')}
            className={`px-4 py-2 text-xs font-bold rounded-xl ${
              activeTab === 'imports' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            ملفات الكشوفات المستوردة
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('lines')}
            className={`px-4 py-2 text-xs font-bold rounded-xl ${
              activeTab === 'lines' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            سطور الكشوفات
          </button>
        </div>

        <div className="flex items-center gap-2 min-w-[260px]">
          <div className="flex-1">
            <BankAccountSelect
              label=""
              value={bankFilter}
              onChange={(id) => setBankFilter(id)}
              showBalance={false}
            />
          </div>
          <button type="button" onClick={loadData} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {/* Content */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : activeTab === 'reconciliations' ? (
          reconciliations.length === 0 ? (
            <EmptyState
              title="لا توجد جلسات تسوية"
              description="استورد كشف البنك ثم أنشئ جلسة تسوية لمطابقة الحركات."
              actionLabel="جلسة تسوية جديدة"
              onAction={() => setIsCreateRecOpen(true)}
              icon={<FileSpreadsheet className="w-8 h-8" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                    <th className="py-3 px-4">رقم التسوية</th>
                    <th className="py-3 px-4">الحساب البنكي</th>
                    <th className="py-3 px-4">الفترة</th>
                    <th className="py-3 px-4">رصيد الكشف</th>
                    <th className="py-3 px-4">رصيد النظام</th>
                    <th className="py-3 px-4">الفرق غير المفسر</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">فتح</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reconciliations.map((rec) => {
                    const badge = REC_STATUS[rec.status] || REC_STATUS.draft;
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono font-bold">{rec.reconciliation_number}</td>
                        <td className="py-3.5 px-4 font-bold">
                          {rec.bank_name} — {rec.bank_account_name}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {String(rec.period_from).slice(0, 10)} → {String(rec.period_to).slice(0, 10)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold">
                          {Number(rec.statement_closing_balance).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold">
                          {Number(rec.book_closing_balance).toLocaleString()}
                        </td>
                        <td
                          className={`py-3.5 px-4 font-mono font-black ${
                            Math.abs(Number(rec.unreconciled_difference)) <= 0.01
                              ? 'text-emerald-700'
                              : 'text-rose-600'
                          }`}
                        >
                          {Number(rec.unreconciled_difference).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-left">
                          <button
                            type="button"
                            onClick={() => openWorkspace(rec.id)}
                            className="px-3 py-1.5 text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg"
                          >
                            المطابقة
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'imports' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">رقم الاستيراد</th>
                  <th className="py-3 px-4">الملف</th>
                  <th className="py-3 px-4">الحساب البنكي</th>
                  <th className="py-3 px-4">الفترة</th>
                  <th className="py-3 px-4 text-center">الإجمالي / المستورد / المكرر</th>
                  <th className="py-3 px-4">رصيد الإغلاق</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {imports.map((imp) => (
                  <tr key={imp.id}>
                    <td className="py-3 px-4 font-mono font-bold">{imp.import_number}</td>
                    <td className="py-3 px-4">{imp.file_name} ({imp.file_type.toUpperCase()})</td>
                    <td className="py-3 px-4 font-bold">{imp.bank_name} — {imp.bank_account_name}</td>
                    <td className="py-3 px-4 font-mono">
                      {String(imp.period_from).slice(0, 10)} → {String(imp.period_to).slice(0, 10)}
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      {imp.total_lines} / <span className="text-emerald-700 font-bold">{imp.imported_lines}</span> /{' '}
                      <span className="text-amber-600">{imp.skipped_duplicates}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold">{Number(imp.closing_balance).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-slate-600 font-bold">
                  <th className="py-3 px-4">التاريخ</th>
                  <th className="py-3 px-4">البيان</th>
                  <th className="py-3 px-4">المرجع</th>
                  <th className="py-3 px-4">مدين (سحب)</th>
                  <th className="py-3 px-4">دائن (إيداع)</th>
                  <th className="py-3 px-4">المطابق</th>
                  <th className="py-3 px-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statementLines.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 px-4 font-mono">{String(l.transaction_date).slice(0, 10)}</td>
                    <td className="py-3 px-4">{l.description || '—'}</td>
                    <td className="py-3 px-4 font-mono">{l.reference_number || '—'}</td>
                    <td className="py-3 px-4 font-mono text-rose-700">{Number(l.debit_amount).toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono text-emerald-700">{Number(l.credit_amount).toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono font-bold">{Number(l.matched_amount).toLocaleString()}</td>
                    <td className="py-3 px-4 font-bold">{l.match_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Import Statement */}
      <Modal isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} title="استيراد كشف حساب بنكي (CSV / Excel)">
        {modalError && <ErrorAlert error={modalError} className="mb-4" />}
        <form onSubmit={handleImportSubmit} className="space-y-4">
          <BankAccountSelect
            label="الحساب البنكي *"
            value={impBankId}
            onChange={(id) => setImpBankId(id)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">من تاريخ *</label>
              <input type="date" required value={impFrom} onChange={(e) => setImpFrom(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">إلى تاريخ *</label>
              <input type="date" required value={impTo} onChange={(e) => setImpTo(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الرصيد الافتتاحي بالكشف</label>
              <input type="number" step="0.01" value={impOpenBal} onChange={(e) => setImpOpenBal(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الرصيد الختامي بالكشف</label>
              <input type="number" step="0.01" value={impCloseBal} onChange={(e) => setImpCloseBal(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملف الكشف (CSV / XLSX / XLS) *</label>
            <input
              type="file"
              required
              accept=".csv,.xlsx,.xls"
              onChange={(e) => setImpFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-slate-300 p-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsImportOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={modalLoading} className="px-5 py-2 text-xs font-bold text-white bg-teal-600 rounded-xl">
              {modalLoading ? 'جاري الاستيراد...' : 'استيراد الملف'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create Reconciliation */}
      <Modal isOpen={isCreateRecOpen} onClose={() => setIsCreateRecOpen(false)} title="إنشاء جلسة تسوية بنكية">
        {modalError && <ErrorAlert error={modalError} className="mb-4" />}
        <form onSubmit={handleCreateRec} className="space-y-4">
          <BankAccountSelect
            label="الحساب البنكي *"
            value={recBankId}
            onChange={(id) => setRecBankId(id)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">بداية الفترة *</label>
              <input type="date" required value={recFrom} onChange={(e) => setRecFrom(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نهاية الفترة *</label>
              <input type="date" required value={recTo} onChange={(e) => setRecTo(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رصيد بداية الكشف</label>
              <input type="number" step="0.01" value={recStmtOpen} onChange={(e) => setRecStmtOpen(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رصيد نهاية الكشف *</label>
              <input type="number" step="0.01" required value={recStmtClose} onChange={(e) => setRecStmtClose(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono font-bold" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
            <textarea rows={2} value={recNotes} onChange={(e) => setRecNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateRecOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={modalLoading} className="px-5 py-2 text-xs font-bold text-white bg-teal-600 rounded-xl">
              {modalLoading ? 'جاري الإنشاء...' : 'بدء التسوية'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Reconciliation Matching Workspace */}
      {activeRec && (
        <Modal
          isOpen={!!activeRec}
          onClose={() => setActiveRec(null)}
          title={`جلسة التسوية: ${activeRec.reconciliation_number} — ${activeRec.bank_name}`}
          maxWidth="6xl"
        >
          <div className="space-y-4">
            {wsError && <ErrorAlert error={wsError} />}

            {/* Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block">رصيد الكشف</span>
                <span className="font-mono font-black">{Number(activeRec.statement_closing_balance).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 block">رصيد النظام</span>
                <span className="font-mono font-black">{Number(activeRec.book_closing_balance).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 block">الفرق الإجمالي</span>
                <span className="font-mono font-bold">{Number(activeRec.difference_amount).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 block">الفرق غير المفسر</span>
                <span className={`font-mono font-black ${Math.abs(Number(activeRec.unreconciled_difference)) <= 0.01 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {Number(activeRec.unreconciled_difference).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                {activeRec.status !== 'approved' && (
                  <>
                    <button
                      type="button"
                      disabled={wsLoading}
                      onClick={handleAutoMatch}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> مطابقة آلية
                    </button>
                    <button
                      type="button"
                      disabled={wsLoading}
                      onClick={handleApproveRec}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> اعتماد
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Manual Match Bar */}
            {activeRec.status !== 'approved' && (
              <div className="flex flex-wrap items-end gap-3 p-3 rounded-xl bg-teal-50/60 border border-teal-200 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">مبلغ المطابقة (كلي أو جزئي)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={matchAmount}
                    onChange={(e) => setMatchAmount(e.target.value)}
                    className="w-36 rounded-lg border border-slate-300 bg-white p-1.5 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">نوع المطابقة</label>
                  <select
                    value={matchType}
                    onChange={(e) => setMatchType(e.target.value as any)}
                    className="rounded-lg border border-slate-300 bg-white p-1.5"
                  >
                    <option value="exact">مطابقة كاملة (1:1)</option>
                    <option value="partial">مطابقة جزئية</option>
                    <option value="one_to_many">سطر كشف مقابل عدة حركات</option>
                    <option value="many_to_one">عدة سطور مقابل حركة واحدة</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={wsLoading}
                  onClick={handleManualMatch}
                  className="inline-flex items-center gap-1 px-4 py-1.5 font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-lg"
                >
                  <Link2 className="w-3.5 h-3.5" /> ربط ومطابقة المحدد
                </button>
              </div>
            )}

            {/* Side-by-side Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Statement Lines */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-2.5 bg-slate-100 text-xs font-black text-slate-800">
                  سطور كشف البنك غير المطابقة ({wsStmtLines.length})
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {wsStmtLines.map((l) => {
                    const rem = Number(l.remaining_amount ?? (Math.max(l.debit_amount, l.credit_amount) - l.matched_amount));
                    const selected = selStmtLineId === l.id;
                    return (
                      <div
                        key={l.id}
                        onClick={() => {
                          setSelStmtLineId(selected ? null : l.id);
                          if (!selected && !matchAmount) setMatchAmount(String(rem));
                        }}
                        className={`p-2.5 cursor-pointer flex items-center justify-between ${
                          selected ? 'bg-teal-50 border-r-4 border-teal-600' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-slate-800">{l.description || '—'}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {String(l.transaction_date).slice(0, 10)} {l.reference_number ? `• ${l.reference_number}` : ''}
                          </div>
                        </div>
                        <div className="text-left font-mono">
                          <div className={l.credit_amount > 0 ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                            {l.credit_amount > 0 ? `+${l.credit_amount}` : `-${l.debit_amount}`}
                          </div>
                          <div className="text-[10px] text-slate-500">متبقي: {rem}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Book Transactions */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-2.5 bg-slate-100 text-xs font-black text-slate-800">
                  حركات النظام المرحلة ({wsBookTxs.length})
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {wsBookTxs.map((tx) => {
                    const selected = selBookTxId === tx.id;
                    return (
                      <div
                        key={tx.id}
                        onClick={() => {
                          setSelBookTxId(selected ? null : tx.id);
                          if (!selected && !matchAmount) setMatchAmount(String(tx.amount));
                        }}
                        className={`p-2.5 cursor-pointer flex items-center justify-between ${
                          selected ? 'bg-indigo-50 border-r-4 border-indigo-600' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-slate-800">{tx.transaction_number} — {tx.description || tx.transaction_type}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {String(tx.transaction_date).slice(0, 10)} {tx.reference_number ? `• ${tx.reference_number}` : ''}
                          </div>
                        </div>
                        <div className={`font-mono font-bold ${tx.direction === 'in' ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {tx.direction === 'in' ? `+${tx.amount}` : `-${tx.amount}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Matched Items */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-2.5 bg-slate-50 text-xs font-black text-slate-800">
                بنود المطابقة المسجلة ({activeRec.items?.length || 0})
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                {(activeRec.items || []).map((item) => (
                  <div key={item.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold">{item.statement_description || 'بند تسوية'}</span>
                      <span className="mx-2 text-slate-400">↔</span>
                      <span className="font-mono font-bold text-indigo-700">{item.book_transaction_number || '—'}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-emerald-700">
                        {Number(item.matched_amount).toLocaleString()}
                      </span>
                      {activeRec.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleUnmatch(item.id)}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          title="فك المطابقة"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default BankReconciliationsPage;