// pages/paymentGroups/constants.ts
import type {
  PaymentGroupStatus,
  PaymentGroupDirection,
  PaymentMethod,
} from '../../types/paymentGroups';

export const PG_STATUS_OPTIONS: { value: PaymentGroupStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'draft', label: 'مسودة' },
  { value: 'confirmed', label: 'معتمدة' },
  { value: 'cancelled', label: 'ملغية' },
];

export const PG_STATUS_LABELS: Record<PaymentGroupStatus, string> = {
  draft: 'مسودة',
  confirmed: 'معتمدة',
  cancelled: 'ملغية',
};

export const PG_STATUS_COLORS: Record<PaymentGroupStatus, string> = {
  draft: 'bg-amber-100 text-amber-700 border-amber-200',
  confirmed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-100 text-rose-700 border-rose-200',
};

export const PG_DIRECTION_LABELS: Record<PaymentGroupDirection, string> = {
  in: 'تحصيل (قبض)',
  out: 'صرف',
};

export const PG_DIRECTION_COLORS: Record<PaymentGroupDirection, string> = {
  in: 'bg-blue-100 text-blue-700 border-blue-200',
  out: 'bg-purple-100 text-purple-700 border-purple-200',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'نقدي',
  bank: 'تحويل بنكي',
  cheque: 'شيك',
  card: 'بطاقة',
  wallet: 'محفظة إلكترونية',
  credit_balance: 'رصيد مقدم',
};

export const PAYMENT_METHOD_COLORS: Record<PaymentMethod, string> = {
  cash: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  bank: 'bg-blue-50 text-blue-700 border-blue-200',
  cheque: 'bg-amber-50 text-amber-700 border-amber-200',
  card: 'bg-violet-50 text-violet-700 border-violet-200',
  wallet: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  credit_balance: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const PAYMENT_METHODS: PaymentMethod[] = [
  'cash',
  'bank',
  'cheque',
  'card',
  'wallet',
  'credit_balance',
];

export const ALLOCATION_STATUS_LABELS: Record<string, string> = {
  active: 'نشط',
  reversed: 'معكوس',
};

export const ALLOCATION_STATUS_COLORS: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  reversed: 'bg-rose-100 text-rose-700 border-rose-200',
};

// helper لعرض المبلغ بصيغة منسقة
export const fmt = (n: number | string | null | undefined): string => {
  const num = Number(n || 0);
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
