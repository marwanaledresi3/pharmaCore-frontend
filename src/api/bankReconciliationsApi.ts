// api/bankReconciliationsApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import {
  BankReconciliation,
  BankStatementImport,
  BankStatementLine,
} from '../types/treasury';

export interface MatchItemInput {
  statement_line_id?: string | null;
  bank_transaction_id?: string | null;
  matched_amount: number;
  match_type?: 'exact' | 'partial' | 'one_to_many' | 'many_to_one' | 'adjustment';
  match_status?: 'matched' | 'disputed' | 'ignored';
  difference_amount?: number;
  notes?: string;
}

export const bankReconciliationsApi = {
  listImports: async (params?: {
    bank_account_id?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<BankStatementImport>> => {
    const res = await request('/bank-reconciliations/statements/imports', { params });
    return normalizeList<BankStatementImport>(res);
  },

  listStatementLines: async (params?: {
    import_id?: string;
    bank_account_id?: string;
    match_status?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<BankStatementLine>> => {
    const res = await request('/bank-reconciliations/statements/lines', { params });
    return normalizeList<BankStatementLine>(res);
  },

  importStatement: async (payload: {
    bank_account_id: string;
    period_from: string;
    period_to: string;
    opening_balance?: number;
    closing_balance?: number;
    file?: File | null;
    lines?: Array<Record<string, any>>;
  }): Promise<BankStatementImport> => {
    if (payload.file) {
      const fd = new FormData();
      fd.append('file', payload.file);
      fd.append('bank_account_id', payload.bank_account_id);
      fd.append('period_from', payload.period_from);
      fd.append('period_to', payload.period_to);
      if (payload.opening_balance !== undefined) {
        fd.append('opening_balance', String(payload.opening_balance));
      }
      if (payload.closing_balance !== undefined) {
        fd.append('closing_balance', String(payload.closing_balance));
      }
      return request<BankStatementImport>('/bank-reconciliations/statements/import', {
        method: 'POST',
        body: fd,
      });
    }

    return request<BankStatementImport>('/bank-reconciliations/statements/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  list: async (params?: {
    bank_account_id?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<BankReconciliation>> => {
    const res = await request('/bank-reconciliations', { params });
    return normalizeList<BankReconciliation>(res);
  },

  getOne: async (id: string): Promise<BankReconciliation> => {
    return request<BankReconciliation>(`/bank-reconciliations/${id}`);
  },

  create: async (payload: {
    bank_account_id: string;
    period_from: string;
    period_to: string;
    statement_closing_balance: number;
    statement_opening_balance?: number;
    statement_import_id?: string | null;
    notes?: string;
  }): Promise<BankReconciliation> => {
    return request<BankReconciliation>('/bank-reconciliations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  autoMatch: async (
    id: string
  ): Promise<{ matched_count: number; reconciliation: BankReconciliation }> => {
    return request(`/bank-reconciliations/${id}/auto-match`, {
      method: 'POST',
    });
  },

  matchItems: async (
    id: string,
    items: MatchItemInput[]
  ): Promise<BankReconciliation> => {
    return request<BankReconciliation>(`/bank-reconciliations/${id}/match`, {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  },

  unmatchItem: async (id: string, itemId: string): Promise<BankReconciliation> => {
    return request<BankReconciliation>(`/bank-reconciliations/${id}/items/${itemId}`, {
      method: 'DELETE',
    });
  },

  approve: async (
    id: string,
    payload?: { exception_reason?: string }
  ): Promise<BankReconciliation> => {
    return request<BankReconciliation>(`/bank-reconciliations/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },
};