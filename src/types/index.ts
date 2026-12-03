// types/index.ts

// ═══════════════════════════════════════════════════════════════════════════
// Core entities
// ═══════════════════════════════════════════════════════════════════════════

export interface Permission {
  id: string;
  code: string;
  name: string;
  module: string;
}

export interface Role {
  id: string;
  name: string;
  is_system?: boolean;
  permissions_count?: number;
  permissions?: Permission[];
  created_at?: string;
}

export interface User {
  id: string;
  company_id: string;
  name: string;
  email: string;
  user_type: string;
  branch_id?: string | null;
  employee_id?: string | null;
  branch_name?: string | null;
  is_active: boolean;
  last_login?: string | null;
  created_at?: string;
  roles?: Role[];
  permissions?: string[];
  is_super_admin?: boolean;
}

export interface Company {
  id: string;
  name: string;
  name_en?: string | null;
  currency_id: string;
  tax_number?: string | null;
  address?: string | null;
  logo_url?: string | null;
  use_shared_logo?: boolean;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  country?: string | null;
  city?: string | null;
  default_markup_percentage?: number;
  currency_code?: string;
  currency_symbol?: string;
  is_active?: boolean;
  created_at?: string;
}

export interface Branch {
  id: string;
  company_id: string;
  name: string;
  code?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  manager_name?: string | null;
  warehouse_id?: string | null;
  warehouse_name?: string;
  is_active: boolean;
  is_main: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Customer {
  id: string;
  name: string;
  code?: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  tax_number?: string | null;
  credit_limit?: number | string;
  account_id?: string | null;
  is_active: boolean;
  created_at?: string;
  balance?: { outstanding: number };
}

export interface Supplier {
  id: string;
  name: string;
  code?: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  tax_number?: string | null;
  account_id?: string | null;
  connected_company_id?: string | null;
  is_active: boolean;
  created_at?: string;
  balance?: { outstanding: number };
}

// ═══════════════════════════════════════════════════════════════════════════
// Cost Centers & Accounting Periods
// ═══════════════════════════════════════════════════════════════════════════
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

export interface AccountingPeriod {
  id: string;
  company_id: string;
  fiscal_year_id?: string | null;
  name: string;
  start_date: string;
  end_date: string;
  status: 'open' | 'locked' | 'closed' | string;
  created_at?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Products & Warehouses
// ═══════════════════════════════════════════════════════════════════════════

export interface ProductUnit {
  unit_id: string;
  unit_name: string;
  unit_code: string;
  conversion_factor: number;
  is_base_unit: boolean;
  sale_price?: number | null;
  purchase_price?: number | null;
  min_selling_price?: number | null;
  barcode?: string | null;
}

export type ProductItemType =
  | 'stockable'
  | 'raw_material'
  | 'semi_finished'
  | 'finished_good'
  | 'service'
  | 'consumable'
  | string;

export interface Product {
  id: string;
  company_id?: string;
  sku: string;
  barcode?: string | null;
  name: string;
  unit: string;
  category?: string | null;
  description?: string | null;
  item_type?: ProductItemType;
  track_inventory?: boolean;
  track_batches?: boolean;
  track_expiry?: boolean;
  standard_cost?: number;
  cost_price: number;
  selling_price: number;
  profit_margin?: number;
  min_stock_level?: number;
  current_stock?: number;
  tax_rate_id?: string | null;
  tax_rate_name?: string | null;
  tax_rate_value?: number | null;
  base_unit_id?: string | null;
  base_unit_code?: string;
  base_unit_name?: string;
  inventory_account_id?: string | null;
  is_active?: boolean;
  created_at?: string;

  // B2B / network
  wholesale_price?: number;
  available_quantity?: number;
  reserved_quantity?: number;
  company_name?: string;
  is_network_product?: boolean;
  supplier_product_id?: string;
  quantity?: number;
  total_quantity?: number;
  live_batch_number?: string;
  live_expiry_date?: string;

  // الوحدات
  units?: ProductUnit[];

  // الدفعات
  batches?: Array<{
    batch_number?: string;
    expiry_date?: string;
    cost_price?: number | string;
    quantity?: number | string;
  }>;

  // Global product
  global_product_id?: string | null;
  global_name?: string;
  global_name_en?: string;
  global_scientific_name?: string;
  global_active_ingredient?: string;
  global_dosage_form?: string;
  global_strength?: string;
  global_product_type?: string;
  global_is_verified?: boolean;
  global_status?: string;
}

export interface Warehouse {
  id: string;
  name: string;
  code: string | null;
  warehouse_type?: string;
  manager: string | null;
  phone: string | null;
  location: string | null;
  is_active: boolean;
  is_default: boolean;
  created_at?: string;
}

export interface Batch {
  id: string;
  company_id: string;
  product_id: string;
  warehouse_id: string;
  batch_number: string;
  expiry_date: string | null;
  quantity: number | string;
  cost_price: number | string;
  cost_price_base?: number | string;
  product_name?: string;
  sku?: string;
  warehouse_name?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Purchase Orders
// ═══════════════════════════════════════════════════════════════════════════

export interface PurchaseOrderItem {
  id?: string;
  order_id?: string;
  product_id: string;
  product_name?: string;
  sku?: string;

  quantity: number;
  paid_quantity?: number;
  bonus_quantity?: number;
  unit_price: number;
  discount_rate?: number;
  discount_amount?: number;
  net_unit_price?: number;
  tax_rate?: number;
  tax_amount?: number;
  line_total: number;

  batch_number?: string | null;
  expiry_date?: string | null;

  // ✅ الوحدة
  unit_id?: string | null;
  conversion_factor?: number;
  unit_name?: string;
  unit_code?: string;
  base_quantity?: number;
  cost_center_id?: string | null;
}

export interface PurchaseOrder {
  id: string;
  order_number: string | number;
  supplier_id: string;
  supplier_name?: string;
  currency_id: string;
  currency_code?: string;
  exchange_rate?: number;
  order_date: string;
  subtotal: number | string;
  tax_total: number | string;
  total: number | string;
  status:
    | 'draft'
    | 'pending_approval'
    | 'approved'
    | 'rejected'
    | 'confirmed'
    | 'returned_for_edit'
    | 'cancelled';
  created_at?: string;
  items?: PurchaseOrderItem[];

  // الدفع
  payment_type?: 'cash' | 'credit' | 'partial';
  payment_method?:
    | 'cash'
    | 'bank'
    | 'cheque'
    | 'card'
    | 'wallet'
    | 'other'
    | null;
  payment_terms_days?: number;
  due_date?: string | null;
  paid_amount?: number;
  paid_at?: string | null;

  supplier_invoice_number?: string | null;
  supplier_invoice_date?: string | null;

  // الشبكة
  supplier_company_id?: string | null;
  buyer_company_id?: string;
  buyer_company_name?: string;
  supplier_company_name?: string;

  // تدقيق
  rejection_reason?: string | null;
  approved_at?: string | null;
  rejected_at?: string | null;
  approved_by?: string | null;
  rejected_by?: string | null;
  created_by?: string | null;
  created_by_name?: string;
  updated_at?: string | null;
  journal_entry_id?: string | null;
   purchase_request_id?: string | null;
  purchase_request_number?: string | null;
  rfq_id?: string | null;
  rfq_number?: string | null;
  rfq_quote_id?: string | null;
  rfq_quote_ref?: string | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// Sales Orders
// ═══════════════════════════════════════════════════════════════════════════

export interface SalesOrderItem {
  id?: string;
  order_id?: string;
  product_id: string;
  product_name?: string;
  sku?: string;

  quantity: number;
  paid_quantity?: number;
  bonus_quantity?: number;
  unit_price: number;
  discount_rate?: number;
  discount_amount?: number;
  net_unit_price?: number;
  tax_rate?: number;
  tax_amount?: number;
  line_total: number;

  batch_id?: string | null;

  // ✅ الوحدة
  unit_id?: string | null;
  conversion_factor?: number;
  unit_name?: string;
  unit_code?: string;
  base_quantity?: number;
  cost_center_id?: string | null;
}

export interface SalesOrder {
  id: string;
  order_number: string | number;
  customer_id: string;
  customer_name?: string;
  customer_code?: string;
  currency_id: string;
  currency_code?: string;
  exchange_rate?: number;
  order_date: string;
  subtotal: number | string;
  tax_total: number | string;
  total: number | string;
  status: 'draft' | 'confirmed' | 'invoiced' | 'cancelled' | 'pending_approval' | 'returned_for_edit';
  created_at?: string;
  items?: SalesOrderItem[];

  // ✅ المستودع
  warehouse_id?: string | null;
  warehouse_name?: string;
  warehouse_code?: string;

  // تدقيق
  created_by?: string | null;
  created_by_name?: string;
  updated_at?: string | null;
  journal_entry_id?: string | null;
  items_count?: number;
   quotation_id?: string | null;
  sales_quotation_number?: string | null;
  sales_quotation_revision?: number | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// Invoices
// ═══════════════════════════════════════════════════════════════════════════

export type InvoiceReferenceType =
  | 'sales_order'
  | 'purchase_order'
  | 'delivery_note'
  | 'manual'
  | 'other'
  | 'service_contract'
  | 'work_order'
  | 'progress_claim'
  | 'subcontractor_bill';

export interface InvoiceItem {
  id: string;
  product_id: string;
  product_name?: string;
  sku?: string;

  quantity: number;
  bonus_quantity?: number;
  unit_price: number;
  net_unit_price?: number;
  discount_rate?: number;
  discount_amount?: number;
  tax_rate: number;
  tax_amount: number;
  line_total: number;

  batch_id?: string | null;
  batch_number?: string | null;
  expiry_date?: string | null;

  // ✅ الوحدة
  unit_id?: string | null;
  conversion_factor?: number;
  unit_name?: string;
  unit_code?: string;
  base_quantity?: number;
  cost_center_id?: string | null;
  returned_qty?: number;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  invoice_type: 'sales' | 'purchase';
  customer_id?: string | null;
  supplier_id?: string | null;
  party_name?: string;
  party_code?: string;
  currency_id: string;
  currency_code?: string;
  currency_symbol?: string;
  exchange_rate?: number;
  invoice_date: string;
  due_date?: string | null;
  subtotal?: number | string;
  tax_total?: number | string;
  total: number | string;
  paid_amount: number | string;
  balance?: number | string;
  status: 'unpaid' | 'partial' | 'paid' | 'cancelled';
  reference_type?: InvoiceReferenceType | null;
  reference_id?: string | null;
  journal_entry_id?: string | null;
  created_at?: string;
  items?: InvoiceItem[];
  is_overdue?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// Payments
// ═══════════════════════════════════════════════════════════════════════════

export interface Payment {
  id: string;
  voucher_number?: string | null;
  external_reference?: string | null;
  description?: string | null;
  invoice_id?: string | null;
  invoice_number?: string;
  supplier_id?: string | null;
  customer_id?: string | null;
  party_name?: string;
  payment_type: 'receive' | 'pay' | 'refund' | 'credit_apply';
  amount: number | string;
  payment_date: string;
  method: 'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance';
  reference?: string | null;
  journal_entry_id?: string | null;
  currency_id?: string;
  currency_code?: string;
  notes?: string | null;
  refund_of_payment_id?: string | null;
  created_by?: string | null;
  created_at?: string;
  allocated_amount?: number;
  payment_group_id?: string | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// Expenses
// ══════════════════════════════════

export interface Expense {
  id: string;
  expense_number: string;
  expense_date: string;
  expense_category: string;
  expense_account_id: string;
  cost_center_id?: string | null;
  description: string;
  amount: number;
  currency_id: string;
  currency_code?: string;
  currency_symbol?: string;
  exchange_rate: number;
  payment_type: 'cash' | 'credit' | 'partial';
  payment_method?: 'cash' | 'bank' | 'cheque' | null;
  paid_amount: number;
  due_date?: string | null;
  status: 'draft' | 'posted' | 'partial' | 'paid' | 'cancelled' | 'approved';
  journal_entry_id?: string | null;
  external_reference?: string | null;
  supplier_id?: string | null;
  supplier_name?: string | null;
  supplier_code?: string;
  account_code?: string;
  account_name?: string;
  remaining_amount?: number;
  created_by?: string | null;
  created_by_name?: string;
  created_at: string;
  updated_at?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Returns
// ═══════════════════════════════════════════════════════════════════════════

export interface BatchOption {
  id: string;
  batch_number: string;
  expiry_date: string;
  quantity: number;
  cost_price: number;
}

export interface ReturnItem {
  id?: string;
  return_id?: string;
  product_id: string;
  product_name?: string;
  sku?: string;

  quantity: number;
  unit_price: number;
  tax_rate?: number;
  tax_amount?: number;
  line_total: number;
  cost_price?: number;
  discount_rate?: number;
  discount_amount?: number;
  net_unit_price?: number;

  batch_id?: string | null;

  // ✅ الوحدة
  unit_id?: string | null;
  conversion_factor?: number;
  unit_name?: string;
  unit_code?: string;
  base_quantity?: number;

  // ✅ اختياري (فقط في create)
  available_batches?: BatchOption[];
}

export interface ReturnItemRow {
  product_id: string;
  name: string;
  maxQty: number;
  quantity: number;
  unit_price: number;
  available_batches: BatchOption[];
  batch_id: string | null;
}

export interface Return {
  id: string;
  return_number: string;
  return_type: 'sales' | 'purchase';
  invoice_id: string;
  invoice_number?: string;
  party_name?: string;
  party_code?: string;

  customer_id?: string | null;
  supplier_id?: string | null;

  return_date: string;
  reason?: string | null;
  subtotal: number | string;
  tax_total: number | string;
  total: number | string;
  status: 'draft' | 'confirmed' | 'cancelled';
  currency_id?: string;
  currency_code?: string;
  currency_symbol?: string;
  exchange_rate?: number;
  journal_entry_id?: string | null;
  created_by?: string | null;
  created_by_name?: string;
  created_at?: string;
  updated_at?: string;
  items?: ReturnItem[];
  items_count?: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// Accounts
// ═══════════════════════════════════════════════════════════════════════════

export interface Account {
  id: string;
  code: string;
  name: string;
  account_type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  parent_id?: string | null;
  is_active: boolean;
  children?: Account[];
  level?: number;
  is_postable?: boolean;
  has_children?: boolean;
  has_journal_lines?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// Tax Rates
// ═══════════════════════════════════════════════════════════════════════════

export interface TaxRate {
  id: string;
  company_id: string;
  name: string;
  rate: number;
  is_default: boolean;
  is_active: boolean;
  created_at?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Journal Entries
// ═══════════════════════════════════════════════════════════════════════════

export type JournalSourceType =
  | 'sales'
  | 'purchase'
  | 'payment'
  | 'expense'
  | 'sale_return'
  | 'purchase_return'
  | 'manual'
  | 'adjustment'
  | 'sales_invoice'
  | 'sale_cogs'
  | 'purchase_payment'
  | 'sales_payment'
  | 'purchase_invoice'
  | 'goods_receipt'
  | 'credit_note'
  | 'debit_note'
  | 'payroll'
  | 'depreciation'
  | 'asset_disposal'
  | 'asset_purchase'
  | 'asset_maintenance'
  | 'custody'
  | 'custody_settlement'
  | 'advance'
  | 'advance_payment'
  | 'cash_transfer'
  | 'cash_transfer_dispatch'
  | 'cash_transfer_receipt'
  | 'bank_transaction'
  | 'bank_opening'
  | 'cash_register_opening'
  | 'cheque'
  | 'cash_shift_variance'
  | 'bank_reconciliation'
  | 'manufacturing'
  | 'production_order'
  | 'material_issue'
  | 'production_receipt'
  | 'scrap'
  | 'service_contract'
  | 'work_order'
  | 'project_cost'
  | 'progress_claim'
  | 'subcontractor_bill'
  | 'period_closing';

export interface JournalEntryLine {
  id?: string;
  account_id: string;
  account_code?: string;
  account_name?: string;
  cost_center_id?: string | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  debit: number;
  credit: number;
  description?: string;
  running_balance?: number;
}

export interface JournalEntry {
  id: string;
  entry_number: string | number;
  entry_number_display?: string | null;
  entry_date: string;
  description?: string;
  source_type?: JournalSourceType | string;
  source_id?: string | null;
  status: 'draft' | 'pending_approval' | 'posted' | string;
  total_debit?: number | string;
  total_credit?: number | string;
  lines_count?: number;
  lines?: JournalEntryLine[];
  created_by?: string | null;
  created_by_name?: string;
  created_at?: string;
  posted_at?: string | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// Manufacturing Module (Migration 015)
// ═══════════════════════════════════════════════════════════════════════════

export type WorkCenterType = 'machine' | 'assembly_line' | 'manual_station' | 'quality_lab' | 'packaging';

export interface WorkCenter {
  id: string;
  company_id: string;
  code: string;
  name: string;
  name_en?: string | null;
  work_center_type: WorkCenterType | string;
  branch_id?: string | null;
  cost_center_id?: string | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  hourly_labor_rate: number | string;
  hourly_overhead_rate: number | string;
  capacity_per_hour?: number | string | null;
  wip_account_id?: string | null;
  overhead_account_id?: string | null;
  is_active: boolean;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type BomType = 'manufacture' | 'assembly' | 'disassembly' | 'subcontract';
export type BomStatus = 'draft' | 'pending_approval' | 'active' | 'returned_for_edit' | 'rejected' | 'archived';

export interface BomItem {
  id?: string;
  company_id?: string;
  bom_id?: string;
  component_product_id: string;
  component_name?: string;
  component_sku?: string;
  quantity: number | string;
  unit_id?: string | null;
  unit?: string | null;
  conversion_factor: number | string;
  scrap_percent: number | string;
  is_optional: boolean;
  issue_method: 'manual' | 'backflush' | string;
  sort_order: number;
  notes?: string | null;
}

export interface BomOperation {
  id?: string;
  company_id?: string;
  bom_id?: string;
  operation_seq: number;
  operation_name: string;
  work_center_id?: string | null;
  work_center_name?: string | null;
  setup_minutes: number | string;
  run_minutes_per_unit: number | string;
  labor_cost_per_hour?: number | string;
  overhead_cost_per_hour?: number | string;
  notes?: string | null;
}

export interface Bom {
  id: string;
  company_id: string;
  bom_number: string;
  code?: string | null;
  name?: string | null;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  variant_name?: string | null;
  version: number;
  output_quantity: number | string;
  output_unit_id?: string | null;
  unit?: string | null;
  conversion_factor?: number | string;
  default_work_center_id?: string | null;
  scrap_percent?: number | string;
  bom_type: BomType | string;
  status: BomStatus | string;
  is_default: boolean;
  is_active: boolean;
  estimated_material_cost: number | string;
  estimated_labor_cost: number | string;
  estimated_overhead_cost: number | string;
  estimated_total_cost?: number | string;
  notes?: string | null;
  items?: BomItem[];
  operations?: BomOperation[];
  created_at?: string;
  updated_at?: string;
}

export type ProductionOrderStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'released'
  | 'in_progress'
  | 'completed'
  | 'closed'
  | 'returned_for_edit'
  | 'rejected'
  | 'cancelled';

export interface ProductionOrderMaterial {
  id: string;
  company_id: string;
  production_order_id: string;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  warehouse_id: string;
  warehouse_name?: string;
  unit_id?: string | null;
  conversion_factor: number | string;
  required_quantity: number | string;
  reserved_quantity: number | string;
  issued_quantity: number | string;
  returned_quantity: number | string;
  unit_cost: number | string;
  total_cost: number | string;
  sort_order: number;
}

export interface ProductionOrder {
  id: string;
  company_id: string;
  order_number: string;
  order_date: string;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  bom_id?: string | null;
  bom_number?: string | null;
  work_center_id?: string | null;
  work_center_name?: string | null;
  cost_center_id?: string | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  source_warehouse_id: string;
  wip_warehouse_id?: string | null;
  target_warehouse_id: string;
  unit_id?: string | null;
  conversion_factor: number | string;
  planned_quantity: number | string;
  produced_quantity: number | string;
  scrap_quantity: number | string;
  planned_start_date?: string | null;
  planned_end_date?: string | null;
  actual_start_at?: string | null;
  actual_end_at?: string | null;
  priority: 'low' | 'normal' | 'high' | 'urgent' | string;
  status: ProductionOrderStatus | string;
  wip_account_id?: string | null;
  actual_material_cost: number | string;
  actual_labor_cost: number | string;
  actual_overhead_cost: number | string;
  total_production_cost?: number | string;
  unit_production_cost: number | string;
  sales_order_id?: string | null;
  notes?: string | null;
  materials?: ProductionOrderMaterial[];
  created_at?: string;
  updated_at?: string;
}

export interface ProductionConsumptionItem {
  id?: string;
  consumption_id?: string;
  order_material_id?: string | null;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  batch_id?: string | null;
  batch_number?: string | null;
  unit_id?: string | null;
  conversion_factor: number | string;
  quantity: number | string;
  base_quantity: number | string;
  unit_cost: number | string;
  total_cost: number | string;
  stock_movement_id?: string | null;
}

export interface ProductionConsumption {
  id: string;
  company_id: string;
  consumption_number: string;
  production_order_id: string;
  order_number?: string;
  consumption_type: 'issue' | 'return' | string;
  consumption_date: string;
  warehouse_id: string;
  warehouse_name?: string;
  status: 'draft' | 'posted' | 'cancelled' | string;
  journal_entry_id?: string | null;
  notes?: string | null;
  items?: ProductionConsumptionItem[];
  created_at?: string;
  posted_at?: string | null;
}

export interface ProductionLaborOverheadLog {
  id: string;
  company_id: string;
  production_order_id: string;
  order_number?: string;
  work_center_id?: string | null;
  work_center_name?: string | null;
  employee_id?: string | null;
  employee_name?: string | null;
  log_date: string;
  cost_category: 'direct_labor' | 'overhead' | 'subcontract_service' | string;
  hours_worked: number | string;
  hourly_rate: number | string;
  amount: number | string;
  offset_account_id?: string | null;
  journal_entry_id?: string | null;
  status: 'draft' | 'posted' | 'cancelled' | string;
  notes?: string | null;
  created_at?: string;
}

export interface ProductionOutput {
  id: string;
  company_id: string;
  output_number: string;
  production_order_id: string;
  order_number?: string;
  output_type: 'finished_good' | 'by_product' | 'scrap' | string;
  output_date: string;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  warehouse_id: string;
  warehouse_name?: string;
  batch_id?: string | null;
  batch_number?: string | null;
  expiry_date?: string | null;
  unit_id?: string | null;
  conversion_factor: number | string;
  quantity: number | string;
  base_quantity: number | string;
  unit_cost: number | string;
  total_cost: number | string;
  qc_status: 'not_required' | 'pending' | 'passed' | 'failed' | string;
  stock_movement_id?: string | null;
  journal_entry_id?: string | null;
  status: 'draft' | 'posted' | 'cancelled' | string;
  notes?: string | null;
  created_at?: string;
  posted_at?: string | null;
}

export type QualityInspectionReferenceType =
  | 'production_output'
  | 'production_order'
  | 'goods_receipt'
  | 'product_batch';

export type QualityInspectionResult = 'pending' | 'passed' | 'partial' | 'failed';

export interface QualityInspection {
  id: string;
  company_id: string;
  inspection_number: string;
  inspection_date: string;
  reference_type: QualityInspectionReferenceType | string;
  reference_id: string;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  batch_id?: string | null;
  batch_number?: string | null;
  inspected_quantity: number | string;
  passed_quantity: number | string;
  failed_quantity: number | string;
  result: QualityInspectionResult | string;
  inspector_employee_id?: string | null;
  inspector_name?: string | null;
  checklist_results: any[];
  corrective_action?: string | null;
  notes?: string | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Currency
// ═══════════════════════════════════════════════════════════════════════════

export interface Currency {
  id: string;
  code: string;
  name: string;
  symbol?: string;
  is_base?: boolean;
}

export interface ExchangeRate {
  id: string;
  currency_id: string;
  currency_code?: string;
  currency_name?: string;
  rate: number;
  rate_date: string;
  created_at?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Dashboard Report
// ═══════════════════════════════════════════════════════════════════════════

export interface DashboardReport {
  sales_today: { count: number; amount: string | number };
  sales_month: { count: number; amount: string | number };
  purchases_month: { count: number; amount: string | number };
  receivables: { balance: string | number };
  payables: { balance: string | number };
  cash_balance: { balance: string | number };
  bank_balance: string | number;
  low_stock_count: number;
  expiring_batches_count: number;
  overdue_invoices: { count: number; amount: string | number };
  returns_month: { count: number; amount: string | number };
}

// ═══════════════════════════════════════════════════════════════════════════
// B2B
// ═══════════════════════════════════════════════════════════════════════════

export interface CompanyConnection {
  id: string;
  requester_company_id: string;
  receiver_company_id: string;
  status: string;
  created_at?: string;
  updated_at?: string;

  connected_company_id?: string;
  connected_company_name?: string;
  connected_company_email?: string | null;
  connected_company_phone?: string | null;
  connected_company_address?: string | null;
  connected_company_city?: string | null;
  connected_company_country?: string | null;
  connected_company_tax_number?: string | null;
  connected_company_logo_url?: string | null;

  direction?: 'sent' | 'received';
  requester_company?: {
    id: string;
    name: string;
    tax_number?: string;
    phone?: string;
  };
  receiver_company?: {
    id: string;
    name: string;
    tax_number?: string;
    phone?: string;
  };
}

export interface RegisteredCompanyItem {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  tax_number?: string | null;
  website?: string | null;
  logo_url?: string | null;
  is_active?: boolean;
  created_at?: string;

  business_type?:
    | 'manufacturer'
    | 'distributor'
    | 'warehouse'
    | 'pharmacy'
    | string;
  business_type_label?: string;
  verified?: boolean;
  rating?: number;
  products_count?: number;

  connection_status?: 'none' | 'pending' | 'accepted' | 'rejected' | 'blocked';
  connection_id?: string | null;
  connection_direction?: 'sent' | 'received' | null;

  is_from_database?: boolean;
  source?:
    | 'database_suppliers'
    | 'database_customers'
    | 'mock'
    | string;
}

export interface CompanyPost {
  id: string;
  company_id: string;
  company_name?: string;
  title: string;
  content: string;
  media_url?: string | null;
  is_public: boolean;
  likes_count: number;
  comments_count: number;
  created_at: string;
  is_liked_by_me?: boolean;
  user_has_liked?: boolean;
  company?: { id: string; name: string };
}

export interface PostComment {
  id: string;
  post_id: string;
  company_id?: string;
  company_name?: string;
  comment_text: string;
  created_at: string;
  user?: { id: string; name: string };
  company?: { id: string; name: string };
}

// ═══════════════════════════════════════════════════════════════════════════
// Global Products
// ═══════════════════════════════════════════════════════════════════════════

export interface GlobalProduct {
  id: string;
  barcode?: string | null;
  sku?: string | null;
  name: string;
  name_en?: string | null;
  name_ar?: string | null;
  scientific_name?: string | null;
  active_ingredient?: string | null;
  dosage_form?: string | null;
  strength?: string | null;
  product_type?:
    | 'drug'
    | 'supplement'
    | 'cosmetic'
    | 'food'
    | 'device'
    | 'herbal'
    | 'veterinary'
    | 'other';
  manufacturer?: string | null;
  manufacturer_country?: string | null;
  marketing_company?: string | null;
  unit: string;
  category?: string | null;
  requires_prescription?: boolean;
  is_controlled?: boolean;
  is_otc?: boolean;
  is_verified: boolean;
  status?: 'active' | 'inactive' | 'archived' | 'merged' | 'pending_review';
  image_url?: string | null;
  created_by_company_id?: string;
  verified_by?: string | null;
  verified_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Notifications
// ═══════════════════════════════════════════════════════════════════════════

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  data?: any;
}

// ═══════════════════════════════════════════════════════════════════════════
// Pagination
// ═══════════════════════════════════════════════════════════════════════════

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: Pagination;
}

// ═══════════════════════════════════════════════════════════════════════════
// Validation
// ═══════════════════════════════════════════════════════════════════════════

export interface ValidationErrorDetail {
  field: string;
  message: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// Provisioning
// ═══════════════════════════════════════════════════════════════════════════

export type ProvisioningJobStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type ProvisioningStepStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface ProvisioningStep {
  key: string;
  order: number;
  label_ar: string;
  status: ProvisioningStepStatus;
  attempts: number;
  last_error: string | null;
  started_at: string | null;
  completed_at: string | null;
}

export interface ProvisioningProgress {
  completed_steps: number;
  total_steps: number;
  percent: number;
}

export interface ProvisioningStatus {
  job_id: string;
  company_id: string;
  status: ProvisioningJobStatus;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  next_retry_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  progress: ProvisioningProgress;
  steps: ProvisioningStep[];
}

export interface ProvisioningSummary {
  status: ProvisioningJobStatus;
  job_id?: string;
}

