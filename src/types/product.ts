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
  | 'service'
  | 'raw_material'
  | 'semi_finished'
  | 'finished_good'
  | 'consumable';

export type ProductType =
  | 'drug'
  | 'supplement'
  | 'cosmetic'
  | 'food'
  | 'device'
  | 'herbal'
  | 'veterinary'
  | 'other';

/** ✅ مطابق لـ PRICING_POLICIES */
export type PricingPolicy = 'fixed' | 'auto_markup';

// ... Product interface كما هو

export interface Product {
  id: string;
  company_id?: string;
  sku: string;
  barcode?: string | null;
  name: string;
  unit: string;
  category?: string | null;
  item_type?: ProductItemType;
  track_inventory?: boolean;
  track_batches?: boolean;
  track_expiry?: boolean;
  standard_cost?: number;
  cost_price: number;
  selling_price: number;
  profit_margin?: number;
  markup_percentage?: number | null;
  pricing_policy?: PricingPolicy;
  min_stock_level?: number;
  current_stock?: number;
  tax_rate_id?: string | null;
  tax_rate_name?: string | null;
  tax_rate_value?: number | null;
  base_unit_id?: string | null;
  base_unit_code?: string;
  base_unit_name?: string;
  revenue_account_id?: string | null;
  inventory_account_id?: string | null;
  cogs_account_id?: string | null;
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
