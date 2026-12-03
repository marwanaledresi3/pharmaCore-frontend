// api/budgetsApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import { fiscalPeriodsApi } from './fiscalPeriodsApi';
import {
  Budget, BudgetItem,
  CreateBudgetPayload, CreateBudgetItemPayload,
} from '../types/budgets';

export interface BudgetFilters {
  status?: string;
  budget_type?: string;
  fiscal_year_id?: string;
  page?: number;
  limit?: number;
}

export interface FiscalYearOption {
  id: string;
  code: string;
  name: string;
  start_date: string;
  end_date: string;
  status: string;
}

export const budgetsApi = {
  list: async (params?: BudgetFilters): Promise<PaginatedResult<Budget>> => {
    const res = await request('/budgets', { params });
    return normalizeList<Budget>(res);
  },

  getOne: async (id: string): Promise<Budget> => {
    return request<Budget>(`/budgets/${id}`);
  },

  create: async (payload: CreateBudgetPayload): Promise<Budget> => {
    return request<Budget>('/budgets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (id: string, payload: Partial<CreateBudgetPayload>): Promise<Budget> => {
    return request<Budget>(`/budgets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove: async (id: string): Promise<{ id: string; deleted: boolean }> => {
    return request(`/budgets/${id}`, { method: 'DELETE' });
  },

  submit: async (id: string): Promise<Budget & { auto_approved?: boolean }> => {
    return request(`/budgets/${id}/submit`, { method: 'POST' });
  },

  // Items
  addItem: async (budgetId: string, payload: CreateBudgetItemPayload): Promise<BudgetItem> => {
    return request<BudgetItem>(`/budgets/${budgetId}/items`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  removeItem: async (budgetId: string, itemId: string): Promise<{ id: string; deleted: boolean }> => {
    return request(`/budgets/${budgetId}/items/${itemId}`, { method: 'DELETE' });
  },

  // ═══════════════════════════════════════
  // References (السنوات المالية)
  // ═══════════════════════════════════════
  fiscalYears: async (): Promise<FiscalYearOption[]> => {
    try {
      const res: any = await fiscalPeriodsApi.listYears();
      const items = Array.isArray(res) ? res : res?.items || res?.data || [];
      return items.map((fy: any) => ({
        id: fy.id,
        code: fy.code,
        name: fy.name,
        start_date: String(fy.start_date).slice(0, 10),
        end_date: String(fy.end_date).slice(0, 10),
        status: fy.status,
      }));
    } catch {
      return [];
    }
  },
};