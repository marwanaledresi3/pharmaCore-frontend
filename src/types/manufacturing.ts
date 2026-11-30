// types/manufacturing.ts

export type WorkCenterType =
  | 'machine'
  | 'assembly_line'
  | 'manual_station'
  | 'quality_lab'
  | 'packaging';

export const WORK_CENTER_TYPE_LABELS: Record<WorkCenterType, string> = {
  machine: 'آلة / معدة',
  assembly_line: 'خط تجميع / إنتاج',
  manual_station: 'محطة عمل يدوية',
  quality_lab: 'مختبر جودة',
  packaging: 'خط تعبئة وتغليف',
};

export interface WorkCenter {
  id: string;
  company_id: string;
  code: string;
  name: string;
  name_en: string | null;
  work_center_type: WorkCenterType;
  branch_id: string | null;
  branch_name?: string | null;
  cost_center_id: string | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  hourly_labor_rate: number;
  hourly_overhead_rate: number;
  capacity_per_hour: number;
  wip_account_id: string | null;
  wip_account_code?: string | null;
  wip_account_name?: string | null;
  overhead_account_id: string | null;
  overhead_account_code?: string | null;
  overhead_account_name?: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
}

export type BomType = 'manufacture' | 'assembly' | 'disassembly' | 'subcontract';
export type BomStatus = 'draft' | 'pending_approval' | 'active' | 'returned_for_edit' | 'rejected' | 'archived';

export const BOM_TYPE_LABELS: Record<BomType, string> = {
  manufacture: 'تصنيع',
  assembly: 'تجميع',
  disassembly: 'تفكيك',
  subcontract: 'تصنيع لدى الغير',
};

export interface BomItem {
  id?: string;
  component_product_id: string;
  component_sku?: string;
  component_name?: string;
  component_item_type?: string;
  component_cost_price?: number;
  quantity: number;
  unit_id?: string | null;
  unit_code?: string | null;
  unit_name?: string | null;
  unit?: string | null;
  conversion_factor: number;
  scrap_percent: number;
  is_optional?: boolean;
  issue_method?: 'manual' | 'backflush';
  sort_order?: number;
  notes?: string | null;
}

export interface BomOperation {
  id?: string;
  operation_seq: number;
  operation_name: string;
  work_center_id?: string | null;
  work_center_code?: string | null;
  work_center_name?: string | null;
  setup_minutes: number;
  run_minutes_per_unit: number;
  labor_cost_per_hour: number;
  overhead_cost_per_hour: number;
  notes?: string | null;
}

export interface Bom {
  id: string;
  bom_number: string;
  code: string | null;
  name: string | null;
  product_id: string;
  product_sku?: string;
  product_name?: string;
  product_unit?: string;
  variant_name: string | null;
  version: number;
  output_quantity: number;
  output_unit_id: string | null;
  output_unit_name?: string | null;
  output_unit_code?: string | null;
  unit: string | null;
  conversion_factor: number;
  default_work_center_id: string | null;
  default_work_center_name?: string | null;
  scrap_percent: number;
  bom_type: BomType;
  status: BomStatus;
  is_default: boolean;
  is_active: boolean;
  estimated_material_cost: number;
  estimated_labor_cost: number;
  estimated_overhead_cost: number;
  estimated_total_cost: number;
  approval_request_id: string | null;
  notes: string | null;
  items_count?: number;
  operations_count?: number;
  items?: BomItem[];
  operations?: BomOperation[];
  created_at: string;
}

export type ProductionPriority = 'low' | 'normal' | 'high' | 'urgent';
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

export const PRODUCTION_PRIORITY_LABELS: Record<ProductionPriority, string> = {
  low: 'منخفضة',
  normal: 'عادية',
  high: 'عالية',
  urgent: 'عاجلة',
};

export interface ProductionOrderMaterial {
  id: string;
  product_id: string;
  product_sku?: string;
  product_name?: string;
  warehouse_id: string;
  warehouse_name?: string;
  unit_id: string | null;
  unit_name?: string | null;
  conversion_factor: number;
  required_quantity: number;
  reserved_quantity: number;
  issued_quantity: number;
  returned_quantity: number;
  unit_cost: number;
  total_cost: number;
}

export interface ProductionConsumptionItem {
  id: string;
  order_material_id: string | null;
  product_id: string;
  product_name?: string;
  product_sku?: string;
  batch_id: string | null;
  batch_number?: string | null;
  quantity: number;
  base_quantity: number;
  unit_cost: number;
  total_cost: number;
}

export interface ProductionConsumption {
  id: string;
  consumption_number: string;
  production_order_id: string;
  consumption_type: 'issue' | 'return';
  consumption_date: string;
  warehouse_id: string;
  warehouse_name?: string;
  status: 'draft' | 'posted' | 'cancelled';
  journal_entry_id: string | null;
  journal_entry_number?: string | null;
  notes: string | null;
  items: ProductionConsumptionItem[];
  created_at: string;
}

export type CostCategory = 'direct_labor' | 'overhead' | 'subcontract_service';

export const COST_CATEGORY_LABELS: Record<CostCategory, string> = {
  direct_labor: 'عمالة مباشرة',
  overhead: 'مصاريف صناعية غير مباشرة',
  subcontract_service: 'خدمات تصنيع خارجية',
};

export interface ProductionLaborOverheadLog {
  id: string;
  production_order_id: string;
  work_center_id: string | null;
  work_center_name?: string | null;
  employee_id: string | null;
  employee_name?: string | null;
  log_date: string;
  cost_category: CostCategory;
  hours_worked: number;
  hourly_rate: number;
  amount: number;
  offset_account_id: string | null;
  offset_account_code?: string | null;
  offset_account_name?: string | null;
  journal_entry_id: string | null;
  journal_entry_number?: string | null;
  status: 'draft' | 'posted' | 'cancelled';
  notes: string | null;
}

export type ProductionOutputType = 'finished_good' | 'by_product' | 'scrap';
export type QcStatus = 'not_required' | 'pending' | 'passed' | 'failed';

export const OUTPUT_TYPE_LABELS: Record<ProductionOutputType, string> = {
  finished_good: 'منتج تام',
  by_product: 'منتج ثانوي',
  scrap: 'هالك / تالف',
};

export interface ProductionOutput {
  id: string;
  output_number: string;
  production_order_id: string;
  output_type: ProductionOutputType;
  output_date: string;
  product_id: string;
  warehouse_id: string;
  warehouse_name?: string;
  batch_id: string | null;
  batch_number: string | null;
  expiry_date: string | null;
  quantity: number;
  base_quantity: number;
  unit_cost: number;
  total_cost: number;
  qc_status: QcStatus;
  journal_entry_id: string | null;
  journal_entry_number?: string | null;
  status: 'draft' | 'posted' | 'cancelled';
  notes: string | null;
}

export type QcReferenceType = 'production_output' | 'production_order' | 'goods_receipt' | 'product_batch';
export type QcResult = 'pending' | 'passed' | 'partial' | 'failed';

export const QC_REFERENCE_LABELS: Record<QcReferenceType, string> = {
  production_output: 'توريد إنتاج',
  production_order: 'أمر إنتاج',
  goods_receipt: 'إذن استلام مشتريات',
  product_batch: 'تشغيلة مخزون',
};

export interface QualityInspection {
  id: string;
  inspection_number: string;
  inspection_date: string;
  reference_type: QcReferenceType;
  reference_id: string;
  product_id: string;
  product_sku?: string;
  product_name?: string;
  batch_id: string | null;
  batch_number?: string | null;
  inspected_quantity: number;
  passed_quantity: number;
  failed_quantity: number;
  result: QcResult;
  inspector_employee_id: string | null;
  inspector_name?: string | null;
  checklist_results: Array<{ parameter: string; expected?: string; actual?: string; passed: boolean }>;
  corrective_action: string | null;
  notes: string | null;
  created_at: string;
}

export interface ProductionOrder {
  id: string;
  order_number: string;
  order_date: string;
  product_id: string;
  product_sku?: string;
  product_name?: string;
  product_track_expiry?: boolean;
  bom_id: string | null;
  bom_number?: string | null;
  bom_name?: string | null;
  work_center_id: string | null;
  work_center_name?: string | null;
  cost_center_id: string | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  source_warehouse_id: string;
  source_warehouse_name?: string;
  wip_warehouse_id: string | null;
  wip_warehouse_name?: string | null;
  target_warehouse_id: string;
  target_warehouse_name?: string;
  unit_id: string | null;
  unit_name?: string | null;
  conversion_factor: number;
  planned_quantity: number;
  produced_quantity: number;
  scrap_quantity: number;
  planned_start_date: string | null;
  planned_end_date: string | null;
  actual_start_at: string | null;
  actual_end_at: string | null;
  priority: ProductionPriority;
  status: ProductionOrderStatus;
  wip_account_id: string | null;
  actual_material_cost: number;
  actual_labor_cost: number;
  actual_overhead_cost: number;
  total_production_cost: number;
  unit_production_cost: number;
  sales_order_id: string | null;
  approval_request_id: string | null;
  notes: string | null;
  materials?: ProductionOrderMaterial[];
  consumptions?: ProductionConsumption[];
  labor_overhead_logs?: ProductionLaborOverheadLog[];
  outputs?: ProductionOutput[];
  quality_inspections?: QualityInspection[];
  created_at: string;
}

export interface ManufacturingSummary {
  total_orders: number;
  active_orders: number;
  completed_orders: number;
  total_planned_qty: number;
  total_produced_qty: number;
  total_scrap_qty: number;
  total_material_cost: number;
  total_labor_cost: number;
  total_overhead_cost: number;
  total_production_cost: number;
}