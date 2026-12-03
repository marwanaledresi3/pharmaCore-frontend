// types/pos.ts

export type PosSessionStatus = 'open' | 'closing' | 'closed' | 'cancelled';
export type PosTransactionStatus = 'pending' | 'completed' | 'voided' | 'refunded';
export type PosPaymentMethod = 'cash' | 'card' | 'wallet' | 'mixed' | 'credit';

export interface PosSession {
  id: string;
  company_id: string;
  cash_register_id: string;
  cash_register_name: string;
  session_number: string;
  opened_by: string;
  opened_by_name: string;
  opened_at: string;
  opening_balance: number;
  closing_balance: number | null;
  closed_at: string | null;
  closed_by: string | null;
  closed_by_name: string | null;
  total_sales: number;
  total_returns: number;
  total_discounts: number;
  total_transactions: number;
  expected_balance: number | null;
  actual_balance: number | null;
  variance: number | null;
  status: PosSessionStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PosTransactionItem {
  id: string;
  company_id: string;
  pos_transaction_id: string;
  product_id: string;
  product_name: string;
  product_name_full: string;
  sku: string | null;
  product_sku: string | null;
  barcode: string | null;
  unit_id: string | null;
  unit_name: string | null;
  quantity: number;
  unit_price: number;
  discount_rate: number;
  discount_amount: number;
  tax_rate: number;
  tax_amount: number;
  line_total: number;
  batch_id: string | null;
  is_return: boolean;
  sort_order: number;
}

export interface PosTransaction {
  id: string;
  company_id: string;
  pos_session_id: string;
  transaction_number: string;
  transaction_type: 'sale' | 'return' | 'void';
  customer_id: string | null;
  customer_name: string | null;
  customer_name_full: string | null;
  customer_phone: string | null;
  subtotal: number;
  discount_rate: number;
  discount_amount: number;
  tax_total: number;
  total: number;
  paid_amount: number;
  change_amount: number;
  payment_method: PosPaymentMethod;
  payment_reference: string | null;
  invoice_id: string | null;
  sales_order_id: string | null;
  status: PosTransactionStatus;
  cashier_user_id: string;
  cashier_name: string | null;
  notes: string | null;
  items?: PosTransactionItem[];
  created_at: string;
  updated_at: string;
}

export interface PosCartItem {
  product_id: string;
  product_name: string;
  sku: string | null;
  barcode: string | null;
  unit_id: string | null;
  unit_name: string | null;
  conversion_factor: number;
  quantity: number;
  unit_price: number;
  discount_rate: number;
  batch_id: string | null;
}

export interface CreatePosTransactionPayload {
  pos_session_id: string;
  customer_id?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  prescription_id?: string | null;
  patient?: {
    allergies?: string[];
    conditions?: string[];
    pregnant?: boolean;
    lactating?: boolean;
    age_years?: number;
  };
  pharma_override?: {
    check_id: string;
    reason: string;
    ack_keys: string[];
  } | null;
  payment_method: PosPaymentMethod;
  payment_reference?: string | null;
  discount_rate?: number;
  paid_amount?: number;
  items: {
    product_id: string;
    unit_id?: string | null;
    quantity: number;
    unit_price?: number;
    discount_rate?: number;
    batch_id?: string | null;
  }[];
}