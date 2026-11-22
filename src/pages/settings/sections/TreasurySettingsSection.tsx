// pages/settings/sections/TreasurySettingsSection.tsx
import React, { useState, useEffect } from 'react';
import {
  Landmark,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Hash,
} from 'lucide-react';
import { settingsApi } from '../../../api/settingsApi';
import { useAuth } from '../../../context/AuthContext';

export const TreasurySettingsSection: React.FC = () => {
  const { hasPermission } = useAuth();

  const [cashTransferPrefix, setCashTransferPrefix] = useState('CTR-');
  const [cashShiftPrefix, setCashShiftPrefix] = useState('SHF-');
  const [bankTxPrefix, setBankTxPrefix] = useState('BNK-');
  const [chequePrefix, setChequePrefix] = useState('CHQ-');
  const [statementImportPrefix, setStatementImportPrefix] = useState('BSI-');
  const [reconciliationPrefix, setReconciliationPrefix] = useState('BRC-');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const all = await settingsApi.getAll();
      setCashTransferPrefix(all.numbering_cash_transfer_prefix ?? 'CTR-');
      setCashShiftPrefix(all.numbering_cash_shift_prefix ?? 'SHF-');
      setBankTxPrefix(all.numbering_bank_transaction_prefix ?? 'BNK-');
      setChequePrefix(all.numbering_cheque_prefix ?? 'CHQ-');
      setStatementImportPrefix(all.numbering_bank_statement_import_prefix ?? 'BSI-');
      setReconciliationPrefix(all.numbering_bank_reconciliation_prefix ?? 'BRC-');
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل إعدادات البنوك والصناديق');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await settingsApi.updateMany({
        numbering_cash_transfer_prefix: cashTransferPrefix.trim() || 'CTR-',
        numbering_cash_shift_prefix: cashShiftPrefix.trim() || 'SHF-',
        numbering_bank_transaction_prefix: bankTxPrefix.trim() || 'BNK-',
        numbering_cheque_prefix: chequePrefix.trim() || 'CHQ-',
        numbering_bank_statement_import_prefix: statementImportPrefix.trim() || 'BSI-',
        numbering_bank_reconciliation_prefix: reconciliationPrefix.trim() || 'BRC-',
      });
      setSuccess('تم حفظ إعدادات البنوك والصناديق بنجاح');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err?.message || 'فشل حفظ الإعدادات');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-5 h-5 text-emerald-600 animate-spin" />
      </div>
    );
  }

  const fields = [
    { label: 'بادئة التحويلات المالية', value: cashTransferPrefix, setter: setCashTransferPrefix },
    { label: 'بادئة ورديات الصناديق', value: cashShiftPrefix, setter: setCashShiftPrefix },
    { label: 'بادئة الحركات البنكية', value: bankTxPrefix, setter: setBankTxPrefix },
    { label: 'بادئة الشيكات', value: chequePrefix, setter: setChequePrefix },
    { label: 'بادئة استيراد كشوفات البنك', value: statementImportPrefix, setter: setStatementImportPrefix },
    { label: 'بادئة التسويات البنكية', value: reconciliationPrefix, setter: setReconciliationPrefix },
  ];

  return (
    <div dir="rtl" className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-emerald-600" />
            إعدادات البنوك والصناديق
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            تخصيص بادئات الترقيم التلقائي لمستندات وحدة البنوك والصناديق
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" /> تحديث
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Hash className="w-4 h-4 text-emerald-600" />
          <h4 className="text-xs font-black text-slate-900">بادئات الترقيم</h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {fields.map((f) => (
            <div key={f.label}>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {f.label}
              </label>
              <input
                type="text"
                maxLength={10}
                value={f.value}
                onChange={(e) => f.setter(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono uppercase"
              />
              <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                مثال: {f.value}00001
              </span>
            </div>
          ))}
        </div>
      </div>

      {hasPermission('settings.update') && (
        <div className="flex justify-end pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-xs disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
          </button>
        </div>
      )}
    </div>
  );
};