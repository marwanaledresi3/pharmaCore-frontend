// types/budgets.ts

export type BudgetType = 'operational' | 'capital' | 'project' | 'department';
export type BudgetStatus =
  | 'draft' | 'pending_approval' | 'approved'
  | 'rejected' | 'active' | 'closed';
export type BudgetItemType = 'revenue' | 'expense' | 'capital' | 'transfer';
export type BudgetPeriodType = 'annual' | 'quarterly' | 'monthly' | 'one_time';

export interface Budget {
  id: string;
  company_id: string;
  budget_number: string;
  fiscal_year_id: string;
  fiscal_year_code: string;
  fiscal_year_name: string;
  name: string;
  budget_type: BudgetType;
  start_date: string;
  end_date: string;
  total_budget: number;
  currency_id: string;
  currency_code: string;
  exchange_rate: number;
  status: BudgetStatus;
  approved_by: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  created_by: string | null;
  created_by_name: string | null;
  notes: string | null;
  total_budgeted: number;
  total_actual: number;
  items?: BudgetItem[];
  created_at: string;
  updated_at: string;
}

export interface BudgetItem {
  id: string;
  company_id: string;
  budget_id: string;
  account_id: string | null;
  account_code: string | null;
  account_name: string | null;
  cost_center_id: string | null;
  cost_center_code: string | null;
  cost_center_name: string | null;
  item_name: string;
  item_type: BudgetItemType;
  period_type: BudgetPeriodType;
  budgeted_amount: number;
  actual_amount: number;
  variance_amount: number;
  variance_percentage: number;
  notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CreateBudgetPayload {
  name: string;
  fiscal_year_id: string;
  budget_type?: BudgetType;
  start_date: string;
  end_date: string;
  total_budget?: number;
  currency_id?: string;
  notes?: string | null;
  items?: CreateBudgetItemPayload[];
}

export interface CreateBudgetItemPayload {
  account_id?: string | null;
  cost_center_id?: string | null;
  item_name: string;
  item_type?: BudgetItemType;
  period_type?: BudgetPeriodType;
  budgeted_amount?: number;
  notes?: string | null;
  sort_order?: number;
}