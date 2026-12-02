// pages/purchaseRequests/constants.ts
import type {
  PurchaseRequestStatus,
  PurchaseRequestPriority,
} from '../../types/purchaseRequests';

export const STATUS_OPTIONS: { value: PurchaseRequestStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'جميع الحالات' },
  { value: 'draft', label: 'مسودة' },
  { value: 'pending_approval', label: 'بانتظار الاعتماد' },
  { value: 'approved', label: 'معتمد' },
  { value: 'returned_for_edit', label: 'معاد للتعديل' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'rfq_created', label: 'تم إنشاء RFQ' },
  { value: 'partially_ordered', label: 'مُطلب جزئياً' },
  { value: 'ordered', label: 'تم الطلب' },
  { value: 'closed', label: 'مغلق' },
  { value: 'cancelled', label: 'ملغى' },
];

export const PRIORITY_OPTIONS: { value: PurchaseRequestPriority; label: string }[] = [
  { value: 'low', label: 'منخفضة' },
  { value: 'normal', label: 'عادية' },
  { value: 'high', label: 'عالية' },
  { value: 'urgent', label: 'عاجلة' },
];

export const STATUS_COLORS: Record<PurchaseRequestStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  returned_for_edit: 'bg-orange-50 text-orange-700 border-orange-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  rfq_created: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  partially_ordered: 'bg-blue-50 text-blue-700 border-blue-200',
  ordered: 'bg-teal-50 text-teal-700 border-teal-200',
  closed: 'bg-slate-200 text-slate-800 border-slate-300',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-300',
};

export const PRIORITY_COLORS: Record<PurchaseRequestPriority, string> = {
  low: 'bg-slate-100 text-slate-600',
  normal: 'bg-blue-50 text-blue-700',
  high: 'bg-orange-50 text-orange-700',
  urgent: 'bg-rose-50 text-rose-700',
};