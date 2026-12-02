// api/paymentAllocationsApi.ts
import { request } from './client';
import type { PaymentAllocation } from '../types/paymentGroups';

export const paymentAllocationsApi = {
  // ─── List by Payment ───
  listByPayment: async (
    paymentId: string,
    params?: { status?: 'active' | 'reversed' }
  ): Promise<PaymentAllocation[]> => {
    return request<PaymentAllocation[]>(`/payment-allocations/payment/${paymentId}`, {
      params,
    });
  },

  // ─── List by Invoice ───
  listByInvoice: async (
    invoiceId: string,
    params?: { status?: 'active' | 'reversed' }
  ): Promise<PaymentAllocation[]> => {
    return request<PaymentAllocation[]>(`/payment-allocations/invoice/${invoiceId}`, {
      params,
    });
  },

  // ─── Allocate (manual) ───
  allocate: async (data: {
    payment_id: string;
    invoice_id: string;
    amount: number;
    notes?: string;
  }): Promise<{
    allocation: PaymentAllocation;
    payment: { id: string; amount: number; allocated_amount: number; status: string };
    invoice: {
      id: string;
      invoice_number: string;
      total: number;
      paid_amount: number;
      status: string;
    };
  }> => {
    return request('/payment-allocations/allocate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // ─── Auto Allocate FIFO ───
  autoAllocate: async (paymentId: string): Promise<{
    count: number;
    payment: { id: string; amount: number; allocated_amount: number; status: string };
    allocations: PaymentAllocation[];
  }> => {
    return request(`/payment-allocations/auto-allocate/${paymentId}`, {
      method: 'POST',
    });
  },

  // ─── Reverse ───
  reverse: async (
    allocationId: string,
    reason?: string
  ): Promise<{
    allocation: PaymentAllocation;
    payment: { id: string; amount: number; allocated_amount: number; status: string };
    invoice: {
      id: string;
      invoice_number: string;
      total: number;
      paid_amount: number;
      status: 'unpaid' | 'partial' | 'paid' | 'cancelled';
    };
  }> => {
    return request(`/payment-allocations/${allocationId}/reverse`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },
};
