// pages/settings/hooks/useModuleSettings.ts
import { useState, useEffect, useCallback } from 'react';
import { settingsApi } from '../../../api/settingsApi';
import { useAuth } from '../../../context/AuthContext';

/**
 * Hook موحّد لأقسام إعدادات الوحدات (CRM / POS / Budgeting).
 * يحمّل كل الإعدادات مرة واحدة، ويحفظ فقط المفاتيح المسموحة للقسم.
 */
export function useModuleSettings(allowedKeys: string[]) {
  const { hasPermission, isOwner } = useAuth();
  const canManage = isOwner || hasPermission('companies.manage');

  const [values, setValues] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // settingsApi.getAll يرجع كائن key → value (نفس نمط باقي الأقسام)
      const all: any = await settingsApi.getAll();
      const flat = all?.data || all || {};
      const picked: Record<string, any> = {};
      for (const k of allowedKeys) {
        if (flat[k] !== undefined) picked[k] = flat[k];
      }
      setValues(picked);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل الإعدادات');
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setValue = (key: string, value: any) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const save = async (defaults: Record<string, any> = {}) => {
    if (!canManage) return;
    setIsSaving(true);
    setError(null);
    try {
      // دمج القيم الافتراضية للمفاتيح غير الموجودة + تنظيف undefined
      const merged: Record<string, any> = { ...defaults, ...values };
      const updates: Record<string, any> = {};
      for (const k of allowedKeys) {
        if (merged[k] !== undefined) updates[k] = merged[k];
      }
      await settingsApi.updateMany(updates);
      showToast('تم حفظ الإعدادات بنجاح');
    } catch (err: any) {
      setError(err?.message || 'فشل حفظ الإعدادات');
    } finally {
      setIsSaving(false);
    }
  };

  return {
    values,
    setValue,
    save,
    load,
    isLoading,
    isSaving,
    error,
    successMsg,
    canManage,
  };
}