import React, { useState, useMemo } from 'react';
import { ShieldAlert, AlertTriangle, Info, CheckCircle2, Pill } from 'lucide-react';
import { Modal } from '../common/Modal';
import { PharmaCheckResult, PharmaSeverity } from '../../api/pharmaApi';

const SEV: Record<PharmaSeverity, { label: string; cls: string; icon: React.ReactNode }> = {
  contraindicated: { label: 'ممنوع', cls: 'bg-rose-100 text-rose-800 border-rose-300', icon: <ShieldAlert className="w-4 h-4" /> },
  major:           { label: 'خطير',  cls: 'bg-orange-100 text-orange-800 border-orange-300', icon: <AlertTriangle className="w-4 h-4" /> },
  moderate:        { label: 'متوسط', cls: 'bg-amber-50 text-amber-800 border-amber-200', icon: <AlertTriangle className="w-4 h-4" /> },
  minor:           { label: 'بسيط',  cls: 'bg-blue-50 text-blue-700 border-blue-200', icon: <Info className="w-4 h-4" /> },
  unknown:         { label: 'غير محدد', cls: 'bg-slate-50 text-slate-700 border-slate-200', icon: <Info className="w-4 h-4" /> },
};

interface Props {
  isOpen: boolean;
  result: PharmaCheckResult | null;
  canOverride: boolean;
  onCancel: () => void;
  onProceed: (override?: { check_id: string; reason: string; ack_keys: string[] }) => void;
}

export const InteractionAlertModal: React.FC<Props> = ({ isOpen, result, canOverride, onCancel, onProceed }) => {
  const [acks, setAcks] = useState<Record<string, boolean>>({});
  const [reason, setReason] = useState('');

  const blocking = useMemo(() => (result?.alerts || []).filter(a => a.blocking), [result]);
  const others   = useMemo(() => (result?.alerts || []).filter(a => !a.blocking), [result]);
  const hasNonOverridableBlocking = blocking.some(a => Boolean(a.prescription_issue));
  const allAcked = blocking.every(a => acks[a.alert_key]);
  const canProceed = !blocking.length ||
    (!hasNonOverridableBlocking && canOverride && allAcked && reason.trim().length >= 10);

  if (!result) return null;

  return (
    <Modal isOpen={isOpen} onClose={onCancel} title="فحص السلامة الدوائية" maxWidth="3xl">
      <div dir="rtl" className="space-y-4">
        {(result.summary.unmapped_count || 0) > 0 && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] font-bold text-amber-800">
            ⚠️ {result.summary.unmapped_count} منتج بدون مادة فعالة مرتبطة — لم يُفحص بالكامل.
          </div>
        )}

        {blocking.length > 0 && (
          <div className="rounded-xl bg-rose-50 border border-rose-300 p-3">
            <div className="flex items-center gap-2 text-sm font-black text-rose-800">
              <ShieldAlert className="w-5 h-5" />
              {blocking.length} تنبيه مانع — يلزم حل التنبيهات قبل إتمام الصرف
            </div>
          </div>
        )}

        <div className="max-h-[45vh] overflow-y-auto space-y-2">
          {[...blocking, ...others].map(a => (
            <div key={a.alert_key} className={`rounded-xl border p-3 ${SEV[a.severity].cls}`}>
              <div className="flex items-start gap-2">
                {SEV[a.severity].icon}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black">{a.title}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-white/70">
                      {SEV[a.severity].label}
                    </span>
                  </div>
                  <div className="text-[11px] mt-1 opacity-90">
                    <Pill className="w-3 h-3 inline ml-1" />
                    {a.name_a}{a.name_b ? ` ⟷ ${a.name_b}` : ''}
                  </div>
                  {a.detail && <p className="text-[11px] mt-1 leading-relaxed">{a.detail}</p>}
                  {a.blocking && canOverride && !a.prescription_issue && (
                    <label className="mt-2 flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                      <input type="checkbox" checked={!!acks[a.alert_key]}
                        onChange={e => setAcks(p => ({ ...p, [a.alert_key]: e.target.checked }))} />
                      أقرّ بالاطلاع على هذا التحذير وأتحمّل المسؤولية الصيدلانية
                    </label>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {blocking.length > 0 && canOverride && !hasNonOverridableBlocking && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              سبب التجاوز (إلزامي — 10 أحرف على الأقل) *
            </label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2}
              placeholder="مثال: المريض يتابع مع طبيب مختص والجرعة معدّلة مع مراقبة INR أسبوعياً"
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
          </div>
        )}

        {hasNonOverridableBlocking && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-[11px] font-bold text-rose-800">
            لا يمكن تجاوز اشتراط الوصفة. اختر وصفة صالحة تغطي المنتج والكمية المطلوبة.
          </div>
        )}

        {blocking.length > 0 && !canOverride && !hasNonOverridableBlocking && (
          <div className="rounded-xl bg-slate-100 p-3 text-[11px] font-bold text-slate-700">
            لا تملك صلاحية التجاوز. استدعِ الصيدلي المسؤول.
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button onClick={onCancel} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
            رجوع للسلة
          </button>
          <button disabled={!canProceed}
            onClick={() => onProceed(blocking.length ? {
              check_id: result.check_id!, reason: reason.trim(),
              ack_keys: blocking.map(a => a.alert_key),
            } : undefined)}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl disabled:opacity-40">
            <CheckCircle2 className="w-4 h-4" />
            {hasNonOverridableBlocking
              ? 'لا يمكن تجاوز اشتراط الوصفة'
              : blocking.length ? 'تجاوز وإتمام الصرف' : 'متابعة الصرف'}
          </button>
        </div>
      </div>
    </Modal>
  );
};