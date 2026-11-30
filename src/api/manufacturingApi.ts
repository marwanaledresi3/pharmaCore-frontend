// api/manufacturingApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import {
  Bom,
  BomItem,
  BomOperation,
  BomStatus,
  BomType,
  CostCategory,
  ManufacturingSummary,
  ProductionConsumption,
  ProductionLaborOverheadLog,
  ProductionOrder,
  ProductionOrderStatus,
  ProductionOutput,
  ProductionOutputType,
  ProductionPriority,
  QcReferenceType,
  QcResult,
  QualityInspection,
  WorkCenter,
  WorkCenterType,
} from '../types/manufacturing';

export const manufacturingApi = {
  // ── Work Centers ────────────────────────────────────────────────────────
  listWorkCenters: async (params?: {
    work_center_type?: WorkCenterType;
    is_active?: boolean;
    search?: string;
  }): Promise<WorkCenter[]> => {
    return request<WorkCenter[]>('/work-centers', { params });
  },

  createWorkCenter: async (payload: Partial<WorkCenter>): Promise<WorkCenter> => {
    return request<WorkCenter>('/work-centers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateWorkCenter: async (id: string, payload: Partial<WorkCenter>): Promise<WorkCenter> => {
    return request<WorkCenter>(`/work-centers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteWorkCenter: async (id: string): Promise<{ id: string; deleted: boolean }> => {
    return request(`/work-centers/${id}`, { method: 'DELETE' });
  },

  // ── BOMs ────────────────────────────────────────────────────────────────
  listBoms: async (params?: {
    product_id?: string;
    status?: BomStatus;
    bom_type?: BomType;
    is_active?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Bom>> => {
    const res = await request('/boms', { params });
    return normalizeList<Bom>(res);
  },

  getBom: async (id: string): Promise<Bom> => {
    return request<Bom>(`/boms/${id}`);
  },

  createBom: async (payload: {
    product_id: string;
    name?: string | null;
    code?: string | null;
    variant_name?: string | null;
    version?: number;
    output_quantity?: number;
    output_unit_id?: string | null;
    default_work_center_id?: string | null;
    scrap_percent?: number;
    bom_type?: BomType;
    is_default?: boolean;
    notes?: string | null;
    items: BomItem[];
    operations?: BomOperation[];
  }): Promise<Bom> => {
    return request<Bom>('/boms', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateBom: async (id: string, payload: any): Promise<Bom> => {
    return request<Bom>(`/boms/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  submitBom: async (id: string): Promise<Bom & { auto_approved?: boolean }> => {
    return request(`/boms/${id}/submit`, { method: 'POST' });
  },

  activateBom: async (id: string): Promise<Bom> => {
    return request<Bom>(`/boms/${id}/activate`, { method: 'POST' });
  },

  archiveBom: async (id: string): Promise<Bom> => {
    return request<Bom>(`/boms/${id}/archive`, { method: 'POST' });
  },

  setDefaultBom: async (id: string): Promise<Bom> => {
    return request<Bom>(`/boms/${id}/set-default`, { method: 'POST' });
  },

  deleteBom: async (id: string): Promise<{ id: string; deleted: boolean }> => {
    return request(`/boms/${id}`, { method: 'DELETE' });
  },

  // ── Production Orders ───────────────────────────────────────────────────
  getSummary: async (params?: { date_from?: string; date_to?: string }): Promise<ManufacturingSummary> => {
    return request<ManufacturingSummary>('/production-orders/summary', { params });
  },

  listOrders: async (params?: {
    status?: ProductionOrderStatus;
    product_id?: string;
    priority?: ProductionPriority;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<ProductionOrder>> => {
    const res = await request('/production-orders', { params });
    return normalizeList<ProductionOrder>(res);
  },

  getOrder: async (id: string): Promise<ProductionOrder> => {
    return request<ProductionOrder>(`/production-orders/${id}`);
  },

  createOrder: async (payload: {
    order_date?: string;
    product_id: string;
    bom_id?: string | null;
    work_center_id?: string | null;
    cost_center_id?: string | null;
    source_warehouse_id: string;
    wip_warehouse_id?: string | null;
    target_warehouse_id: string;
    planned_quantity: number;
    planned_start_date?: string | null;
    planned_end_date?: string | null;
    priority?: ProductionPriority;
    use_default_bom?: boolean;
    notes?: string | null;
  }): Promise<ProductionOrder> => {
    return request<ProductionOrder>('/production-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  populateOrderMaterials: async (id: string): Promise<ProductionOrder> => {
    return request<ProductionOrder>(`/production-orders/${id}/populate-materials`, {
      method: 'POST',
    });
  },

  submitOrder: async (id: string): Promise<ProductionOrder & { auto_approved?: boolean }> => {
    return request(`/production-orders/${id}/submit`, { method: 'POST' });
  },

  approveOrder: async (id: string): Promise<ProductionOrder> => {
    return request<ProductionOrder>(`/production-orders/${id}/approve`, {
      method: 'POST',
    });
  },

  releaseOrder: async (id: string): Promise<ProductionOrder> => {
    return request<ProductionOrder>(`/production-orders/${id}/release`, {
      method: 'POST',
    });
  },

  closeOrder: async (id: string): Promise<ProductionOrder> => {
    return request<ProductionOrder>(`/production-orders/${id}/close`, {
      method: 'POST',
    });
  },

  cancelOrder: async (id: string, reason?: string): Promise<ProductionOrder> => {
    return request<ProductionOrder>(`/production-orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  // ── Material Consumptions ───────────────────────────────────────────────
  createConsumption: async (
    orderId: string,
    payload: {
      consumption_type: 'issue' | 'return';
      consumption_date?: string;
      warehouse_id?: string;
      auto_post?: boolean;
      notes?: string;
      items: Array<{
        order_material_id?: string | null;
        product_id: string;
        batch_id?: string | null;
        quantity: number;
        conversion_factor?: number;
      }>;
    }
  ): Promise<ProductionConsumption> => {
    return request<ProductionConsumption>(
      `/production-orders/${orderId}/consumptions`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
  },

  postConsumption: async (consumptionId: string): Promise<ProductionConsumption> => {
    return request<ProductionConsumption>(
      `/production-orders/consumptions/${consumptionId}/post`,
      { method: 'POST' }
    );
  },

  cancelConsumption: async (consumptionId: string) => {
    return request(
      `/production-orders/consumptions/${consumptionId}/cancel`,
      { method: 'POST' }
    );
  },

  // ── Labor & Overhead Logs ───────────────────────────────────────────────
  createLaborOverheadLog: async (
    orderId: string,
    payload: {
      cost_category: CostCategory;
      log_date?: string;
      work_center_id?: string | null;
      employee_id?: string | null;
      hours_worked?: number;
      hourly_rate?: number;
      amount?: number;
      offset_account_id?: string | null;
      auto_post?: boolean;
      notes?: string;
    }
  ): Promise<ProductionLaborOverheadLog> => {
    return request<ProductionLaborOverheadLog>(
      `/production-orders/${orderId}/labor-overhead`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
  },

  postLaborOverheadLog: async (logId: string): Promise<ProductionLaborOverheadLog> => {
    return request<ProductionLaborOverheadLog>(
      `/production-orders/labor-overhead/${logId}/post`,
      { method: 'POST' }
    );
  },

  cancelLaborOverheadLog: async (logId: string) => {
    return request(
      `/production-orders/labor-overhead/${logId}/cancel`,
      { method: 'POST' }
    );
  },

  // ── Production Outputs ──────────────────────────────────────────────────
  createOutput: async (
    orderId: string,
    payload: {
      output_type: ProductionOutputType;
      output_date?: string;
      warehouse_id?: string;
      quantity: number;
      batch_number?: string | null;
      expiry_date?: string | null;
      unit_cost?: number;
      requires_qc?: boolean;
      auto_post?: boolean;
      notes?: string;
    }
  ): Promise<ProductionOutput> => {
    return request<ProductionOutput>(
      `/production-orders/${orderId}/outputs`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
  },

  postOutput: async (outputId: string): Promise<ProductionOutput> => {
    return request<ProductionOutput>(
      `/production-orders/outputs/${outputId}/post`,
      { method: 'POST' }
    );
  },

  cancelOutput: async (outputId: string) => {
    return request(
      `/production-orders/outputs/${outputId}/cancel`,
      { method: 'POST' }
    );
  },

  // ── Quality Inspections ─────────────────────────────────────────────────
  listInspections: async (params?: {
    reference_type?: QcReferenceType;
    reference_id?: string;
    result?: QcResult;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<QualityInspection>> => {
    const res = await request('/quality-inspections', { params });
    return normalizeList<QualityInspection>(res);
  },

  createInspection: async (payload: {
    reference_type: QcReferenceType;
    reference_id: string;
    product_id: string;
    batch_id?: string | null;
    inspection_date?: string;
    inspected_quantity: number;
    passed_quantity: number;
    failed_quantity: number;
    result?: QcResult;
    inspector_employee_id?: string | null;
    checklist_results?: Array<{ parameter: string; expected?: string; actual?: string; passed: boolean }>;
    corrective_action?: string | null;
    notes?: string | null;
  }): Promise<QualityInspection> => {
    return request<QualityInspection>('/quality-inspections', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateInspection: async (id: string, payload: Partial<QualityInspection>): Promise<QualityInspection> => {
    return request<QualityInspection>(`/quality-inspections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};