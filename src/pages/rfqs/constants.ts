// pages/rfqs/constants.ts
import type { RfqStatus, RfqQuoteStatus } from '../../types/rfqs';

export const RFQ_STATUS_OPTIONS: { value: RfqStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'جميع الحالات' },
  { value: 'draft', label: 'مسودة' },
  { value: 'sent', label: 'مُرسل للموردين' },
  { value: 'evaluating', label: 'قيد التقييم' },
  { value: 'awarded', label: 'تمت الترسية' },
  { value: 'closed', label: 'مغلق' },
  { value: 'cancelled', label: 'ملغى' },
];

export const RFQ_STATUS_COLORS: Record<RfqStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  sent: 'bg-blue-50 text-blue-700 border-blue-200',
  evaluating: 'bg-amber-50 text-amber-700 border-amber-200',
  awarded: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-200 text-slate-800 border-slate-300',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-300',
};

export const QUOTE_STATUS_COLORS: Record<RfqQuoteStatus, string> = {
  invited: 'bg-slate-100 text-slate-700',
  received: 'bg-blue-50 text-blue-700',
  shortlisted: 'bg-indigo-50 text-indigo-700',
  awarded: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-800',
  declined: 'bg-slate-200 text-slate-700',
};