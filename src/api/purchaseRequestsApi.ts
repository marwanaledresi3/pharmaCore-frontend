// api/purchaseRequestsApi.ts
import { request, normalizeList } from './client';
import type {
  PurchaseRequest,
  CreatePurchaseRequestPayload,
  ListPurchaseRequestsParams,
  ConvertToRfqPayload,
} from '../types/purchaseRequests';

export const purchaseRequestsApi = {
  list: async (params?: ListPurchaseRequestsParams) => {
    const res = await request<unknown>('/purchase-requests', { params });
    return normalizeList<PurchaseRequest>(res);
  },

  getOne: async (id: string): Promise<PurchaseRequest> => {
    return request<PurchaseRequest>(`/purchase-requests/${id}`);
  },

  create: async (payload: CreatePurchaseRequestPayload): Promise<PurchaseRequest> => {
    return request<PurchaseRequest>('/purchase-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (
    id: string,
    payload: Partial<CreatePurchaseRequestPayload>
  ): Promise<PurchaseRequest> => {
    return request<PurchaseRequest>(`/purchase-requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  submit: async (id: string) => {
    return request<{
      id: string;
      request_number: string;
      status: string;
      auto_approved: boolean;
      approval_request?: unknown;
    }>(`/purchase-requests/${id}/submit`, { method: 'POST' });
  },

  reject: async (id: string, reason?: string) => {
    return request<PurchaseRequest>(`/purchase-requests/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || null }),
    });
  },

  cancel: async (id: string) => {
    return request<{ id: string; status: string }>(
      `/purchase-requests/${id}/cancel`,
      { method: 'POST' }
    );
  },

  convertToRfq: async (id: string, payload: ConvertToRfqPayload = {}) => {
    return request<{
      id: string;
      rfq_number: string;
      status: string;
      title?: string;
    }>(`/purchase-requests/${id}/convert-to-rfq`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};