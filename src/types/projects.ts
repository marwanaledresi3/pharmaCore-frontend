// types/projects.ts

export type ProjectType =
  | 'construction'
  | 'infrastructure'
  | 'renovation'
  | 'epc'
  | 'fit_out'
  | 'maintenance_project'
  | 'internal_development'
  | 'other';

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  construction: 'مقاولات وإنشاءات',
  infrastructure: 'بنية تحتية',
  renovation: 'ترميم وتأهيل',
  epc: 'هندسة وتوريد وبناء (EPC)',
  fit_out: 'تشطيبات وديكور',
  maintenance_project: 'مشروع صيانة',
  internal_development: 'تطوير داخلي',
  other: 'أخرى',
};

export type ProjectStatus =
  | 'draft'
  | 'pending_approval'
  | 'active'
  | 'on_hold'
  | 'completed'
  | 'closed'
  | 'cancelled';
export type ClaimStatus = 'draft' | 'pending_approval' | 'approved' | 'returned_for_edit' | 'rejected' | 'posted' | 'cancelled';

export interface ProjectPhase {
  id: string;
  project_id: string;
  parent_phase_id: string | null;
  phase_code: string;
  name: string;
  planned_start_date: string | null;
  planned_end_date: string | null;
  weight_percent: number;
  completion_percent: number;
  budget_amount: number;
  status: 'not_started' | 'in_progress' | 'completed' | 'on_hold';
  sort_order: number;
}

export interface ProjectBoqItem {
  id: string;
  project_id: string;
  phase_id: string | null;
  phase_name?: string | null;
  item_code: string;
  description: string;
  product_id: string | null;
  product_sku?: string | null;
  product_name?: string | null;
  unit_id: string | null;
  unit_name: string | null;
  unit_code?: string | null;
  contract_quantity: number;
  unit_price: number;
  total_contract_amount: number;
  estimated_unit_cost: number;
  executed_quantity: number;
  billed_quantity: number;
  sort_order: number;
  notes: string | null;
}

export interface ProjectVariationOrder {
  id: string;
  project_id: string;
  vo_number: string;
  vo_date: string;
  title: string;
  description: string | null;
  amount_delta: number;
  days_delta: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'returned_for_edit' | 'rejected' | 'cancelled';
  created_by_name?: string | null;
}

export interface ProjectProgressLog {
  id: string;
  project_id: string;
  phase_id: string | null;
  phase_name?: string | null;
  log_date: string;
  reported_by_name?: string | null;
  completion_percent: number;
  work_summary: string;
  issues_and_risks: string | null;
  created_at: string;
}

export interface ProjectFinancialSummary {
  project_id: string;
  project_number: string;
  name: string;
  status: ProjectStatus;
  completion_percent: number;
  original_contract_value: number;
  variation_orders_value: number;
  revised_contract_value: number;
  estimated_budget_cost: number;
  billed_gross: number;
  customer_retention_held: number;
  subcontractor_billed: number;
  subcontractor_retention_held: number;
  actual_revenue: number;
  actual_cost: number;
  actual_profit: number;
  remaining_budget: number;
}

export interface Project {
  id: string;
  project_number: string;
  name: string;
  name_en: string | null;
  project_type: ProjectType;
  customer_id: string | null;
  customer_name?: string | null;
  branch_id: string | null;
  branch_name?: string | null;
  cost_center_id: string | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  site_warehouse_id: string | null;
  site_warehouse_name?: string | null;
  project_manager_id: string | null;
  project_manager_name?: string | null;
  currency_id: string;
  currency_code?: string;
  exchange_rate: number;
  contract_number: string | null;
  contract_date: string | null;
  start_date: string | null;
  expected_end_date: string | null;
  actual_end_date: string | null;
  original_contract_value: number;
  variation_orders_value: number;
  revised_contract_value: number;
  estimated_budget_cost: number;
  advance_payment_percent: number;
  retention_percent: number;
  completion_percent: number;
  status: ProjectStatus;
  location: string | null;
  notes: string | null;
  phases?: ProjectPhase[];
  boq_items?: ProjectBoqItem[];
  variation_orders?: ProjectVariationOrder[];
  progress_logs?: ProjectProgressLog[];
  financial_summary?: ProjectFinancialSummary | null;
  created_at: string;
}

export interface ProgressClaimItem {
  id?: string;
  boq_item_id?: string | null;
  boq_item_code?: string | null;
  boq_contract_quantity?: number;
  description: string;
  unit_price: number;
  previous_quantity: number;
  current_quantity: number;
  cumulative_quantity?: number;
  current_amount?: number;
  completion_percent?: number;
  notes?: string | null;
}

export interface ProgressClaim {
  id: string;
  project_id: string;
  project_number?: string;
  project_name?: string;
  claim_number: string;
  claim_sequence: number;
  claim_type: 'interim' | 'final';
  claim_date: string;
  period_from: string | null;
  period_to: string | null;
  customer_id: string;
  customer_name?: string;
  currency_id: string;
  currency_code?: string;
  gross_cumulative_amount: number;
  previous_claims_amount: number;
  gross_current_amount: number;
  advance_deduction: number;
  retention_amount: number;
  other_deductions: number;
  tax_rate: number;
  tax_amount: number;
  net_receivable_amount: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'returned_for_edit' | 'rejected' | 'posted' | 'cancelled';
  invoice_id: string | null;
  invoice_number?: string | null;
  journal_entry_id: string | null;
  journal_entry_number?: string | null;
  notes: string | null;
  items?: ProgressClaimItem[];
  created_at: string;
}

export interface Subcontractor {
  id: string;
  code: string | null;
  name: string;
  supplier_id: string | null;
  supplier_name?: string | null;
  specialty: string | null;
  tax_number: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  is_active: boolean;
  notes: string | null;
}

export interface SubcontractorContract {
  id: string;
  project_id: string;
  project_number?: string;
  project_name?: string;
  subcontractor_id: string;
  subcontractor_name?: string;
  contract_number: string;
  title: string;
  contract_date: string;
  start_date: string | null;
  end_date: string | null;
  currency_id: string;
  currency_code?: string;
  contract_value: number;
  retention_percent: number;
  advance_percent: number;
  scope_of_work: string | null;
  status: 'draft' | 'pending_approval' | 'active' | 'completed' | 'terminated' | 'cancelled';
}

export interface SubcontractorBillItem {
  id?: string;
  boq_item_id?: string | null;
  description: string;
  unit_price: number;
  previous_quantity: number;
  current_quantity: number;
  line_amount?: number;
}

export interface SubcontractorBill {
  id: string;
  project_id: string;
  project_number?: string;
  project_name?: string;
  subcontractor_id: string;
  subcontractor_name?: string;
  contract_id: string | null;
  contract_number?: string | null;
  bill_number: string;
  bill_sequence: number;
  bill_date: string;
  currency_code?: string;
  gross_current_amount: number;
  advance_deduction: number;
  retention_amount: number;
  other_deductions: number;
  tax_rate: number;
  tax_amount: number;
  net_payable_amount: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'returned_for_edit' | 'rejected' | 'posted' | 'cancelled';
  invoice_id: string | null;
  invoice_number?: string | null;
  journal_entry_id: string | null;
  journal_entry_number?: string | null;
  notes: string | null;
  items?: SubcontractorBillItem[];
}

export interface ProjectMaterialIssueItem {
  id?: string;
  boq_item_id?: string | null;
  product_id: string;
  product_sku?: string;
  product_name?: string;
  batch_id?: string | null;
  batch_number?: string | null;
  quantity: number;
  base_quantity?: number;
  unit_cost?: number;
  total_cost?: number;
}

export interface ProjectMaterialIssue {
  id: string;
  issue_number: string;
  project_id: string;
  project_number?: string;
  project_name?: string;
  phase_id: string | null;
  phase_name?: string | null;
  warehouse_id: string;
  warehouse_name?: string;
  issue_type: 'issue' | 'return';
  issue_date: string;
  status: 'draft' | 'posted' | 'cancelled';
  journal_entry_id: string | null;
  journal_entry_number?: string | null;
  notes: string | null;
  items?: ProjectMaterialIssueItem[];
}