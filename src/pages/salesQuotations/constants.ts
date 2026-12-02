// pages/salesQuotations/constants.ts
import type { SalesQuotationStatus } from '../../types/salesQuotations';

export const SALES_QUOTATION_STATUS_OPTIONS: {
  value: SalesQuotationStatus | 'all';
  label: string;
}[] = [
  { value: 'all', label: 'جميع الحالات' },
  { value: 'draft', label: 'مسودة' },
  { value: 'pending_approval', label: 'بانتظار الاعتماد' },
  { value: 'approved', label: 'معتمد' },
  { value: 'returned_for_edit', label: 'معاد للتعديل' },
  { value: 'sent', label: 'مُرسل للعميل' },
  { value: 'accepted', label: 'مقبول من العميل' },
  { value: 'converted', label: 'محوّل لأمر بيع' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'expired', label: 'منتهي الصلاحية' },
  { value: 'cancelled', label: 'ملغى' },
];

export const SALES_QUOTATION_STATUS_COLORS: Record<SalesQuotationStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  returned_for_edit: 'bg-orange-50 text-orange-700 border-orange-200',
  sent: 'bg-blue-50 text-blue-700 border-blue-200',
  accepted: 'bg-teal-50 text-teal-700 border-teal-200',
  converted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  expired: 'bg-slate-200 text-slate-700 border-slate-300',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-300',
};