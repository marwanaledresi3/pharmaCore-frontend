// api/costingReportsApi.ts
import { request, normalizeList } from './client';

const BASE = '/costing-reports';

export const costingReportsApi = {
  trialBalance: async (params: { date_from: string; date_to: string; cost_center_id?: string }) => {
    return request<{ rows: any[]; totals: Record<string, number> }>(`${BASE}/trial-balance`, { params });
  },

  incomeStatement: async (params: { date_from: string; date_to: string; cost_center_id?: string }) => {
    return request<{
      revenues: any[];
      expenses: any[];
      summary: { total_revenue: number; total_expense: number; net_profit: number };
    }>(`${BASE}/income-statement`, { params });
  },

  aging: async (params?: { party_type?: 'customer' | 'supplier'; as_of_date?: string }) => {
    return request<{ items: any[]; totals: Record<string, number> }>(`${BASE}/aging`, { params });
  },

  executiveKpi: async () => {
    return request<any>(`${BASE}/executive-kpi`);
  },

  costCentersPnl: async (params?: { center_type?: string }): Promise<any[]> => {
    const res = await request(`${BASE}/cost-centers-pnl`, { params });
    return normalizeList<any>(res).items;
  },

  inventoryValuation: async (params?: { warehouse_id?: string; item_type?: string; expiring_within_days?: number }) => {
    return request<{ items: any[]; total_value: number }>(`${BASE}/inventory-valuation`, { params });
  },

  manufacturingVariance: async (params?: { status?: string; date_from?: string; date_to?: string }): Promise<any[]> => {
    const res = await request(`${BASE}/manufacturing-variance`, { params });
    return normalizeList<any>(res).items;
  },

  projectsSummary: async (params?: { status?: string; customer_id?: string }): Promise<any[]> => {
    const res = await request(`${BASE}/projects-summary`, { params });
    return normalizeList<any>(res).items;
  },

  serviceContractsProfitability: async (params?: { status?: string; customer_id?: string }): Promise<any[]> => {
    const res = await request(`${BASE}/service-contracts-profitability`, { params });
    return normalizeList<any>(res).items;
  },
};

export default costingReportsApi;