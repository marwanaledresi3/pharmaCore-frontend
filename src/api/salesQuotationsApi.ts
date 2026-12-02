// api/salesQuotationsApi.ts
import { request, normalizeList } from './client';
import type {
  SalesQuotation,
  CreateSalesQuotationPayload,
  ListSalesQuotationsParams,
  ConvertSalesQuotationToSoPayload,
} from '../types/salesQuotations';

export const salesQuotationsApi = {
  list: async (params?: ListSalesQuotationsParams) => {
    const res = await request<unknown>('/sales-quotations', { params });
    return normalizeList<SalesQuotation>(res);
  },

  getOne: async (id: string): Promise<SalesQuotation> => {
    return request<SalesQuotation>(`/sales-quotations/${id}`);
  },

  create: async (payload: CreateSalesQuotationPayload): Promise<SalesQuotation> => {
    return request<SalesQuotation>('/sales-quotations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (
    id: string,
    payload: Partial<CreateSalesQuotationPayload>
  ): Promise<SalesQuotation> => {
    return request<SalesQuotation>(`/sales-quotations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  submit: async (id: string) => {
    return request<{
      id: string;
      quotation_number: string;
      status: string;
      auto_approved: boolean;
      approval_request?: unknown;
    }>(`/sales-quotations/${id}/submit`, { method: 'POST' });
  },

  reject: async (id: string, reason?: string) => {
    return request<SalesQuotation>(`/sales-quotations/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || null }),
    });
  },

  send: async (id: string) => {
    return request<SalesQuotation>(`/sales-quotations/${id}/send`, { method: 'POST' });
  },

  accept: async (id: string) => {
    return request<SalesQuotation>(`/sales-quotations/${id}/accept`, { method: 'POST' });
  },

  expire: async (id: string) => {
    return request<SalesQuotation>(`/sales-quotations/${id}/expire`, { method: 'POST' });
  },

  cancel: async (id: string) => {
    return request<{ id: string; status: string }>(
      `/sales-quotations/${id}/cancel`,
      { method: 'POST' }
    );
  },

  convertToSo: async (id: string, payload: ConvertSalesQuotationToSoPayload = {}) => {
    return request<{
      sales_quotation: SalesQuotation;
      sales_order: any;
      sales_order_id: string;
    }>(`/sales-quotations/${id}/convert-to-so`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};