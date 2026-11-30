// api/costCentersApi.ts
import { request } from './client';
import { CostCenter, CostCenterSummaryRow, CostCenterType } from '../types/costCenters';

export interface SaveCostCenterPayload {
  code: string;
  name: string;
  name_en?: string | null;
  parent_id?: string | null;
  center_type?: CostCenterType;
  branch_id?: string | null;
  department_id?: string | null;
  manager_employee_id?: string | null;
  is_postable?: boolean;
  is_active?: boolean;
  notes?: string | null;
}

export const costCentersApi = {
  list: async (params?: {
    center_type?: CostCenterType;
    is_active?: boolean;
    is_postable?: boolean;
    search?: string;
    tree?: boolean;
  }): Promise<CostCenter[]> => {
    return request<CostCenter[]>('/cost-centers', { params });
  },

  getById: async (id: string): Promise<CostCenter> => {
    return request<CostCenter>(`/cost-centers/${id}`);
  },

  create: async (payload: SaveCostCenterPayload): Promise<CostCenter> => {
    return request<CostCenter>('/cost-centers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (id: string, payload: Partial<SaveCostCenterPayload>): Promise<CostCenter> => {
    return request<CostCenter>(`/cost-centers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove: async (id: string): Promise<{ id: string; deleted: boolean }> => {
    return request(`/cost-centers/${id}`, { method: 'DELETE' });
  },

  getSummaryReport: async (params?: {
    date_from?: string;
    date_to?: string;
  }): Promise<CostCenterSummaryRow[]> => {
    return request<CostCenterSummaryRow[]>('/cost-centers/report/summary', { params });
  },
};