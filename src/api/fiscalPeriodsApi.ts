// api/fiscalPeriodsApi.ts
import { request } from './client';
import { AccountingPeriod, FiscalYear } from '../types/fiscalPeriods';

const BASE_URL = '/fiscal-periods';

export const fiscalPeriodsApi = {
  listYears: async (params?: {
    status?: string;
    code?: string;
    date?: string;
    search?: string;
  }): Promise<FiscalYear[]> => {
    const query = params
      ? '?' +
        new URLSearchParams(
          Object.entries(params).filter(([, v]) => v !== undefined && v !== '') as [
            string,
            string,
          ][]
        ).toString()
      : '';
    return request<FiscalYear[]>(`${BASE_URL}${query}`);
  },

  getYear: async (id: string): Promise<FiscalYear> => {
    return request<FiscalYear>(`${BASE_URL}/${id}`);
  },

  createYear: async (payload: {
    year?: number;
    code?: string;
    name?: string;
    start_date?: string;
    end_date?: string;
    status?: string;
    generate_monthly_periods?: boolean;
    periods?: Array<{
      period_no: number;
      name: string;
      start_date: string;
      end_date: string;
      status?: string;
    }>;
  }): Promise<FiscalYear> => {
    return request<FiscalYear>(BASE_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateYear: async (
    id: string,
    payload: {
      code?: string;
      name?: string;
      start_date?: string;
      end_date?: string;
    }
  ): Promise<FiscalYear> => {
    return request<FiscalYear>(`${BASE_URL}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteYear: async (id: string): Promise<void> => {
    return request<void>(`${BASE_URL}/${id}`, {
      method: 'DELETE',
    });
  },

  addPeriods: async (
    yearId: string,
    periods: Array<{
      period_no: number;
      name: string;
      start_date: string;
      end_date: string;
      status?: string;
    }>
  ): Promise<FiscalYear> => {
    return request<FiscalYear>(`${BASE_URL}/${yearId}/periods`, {
      method: 'POST',
      body: JSON.stringify({ periods }),
    });
  },

  generatePeriods(yearId: string): Promise<FiscalYear> {
    return request<FiscalYear>(
      `${BASE_URL}/${yearId}/generate-periods`,
      {
        method: 'POST',
      }
    );
  },

  closeYear: async (
    yearId: string,
    payload?: { retained_earnings_account_id?: string | null }
  ): Promise<FiscalYear & { closing_journal_entry_id?: string | null }> => {
    return request(`${BASE_URL}/${yearId}/close`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  closeYearSimple: async (yearId: string): Promise<FiscalYear> => {
    return request<FiscalYear>(`${BASE_URL}/${yearId}/close-simple`, {
      method: 'POST',
    });
  },

  reopenYear: async (yearId: string): Promise<FiscalYear> => {
    return request<FiscalYear>(`${BASE_URL}/${yearId}/reopen`, {
      method: 'POST',
    });
  },

  setPeriodStatus: async (
    periodId: string,
    status: 'open' |  'locked'
  ): Promise<AccountingPeriod> => {
    return request<AccountingPeriod>(`${BASE_URL}/periods/${periodId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  closePeriod: async (periodId: string): Promise<AccountingPeriod> => {
    return request<AccountingPeriod>(`${BASE_URL}/periods/${periodId}/close`, {
      method: 'POST',
    });
  },
};