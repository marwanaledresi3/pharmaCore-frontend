// api/servicesApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import {
  BillingCycle,
  ContractBillingSchedule,
  ServiceContract,
  ServiceContractItem,
  ServiceContractProfitability,
  ServiceContractStatus,
  ServiceContractType,
  WorkOrder,
  WorkOrderBillingMode,
  WorkOrderPriority,
  WorkOrderStatus,
  WorkOrderType,
} from '../types/services';

export const servicesApi = {
  // ── Service Contracts ───────────────────────────────────────────────────
  listContracts: async (params?: {
    status?: ServiceContractStatus;
    contract_type?: ServiceContractType;
    billing_cycle?: BillingCycle;
    customer_id?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<ServiceContract>> => {
    const res = await request('/contracts', { params });
    return normalizeList<ServiceContract>(res);
  },

  getContract: async (id: string): Promise<ServiceContract> => {
    return request<ServiceContract>(`/contracts/${id}`);
  },

  getProfitability: async (params?: { status?: ServiceContractStatus }): Promise<ServiceContractProfitability[]> => {
    return request<ServiceContractProfitability[]>('/contracts/profitability', { params });
  },

  listDueBillings: async (params?: { up_to_date?: string }): Promise<ContractBillingSchedule[]> => {
    return request<ContractBillingSchedule[]>('/contracts/due-billings', { params });
  },

  createContract: async (payload: {
    title: string;
    customer_id: string;
    contract_type?: ServiceContractType;
    billing_cycle?: BillingCycle;
    start_date: string;
    end_date: string;
    contract_value?: number;
    periodic_amount?: number;
    tax_rate?: number;
    included_hours?: number;
    overage_hourly_rate?: number;
    auto_renew?: boolean;
    auto_generate_schedule?: boolean;
    terms_and_conditions?: string;
    notes?: string;
    items?: ServiceContractItem[];
  }): Promise<ServiceContract> => {
    return request<ServiceContract>('/contracts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitContract: async (id: string): Promise<ServiceContract> => {
    return request<ServiceContract>(`/contracts/${id}/submit`, { method: 'POST' });
  },

  activateContract: async (id: string): Promise<ServiceContract> => {
    return request<ServiceContract>(`/contracts/${id}/activate`, { method: 'POST' });
  },

  suspendContract: async (id: string): Promise<ServiceContract> => {
    return request<ServiceContract>(`/contracts/${id}/suspend`, { method: 'POST' });
  },

  cancelContract: async (id: string): Promise<ServiceContract> => {
    return request<ServiceContract>(`/contracts/${id}/cancel`, { method: 'POST' });
  },

  generateSchedule: async (id: string): Promise<ServiceContract> => {
    return request<ServiceContract>(`/contracts/${id}/generate-schedule`, { method: 'POST' });
  },

  postScheduleBilling: async (scheduleId: string): Promise<ServiceContract> => {
    return request<ServiceContract>(`/contracts/schedules/${scheduleId}/bill`, { method: 'POST' });
  },

  skipSchedule: async (scheduleId: string) => {
    return request(`/contracts/schedules/${scheduleId}/skip`, { method: 'POST' });
  },

  // ── Work Orders ─────────────────────────────────────────────────────────
  listWorkOrders: async (params?: {
    status?: WorkOrderStatus;
    work_order_type?: WorkOrderType;
    billing_mode?: WorkOrderBillingMode;
    priority?: WorkOrderPriority;
    service_contract_id?: string;
    customer_id?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<WorkOrder>> => {
    const res = await request('/work-orders', { params });
    return normalizeList<WorkOrder>(res);
  },

  getWorkOrder: async (id: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}`);
  },

  createWorkOrder: async (payload: {
    title: string;
    description?: string;
    work_order_type?: WorkOrderType;
    customer_id?: string | null;
    service_contract_id?: string | null;
    assigned_employee_id?: string | null;
    priority?: WorkOrderPriority;
    billing_mode?: WorkOrderBillingMode;
    estimated_hours?: number;
    billable_amount?: number;
    tax_rate?: number;
  }): Promise<WorkOrder> => {
    return request<WorkOrder>('/work-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitWorkOrder: async (id: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}/submit`, { method: 'POST' });
  },

  scheduleWorkOrder: async (id: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}/schedule`, { method: 'POST' });
  },

  startWorkOrder: async (id: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}/start`, { method: 'POST' });
  },

  holdWorkOrder: async (id: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}/hold`, { method: 'POST' });
  },

  completeWorkOrder: async (
    id: string,
    payload?: { resolution_notes?: string; customer_rating?: number }
  ): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  closeWorkOrder: async (id: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}/close`, { method: 'POST' });
  },

  cancelWorkOrder: async (id: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}/cancel`, { method: 'POST' });
  },

  invoiceWorkOrder: async (id: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${id}/invoice`, { method: 'POST' });
  },

  // ── Timesheets & Materials ──────────────────────────────────────────────
  addTimesheet: async (
    workOrderId: string,
    payload: {
      employee_id: string;
      work_date?: string;
      hours_worked: number;
      hourly_cost_rate?: number;
      hourly_bill_rate?: number;
      is_billable?: boolean;
      auto_approve?: boolean;
      description?: string;
    }
  ) => {
    return request(`/work-orders/${workOrderId}/timesheets`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  approveTimesheet: async (tsId: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/timesheets/${tsId}/approve`, { method: 'POST' });
  },

  rejectTimesheet: async (tsId: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/timesheets/${tsId}/reject`, { method: 'POST' });
  },

  addMaterial: async (
    workOrderId: string,
    payload: {
      product_id: string;
      warehouse_id: string;
      quantity: number;
      unit_bill_price?: number;
      is_billable?: boolean;
      auto_issue?: boolean;
    }
  ): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/${workOrderId}/materials`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  issueMaterial: async (matId: string): Promise<WorkOrder> => {
    return request<WorkOrder>(`/work-orders/materials/${matId}/issue`, { method: 'POST' });
  },
};