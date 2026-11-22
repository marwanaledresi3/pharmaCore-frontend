// api/cashShiftsApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import { CashRegisterShift, CashShiftStatus } from '../types/treasury';
import { CashRegister } from './cashRegistersApi';

export interface AssignRegisterUserPayload {
  user_id: string;
  can_view?: boolean;
  can_operate?: boolean;
  can_open_shift?: boolean;
  can_close_shift?: boolean;
  can_approve_shift?: boolean;
}

export const cashShiftsApi = {
  listAuthorizedRegisters: async (): Promise<CashRegister[]> => {
    const res = await request<CashRegister[]>('/cash-shifts/authorized-registers');
    return Array.isArray(res) ? res : [];
  },

  assignUsers: async (cashRegisterId: string, users: AssignRegisterUserPayload[]) => {
    return request(`/cash-shifts/registers/${cashRegisterId}/users`, {
      method: 'PUT',
      body: JSON.stringify({ users }),
    });
  },

  getActiveForRegister: async (cashRegisterId: string): Promise<CashRegisterShift | null> => {
    return request<CashRegisterShift | null>(`/cash-shifts/active/${cashRegisterId}`);
  },

  list: async (params?: {
    cash_register_id?: string;
    status?: CashShiftStatus;
    opened_by?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<CashRegisterShift>> => {
    const res = await request('/cash-shifts', { params });
    return normalizeList<CashRegisterShift>(res);
  },

  getOne: async (id: string): Promise<CashRegisterShift> => {
    return request<CashRegisterShift>(`/cash-shifts/${id}`);
  },

  open: async (payload: {
    cash_register_id: string;
    opening_balance?: number;
    notes?: string;
  }): Promise<CashRegisterShift> => {
    return request<CashRegisterShift>('/cash-shifts/open', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  close: async (
    id: string,
    payload: { actual_closing_balance: number; notes?: string }
  ): Promise<CashRegisterShift> => {
    return request<CashRegisterShift>(`/cash-shifts/${id}/close`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  approveClose: async (
    id: string,
    payload?: { review_notes?: string }
  ): Promise<CashRegisterShift> => {
    return request<CashRegisterShift>(`/cash-shifts/${id}/approve-close`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },
};