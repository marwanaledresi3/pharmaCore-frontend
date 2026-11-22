// components/common/BankAccountSelect.tsx
import React, { useEffect, useState } from 'react';
import { Landmark } from 'lucide-react';
import { bankAccountsApi } from '../../api/bankAccountsApi';
import { BankAccount } from '../../types/treasury';

interface BankAccountSelectProps {
  value: string | null;
  onChange: (bankAccountId: string | null, account?: BankAccount) => void;
  label?: string;
  branchId?: string | null;
  excludeId?: string | null;
  required?: boolean;
  disabled?: boolean;
  showBalance?: boolean;
  className?: string;
}

export const BankAccountSelect: React.FC<BankAccountSelectProps> = ({
  value,
  onChange,
  label = 'الحساب البنكي',
  branchId = null,
  excludeId = null,
  required = false,
  disabled = false,
  showBalance = true,
  className = '',
}) => {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const res = await bankAccountsApi.list({
          is_active: true,
          branch_id: branchId || undefined,
          limit: 100,
        });
        if (!mounted) return;
        const filtered = (res.items || []).filter((a) => a.id !== excludeId);
        setAccounts(filtered);

        if (!value && filtered.length > 0 && required) {
          const def = filtered.find((a) => a.is_default) || filtered[0];
          if (def) onChange(def.id, def);
        }
      } catch {
        if (mounted) setAccounts([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [branchId, excludeId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={className}>
      {label && (
        <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
          <Landmark className="w-3.5 h-3.5 text-blue-600" />
          <span>{label}</span>
        </label>
      )}
      <select
        value={value || ''}
        required={required}
        disabled={disabled || loading}
        onChange={(e) => {
          const id = e.target.value || null;
          const found = accounts.find((a) => a.id === id);
          onChange(id, found);
        }}
        className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none disabled:bg-slate-100"
      >
        <option value="">
          {loading ? 'جاري تحميل الحسابات البنكية...' : '-- اختر الحساب البنكي --'}
        </option>
        {accounts.map((acc) => (
          <option key={acc.id} value={acc.id}>
            {acc.bank_name} — {acc.account_name} ({acc.account_number})
            {showBalance
              ? ` | الرصيد: ${Number(acc.current_balance ?? acc.opening_balance ?? 0).toLocaleString()} ${acc.currency_symbol || acc.currency_code || ''}`
              : ''}
          </option>
        ))}
      </select>
    </div>
  );
};