// api/productsApi.ts
import { request, normalizeList } from './client';
import { Product } from '../types/product';
import {

  TaxRate, PaginatedResult,
  Account,
} from '../types';
// ═══════════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════════

export interface ProductStockBatch {
  warehouse_id: string;
  warehouse_name: string;
  batch_id: string;
  batch_number: string;
  expiry_date: string | null;
  quantity: number;
  cost_price: number;
  cost_price_base?: number | null;
}

export interface ProductStockDetails {
  total_quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  base_unit: { id: string; code: string; name: string } | null;
  batches: ProductStockBatch[];
}

export interface ListProductsParams {
  search?: string;
  is_active?: boolean;
  item_type?: string;
  product_type?: string;
  has_global_link?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateProductPayload {
  sku: string;
  name: string;
  unit: string;
  barcode?: string;
  category?: string;
  item_type?: string;
  standard_cost?: number;
  track_inventory?: boolean;
  track_batches?: boolean;
  track_expiry?: boolean;
  cost_price?: number;
  selling_price?: number;
  profit_margin?: number;
  markup_percentage?: number | null;
  pricing_policy?: 'fixed' | 'auto_markup';
  min_stock_level?: number;
  tax_rate_id?: string;
  revenue_account_id?: string;
  inventory_account_id?: string;
  cogs_account_id?: string;
  base_unit_id?: string;
  global_product_id?: string;
}

export interface ProductUnitInput {
  unit_id: string;
  conversion_factor: number;
  sale_price?: number | null;
  purchase_price?: number | null;
  barcode?: string | null;
  is_base_unit?: boolean;
}

export interface CreateProductWithUnitsPayload extends CreateProductPayload {
  units?: ProductUnitInput[];
}

// ═══════════════════════════════════════════════════════════════════════════
// Global Catalog Search
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════
// Global Catalog
// ═══════════════════════════════════════════════════════════════════════════

export interface GlobalProductSearchResult {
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
  package_size?: string | null;
  manufacturer?: string | null;
  manufacturer_country?: string | null;
  marketing_company?: string | null;
  product_type?: string | null;
  therapeutic_class?: string | null;
  atc_code?: string | null;
  unit?: string | null;
  category?: string | null;
  requires_prescription?: boolean;
  is_controlled?: boolean;
  is_otc?: boolean;
  image_url?: string | null;
  status?: string;
  is_verified?: boolean;
  created_by_company_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface GlobalProductSearchParams {
  search?: string;
  product_type?: string;
  status?: string;
  is_verified?: boolean;
  is_otc?: boolean;
  requires_prescription?: boolean;
  atc_code?: string;
  manufacturer?: string;
  category?: string;
  page?: number;
  limit?: number;
}

export interface GlobalProductSearchResponse {
  items: GlobalProductSearchResult[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}


// }
// ═══════════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════════

/**
 * يبني payload إنشاء المنتج (بدون units).
 */
function buildCreatePayload(
  data: Partial<CreateProductPayload> & Record<string, any>
): Record<string, any> {
  const payload: Record<string, any> = {
    sku: data.sku?.trim(),
    name: data.name?.trim(),
    unit: data.unit?.trim(),
  };

  if (data.barcode && String(data.barcode).trim()) {
    payload.barcode = String(data.barcode).trim();
  }
  if (data.category && String(data.category).trim()) {
    payload.category = String(data.category).trim();
  }
  if (data.item_type) {
    payload.item_type = String(data.item_type).trim();
  }

  if (data.standard_cost !== undefined && data.standard_cost !== null) {
    payload.standard_cost = Number(data.standard_cost);
  }
  if (typeof data.track_inventory === 'boolean') {
    payload.track_inventory = data.track_inventory;
  }
  if (typeof data.track_batches === 'boolean') {
    payload.track_batches = data.track_batches;
  }
  if (typeof data.track_expiry === 'boolean') {
    payload.track_expiry = data.track_expiry;
  }

  if (data.cost_price !== undefined && data.cost_price !== null) {
    payload.cost_price = Number(data.cost_price);
  }
  if (data.selling_price !== undefined && data.selling_price !== null) {
    payload.selling_price = Number(data.selling_price);
  }
  if (data.profit_margin !== undefined && data.profit_margin !== null) {
    payload.profit_margin = Number(data.profit_margin);
  }
  if (data.min_stock_level !== undefined && data.min_stock_level !== null) {
    payload.min_stock_level = Number(data.min_stock_level);
  }

  if (data.markup_percentage !== undefined) {
    payload.markup_percentage = data.markup_percentage;
  }
  if (data.pricing_policy) {
    payload.pricing_policy = data.pricing_policy;
  }

  if (data.tax_rate_id) payload.tax_rate_id = data.tax_rate_id;
  if (data.revenue_account_id) payload.revenue_account_id = data.revenue_account_id;
  if (data.inventory_account_id) payload.inventory_account_id = data.inventory_account_id;
  if (data.cogs_account_id) payload.cogs_account_id = data.cogs_account_id;

  if (data.base_unit_id) payload.base_unit_id = data.base_unit_id;

  if (data.global_product_id) {
    payload.global_product_id = data.global_product_id;
  }

  return payload;
}

/**
 * يبني payload تحديث المنتج.
 */
function buildUpdatePayload(
  data: Partial<Product> & Partial<CreateProductPayload> & Record<string, any>
): Record<string, any> {
  const payload: Record<string, any> = {};

  if (data.name !== undefined) payload.name = String(data.name).trim();
  if (data.unit !== undefined) payload.unit = String(data.unit).trim();
  if (data.barcode !== undefined) {
    payload.barcode = data.barcode ? String(data.barcode).trim() : null;
  }
  if (data.category !== undefined) {
    payload.category = data.category ? String(data.category).trim() : null;
  }
  if (data.item_type !== undefined) {
    payload.item_type = data.item_type ? String(data.item_type).trim() : null;
  }
  if (data.standard_cost !== undefined) {
    payload.standard_cost = Number(data.standard_cost);
  }
  if (typeof data.track_inventory === 'boolean') {
    payload.track_inventory = data.track_inventory;
  }
  if (typeof data.track_batches === 'boolean') {
    payload.track_batches = data.track_batches;
  }
  if (typeof data.track_expiry === 'boolean') {
    payload.track_expiry = data.track_expiry;
  }
  if (data.cost_price !== undefined) payload.cost_price = Number(data.cost_price);
  if (data.selling_price !== undefined) payload.selling_price = Number(data.selling_price);
  if (data.profit_margin !== undefined) payload.profit_margin = Number(data.profit_margin);
  if (data.is_active !== undefined) payload.is_active = data.is_active;
  if (data.min_stock_level !== undefined) payload.min_stock_level = Number(data.min_stock_level);

  if (data.markup_percentage !== undefined) {
    payload.markup_percentage = data.markup_percentage;
  }
  if (data.pricing_policy) {
    payload.pricing_policy = data.pricing_policy;
  }

  if (data.tax_rate_id !== undefined) {
    payload.tax_rate_id = data.tax_rate_id || null;
  }
  if (data.revenue_account_id !== undefined) {
    payload.revenue_account_id = data.revenue_account_id || null;
  }
  if (data.inventory_account_id !== undefined) {
    payload.inventory_account_id = data.inventory_account_id || null;
  }
  if (data.cogs_account_id !== undefined) {
    payload.cogs_account_id = data.cogs_account_id || null;
  }

  if (data.base_unit_id !== undefined) {
    payload.base_unit_id = data.base_unit_id || null;
  }

  if (data.global_product_id !== undefined) {
    payload.global_product_id = data.global_product_id || null;
  }

  return payload;
}

/**
 * يبني مصفوفة الوحدات الفرعية (product_units).
 */
function buildUnitsPayload(units: ProductUnitInput[]): ProductUnitInput[] {
  return units
    .filter((u) => u.unit_id)
    .map((u) => ({
      unit_id: u.unit_id,
      conversion_factor: Number(u.conversion_factor) || 1,
      sale_price: u.sale_price != null ? Number(u.sale_price) : null,
      purchase_price: u.purchase_price != null ? Number(u.purchase_price) : null,
      barcode: u.barcode && String(u.barcode).trim() ? String(u.barcode).trim() : null,
      is_base_unit: u.is_base_unit === true,
    }));
}


// ═══════════════════════════════════════════════════════════════════════════
// productsApi
// ═══════════════════════════════════════════════════════════════════════════

export const productsApi = {
  // ══════════════════════════════════════════════════════════════
  // List / Get
  // ══════════════════════════════════════════════════════════════

  list: async (params?: ListProductsParams): Promise<PaginatedResult<Product>> => {
    const normalizedParams = params
      ? {
          ...params,
          item_type: params.item_type ?? params.product_type,
        }
      : undefined;
    const res = await request<unknown>('/products', { params: normalizedParams });
    return normalizeList<Product>(res);
  },

  getOne: async (id: string): Promise<Product> => {
    return request<Product>(`/products/${id}`);
  },

  // ══════════════════════════════════════════════════════════════
  // Stock
  // ══════════════════════════════════════════════════════════════

  /**
   * جلب مخزون منتج واحد (batches).
   * GET /products/:id/stock → { total_quantity, batches, base_unit, ... }
   */
  getStock: async (id: string): Promise<ProductStockDetails> => {
    const response = await request<ProductStockDetails>(`/products/${id}/stock`);

    return {
      total_quantity: Number(response?.total_quantity ?? 0),
      reserved_quantity: Number(response?.reserved_quantity ?? 0),
      available_quantity: Number(response?.available_quantity ?? 0),
      base_unit: response?.base_unit ?? null,
      batches: Array.isArray(response?.batches)
        ? response.batches.map((b) => ({
            warehouse_id: b.warehouse_id,
            warehouse_name: b.warehouse_name || 'المستودع الرئيسي',
            batch_id: b.batch_id,
            batch_number: b.batch_number || '',
            expiry_date: b.expiry_date ?? null,
            quantity: Number(b.quantity) || 0,
            cost_price: Number(b.cost_price) || 0,
            cost_price_base: b.cost_price_base ?? null,
          }))
        : [],
    };
  },

  /**
   * جلب مخزون كل المنتجات (للشبكة / التقارير).
   * GET /products/stock → Product[]
   */
  getAllStock: async (companyId?: string): Promise<Product[]> => {
    const response = await request<unknown>('/products/stock', {
      params: companyId ? { company_id: companyId } : undefined,
    });

    let rows: any[] = [];
    if (Array.isArray(response)) {
      rows = response;
    } else if (
      response !== null &&
      typeof response === 'object' &&
      'data' in response &&
      Array.isArray((response as { data: unknown }).data)
    ) {
      rows = (response as { data: unknown[] }).data;
    }

    return rows.map((row: any) => {
      const batches = Array.isArray(row.batches) ? row.batches : [];
      const liveBatch =
        batches.find((b: any) => Number(b.quantity) > 0) ?? batches[0];

      const totalQty = Number(row.total_quantity ?? 0);
      const reservedQty = Number(row.reserved_quantity ?? 0);
      const availableQty = Number(row.available_quantity ?? totalQty - reservedQty);

      return {
        ...row,
        id: row.id ?? row.product_id,
        name: row.name ?? row.product_name,
        sku: row.sku ?? row.product_sku ?? '',
        cost_price: Number(liveBatch?.cost_price ?? row.cost_price ?? 0),
        selling_price: Number(row.selling_price ?? 0),
        wholesale_price: Number(liveBatch?.cost_price ?? row.cost_price ?? 0),
        quantity: availableQty,
        total_quantity: totalQty,
        current_stock: availableQty,
        available_quantity: availableQty,
        reserved_quantity: reservedQty,
        live_batch_number: liveBatch?.batch_number ?? '',
        live_expiry_date: liveBatch?.expiry_date ?? null,
        units: Array.isArray(row.units) ? row.units : [],
      } as Product;
    });
  },


  // ══════════════════════════════════════════════════════════════
  // Global Catalog (الكتالوج العالمي)
  // ══════════════════════════════════════════════════════════════

  /**
   * 🔍 البحث في الكتالوج العالمي
   * GET /global-products/search?search=...&product_type=...&limit=20
   *
   * ⚠️ الـ query parameter هو `search` وليس `q`!
   * ⚠️ يعيد { success, items, pagination }
   */
  searchGlobalProducts: async (
    query: string,
    options: Partial<GlobalProductSearchParams> = {}
  ): Promise<GlobalProductSearchResponse> => {
    const res = await request<{
      success: boolean;
      items: GlobalProductSearchResult[];
      pagination: GlobalProductSearchResponse['pagination'];
    }>('/global-products/search', {
      params: {
        search: query.trim() || undefined,
        status: options.status ?? 'active',
        product_type: options.product_type,
        is_verified: options.is_verified,
        is_otc: options.is_otc,
        requires_prescription: options.requires_prescription,
        atc_code: options.atc_code,
        manufacturer: options.manufacturer,
        category: options.category,
        page: options.page ?? 1,
        limit: Math.min(options.limit ?? 20, 100),
      },
    });

    return {
      items: Array.isArray(res?.items) ? res.items : [],
      pagination: res?.pagination ?? { page: 1, limit: 20, total: 0, pages: 0 },
    };
  },

  /**
   * جلب منتج عالمي واحد بالمعرف.
   * GET /global-products/:id
   */
  getGlobalProduct: async (id: string): Promise<GlobalProductSearchResult> => {
    const res = await request<{ success: boolean; data: GlobalProductSearchResult }>(
      `/global-products/${id}`
    );
    if (!res?.data) throw new Error('Global product not found');
    return res.data;
  },

  /**
   * بحث بالباركود (للماسح الضوئي).
   * GET /global-products/by-barcode/:barcode
   */
  getGlobalProductByBarcode: async (barcode: string): Promise<GlobalProductSearchResult | null> => {
    try {
      const res = await request<{ success: boolean; data: GlobalProductSearchResult }>(
        `/global-products/by-barcode/${encodeURIComponent(barcode)}`
      );
      return res?.data ?? null;
    } catch {
      return null;
    }
  },
  

  // ══════════════════════════════════════════════════════════════
  // Lookups (المستدعاة في ProductsPage.tsx)
  // ══════════════════════════════════════════════════════════════

  /**
   * جلب معدلات الضرائب النشطة.
   * GET /tax-rates
   */
  getTaxRates: async (includeInactive = false): Promise<TaxRate[]> => {
    const res = await request<unknown>('/tax-rates', {
      params: includeInactive ? { include_inactive: 'true' } : undefined,
    });
    if (Array.isArray(res)) return res as TaxRate[];
    if (res && typeof res === 'object' && 'data' in res && Array.isArray((res as any).data)) {
      return (res as any).data;
    }
    return [];
  },

  /**
   * جلب الحسابات حسب النوع (revenue | asset | expense).
   * GET /accounts
   */
  getAccounts: async (type?: string): Promise<Account[]> => {
    const res = await request<unknown>('/accounts', {
      params: type ? { type, is_active: 'true' } : { is_active: 'true' },
    });
    if (Array.isArray(res)) return res as Account[];
    if (res && typeof res === 'object' && 'data' in res) {
      const data = (res as any).data;
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.items)) return data.items;
    }
    return [];
  },

  // ══════════════════════════════════════════════════════════════
  // Batches (الدفعات)
  // ══════════════════════════════════════════════════════════════

  /**
   * جلب دفعات منتج واحد.
   * GET /products/:id/batches
   */
  getBatches: async (productId: string): Promise<ProductStockBatch[]> => {
    const res = await request<{ success: boolean; data: ProductStockBatch[] }>(
      `/products/${productId}/batches`
    );
    return Array.isArray(res?.data) ? res.data : [];
  },

  // ══════════════════════════════════════════════════════════════
  // Product Units CRUD (إدارة وحدات المنتج)
  // ══════════════════════════════════════════════════════════════

  /**
   * إضافة وحدة فرعية لمنتج.
   * POST /products/:id/units
   */
  createUnit: async (
    productId: string,
    data: ProductUnitInput
  ): Promise<any> => {
    return request(`/products/${productId}/units`, {
      method: 'POST',
      body: JSON.stringify({
        unit_id: data.unit_id,
        conversion_factor: Number(data.conversion_factor),
        is_base_unit: data.is_base_unit ?? false,
        sale_price: data.sale_price != null ? Number(data.sale_price) : null,
        purchase_price: data.purchase_price != null ? Number(data.purchase_price) : null,
        barcode: data.barcode?.trim() || null,
      }),
    });
  },

  /**
   * تعديل وحدة فرعية لمنتج.
   * PUT /products/:id/units/:unitId
   */
  updateUnit: async (
    productId: string,
    unitId: string,
    data: Partial<Omit<ProductUnitInput, 'unit_id' | 'is_base_unit'>>
  ): Promise<any> => {
    const payload: Record<string, any> = {};
    if (data.conversion_factor !== undefined) {
      payload.conversion_factor = Number(data.conversion_factor);
    }
    if (data.sale_price !== undefined) {
      payload.sale_price = data.sale_price != null ? Number(data.sale_price) : null;
    }
    if (data.purchase_price !== undefined) {
      payload.purchase_price = data.purchase_price != null ? Number(data.purchase_price) : null;
    }
    if (data.barcode !== undefined) {
      payload.barcode = data.barcode?.trim() || null;
    }

    return request(`/products/${productId}/units/${unitId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  /**
   * حذف وحدة فرعية من منتج.
   * DELETE /products/:id/units/:unitId
   */
  deleteUnit: async (
    productId: string,
    unitId: string
  ): Promise<{ success: boolean; message: string }> => {
    return request(`/products/${productId}/units/${unitId}`, {
      method: 'DELETE',
    });
  },

  // ══════════════════════════════════════════════════════════════
  // Pricing (التسعير)
  // ══════════════════════════════════════════════════════════════

  /**
   * تعديل سعر البيع يدوياً.
   * PUT /products/:id/selling-price
   */
  updateSellingPrice: async (
    productId: string,
    sellingPrice: number
  ): Promise<any> => {
    return request(`/products/${productId}/selling-price`, {
      method: 'PUT',
      body: JSON.stringify({ selling_price: Number(sellingPrice) }),
    });
  },

  /**
   * إعادة حساب سعر البيع لمنتج واحد تلقائياً.
   * POST /products/:id/recalculate-price
   */
  recalculateSellingPrice: async (productId: string): Promise<any> => {
    return request(`/products/${productId}/recalculate-price`, {
      method: 'POST',
    });
  },

  /**
   * إعادة حساب أسعار البيع لكل منتجات الشركة (auto_markup).
   * POST /products/recalculate-all-prices
   */
  recalculateAllSellingPrices: async (): Promise<{ updated: number; results: any[] }> => {
    const res = await request<{
      success: boolean;
      data: { updated: number; results: any[] };
    }>('/products/recalculate-all-prices', {
      method: 'POST',
    });
    return res.data;
  },

  // ══════════════════════════════════════════════════════════════
  // Global Catalog Management (إدارة ومساهمات الكتالوج العالمي)
  // ══════════════════════════════════════════════════════════════

  /**
   * إنشاء منتج جديد في الكتالوج العالمي مباشرة.
   * POST /global-products
   */
  createGlobalProduct: async (
    data: Partial<GlobalProductSearchResult> & Record<string, any>
  ): Promise<GlobalProductSearchResult> => {
    const res = await request<{ success: boolean; data: GlobalProductSearchResult }>(
      '/global-products',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    return res.data;
  },

  /**
   * تعديل منتج في الكتالوج العالمي.
   * PATCH /global-products/:id
   */
  updateGlobalProduct: async (
    id: string,
    data: Partial<GlobalProductSearchResult> & Record<string, any>
  ): Promise<GlobalProductSearchResult> => {
    const res = await request<{ success: boolean; data: GlobalProductSearchResult }>(
      `/global-products/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      }
    );
    return res.data;
  },

  /**
   * توثيق واعتماد منتج قيد المراجعة في الكتالوج العالمي (Admin).
   * POST /global-products/:id/verify
   */
  verifyGlobalProduct: async (id: string): Promise<GlobalProductSearchResult> => {
    const res = await request<{ success: boolean; data: GlobalProductSearchResult }>(
      `/global-products/${id}/verify`,
      {
        method: 'POST',
      }
    );
    return res.data;
  },

  /**
   * أرشفة / رفض منتج في الكتالوج العالمي (Admin).
   * POST /global-products/:id/archive
   */
  archiveGlobalProduct: async (
    id: string,
    reason?: string
  ): Promise<GlobalProductSearchResult> => {
    const res = await request<{ success: boolean; data: GlobalProductSearchResult }>(
      `/global-products/${id}/archive`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: reason || null }),
      }
    );
    return res.data;
  },

  /**
   * دمج منتج مكرر في منتج آخر معتمد في الكتالوج العالمي (Admin).
   * POST /global-products/:id/merge
   */
  mergeGlobalProducts: async (
    duplicateId: string,
    targetId: string
  ): Promise<{ merged: string; into: string; merged_by: string }> => {
    const res = await request<{
      success: boolean;
      data: { merged: string; into: string; merged_by: string };
    }>(`/global-products/${duplicateId}/merge`, {
      method: 'POST',
      body: JSON.stringify({ target_id: targetId }),
    });
    return res.data;
  },

  /**
   * جلب مساهمات الشركة الحالية في الكتالوج العالمي.
   * GET /global-products/my-contributions
   */
  getMyCatalogContributions: async (params?: {
    page?: number;
    limit?: number;
  }): Promise<GlobalProductSearchResponse> => {
    const res = await request<{
      success: boolean;
      items: GlobalProductSearchResult[];
      pagination: GlobalProductSearchResponse['pagination'];
    }>('/global-products/my-contributions', {
      params: {
        page: params?.page ?? 1,
        limit: params?.limit ?? 20,
      },
    });
    return {
      items: Array.isArray(res?.items) ? res.items : [],
      pagination: res?.pagination ?? { page: 1, limit: 20, total: 0, pages: 0 },
    };
  },

  /**
   * إحصائيات الكتالوج العالمي حسب الحالة.
   * GET /global-products/stats
   */
  getGlobalCatalogStats: async (): Promise<{
    total: number;
    by_status: Array<{ status: string; count: number }>;
  }> => {
    const res = await request<{
      success: boolean;
      data: { total: number; by_status: Array<{ status: string; count: number }> };
    }>('/global-products/stats');
    return res.data;
  },
  // ══════════════════════════════════════════════════════════════
  // Create / Update / Delete
  // ══════════════════════════════════════════════════════════════

  /**
   * إنشاء منتج (بدون وحدات إضافية).
   * POST /products
   */
  create: async (data: Partial<Product> & Partial<CreateProductPayload> & Record<string, any>): Promise<Product> => {
    return request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(buildCreatePayload(data)),
    });
  },

  /**
   * إنشاء منتج + وحدات (product_units).
   * POST /products مع base_unit_id + units[]
   *
   * ✅ هذا هو المُفضّل: يُنشئ المنتج والوحدات في معاملة واحدة.
   */
 createWithUnits: async (
  data: CreateProductWithUnitsPayload
): Promise<Product> => {
  const payload = buildCreatePayload(data);

  if (data.base_unit_id) {
    payload.base_unit_id = data.base_unit_id;
  }

  if (data.global_product_id) {
    payload.global_product_id = data.global_product_id;
  }

  if (Array.isArray(data.units) && data.units.length > 0) {
    payload.units = buildUnitsPayload(data.units);
  }

  return request<Product>('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
},

  /**
   * تعديل منتج.
   * PUT /products/:id
   */
  update: async (
    id: string,
    data: Partial<Product> & Partial<CreateProductPayload> & Record<string, any>
  ): Promise<Product> => {
    return request<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(buildUpdatePayload(data)),
    });
  },

  /**
   * حذف منتج.
   * DELETE /products/:id
   */
  delete: async (id: string): Promise<{ success: boolean; message: string }> => {
    return request(`/products/${id}`, { method: 'DELETE' });
  },

  // ══════════════════════════════════════════════════════════════
  // Units
  // ══════════════════════════════════════════════════════════════

  /**
   * جلب وحدات منتج.
   * GET /products/:id/units
   */
  listUnits: async (productId: string): Promise<any[]> => {
    const res = await request<unknown>(`/products/${productId}/units`);
    if (Array.isArray(res)) return res;
    if (res && typeof res === 'object' && 'data' in res && Array.isArray((res as any).data)) {
      return (res as any).data;
    }
    return [];
  },

  // ══════════════════════════════════════════════════════════════
  // Global Catalog
  // ══════════════════════════════════════════════════════════════

  /**
   * ربط منتج موجود بمنتج عالمي.
   * POST /products/:id/link-global
   */
  linkToGlobal: async (
    productId: string,
    globalProductId: string
  ): Promise<{ id: string; global_product_id: string }> => {
    return request(`/products/${productId}/link-global`, {
      method: 'POST',
      body: JSON.stringify({ global_product_id: globalProductId }),
    });
  },

  /**
   * نسخ الحقول التعريفية من الكتالوج.
   * POST /products/:id/copy-from-global
   */
  copyFromGlobal: async (
    productId: string,
    overwrite = false
  ): Promise<any> => {
    return request(`/products/${productId}/copy-from-global`, {
      method: 'POST',
      body: JSON.stringify({ overwrite }),
    });
  },

  /**
   * فك الربط بالكتالوج.
   * DELETE /products/:id/link-global
   */
  unlinkFromGlobal: async (productId: string): Promise<any> => {
    return request(`/products/${productId}/link-global`, {
      method: 'DELETE',
    });
  },
};