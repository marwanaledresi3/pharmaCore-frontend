// types/fiscalPeriods.ts

export type FiscalYearStatus = 'open' | 'closed';
export type AccountingPeriodStatus = 'open' | 'locked' | 'closed';

export interface AccountingPeriod {
  id: string;
  company_id: string;
  fiscal_year_id: string;
  period_no: number;
  name: string;
  start_date: string;
  end_date: string;
  status: AccountingPeriodStatus;
  closed_by: string | null;
  closed_by_name?: string | null;
  closed_at: string | null;
}

export interface FiscalYear {
  id: string;
  company_id: string;
  code: string;
  name: string;
  start_date: string;
  end_date: string;
  status: FiscalYearStatus;
  closed_by: string | null;
  closed_by_name?: string | null;
  closed_at: string | null;
  periods_count?: number;
  open_periods_count?: number;
  locked_periods_count?: number;
  closed_periods_count?: number;
  periods?: AccountingPeriod[];
  created_at: string;
}

export const PERIOD_STATUS_LABELS: Record<AccountingPeriodStatus, string> = {
  open: 'مفتوحة',
  locked: 'مقفلة مؤقتاً',
  closed: 'مغلقة نهائياً',
};