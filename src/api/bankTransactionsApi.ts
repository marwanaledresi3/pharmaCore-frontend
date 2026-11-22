// api/bankTransactionsApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import {
  BankTransaction,
  BankTransactionStatus,
  BankTransactionType,
} from '../types/treasury';

export interface CreateBankTransactionPayload {
  bank_account_id: string;
  transaction_type: BankTransactionType;
  amount: number;
  direction?: 'in' | 'out';
  transaction_date?: string;
  value_date?: string;
  exchange_rate?: number;
  counter_account_id?: string | null;
  reference_number?: string | null;
  description?: string | null;
  idempotency_key?: string | null;
  auto_post?: boolean;
}

export const bankTransactionsApi = {
  list: async (params?: {
    bank_account_id?: string;
    transaction_type?: BankTransactionType;
    direction?: 'in' | 'out';
    status?: BankTransactionStatus;
    date_from?: string;
    date_to?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<BankTransaction>> => {
    const res = await request('/bank-transactions', { params });
    return normalizeList<BankTransaction>(res);
  },

  getOne: async (id: string): Promise<BankTransaction> => {
    return request<BankTransaction>(`/bank-transactions/${id}`);
  },

  create: async (payload: CreateBankTransactionPayload): Promise<BankTransaction> => {
    return request<BankTransaction>('/bank-transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  post: async (id: string): Promise<BankTransaction> => {
    return request<BankTransaction>(`/bank-transactions/${id}/post`, {
      method: 'POST',
    });
  },

  cancel: async (id: string, reason?: string): Promise<BankTransaction> => {
    return request<BankTransaction>(`/bank-transactions/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },
};