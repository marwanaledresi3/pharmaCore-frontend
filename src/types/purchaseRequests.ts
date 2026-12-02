// types/purchaseRequests.ts

export type PurchaseRequestStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'returned_for_edit'
  | 'rejected'
  | 'rfq_created'
  | 'partially_ordered'
  | 'ordered'
  | 'closed'
  | 'cancelled';

export type PurchaseRequestPriority = 'low' | 'normal' | 'high' | 'urgent';

export const PURCHASE_REQUEST_STATUS_LABELS: Record<PurchaseRequestStatus, string> = {
  draft: 'مسودة',
  pending_approval: 'بانتظار الاعتماد',
  approved: 'معتمد',
  returned_for_edit: 'معاد للتعديل',
  rejected: 'مرفوض',
  rfq_created: 'تم إنشاء RFQ',
  partially_ordered: 'مُطلب جزئياً',
  ordered: 'تم الطلب',
  closed: 'مغلق',
  cancelled: 'ملغى',
};

export const PURCHASE_REQUEST_PRIORITY_LABELS: Record<PurchaseRequestPriority, string> = {
  low: 'منخفضة',
  normal: 'عادية',
  high: 'عالية',
  urgent: 'عاجلة',
};

export interface PurchaseRequestItem {
  id: string;
  company_id: string;
  purchase_request_id: string;
  product_id: string | null;
  product_name?: string | null;
  product_sku?: string | null;
  description: string;
  unit_id: string | null;
  unit_name?: string | null;
  unit_symbol?: string | null;
  conversion_factor: number;
  requested_quantity: number;
  ordered_quantity: number;
  estimated_unit_price: number;
  estimated_line_total: number;
  cost_center_id: string | null;
  cost_center_name?: string | null;
  notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PurchaseRequest {
  id: string;
  company_id: string;
  request_number: string;
  request_date: string;
  required_date: string | null;
  branch_id: string | null;
  branch_name?: string | null;
  department_id: string | null;
  department_name?: string | null;
  warehouse_id: string | null;
  warehouse_name?: string | null;
  cost_center_id: string | null;
  cost_center_name?: string | null;
  project_id: string | null;
  project_number?: string | null;
  project_name?: string | null;
  requested_by: string;
  requested_by_name?: string | null;
  priority: PurchaseRequestPriority;
  estimated_total: number;
  currency_id: string;
  currency_code?: string | null;
  currency_symbol?: string | null;
  purpose: string | null;
  notes: string | null;
  status: PurchaseRequestStatus;
  approval_request_id: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_reason: string | null;
  created_at: string;
  updated_at: string;
  items?: PurchaseRequestItem[];
}

export interface CreatePurchaseRequestItemPayload {
  product_id?: string | null;
  description: string;
  unit_id?: string | null;
  conversion_factor?: number;
  requested_quantity: number;
  estimated_unit_price?: number;
  cost_center_id?: string | null;
  notes?: string | null;
}

export interface CreatePurchaseRequestPayload {
  currency_id: string;
  request_date?: string;
  required_date?: string | null;
  branch_id?: string | null;
  department_id?: string | null;
  warehouse_id?: string | null;
  cost_center_id?: string | null;
  project_id?: string | null;
  priority?: PurchaseRequestPriority;
  purpose?: string | null;
  notes?: string | null;
  items: CreatePurchaseRequestItemPayload[];
}

export interface ListPurchaseRequestsParams {
  status?: PurchaseRequestStatus;
  priority?: PurchaseRequestPriority;
  branch_id?: string;
  department_id?: string;
  project_id?: string;
  requested_by?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ConvertToRfqPayload {
  rfq_date?: string;
  submission_deadline?: string | null;
  title?: string;
  terms?: string | null;
  notes?: string | null;
}