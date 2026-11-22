// pages/settings/sections/ApprovalsSettingsSection.tsx
import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Hash,
} from 'lucide-react';
import { settingsApi } from '../../../api/settingsApi';
import { useAuth } from '../../../context/AuthContext';

export const ApprovalsSettingsSection: React.FC = () => {
  const { hasPermission } = useAuth();

  const [approvalsEnabled, setApprovalsEnabled] = useState(true);
  const [approvalPrefix, setApprovalPrefix] = useState('APR-');
  const [customReqPrefix, setCustomReqPrefix] = useState('REQ-');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const all = await settingsApi.getAll();
      setApprovalsEnabled(all.approvals_enabled ?? true);
      setApprovalPrefix(all.numbering_approval_request_prefix ?? 'APR-');
      setCustomReqPrefix(all.numbering_custom_request_prefix ?? 'REQ-');
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل إعدادات الموافقات');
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
        approvals_enabled: approvalsEnabled,
        numbering_approval_request_prefix: approvalPrefix.trim() || 'APR-',
        numbering_custom_request_prefix: customReqPrefix.trim() || 'REQ-',
      });
      setSuccess('تم حفظ إعدادات الموافقات والاعتمادات بنجاح');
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

  return (
    <div dir="rtl" className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black text-slate-900">إعدادات الموافقات والاعتمادات</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            تفعيل محرك الموافقات المركزي وتخصيص بادئات الترقيم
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

      {/* تفعيل المحرك */}
      <div className="p-4 rounded-xl bg-gradient-to-l from-emerald-50 to-white border border-emerald-200">
        <label className="flex items-center justify-between cursor-pointer">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-sm font-black text-slate-900">
                تفعيل نظام الموافقات والاعتمادات المركزي
              </span>
              <span className="block text-[10px] text-slate-500 mt-0.5">
                عند التعطيل، تمر المستندات مباشرة دون إيقافها في مسارات الموافقات
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={approvalsEnabled}
            onChange={(e) => setApprovalsEnabled(e.target.checked)}
            className="rounded text-emerald-600 focus:ring-emerald-500 h-5 w-5 shrink-0"
          />
        </label>
      </div>

      {/* بادئات الترقيم */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Hash className="w-4 h-4 text-emerald-600" />
          <h4 className="text-xs font-black text-slate-900">بادئات ترقيم الطلبات</h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              بادئة طلبات الموافقة
            </label>
            <input
              type="text"
              maxLength={10}
              value={approvalPrefix}
              onChange={(e) => setApprovalPrefix(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono uppercase"
            />
            <span className="text-[10px] text-slate-400 font-mono mt-1 block">
              مثال: {approvalPrefix}00001
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              بادئة الطلبات الإدارية الخاصة
            </label>
            <input
              type="text"
              maxLength={10}
              value={customReqPrefix}
              onChange={(e) => setCustomReqPrefix(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono uppercase"
            />
            <span className="text-[10px] text-slate-400 font-mono mt-1 block">
              مثال: {customReqPrefix}00001
            </span>
          </div>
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