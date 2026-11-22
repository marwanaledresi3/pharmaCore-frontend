// api/chequesApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import { Cheque, ChequeStatus, ChequeType } from '../types/treasury';

export interface CreateChequePayload {
  cheque_type: ChequeType;
  cheque_number: string;
  amount: number;
  issue_date: string;
  due_date: string;
  bank_account_id?: string | null;
  drawer_bank_name?: string | null;
  drawer_name?: string | null;
  beneficiary_name?: string | null;
  customer_id?: string | null;
  supplier_id?: string | null;
  currency_id?: string | null;
  exchange_rate?: number;
  payment_id?: string | null;
  notes?: string | null;
}

export const chequesApi = {
  list: async (params?: {
    cheque_type?: ChequeType;
    status?: ChequeStatus;
    bank_account_id?: string;
    customer_id?: string;
    supplier_id?: string;
    due_from?: string;
    due_to?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Cheque>> => {
    const res = await request('/cheques', { params });
    return normalizeList<Cheque>(res);
  },

  getOne: async (id: string): Promise<Cheque> => {
    return request<Cheque>(`/cheques/${id}`);
  },

  create: async (payload: CreateChequePayload): Promise<Cheque> => {
    return request<Cheque>('/cheques', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  transition: async (
    id: string,
    payload: {
      target_status: ChequeStatus;
      bank_account_id?: string | null;
      counter_account_id?: string | null;
      action_date?: string;
      reason?: string;
      notes?: string;
    }
  ): Promise<Cheque> => {
    return request<Cheque>(`/cheques/${id}/transition`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};