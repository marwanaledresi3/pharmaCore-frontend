// api/paymentsApi.ts
import { request, normalizeList } from './client';
import { Payment, PaginatedResult } from '../types';

export type PaymentVoucherStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'confirmed'
  | 'rejected'
  | 'returned_for_edit'
  | 'cancelled';

export interface CreatePaymentPayload {
  invoice_id?: string | null;
  supplier_id?: string | null;
  customer_id?: string | null;
  counter_account_id?: string | null;
  party_name?: string | null;
  amount: number;
  payment_type?: 'receive' | 'pay';
  payment_date?: string;
  method?: 'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance';
  reference?: string;
  external_reference?: string;
  description?: string;
  cash_account_id?: string | null;
  cash_register_id?: string | null;
  bank_account_id?: string | null;
  cash_register_shift_id?: string | null;
  currency_id?: string | null;
  exchange_rate?: number;
  idempotency_key?: string | null;
  auto_confirm?: boolean;
}

export const paymentsApi = {
  list: async (params?: {
    invoice_id?: string;
    customer_id?: string;
    supplier_id?: string;
    cash_register_id?: string;
    bank_account_id?: string;
    payment_type?: 'receive' | 'pay' | 'refund' | 'credit_apply';
    method?: 'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance';
    status?: PaymentVoucherStatus;
    date_from?: string;
    date_to?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Payment>> => {
    const res = await request('/payments', { params });
    return normalizeList<Payment>(res);
  },

  getOne: async (id: string): Promise<Payment> => {
    return request<Payment>(`/payments/${id}`);
  },

  create: async (payload: CreatePaymentPayload): Promise<any> => {
    const body: Record<string, any> = {
      amount: Number(payload.amount),
    };

    if (payload.invoice_id) body.invoice_id = payload.invoice_id;
    if (payload.supplier_id) body.supplier_id = payload.supplier_id;
    if (payload.customer_id) body.customer_id = payload.customer_id;
    if (payload.counter_account_id) body.counter_account_id = payload.counter_account_id;
    if (payload.party_name) body.party_name = payload.party_name;
    if (payload.payment_type) body.payment_type = payload.payment_type;
    if (payload.payment_date) body.payment_date = payload.payment_date.slice(0, 10);
    if (payload.method) body.method = payload.method;
    if (payload.reference) body.reference = payload.reference;
    if (payload.external_reference) body.external_reference = payload.external_reference;
    if (payload.description) body.description = payload.description;
    if (payload.cash_account_id) body.cash_account_id = payload.cash_account_id;
    if (payload.cash_register_id) body.cash_register_id = payload.cash_register_id;
    if (payload.bank_account_id) body.bank_account_id = payload.bank_account_id;
    if (payload.cash_register_shift_id) body.cash_register_shift_id = payload.cash_register_shift_id;
    if (payload.currency_id) body.currency_id = payload.currency_id;
    if (payload.exchange_rate) body.exchange_rate = payload.exchange_rate;
    if (payload.idempotency_key) body.idempotency_key = payload.idempotency_key;
    if (payload.auto_confirm !== undefined) body.auto_confirm = payload.auto_confirm;

    return request('/payments', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  submit: async (id: string): Promise<Payment> => {
    return request<Payment>(`/payments/${id}/submit`, { method: 'POST' });
  },

  approve: async (id: string): Promise<Payment> => {
    return request<Payment>(`/payments/${id}/approve`, { method: 'POST' });
  },

  reject: async (id: string, reason?: string): Promise<Payment> => {
    return request<Payment>(`/payments/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  confirm: async (id: string): Promise<Payment> => {
    return request<Payment>(`/payments/${id}/confirm`, { method: 'POST' });
  },

  cancel: async (id: string, reason?: string): Promise<Payment> => {
    return request<Payment>(`/payments/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  remove: async (id: string): Promise<{ id: string; deleted: boolean }> => {
    return request<{ id: string; deleted: boolean }>(`/payments/${id}`, {
      method: 'DELETE',
    });
  },

  refund: async (data: {
    customer_id: string;
    amount: number;
    return_id?: string;
    payment_date?: string;
    method?: 'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance';
    cash_register_id?: string | null;
    bank_account_id?: string | null;
    cash_account_id?: string;
  }) => {
    return request('/payments/refund', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  applyCredit: async (data: { invoice_id: string; amount: number }) => {
    return request('/payments/apply-credit', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};