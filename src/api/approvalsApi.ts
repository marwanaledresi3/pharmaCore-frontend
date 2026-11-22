// api/approvalsApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import {
  ApprovalDashboardStats,
  ApprovalDelegation,
  ApprovalDocumentType,
  ApprovalRequest,
  ApprovalRequestStatus,
  ApprovalWorkflow,
  ApprovalWorkflowCondition,
  ApprovalWorkflowStep,
  CustomApprovalRequest,
  PendingApprovalTask,
} from '../types/approvals';

export interface SaveWorkflowPayload {
  name: string;
  code?: string | null;
  description?: string | null;
  document_type: ApprovalDocumentType;
  priority?: number;
  allow_self_approval?: boolean;
  on_resubmit_mode?: 'restart' | 'resume_from_returned_step';
  auto_approve_if_no_steps?: boolean;
  is_active?: boolean;
  conditions?: ApprovalWorkflowCondition[];
  steps: ApprovalWorkflowStep[];
}

export const approvalsApi = {
  // ── لوحة المتابعة وصندوق الوارد ──────────────────────────────────────────
  getDashboard: async (): Promise<ApprovalDashboardStats> => {
    return request<ApprovalDashboardStats>('/approvals/dashboard');
  },

  getInbox: async (params?: {
    document_type?: ApprovalDocumentType;
    only_overdue?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<PendingApprovalTask>> => {
    const res = await request('/approvals/inbox', { params });
    return normalizeList<PendingApprovalTask>(res);
  },

  // ── الطلبات والقرارات ───────────────────────────────────────────────────
  listRequests: async (params?: {
    document_type?: ApprovalDocumentType;
    status?: ApprovalRequestStatus;
    requested_by?: string;
    entity_table?: string;
    entity_id?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<ApprovalRequest>> => {
    const res = await request('/approvals/requests', { params });
    return normalizeList<ApprovalRequest>(res);
  },

  getRequest: async (id: string): Promise<ApprovalRequest> => {
    return request<ApprovalRequest>(`/approvals/requests/${id}`);
  },

  submitRequest: async (payload: {
    document_type: ApprovalDocumentType;
    entity_table: string;
    entity_id: string;
    document_number?: string;
    title: string;
    amount?: number;
    currency_id?: string | null;
    branch_id?: string | null;
    department_id?: string | null;
    comment?: string;
  }) => {
    return request('/approvals/requests/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  decide: async (
    id: string,
    payload: {
      decision: 'approve' | 'reject' | 'return_for_edit';
      step_id?: string;
      comment?: string;
    }
  ): Promise<ApprovalRequest> => {
    return request<ApprovalRequest>(`/approvals/requests/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  cancel: async (id: string, comment?: string): Promise<ApprovalRequest> => {
    return request<ApprovalRequest>(`/approvals/requests/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    });
  },

  // ── التفويض ──────────────────────────────────────────────────────────────
  listDelegations: async (params?: {
    delegator_user_id?: string;
    delegate_user_id?: string;
    is_active?: boolean;
    active_now?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<ApprovalDelegation>> => {
    const res = await request('/approvals/delegations', { params });
    return normalizeList<ApprovalDelegation>(res);
  },

  createDelegation: async (payload: {
    delegate_user_id: string;
    delegator_user_id?: string;
    document_type?: ApprovalDocumentType | null;
    valid_from: string;
    valid_to: string;
    reason?: string;
  }): Promise<ApprovalDelegation> => {
    return request<ApprovalDelegation>('/approvals/delegations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deactivateDelegation: async (id: string): Promise<ApprovalDelegation> => {
    return request<ApprovalDelegation>(`/approvals/delegations/${id}/deactivate`, {
      method: 'POST',
    });
  },

  // ── الطلبات الإدارية الخاصة ──────────────────────────────────────────────
  listCustomRequests: async (params?: {
    status?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<CustomApprovalRequest>> => {
    const res = await request('/approvals/custom-requests', { params });
    return normalizeList<CustomApprovalRequest>(res);
  },

  createCustomRequest: async (payload: {
    title: string;
    category?: string;
    description?: string;
    amount?: number;
    currency_id?: string | null;
    branch_id?: string | null;
    department_id?: string | null;
    submit_now?: boolean;
  }): Promise<CustomApprovalRequest> => {
    return request<CustomApprovalRequest>('/approvals/custom-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitCustomRequest: async (id: string): Promise<CustomApprovalRequest> => {
    return request<CustomApprovalRequest>(`/approvals/custom-requests/${id}/submit`, {
      method: 'POST',
    });
  },

  // ── قوالب مسارات الموافقة ───────────────────────────────────────────────
  listWorkflows: async (params?: {
    document_type?: ApprovalDocumentType;
    is_active?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<ApprovalWorkflow>> => {
    const res = await request('/approval-workflows', { params });
    return normalizeList<ApprovalWorkflow>(res);
  },

  getWorkflow: async (id: string): Promise<ApprovalWorkflow> => {
    return request<ApprovalWorkflow>(`/approval-workflows/${id}`);
  },

  createWorkflow: async (payload: SaveWorkflowPayload): Promise<ApprovalWorkflow> => {
    return request<ApprovalWorkflow>('/approval-workflows', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateWorkflow: async (
    id: string,
    payload: Partial<SaveWorkflowPayload>
  ): Promise<ApprovalWorkflow> => {
    return request<ApprovalWorkflow>(`/approval-workflows/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteWorkflow: async (id: string): Promise<{ id: string; deleted: boolean }> => {
    return request(`/approval-workflows/${id}`, { method: 'DELETE' });
  },
};