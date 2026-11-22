// api/bankAccountsApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import { BankAccount, BankAccountStatementResponse } from '../types/treasury';

export interface CreateBankAccountPayload {
  bank_name: string;
  account_name: string;
  account_number: string;
  branch_id?: string | null;
  code?: string | null;
  iban?: string | null;
  swift_code?: string | null;
  currency_id?: string | null;
  account_id?: string | null;
  opening_balance?: number;
  opening_balance_date?: string;
  opening_offset_account_id?: string | null;
  contact_person?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  is_default?: boolean;
  notes?: string | null;
}

export const bankAccountsApi = {
  list: async (params?: {
    branch_id?: string;
    currency_id?: string;
    is_active?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<BankAccount>> => {
    const res = await request('/bank-accounts', { params });
    return normalizeList<BankAccount>(res);
  },

  getOne: async (id: string): Promise<BankAccount> => {
    return request<BankAccount>(`/bank-accounts/${id}`);
  },

  getStatement: async (
    id: string,
    params?: { date_from?: string; date_to?: string }
  ): Promise<BankAccountStatementResponse> => {
    return request<BankAccountStatementResponse>(`/bank-accounts/${id}/statement`, { params });
  },

  create: async (payload: CreateBankAccountPayload): Promise<BankAccount> => {
    return request<BankAccount>('/bank-accounts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (
    id: string,
    payload: Partial<CreateBankAccountPayload> & { is_active?: boolean }
  ): Promise<BankAccount> => {
    return request<BankAccount>(`/bank-accounts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deactivate: async (id: string): Promise<BankAccount> => {
    return request<BankAccount>(`/bank-accounts/${id}/deactivate`, {
      method: 'POST',
    });
  },
};