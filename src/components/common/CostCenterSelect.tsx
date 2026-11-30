// components/common/CostCenterSelect.tsx
import React, { useEffect, useState } from 'react';
import { costCentersApi } from '../../api/costCentersApi';
import type { CostCenter } from '../../types/costCenters';
import { useAuth } from '../../context/AuthContext';

interface CostCenterSelectProps {
  value: string | null | undefined;
  onChange: (id: string | null, item?: CostCenter | null) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  postableOnly?: boolean;
}

export const CostCenterSelect: React.FC<CostCenterSelectProps> = ({
  value,
  onChange,
  label,
  placeholder = 'بدون مركز تكلفة (عام)',
  required = false,
  disabled = false,
  className = '',
  postableOnly = true,
}) => {
  const auth = useAuth() as any;
  const enabledModules: string[] =
    auth?.enabledModules || auth?.user?.enabled_modules || [];
  const isModuleEnabled = enabledModules.length === 0 || enabledModules.includes('cost_centers');

  const [items, setItems] = useState<CostCenter[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isModuleEnabled) return;
    let cancelled = false;
    setLoading(true);
    costCentersApi
      .list({ is_postable: postableOnly, is_active: true })
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isModuleEnabled, postableOnly]);

  if (!isModuleEnabled) return null;

  return (
    <div className={className}>
      {label && (
        <label className="block text-xs font-bold text-slate-700 mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <select
        value={value || ''}
        required={required}
        disabled={disabled || loading}
        onChange={(e) => {
          const id = e.target.value || null;
          const found = items.find((i) => i.id === id) || null;
          onChange(id, found);
        }}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none disabled:bg-slate-100"
      >
        <option value="">{loading ? 'جاري التحميل...' : placeholder}</option>
        {items.map((cc) => (
          <option key={cc.id} value={cc.id}>
            {cc.code} — {cc.name}
          </option>
        ))}
      </select>
    </div>
  );
};