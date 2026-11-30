// components/common/FiscalPeriodBadge.tsx
// ═══════════════════════════════════════════════════════════════════════════
// FiscalPeriodBadge — شارة تُظهر حالة الفترة المحاسبية الحالية
// ═══════════════════════════════════════════════════════════════════════════
import React, { useEffect, useState } from 'react';
import { Lock, Unlock, AlertTriangle, Calendar } from 'lucide-react';
import { fiscalPeriodsApi } from '../../api/fiscalPeriodsApi';
import { AccountingPeriod } from '../../types/fiscalPeriods';

interface Props {
  /** تاريخ للتحقق (افتراضياً اليوم) */
  date?: string;
  /** إظهار اسم الفترة بجانب الشارة */
  showName?: boolean;
  className?: string;
}

export const FiscalPeriodBadge: React.FC<Props> = ({
  date,
  showName = false,
  className = '',
}) => {
  const [period, setPeriod] = useState<AccountingPeriod | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const years = await fiscalPeriodsApi.listYears();
        const checkDate = date || new Date().toISOString().slice(0, 10);
        // ابحث عن الفترة التي تحتوي التاريخ
        let found: AccountingPeriod | null = null;
        for (const y of years) {
          if (y.periods) {
            found = y.periods.find(
              (p) => checkDate >= p.start_date && checkDate <= p.end_date
            ) || null;
            if (found) break;
          }
        }
        if (!cancelled) setPeriod(found);
      } catch {
        if (!cancelled) setPeriod(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [date]);

  if (loading) {
    return (
      <span className={`inline-flex items-center gap-1 text-[10px] text-slate-400 ${className}`}>
        <Calendar className="w-3 h-3" /> ...
      </span>
    );
  }

  if (!period) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 ${className}`}
      >
        <Calendar className="w-3 h-3" /> لا فترة
      </span>
    );
  }

  const config = {
    open: {
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <Unlock className="w-3 h-3" />,
      label: 'مفتوحة',
    },
    locked: {
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: <Lock className="w-3 h-3" />,
      label: 'مقفلة',
    },
    closed: {
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: <AlertTriangle className="w-3 h-3" />,
      label: 'مغلقة',
    },
  }[period.status];

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${config.cls} ${className}`}
      title={`${period.name} (${period.start_date} → ${period.end_date})`}
    >
      {config.icon}
      {showName ? period.name : config.label}
    </span>
  );
};