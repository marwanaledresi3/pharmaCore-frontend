// types/treasury.ts

export interface BankAccount {
  id: string;
  company_id: string;
  branch_id: string | null;
  branch_name?: string | null;
  code: string | null;
  bank_name: string;
  account_name: string;
  account_number: string;
  iban: string | null;
  swift_code: string | null;
  currency_id: string;
  currency_code?: string;
  currency_symbol?: string | null;
  account_id: string;
  gl_account_code?: string;
  gl_account_name?: string;
  opening_balance: number;
  opening_balance_date: string | null;
  opening_journal_entry_id?: string | null;
  contact_person: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  is_default: boolean;
  is_active: boolean;
  notes: string | null;
  total_in?: number;
  total_out?: number;
  current_balance?: number;
  created_at?: string;
  updated_at?: string;
}

export interface BankStatementMovement {
  id: string;
  transaction_number: string;
  transaction_date: string;
  value_date?: string;
  transaction_type: string;
  direction: 'in' | 'out';
  amount: number;
  debit: number;
  credit: number;
  running_balance: number;
  reference_number: string | null;
  description: string | null;
  created_by_name?: string | null;
}

export interface BankAccountStatementResponse {
  bank_account: BankAccount;
  opening_balance: number;
  total_in: number;
  total_out: number;
  closing_balance: number;
  movements: BankStatementMovement[];
}

export type CashShiftStatus = 'open' | 'pending_review' | 'closed';

export interface CashRegisterShift {
  id: string;
  company_id: string;
  cash_register_id: string;
  cash_register_name?: string;
  cash_register_code?: string;
  currency_code?: string;
  currency_symbol?: string | null;
  shift_number: string;
  opened_by: string;
  opened_by_name?: string | null;
  opened_at: string;
  opening_balance: number;
  total_receipts: number;
  total_payments: number;
  total_transfers_in: number;
  total_transfers_out: number;
  expected_closing_balance: number | null;
  actual_closing_balance: number | null;
  difference_amount: number | null;
  closed_by: string | null;
  closed_by_name?: string | null;
  closed_at: string | null;
  reviewed_by: string | null;
  reviewed_by_name?: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  variance_journal_entry_id: string | null;
  status: CashShiftStatus;
  notes: string | null;
}

export type BankTransactionType =
  | 'receipt'
  | 'payment'
  | 'deposit'
  | 'withdrawal'
  | 'transfer_in'
  | 'transfer_out'
  | 'cheque_collection'
  | 'cheque_payment'
  | 'bank_fee'
  | 'bank_interest'
  | 'adjustment';

export type BankTransactionStatus = 'draft' | 'posted' | 'cancelled';

export interface BankTransaction {
  id: string;
  company_id: string;
  bank_account_id: string;
  bank_name?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  transaction_number: string;
  transaction_date: string;
  value_date: string | null;
  transaction_type: BankTransactionType;
  direction: 'in' | 'out';
  amount: number;
  currency_id: string;
  currency_code?: string;
  currency_symbol?: string | null;
  exchange_rate: number;
  counter_account_id: string | null;
  counter_account_code?: string | null;
  counter_account_name?: string | null;
  source_type: string;
  source_id: string | null;
  movement_stage: 'pending' | 'cleared' | 'reversed';
  reference_number: string | null;
  journal_entry_id: string | null;
  status: BankTransactionStatus;
  description: string | null;
  created_by_name?: string | null;
  created_at: string;
}

export type ChequeType = 'incoming' | 'outgoing';
export type ChequeStatus =
  | 'draft'
  | 'issued'
  | 'received'
  | 'deposited'
  | 'under_collection'
  | 'collected'
  | 'returned'
  | 'cancelled';

export interface ChequeHistoryItem {
  id: string;
  from_status: ChequeStatus | null;
  to_status: ChequeStatus;
  changed_by_name?: string | null;
  changed_at: string;
  reason: string | null;
  notes: string | null;
}

export interface Cheque {
  id: string;
  company_id: string;
  cheque_record_number: string;
  cheque_number: string;
  cheque_type: ChequeType;
  bank_account_id: string | null;
  company_bank_name?: string | null;
  company_account_name?: string | null;
  drawer_bank_name: string | null;
  drawer_name: string | null;
  beneficiary_name: string | null;
  customer_id: string | null;
  customer_name?: string | null;
  supplier_id: string | null;
  supplier_name?: string | null;
  amount: number;
  currency_id: string;
  currency_code?: string;
  currency_symbol?: string | null;
  exchange_rate: number;
  issue_date: string;
  due_date: string;
  received_date: string | null;
  deposit_date: string | null;
  collected_date: string | null;
  returned_date: string | null;
  return_reason: string | null;
  status: ChequeStatus;
  notes: string | null;
  history?: ChequeHistoryItem[];
  created_at: string;
}

export interface BankStatementImport {
  id: string;
  import_number: string;
  bank_account_id: string;
  bank_name?: string;
  bank_account_name?: string;
  file_name: string;
  file_type: 'csv' | 'xlsx' | 'xls' | 'manual';
  period_from: string;
  period_to: string;
  opening_balance: number;
  closing_balance: number;
  total_lines: number;
  imported_lines: number;
  skipped_duplicates: number;
  imported_by_name?: string | null;
  imported_at: string;
  status: 'uploaded' | 'processing' | 'completed' | 'failed';
}

export interface BankStatementLine {
  id: string;
  import_id: string;
  bank_account_id: string;
  line_number: number;
  transaction_date: string;
  value_date: string | null;
  description: string | null;
  reference_number: string | null;
  debit_amount: number;
  credit_amount: number;
  running_balance: number | null;
  matched_amount: number;
  remaining_amount?: number;
  match_status: 'unmatched' | 'partial' | 'matched' | 'ignored' | 'disputed';
}

export interface BankReconciliationItem {
  id: string;
  reconciliation_id: string;
  statement_line_id: string | null;
  bank_transaction_id: string | null;
  matched_amount: number;
  match_type: 'exact' | 'partial' | 'one_to_many' | 'many_to_one' | 'adjustment';
  match_status: 'matched' | 'disputed' | 'ignored';
  difference_amount: number;
  notes: string | null;
  statement_date?: string | null;
  statement_description?: string | null;
  statement_reference?: string | null;
  statement_debit?: number;
  statement_credit?: number;
  book_transaction_number?: string | null;
  book_date?: string | null;
  book_direction?: 'in' | 'out';
  book_amount?: number;
  book_description?: string | null;
}

export interface BankReconciliation {
  id: string;
  reconciliation_number: string;
  bank_account_id: string;
  bank_name?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  currency_code?: string;
  statement_import_id: string | null;
  period_from: string;
  period_to: string;
  statement_opening_balance: number;
  statement_closing_balance: number;
  book_opening_balance: number;
  book_closing_balance: number;
  difference_amount: number;
  unreconciled_difference: number;
  status: 'draft' | 'in_progress' | 'pending_approval' | 'approved' | 'cancelled';
  notes: string | null;
  exception_reason: string | null;
  created_by_name?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  items?: BankReconciliationItem[];
}

export interface TreasuryDashboardSummary {
  cash_by_currency: Array<{
    currency_id: string;
    code: string;
    symbol: string | null;
    registers_count: number;
    total_balance: number;
  }>;
  bank_by_currency: Array<{
    currency_id: string;
    code: string;
    symbol: string | null;
    accounts_count: number;
    total_balance: number;
  }>;
  counters: {
    today_payments: number;
    pending_transfers: number;
    open_shifts: number;
    shifts_pending_review: number;
    due_cheques_7d: number;
  };
}

export interface TreasuryLiquidityReport {
  cash_registers: Array<{
    cash_register_id: string;
    code: string;
    name: string;
    branch_name: string | null;
    currency_code: string;
    currency_symbol: string | null;
    current_balance: number;
    is_active: boolean;
  }>;
  bank_accounts: Array<{
    bank_account_id: string;
    bank_name: string;
    account_name: string;
    account_number: string;
    branch_name: string | null;
    currency_code: string;
    currency_symbol: string | null;
    current_balance: number;
    is_active: boolean;
  }>;
  totals_by_currency: Array<{
    currency_code: string;
    currency_symbol: string | null;
    cash_total: number;
    bank_total: number;
    grand_total: number;
  }>;
}