// types/salesQuotations.ts

export type SalesQuotationStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'returned_for_edit'
  | 'sent'
  | 'accepted'
  | 'converted'
  | 'rejected'
  | 'expired'
  | 'cancelled';

export const SALES_QUOTATION_STATUS_LABELS: Record<SalesQuotationStatus, string> = {
  draft: 'مسودة',
  pending_approval: 'بانتظار الاعتماد',
  approved: 'معتمد',
  returned_for_edit: 'معاد للتعديل',
  sent: 'مُرسل للعميل',
  accepted: 'مقبول من العميل',
  converted: 'محوّل لأمر بيع',
  rejected: 'مرفوض',
  expired: 'منتهي الصلاحية',
  cancelled: 'ملغى',
};

export interface SalesQuotationItem {
  id: string;
  company_id: string;
  quotation_id: string;
  product_id: string;
  product_name?: string | null;
  product_sku?: string | null;
  description: string | null;
  unit_id: string | null;
  unit_name?: string | null;
  unit_symbol?: string | null;
  conversion_factor: number;
  quantity: number;
  bonus_quantity: number;
  unit_price: number;
  discount_rate: number;
  discount_amount: number;
  net_unit_price: number;
  tax_rate: number;
  tax_amount: number;
  line_total: number;
  cost_center_id: string | null;
  cost_center_name?: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SalesQuotation {
  id: string;
  company_id: string;
  quotation_number: string;
  revision_no: number;
  parent_quotation_id: string | null;
  parent_quotation_number?: string | null;
  quotation_date: string;
  valid_until: string;
  customer_id: string | null;
  customer_name?: string | null;
  customer_code?: string | null;
  prospect_name: string | null;
  prospect_phone: string | null;
  prospect_email: string | null;
  warehouse_id: string | null;
  warehouse_name?: string | null;
  branch_id: string | null;
  branch_name?: string | null;
  cost_center_id: string | null;
  cost_center_name?: string | null;
  project_id: string | null;
  project_number?: string | null;
  project_name?: string | null;
  salesperson_employee_id: string | null;
  salesperson_name?: string | null;
  currency_id: string;
  currency_code?: string | null;
  currency_symbol?: string | null;
  exchange_rate: number;
  subtotal: number;
  discount_rate: number;
  discount_amount: number;
  tax_total: number;
  total: number;
  payment_terms_days: number;
  terms_and_conditions: string | null;
  notes: string | null;
  status: SalesQuotationStatus;
  approval_request_id: string | null;
  converted_sales_order_id: string | null;
  sent_at: string | null;
  accepted_at: string | null;
  rejected_reason: string | null;
  created_by: string | null;
  created_by_name?: string | null;
  created_at: string;
  updated_at: string;
  items?: SalesQuotationItem[];
}

export interface CreateSalesQuotationItemPayload {
  product_id: string;
  description?: string | null;
  unit_id?: string | null;
  conversion_factor?: number;
  quantity: number;
  bonus_quantity?: number;
  unit_price: number;
  discount_rate?: number;
  tax_rate?: number;
  cost_center_id?: string | null;
}

export interface CreateSalesQuotationPayload {
  currency_id: string;
  valid_until: string;
  quotation_date?: string;
  customer_id?: string | null;
  prospect_name?: string | null;
  prospect_phone?: string | null;
  prospect_email?: string | null;
  warehouse_id?: string | null;
  branch_id?: string | null;
  cost_center_id?: string | null;
  project_id?: string | null;
  salesperson_employee_id?: string | null;
  parent_quotation_id?: string | null;
  exchange_rate?: number;
  payment_terms_days?: number;
  discount_amount?: number;
  terms_and_conditions?: string | null;
  notes?: string | null;
  items: CreateSalesQuotationItemPayload[];
}

export interface ListSalesQuotationsParams {
  status?: SalesQuotationStatus;
  customer_id?: string;
  branch_id?: string;
  project_id?: string;
  salesperson_employee_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ConvertSalesQuotationToSoPayload {
  so_prefix?: string;
}