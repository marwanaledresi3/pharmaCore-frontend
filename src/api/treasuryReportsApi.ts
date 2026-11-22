// api/treasuryReportsApi.ts
import { request } from './client';
import {
  CashRegisterShift,
  TreasuryDashboardSummary,
  TreasuryLiquidityReport,
} from '../types/treasury';

export const treasuryReportsApi = {
  getDashboard: async (): Promise<TreasuryDashboardSummary> => {
    return request<TreasuryDashboardSummary>('/treasury-reports/dashboard');
  },

  getLiquidity: async (): Promise<TreasuryLiquidityReport> => {
    return request<TreasuryLiquidityReport>('/treasury-reports/liquidity');
  },

  getShiftVariances: async (params?: {
    cash_register_id?: string;
    date_from?: string;
    date_to?: string;
  }): Promise<CashRegisterShift[]> => {
    return request<CashRegisterShift[]>('/treasury-reports/shift-variances', { params });
  },
};