// api/rfqsApi.ts
import { request, normalizeList } from './client';
import type {
  Rfq,
  RfqQuote,
  CreateRfqPayload,
  CreateRfqQuotePayload,
  ListRfqsParams,
} from '../types/rfqs';

export const rfqsApi = {
  // ─── RFQ CRUD ───
  list: async (params?: ListRfqsParams) => {
    const res = await request<unknown>('/rfqs', { params });
    return normalizeList<Rfq>(res);
  },

  getOne: async (id: string): Promise<Rfq> => {
    return request<Rfq>(`/rfqs/${id}`);
  },

  create: async (payload: CreateRfqPayload): Promise<Rfq> => {
    return request<Rfq>('/rfqs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (id: string, payload: Partial<CreateRfqPayload>): Promise<Rfq> => {
    return request<Rfq>(`/rfqs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  send: async (id: string) => {
    return request<{ id: string; status: string }>(`/rfqs/${id}/send`, {
      method: 'POST',
    });
  },

  evaluate: async (id: string) => {
    return request<{ id: string; status: string }>(`/rfqs/${id}/evaluate`, {
      method: 'POST',
    });
  },

  cancel: async (id: string) => {
    return request<{ id: string; status: string }>(`/rfqs/${id}/cancel`, {
      method: 'POST',
    });
  },

  // ─── Quotes ───
  listQuotes: async (rfqId: string): Promise<RfqQuote[]> => {
    return request<RfqQuote[]>(`/rfqs/${rfqId}/quotes`);
  },

  getQuote: async (rfqId: string, quoteId: string): Promise<RfqQuote> => {
    return request<RfqQuote>(`/rfqs/${rfqId}/quotes/${quoteId}`);
  },

  addQuote: async (rfqId: string, payload: CreateRfqQuotePayload): Promise<RfqQuote> => {
    return request<RfqQuote>(`/rfqs/${rfqId}/quotes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateQuote: async (
    rfqId: string,
    quoteId: string,
    payload: Partial<CreateRfqQuotePayload>
  ): Promise<RfqQuote> => {
    return request<RfqQuote>(`/rfqs/${rfqId}/quotes/${quoteId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // ─── Award ───
  award: async (
    rfqId: string,
    quoteId: string,
    payload?: { po_prefix?: string }
  ) => {
    return request<{
      rfq: Rfq;
      purchase_order: any;
      purchase_order_id: string;
    }>(`/rfqs/${rfqId}/award/${quoteId}`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },
};