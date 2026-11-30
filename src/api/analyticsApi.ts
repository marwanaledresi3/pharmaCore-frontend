// api/analyticsApi.ts
import { request } from './client';
import {
  AgingReport,
  CostCenterPnlRow,
  ExecutiveKpi,
  IncomeStatementReport,
  InventoryValuationRow,
  ManufacturingVarianceRow,
  TrialBalanceReport,
  UserPreferences,
} from '../types/analytics';
import { ProjectFinancialSummary } from '../types/projects';
import { ServiceContractProfitability } from '../types/services';

export const analyticsApi = {
  // ── User Preferences ────────────────────────────────────────────────────
  getMyPreferences: async (): Promise<UserPreferences> => {
    return request<UserPreferences>('/preferences/me');
  },

  updateMyPreferences: async (payload: Partial<UserPreferences>): Promise<UserPreferences> => {
    return request<UserPreferences>('/preferences/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // ── Executive KPI & Core Financial Reports ──────────────────────────────
  getExecutiveKpi: async (): Promise<ExecutiveKpi> => {
    return request<ExecutiveKpi>('/analytics/executive-kpi');
  },

  getTrialBalance: async (params?: {
    from_date?: string;
    to_date?: string;
    cost_center_id?: string;
  }): Promise<TrialBalanceReport> => {
    return request<TrialBalanceReport>('/analytics/trial-balance', { params });
  },

  getIncomeStatement: async (params?: {
    from_date?: string;
    to_date?: string;
    cost_center_id?: string;
  }): Promise<IncomeStatementReport> => {
    return request<IncomeStatementReport>('/analytics/income-statement', { params });
  },

  getAging: async (params?: {
    party_type?: 'customer' | 'supplier';
    as_of_date?: string;
  }): Promise<AgingReport> => {
    return request<AgingReport>('/analytics/aging', { params });
  },

  getCostCentersPnl: async (): Promise<CostCenterPnlRow[]> => {
    return request<CostCenterPnlRow[]>('/analytics/cost-centers-pnl');
  },

  getInventoryValuation: async (params?: {
    warehouse_id?: string;
    expiring_within_days?: number;
  }): Promise<{ rows: InventoryValuationRow[]; totals: { total_value: number; total_quantity: number; batches_count: number } }> => {
    return request('/analytics/inventory-valuation', { params });
  },

  getManufacturingVariance: async (params?: {
    date_from?: string;
    date_to?: string;
  }): Promise<ManufacturingVarianceRow[]> => {
    return request<ManufacturingVarianceRow[]>('/analytics/manufacturing-variance', { params });
  },

  getProjectsProfitability: async (): Promise<ProjectFinancialSummary[]> => {
    return request<ProjectFinancialSummary[]>('/analytics/projects-profitability');
  },

  getServicesProfitability: async (): Promise<ServiceContractProfitability[]> => {
    return request<ServiceContractProfitability[]>('/analytics/services-profitability');
  },
};