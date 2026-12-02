// types/paymentGroups.ts

export type PaymentGroupDirection = 'in' | 'out';
export type PaymentGroupPartyType = 'customer' | 'supplier';
export type PaymentGroupStatus = 'draft' | 'confirmed' | 'cancelled';

export type PaymentMethod =
  | 'cash'
  | 'bank'
  | 'cheque'
  | 'card'
  | 'wallet'
  | 'credit_balance';

export type PaymentAllocationStatus = 'active' | 'reversed';

// ─── Payment Group ───
export interface PaymentGroup {
  id: string;
  company_id: string;
  group_number: string;
  group_date: string;
  direction: PaymentGroupDirection;
  party_type: PaymentGroupPartyType;
  customer_id: string | null;
  customer_name?: string | null;
  customer_code?: string | null;
  supplier_id: string | null;
  supplier_name?: string | null;
  supplier_code?: string | null;
  currency_id: string;
  currency_code?: string;
  currency_symbol?: string;
  exchange_rate: number;
  total_amount: number;
  invoice_id: string | null;
  target_invoice_number?: string | null;
  journal_entry_id: string | null;
  reversal_journal_entry_id?: string | null;
  status: PaymentGroupStatus;
  notes: string | null;
  idempotency_key: string | null;
  created_by: string | null;
  created_by_name?: string | null;
  confirmed_by: string | null;
  confirmed_by_name?: string | null;
  confirmed_at: string | null;
  cancelled_by: string | null;
  cancelled_by_name?: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
  line_count?: number;
}

// ─── Payment Group Line ───
export interface PaymentGroupLine {
  id: string;
  company_id: string;
  payment_group_id: string;
  method: PaymentMethod;
  amount: number;
  cash_register_id: string | null;
  cash_register_name?: string | null;
  cash_register_code?: string | null;
  cash_register_shift_id: string | null;
  bank_account_id: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  source_payment_id: string | null;
  source_payment_voucher?: string | null;
  // cheque fields
  cheque_number: string | null;
  cheque_issue_date: string | null;
  cheque_due_date: string | null;
  drawer_bank_name: string | null;
  drawer_name: string | null;
  beneficiary_name: string | null;
  cheque_id: string | null;
  cheque_ref_number?: string | null;
  cheque_status?: string | null;
  // general
  reference: string | null;
  notes: string | null;
  generated_payment_id: string | null;
  generated_payment_voucher?: string | null;
  sort_order: number;
}

// ─── Payment Group Target ───
export interface PaymentGroupTarget {
  id: string;
  company_id: string;
  payment_group_id: string;
  invoice_id: string;
  invoice_number: string;
  invoice_type: string;
  allocated_amount: number;
  invoice_total?: number;
  invoice_paid_amount?: number;
  invoice_status?: string;
}

// ─── Payment Allocation ───
export interface PaymentAllocation {
  id: string;
  company_id: string;
  payment_id: string;
  invoice_id: string;
  allocation_date: string;
  allocated_amount: number;
  invoice_amount: number;
  allocation_exchange_rate: number;
  status: PaymentAllocationStatus;
  notes: string | null;
  created_by: string | null;
  created_by_name?: string | null;
  reversed_by: string | null;
  reversed_by_name?: string | null;
  reversed_at: string | null;
  reversal_reason: string | null;
  created_at: string;
  updated_at: string;
  // joined fields
  invoice_number?: string;
  invoice_type?: string;
  invoice_total?: number;
  invoice_paid_amount?: number;
  invoice_status?: string;
  payment_voucher?: string;
  payment_type?: string;
  payment_method?: string;
  payment_date?: string;
  payment_amount?: number;
}

// ─── Create Payloads ───
export interface CreatePaymentGroupLinePayload {
  method: PaymentMethod;
  amount: number;
  cash_register_id?: string | null;
  cash_register_shift_id?: string | null;
  bank_account_id?: string | null;
  source_payment_id?: string | null;
  cheque_number?: string | null;
  cheque_issue_date?: string | null;
  cheque_due_date?: string | null;
  drawer_bank_name?: string | null;
  drawer_name?: string | null;
  beneficiary_name?: string | null;
  reference?: string | null;
  notes?: string | null;
  sort_order?: number;
}

export interface CreatePaymentGroupTargetPayload {
  invoice_id: string;
  allocated_amount: number;
}

export interface CreatePaymentGroupPayload {
  direction: PaymentGroupDirection;
  party_type: PaymentGroupPartyType;
  customer_id?: string | null;
  supplier_id?: string | null;
  currency_id: string;
  exchange_rate?: number;
  group_date?: string;
  invoice_id?: string | null;
  notes?: string | null;
  idempotency_key?: string | null;
  lines: CreatePaymentGroupLinePayload[];
  targets?: CreatePaymentGroupTargetPayload[];
}

// ─── List Params ───
export interface ListPaymentGroupsParams {
  direction?: PaymentGroupDirection;
  party_type?: PaymentGroupPartyType;
  customer_id?: string;
  supplier_id?: string;
  status?: PaymentGroupStatus;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

// ─── Payment Group Detail (with nested) ───
export interface PaymentGroupDetail extends PaymentGroup {
  lines: PaymentGroupLine[];
  targets: PaymentGroupTarget[];
  allocations?: PaymentAllocation[];
}
