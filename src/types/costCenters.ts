// types/costCenters.ts

export type CostCenterType =
  | 'general'
  | 'department'
  | 'project'
  | 'production_line'
  | 'service_contract'
  | 'branch';

export const COST_CENTER_TYPE_LABELS: Record<CostCenterType, string> = {
  general: 'عام',
  department: 'قسم / إدارة',
  project: 'مشروع',
  production_line: 'خط إنتاج',
  service_contract: 'عقد خدمة',
  branch: 'فرع',
};

export interface CostCenter {
  id: string;
  company_id: string;
  code: string;
  name: string;
  name_en: string | null;
  parent_id: string | null;
  parent_code?: string | null;
  parent_name?: string | null;
  center_type: CostCenterType;
  branch_id: string | null;
  branch_name?: string | null;
  department_id: string | null;
  department_name?: string | null;
  manager_employee_id: string | null;
  manager_name?: string | null;
  is_postable: boolean;
  is_active: boolean;
  notes: string | null;
  has_children?: boolean;
  children?: CostCenter[];
  created_at: string;
  updated_at: string;
}

export interface CostCenterSummaryRow {
  id: string;
  code: string;
  name: string;
  center_type: CostCenterType;
  parent_id: string | null;
  total_debit: number;
  total_credit: number;
  net_balance: number;
  lines_count: number;
}