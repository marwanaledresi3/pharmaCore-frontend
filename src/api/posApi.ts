// api/posApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import { PosSession, PosTransaction, CreatePosTransactionPayload } from '../types/pos';

export interface PosSessionFilters {
  status?: string;
  cash_register_id?: string;
}

export interface PosTransactionFilters {
  pos_session_id?: string;
  status?: string;
  payment_method?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const posApi = {
  // ═══════════════════════════════════════
  // Sessions
  // ═══════════════════════════════════════
  sessions: {
    list: async (params?: PosSessionFilters): Promise<PaginatedResult<PosSession>> => {
      const res = await request('/pos/sessions', { params });
      return normalizeList<PosSession>(res);
    },
    open: async (payload: {
      cash_register_id: string;
      cash_register_shift_id?: string | null;
      opening_balance?: number;
      notes?: string | null;
    }): Promise<PosSession> => {
      return request<PosSession>('/pos/sessions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    close: async (sessionId: string, payload: {
      closing_balance: number;
      notes?: string | null;
    }): Promise<PosSession> => {
      return request<PosSession>(`/pos/sessions/${sessionId}/close`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
  },

  // ═══════════════════════════════════════
  // Transactions
  // ═══════════════════════════════════════
  transactions: {
    list: async (params?: PosTransactionFilters): Promise<PaginatedResult<PosTransaction>> => {
      const res = await request('/pos/transactions', { params });
      return normalizeList<PosTransaction>(res);
    },
    getOne: async (id: string): Promise<PosTransaction> => {
      return request<PosTransaction>(`/pos/transactions/${id}`);
    },
    create: async (payload: CreatePosTransactionPayload): Promise<PosTransaction> => {
      return request<PosTransaction>('/pos/transactions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    void: async (id: string): Promise<PosTransaction> => {
      return request<PosTransaction>(`/pos/transactions/${id}/void`, { method: 'POST' });
    },
  },
};