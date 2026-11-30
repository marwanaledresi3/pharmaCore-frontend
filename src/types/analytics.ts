// types/analytics.ts

export interface UserPreferences {
  user_id?: string;
  theme_mode: 'light' | 'dark' | 'system';
  language: string;
  sidebar_collapsed: boolean;
  table_density: 'compact' | 'comfortable' | 'spacious';
  pinned_routes: string[];
  dashboard_widgets: Record<string, any>;
  shortcuts_enabled: boolean;
  sound_enabled: boolean;
  onboarding_dismissed: boolean;
}

export interface ExecutiveKpi {
  company_id: string;
  company_name?: string;
  cash_balance: number;
  bank_balance: number;
  total_liquid_funds: number;
  accounts_receivable: number;
  accounts_payable: number;
  inventory_valuation: number;
  mtd_revenue: number;
  mtd_expense: number;
  mtd_net_profit: number;
}

export interface TrialBalanceRow {
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: string;
  opening_debit: number;
  opening_credit: number;
  period_debit: number;
  period_credit: number;
  closing_debit: number;
  closing_credit: number;
}

export interface TrialBalanceReport {
  from_date: string;
  to_date: string;
  rows: TrialBalanceRow[];
  totals: {
    opening_debit: number;
    opening_credit: number;
    period_debit: number;
    period_credit: number;
    closing_debit: number;
    closing_credit: number;
  };
}

export interface IncomeStatementRow {
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: string;
  net_amount: number;
}

export interface IncomeStatementReport {
  from_date: string;
  to_date: string;
  revenues: IncomeStatementRow[];
  cogs: IncomeStatementRow[];
  expenses: IncomeStatementRow[];
  totals: {
    total_revenue: number;
    total_cogs: number;
    gross_profit: number;
    total_expense: number;
    net_profit: number;
  };
}

export interface AgingRow {
  party_id: string;
  party_code: string | null;
  party_name: string;
  total_due: number;
  current_bucket: number;
  days_1_30: number;
  days_31_60: number;
  days_61_90: number;
  days_over_90: number;
}

export interface AgingReport {
  party_type: 'customer' | 'supplier';
  as_of_date: string;
  rows: AgingRow[];
  totals: {
    total_due: number;
    current_bucket: number;
    days_1_30: number;
    days_31_60: number;
    days_61_90: number;
    days_over_90: number;
  };
}

export interface CostCenterPnlRow {
  cost_center_id: string;
  code: string;
  name: string;
  center_type: string;
  is_active: boolean;
  total_revenue: number;
  total_cost: number;
  net_profit: number;
}

export interface InventoryValuationRow {
  warehouse_id: string;
  warehouse_name: string;
  warehouse_type: string;
  product_id: string;
  sku: string;
  product_name: string;
  item_type: string;
  batch_id: string;
  batch_number: string;
  expiry_date: string | null;
  days_to_expiry: number | null;
  quantity: number;
  unit_cost: number;
  total_value: number;
}

export interface ManufacturingVarianceRow {
  production_order_id: string;
  order_number: string;
  order_date: string;
  product_name: string;
  status: string;
  planned_quantity: number;
  produced_quantity: number;
  scrap_quantity: number;
  planned_material_cost: number;
  actual_material_cost: number;
  planned_labor_cost: number;
  actual_labor_cost: number;
  planned_overhead_cost: number;
  actual_overhead_cost: number;
  planned_total_cost: number;
  actual_total_cost: number;
  cost_variance: number;
  unit_production_cost: number;
}