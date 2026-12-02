// types/approvals.ts

export type ApprovalDocumentType =
  | 'purchase_request'
  | 'purchase_order'
  | 'purchase_invoice'
  | 'purchase_return'
  | 'sales_quote'
  | 'sales_order'
  | 'sales_discount'
  | 'sales_return'
  | 'expense'
  | 'payment'
  | 'cash_transfer'
  | 'cash_shift_close'
  | 'stock_adjustment'
  | 'stock_scrap'
  | 'credit_note'
  | 'debit_note'
  | 'journal_entry'
  | 'payroll_run'
  | 'leave_request'
  | 'employee_advance'
  | 'bom'
  | 'production_order'
  | 'service_contract'
  | 'work_order'
  | 'project_budget'
  | 'progress_claim'
  | 'subcontractor_contract'
  | 'subcontractor_bill' 
  | 'custom';

export const APPROVAL_DOCUMENT_TYPE_LABELS: Record<ApprovalDocumentType, string> = {
  purchase_request: 'طلب شراء',
  purchase_order: 'أمر شراء',
  purchase_invoice: 'فاتورة شراء',
  purchase_return: 'مرتجع شراء',
  sales_quote: 'عرض سعر',
  sales_order: 'أمر بيع',
  sales_discount: 'خصم استثنائي',
  sales_return: 'مرتجع بيع',
  expense: 'مصروف تشغيلي',
  payment: 'سند قبض / صرف',
  cash_transfer: 'تحويل مالي',
  cash_shift_close: 'إغلاق وردية صندوق',
  stock_adjustment: 'تسوية جرد',
  stock_scrap: 'إتلاف مخزون',
  credit_note: 'إشعار دائن',
  debit_note: 'إشعار مدين',
  journal_entry: 'قيد يومية',
  payroll_run: 'مسير رواتب',
  leave_request: 'طلب إجازة',
  employee_advance: 'سلفة موظف',
  bom: 'قائمة مواد (BOM)',
  production_order: 'أمر إنتاج',
  service_contract: 'عقد خدمة',
  work_order: 'أمر عمل',
  project_budget: 'أمر تغيير / موازنة مشروع',
  progress_claim: 'مستخلص عميل',
  subcontractor_contract: 'عقد مقاول باطن',
  subcontractor_bill: 'مستخلص مقاول باطن',
  custom: 'طلب إداري خاص',
};

export type ConditionField =
  | 'amount'
  | 'branch_id'
  | 'department_id'
  | 'currency_id'
  | 'payment_type'
  | 'discount_rate'
  | 'difference_amount'
  | 'category'
  | 'custom_field';

export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'between';

export type ApproverType =
  | 'user'
  | 'role'
  | 'direct_manager'
  | 'department_manager'
  | 'branch_manager';

export interface ApprovalWorkflowCondition {
  id?: string;
  field_name: ConditionField;
  operator: ConditionOperator;
  value_json: any;
}

export interface ApprovalWorkflowStep {
  id?: string;
  step_order: number;
  step_name: string;
  execution_mode: 'sequential' | 'parallel';
  parallel_completion_rule: 'all' | 'any_one';
  approver_type: ApproverType;
  approver_user_id?: string | null;
  approver_user_name?: string | null;
  approver_role_id?: string | null;
  approver_role_name?: string | null;
  min_amount?: number | null;
  max_amount?: number | null;
  sla_hours?: number | null;
  can_skip_if_requester_is_approver?: boolean;
  is_active?: boolean;
}

export interface ApprovalWorkflow {
  id: string;
  company_id: string;
  code: string | null;
  name: string;
  description: string | null;
  document_type: ApprovalDocumentType;
  priority: number;
  allow_self_approval: boolean;
  on_resubmit_mode: 'restart' | 'resume_from_returned_step';
  auto_approve_if_no_steps: boolean;
  is_active: boolean;
  steps_count?: number;
  conditions_count?: number;
  created_by_name?: string | null;
  conditions?: ApprovalWorkflowCondition[];
  steps?: ApprovalWorkflowStep[];
  created_at?: string;
}

export interface ApprovalDelegation {
  id: string;
  delegator_user_id: string;
  delegator_name?: string;
  delegate_user_id: string;
  delegate_name?: string;
  document_type: ApprovalDocumentType | null;
  valid_from: string;
  valid_to: string;
  reason: string | null;
  is_active: boolean;
  created_at: string;
}

export type ApprovalRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'returned_for_edit'
  | 'cancelled';

export interface ApprovalRequestStep {
  id: string;
  revision_no: number;
  step_order: number;
  step_name: string;
  execution_mode: 'sequential' | 'parallel';
  parallel_completion_rule: 'all' | 'any_one';
  approver_type: ApproverType;
  assigned_user_id: string | null;
  assigned_user_name?: string | null;
  assigned_role_id: string | null;
  assigned_role_name?: string | null;
  delegated_from_user_id?: string | null;
  delegated_from_name?: string | null;
  status: 'waiting' | 'pending' | 'approved' | 'rejected' | 'returned' | 'skipped' | 'cancelled';
  is_active_step: boolean;
  due_at: string | null;
  acted_by_name?: string | null;
  acted_at: string | null;
  comment: string | null;
}

export interface ApprovalDecision {
  id: string;
  revision_no: number;
  step_order: number | null;
  action: string;
  actor_user_id: string;
  actor_name?: string;
  on_behalf_of_name?: string | null;
  comment: string | null;
  decided_at: string;
}

export interface ApprovalRequest {
  id: string;
  request_number: string;
  workflow_id: string | null;
  workflow_name?: string | null;
  document_type: ApprovalDocumentType;
  entity_table: string;
  entity_id: string;
  document_number: string | null;
  title: string;
  amount: number;
  currency_id: string | null;
  currency_code?: string | null;
  currency_symbol?: string | null;
  branch_name?: string | null;
  department_name?: string | null;
  requested_by: string;
  requested_by_name?: string;
  submitted_at: string;
  current_step_order: number | null;
  status: ApprovalRequestStatus;
  revision_count: number;
  final_decision_by_name?: string | null;
  final_decision_at: string | null;
  final_comment: string | null;
  due_at: string | null;
  steps?: ApprovalRequestStep[];
  decisions?: ApprovalDecision[];
}

export interface PendingApprovalTask {
  step_id: string;
  request_id: string;
  request_number: string;
  document_type: ApprovalDocumentType;
  entity_table: string;
  entity_id: string;
  document_number: string | null;
  title: string;
  amount: number;
  currency_code?: string | null;
  requested_by_name?: string;
  submitted_at: string;
  step_order: number;
  step_name: string;
  execution_mode: 'sequential' | 'parallel';
  due_at: string | null;
  is_overdue: boolean;
}

export interface ApprovalDashboardStats {
  pending_total: number;
  returned_total: number;
  approved_total: number;
  rejected_total: number;
  my_pending_requests: number;
  my_returned_requests: number;
  my_inbox_count: number;
  my_overdue_count: number;
  company_overdue_count: number;
}

export interface CustomApprovalRequest {
  id: string;
  request_number: string;
  category: string;
  title: string;
  description: string | null;
  amount: number;
  currency_code?: string | null;
  branch_name?: string | null;
  department_name?: string | null;
  status: string;
  requested_by_name?: string;
  approval_request_id: string | null;
  created_at: string;
}