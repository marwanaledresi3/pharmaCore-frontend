// api/cashRegistersApi.ts
import { request } from './client';

export type CashTransferStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'in_transit'
  | 'confirmed'
  | 'rejected'
  | 'returned_for_edit'
  | 'cancelled';

export interface CashRegister {
  id: string;
  company_id: string;
  branch_id: string | null;
  branch_name: string | null;
  account_id: string;
  account_code: string;
  account_name: string;
  currency_id: string | null;
  currency_code: string | null;
  currency_symbol: string | null;
  code: string;
  name: string;
  opening_balance?: number;
  current_balance: number;
  require_shift?: boolean;
  require_shift_close_approval?: boolean;
  is_default: boolean;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CashTransfer {
  id: string;
  transfer_number: string;
  transfer_date: string;
  from_register_id: string | null;
  from_register_name: string | null;
  from_register_code: string | null;
  to_register_id: string | null;
  to_register_name: string | null;
  to_register_code: string | null;
  from_bank_account_id: string | null;
  from_bank_name: string | null;
  to_bank_account_id: string | null;
  to_bank_name: string | null;
  from_account_name?: string;
  to_account_name?: string;
  currency_id: string;
  currency_code: string;
  currency_symbol: string;
  to_currency_id?: string | null;
  to_currency_code?: string | null;
  approval_request_id?: string | null;
  amount: number;
  to_amount?: number | null;
  exchange_rate: number;
  external_reference?: string | null;
  status: CashTransferStatus;
  notes: string | null;
  journal_entry_id: string | null;
  dispatch_journal_entry_id?: string | null;
  receipt_journal_entry_id?: string | null;
  created_by_name: string | null;
  approved_by_name?: string | null;
  dispatched_by_name?: string | null;
  received_by_name?: string | null;
  created_at: string;
}

export interface CashMovementItem {
  id: string;
  entry_date: string;
  entry_number?: string;
  reference_type?: string;
  reference_number?: string;
  description: string;
  debit: number;
  credit: number;
  balance?: number;
  created_by_name?: string;
}

export interface CashStatementResponse {
  register: {
    id: string;
    name: string;
    code?: string;
    currency_code?: string;
    current_balance: number;
    account_id?: string;
    branch_name?: string;
  };
  opening_balance: number;
  total_debit: number;
  total_credit: number;
  closing_balance: number;
  movements: CashMovementItem[];
}

export const cashRegistersApi = {
  list: async (params?: { is_active?: boolean; branch_id?: string }): Promise<CashRegister[]> => {
    const res = await request<CashRegister[] | { items: CashRegister[] }>('/cash-registers', { params });
    return Array.isArray(res) ? res : res?.items || [];
  },

  getOne: async (id: string): Promise<CashRegister> => {
    return request<CashRegister>(`/cash-registers/${id}`);
  },

  create: async (payload: {
    name: string;
    code?: string;
    branch_id?: string | null;
    currency_id?: string | null;
    opening_balance?: number;
    opening_balance_date?: string;
    require_shift?: boolean;
    require_shift_close_approval?: boolean;
    is_default?: boolean;
    notes?: string;
  }): Promise<CashRegister> => {
    return request<CashRegister>('/cash-registers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (
    id: string,
    payload: {
      name?: string;
      branch_id?: string | null;
      require_shift?: boolean;
      require_shift_close_approval?: boolean;
      is_default?: boolean;
      is_active?: boolean;
      notes?: string;
    }
  ): Promise<CashRegister> => {
    return request<CashRegister>(`/cash-registers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // ── التحويلات المالية (صندوق/بنك <-> صندوق/بنك) ──
  listTransfers: async (params?: {
    cash_register_id?: string;
    register_id?: string;
    bank_account_id?: string;
    status?: CashTransferStatus;
    date_from?: string;
    date_to?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    return request<{
      items: CashTransfer[];
      pagination: { page: number; limit: number; total: number; pages: number };
    }>('/cash-registers/transfers', { params });
  },

  createTransfer: async (payload: {
    from_cash_register_id?: string | null;
    to_cash_register_id?: string | null;
    from_bank_account_id?: string | null;
    to_bank_account_id?: string | null;
    amount: number;
    to_amount?: number | null;
    currency_id?: string | null;
    to_currency_id?: string | null;
    transfer_date?: string;
    external_reference?: string;
    notes?: string;
    submit?: boolean;
  }): Promise<CashTransfer> => {
    return request<CashTransfer>('/cash-registers/transfers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitTransfer: async (id: string): Promise<CashTransfer> => {
    return request<CashTransfer>(`/cash-registers/transfers/${id}/submit`, { method: 'POST' });
  },

  approveTransfer: async (id: string): Promise<CashTransfer> => {
    return request<CashTransfer>(`/cash-registers/transfers/${id}/approve`, { method: 'POST' });
  },

  rejectTransfer: async (id: string, reason?: string): Promise<CashTransfer> => {
    return request<CashTransfer>(`/cash-registers/transfers/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  dispatchTransfer: async (id: string, payload?: { from_shift_id?: string | null }): Promise<CashTransfer> => {
    return request<CashTransfer>(`/cash-registers/transfers/${id}/dispatch`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  confirmTransfer: async (
    id: string,
    payload?: { to_shift_id?: string | null; receipt_date?: string }
  ): Promise<CashTransfer> => {
    return request<CashTransfer>(`/cash-registers/transfers/${id}/confirm`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  cancelTransfer: async (id: string, reason?: string): Promise<CashTransfer> => {
    return request<CashTransfer>(`/cash-registers/transfers/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  getStatement: async (
    id: string,
    params?: { date_from?: string; date_to?: string }
  ): Promise<CashStatementResponse> => {
    return request<CashStatementResponse>(`/cash-registers/${id}/statement`, { params });
  },
};