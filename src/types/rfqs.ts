// types/rfqs.ts

export type RfqStatus = 'draft' | 'sent' | 'evaluating' | 'awarded' | 'closed' | 'cancelled';
export type RfqQuoteStatus =
  | 'invited'
  | 'received'
  | 'shortlisted'
  | 'awarded'
  | 'rejected'
  | 'declined';

export const RFQ_STATUS_LABELS: Record<RfqStatus, string> = {
  draft: 'مسودة',
  sent: 'مُرسل للموردين',
  evaluating: 'قيد التقييم',
  awarded: 'تمت الترسية',
  closed: 'مغلق',
  cancelled: 'ملغى',
};

export const RFQ_QUOTE_STATUS_LABELS: Record<RfqQuoteStatus, string> = {
  invited: 'مدعو',
  received: 'مستلم',
  shortlisted: 'مرشح',
  awarded: 'فائز',
  rejected: 'مرفوض',
  declined: 'اعتذر',
};

export interface RfqItem {
  id: string;
  company_id: string;
  rfq_id: string;
  pr_item_id: string | null;
  pr_requested_quantity?: number | null;
  product_id: string | null;
  product_name?: string | null;
  product_sku?: string | null;
  description: string;
  unit_id: string | null;
  unit_name?: string | null;
  unit_symbol?: string | null;
  conversion_factor: number;
  quantity: number;
  sort_order: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RfqQuoteItem {
  id: string;
  company_id: string;
  rfq_quote_id: string;
  rfq_item_id: string;
  rfq_item_description?: string | null;
  rfq_item_quantity?: number | null;
  product_id: string | null;
  product_name?: string | null;
  product_sku?: string | null;
  quantity: number;
  unit_price: number;
  discount_rate: number;
  discount_amount: number;
  tax_rate: number;
  tax_amount: number;
  line_total: number;
  notes: string | null;
}

export interface RfqQuote {
  id: string;
  company_id: string;
  rfq_id: string;
  supplier_id: string;
  supplier_name?: string | null;
  supplier_code?: string | null;
  supplier_quote_ref: string | null;
  quote_date: string;
  valid_until: string | null;
  currency_id: string;
  currency_code?: string | null;
  exchange_rate: number;
  delivery_lead_days: number;
  payment_terms_days: number;
  subtotal: number;
  discount_rate: number;
  discount_amount: number;
  tax_total: number;
  total: number;
  is_winner: boolean;
  status: RfqQuoteStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  items?: RfqQuoteItem[];
}

export interface Rfq {
  id: string;
  company_id: string;
  rfq_number: string;
  rfq_date: string;
  submission_deadline: string | null;
  purchase_request_id: string | null;
  purchase_request_number?: string | null;
  branch_id: string | null;
  branch_name?: string | null;
  warehouse_id: string | null;
  warehouse_name?: string | null;
  cost_center_id: string | null;
  cost_center_name?: string | null;
  project_id: string | null;
  project_number?: string | null;
  project_name?: string | null;
  currency_id: string;
  currency_code?: string | null;
  currency_symbol?: string | null;
  title: string;
  terms: string | null;
  notes: string | null;
  status: RfqStatus;
  awarded_quote_id: string | null;
  created_by: string | null;
  created_by_name?: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  items?: RfqItem[];
  quotes?: RfqQuote[];
  items_count?: number;
  quotes_count?: number;
}

export interface CreateRfqItemPayload {
  pr_item_id?: string | null;
  product_id?: string | null;
  description: string;
  unit_id?: string | null;
  conversion_factor?: number;
  quantity: number;
  notes?: string | null;
}

export interface CreateRfqPayload {
  currency_id: string;
  title: string;
  rfq_date?: string;
  submission_deadline?: string | null;
  purchase_request_id?: string | null;
  branch_id?: string | null;
  warehouse_id?: string | null;
  cost_center_id?: string | null;
  project_id?: string | null;
  terms?: string | null;
  notes?: string | null;
  items: CreateRfqItemPayload[];
}

export interface CreateRfqQuoteItemPayload {
  rfq_item_id: string;
  product_id?: string | null;
  quantity: number;
  unit_price: number;
  discount_rate?: number;
  tax_rate?: number;
  notes?: string | null;
}

export interface CreateRfqQuotePayload {
  supplier_id: string;
  currency_id?: string;
  exchange_rate?: number;
  delivery_lead_days?: number;
  payment_terms_days?: number;
  quote_date?: string;
  valid_until?: string | null;
  supplier_quote_ref?: string | null;
  notes?: string | null;
  items: CreateRfqQuoteItemPayload[];
}

export interface ListRfqsParams {
  status?: RfqStatus;
  purchase_request_id?: string;
  project_id?: string;
  branch_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  limit?: number;
}