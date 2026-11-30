// types/services.ts

export type ServiceContractType =
  | 'retainer'
  | 'maintenance'
  | 'sla_support'
  | 'consulting'
  | 'subscription'
  | 'time_and_material'
  | 'other';

export const SERVICE_CONTRACT_TYPE_LABELS: Record<ServiceContractType, string> = {
  retainer: 'عقد أتعاب دوري (Retainer)',
  maintenance: 'عقد صيانة',
  sla_support: 'دعم فني باتفاقية SLA',
  consulting: 'استشارات',
  subscription: 'اشتراك دوري',
  time_and_material: 'بالوقت والمواد',
  other: 'أخرى',
};

export type BillingCycle =
  | 'one_time'
  | 'monthly'
  | 'quarterly'
  | 'semi_annual'
  | 'annual'
  | 'milestone'
  | 'on_completion';

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  one_time: 'دفعة واحدة',
  monthly: 'شهري',
  quarterly: 'ربع سنوي',
  semi_annual: 'نصف سنوي',
  annual: 'سنوي',
  milestone: 'حسب المراحل',
  on_completion: 'عند الإنجاز',
};

export type ServiceContractStatus =
  | 'draft'
  | 'pending_approval'
  | 'active'
  | 'suspended'
  | 'expired'
  | 'terminated'
  | 'completed'
  | 'returned_for_edit'
  | 'rejected'
  | 'cancelled';

export interface ServiceContractItem {
  id?: string;
  product_id?: string | null;
  product_sku?: string | null;
  product_name?: string | null;
  description: string;
  unit_id?: string | null;
  unit_name?: string | null;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  line_total?: number;
}

export interface ContractBillingSchedule {
  id: string;
  contract_id: string;
  contract_number?: string;
  contract_title?: string;
  customer_name?: string;
  currency_code?: string;
  installment_no: number;
  period_from: string;
  period_to: string;
  billing_date: string;
  due_date: string | null;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  status: 'scheduled' | 'invoiced' | 'skipped' | 'cancelled';
  invoice_id: string | null;
  invoice_number?: string | null;
  journal_entry_id: string | null;
  journal_entry_number?: string | null;
}

export interface ServiceContractProfitability {
  contract_id: string;
  contract_number: string;
  title: string;
  contract_type: ServiceContractType;
  start_date: string;
  end_date: string;
  status: ServiceContractStatus;
  contract_value: number;
  included_hours: number;
  total_work_orders: number;
  completed_work_orders: number;
  total_hours_logged: number;
  work_orders_direct_cost: number;
  billed_revenue: number;
  gl_cost: number;
  estimated_profit: number;
}

export interface ServiceContract {
  id: string;
  contract_number: string;
  title: string;
  contract_type: ServiceContractType;
  customer_id: string;
  customer_name?: string;
  branch_id: string | null;
  branch_name?: string | null;
  cost_center_id: string | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  account_manager_id: string | null;
  account_manager_name?: string | null;
  currency_id: string;
  currency_code?: string;
  start_date: string;
  end_date: string;
  auto_renew: boolean;
  renewal_notice_days: number;
  billing_cycle: BillingCycle;
  contract_value: number;
  periodic_amount: number;
  tax_rate: number;
  included_hours: number;
  overage_hourly_rate: number;
  sla_response_hours: number | null;
  sla_resolution_hours: number | null;
  status: ServiceContractStatus;
  terms_and_conditions: string | null;
  notes: string | null;
  pending_schedules_count?: number;
  work_orders_count?: number;
  items?: ServiceContractItem[];
  billing_schedules?: ContractBillingSchedule[];
  work_orders?: Array<{
    id: string;
    work_order_number: string;
    title: string;
    work_order_date: string;
    status: string;
    actual_hours: number;
    total_actual_cost: number;
    total_billable: number;
  }>;
  profitability?: ServiceContractProfitability | null;
  created_at: string;
}

export type WorkOrderType =
  | 'service_delivery'
  | 'preventive_maintenance'
  | 'corrective_repair'
  | 'installation'
  | 'inspection'
  | 'consulting'
  | 'other';

export const WORK_ORDER_TYPE_LABELS: Record<WorkOrderType, string> = {
  service_delivery: 'تقديم خدمة',
  preventive_maintenance: 'صيانة وقائية',
  corrective_repair: 'إصلاح / صيانة تصحيحية',
  installation: 'تركيب وتشغيل',
  inspection: 'فحص ومعاينة',
  consulting: 'استشارة',
  other: 'أخرى',
};

export type WorkOrderBillingMode =
  | 'covered_by_contract'
  | 'fixed_fee'
  | 'time_and_material'
  | 'non_billable';

export const BILLING_MODE_LABELS: Record<WorkOrderBillingMode, string> = {
  covered_by_contract: 'مغطى ضمن العقد',
  fixed_fee: 'أتعاب ثابتة',
  time_and_material: 'بالساعات والمواد',
  non_billable: 'غير مفوتر',
};

export type WorkOrderPriority = 'low' | 'normal' | 'high' | 'urgent';

export type WorkOrderStatus =
  | 'draft'
  | 'pending_approval'
  | 'scheduled'
  | 'in_progress'
  | 'on_hold'
  | 'completed'
  | 'invoiced'
  | 'closed'
  | 'returned_for_edit'
  | 'rejected'
  | 'cancelled';

export interface WorkOrderTimesheet {
  id: string;
  work_order_id: string;
  employee_id: string;
  employee_name?: string;
  work_date: string;
  hours_worked: number;
  hourly_cost_rate: number;
  hourly_bill_rate: number;
  total_cost: number;
  total_billable: number;
  is_billable: boolean;
  description: string | null;
  status: 'draft' | 'approved' | 'rejected';
  approved_by_name?: string | null;
}

export interface WorkOrderMaterial {
  id: string;
  work_order_id: string;
  product_id: string;
  product_sku?: string;
  product_name?: string;
  warehouse_id: string;
  warehouse_name?: string;
  batch_id: string | null;
  batch_number?: string | null;
  quantity: number;
  base_quantity: number;
  unit_cost: number;
  total_cost: number;
  unit_bill_price: number;
  total_billable: number;
  is_billable: boolean;
  status: 'draft' | 'issued' | 'cancelled';
}

export interface WorkOrder {
  id: string;
  work_order_number: string;
  work_order_date: string;
  title: string;
  description: string | null;
  work_order_type: WorkOrderType;
  customer_id: string | null;
  customer_name?: string | null;
  service_contract_id: string | null;
  contract_number?: string | null;
  contract_title?: string | null;
  assigned_employee_id: string | null;
  assigned_employee_name?: string | null;
  cost_center_id: string | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  currency_id: string;
  currency_code?: string;
  priority: WorkOrderPriority;
  billing_mode: WorkOrderBillingMode;
  estimated_hours: number;
  actual_hours: number;
  labor_cost: number;
  materials_cost: number;
  other_cost: number;
  total_actual_cost: number;
  billable_amount: number;
  tax_rate: number;
  tax_amount: number;
  total_billable: number;
  status: WorkOrderStatus;
  invoice_id: string | null;
  invoice_number?: string | null;
  cost_journal_entry_number?: string | null;
  revenue_journal_entry_number?: string | null;
  customer_rating: number | null;
  resolution_notes: string | null;
  timesheets?: WorkOrderTimesheet[];
  materials?: WorkOrderMaterial[];
  created_at: string;
}