// api/paymentGroupsApi.ts
import { request, normalizeList } from './client';
import type {
  PaymentGroup,
  PaymentGroupDetail,
  CreatePaymentGroupPayload,
  ListPaymentGroupsParams,
} from '../types/paymentGroups';

export const paymentGroupsApi = {
  // ─── List ───
  list: async (params?: ListPaymentGroupsParams) => {
    const res = await request<unknown>('/payment-groups', { params });
    return normalizeList<PaymentGroup>(res);
  },

  // ─── Get One (with lines + targets + allocations) ───
  getOne: async (id: string): Promise<PaymentGroupDetail> => {
    return request<PaymentGroupDetail>(`/payment-groups/${id}`);
  },

  // ─── Create (Draft) ───
  create: async (payload: CreatePaymentGroupPayload): Promise<PaymentGroupDetail> => {
    return request<PaymentGroupDetail>('/payment-groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ─── Confirm ───
  confirm: async (id: string): Promise<PaymentGroupDetail> => {
    return request<PaymentGroupDetail>(`/payment-groups/${id}/confirm`, {
      method: 'POST',
    });
  },

  // ─── Cancel ───
  cancel: async (id: string, reason?: string): Promise<PaymentGroupDetail> => {
    return request<PaymentGroupDetail>(`/payment-groups/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },
};
