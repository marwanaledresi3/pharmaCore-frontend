// api/projectsApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import {
  ProgressClaim,
  ProgressClaimItem,
  Project,
  ProjectBoqItem,
  ProjectFinancialSummary,
  ProjectMaterialIssue,
  ProjectPhase,
  ProjectProgressLog,
  ProjectStatus,
  ProjectType,
  ProjectVariationOrder,
  Subcontractor,
  SubcontractorBill,
  SubcontractorBillItem,
  SubcontractorContract,
} from '../types/projects';

export const projectsApi = {
  // ── Projects ────────────────────────────────────────────────────────────
  listProjects: async (params?: {
    status?: ProjectStatus;
    project_type?: ProjectType;
    customer_id?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Project>> => {
    const res = await request('/projects', { params });
    return normalizeList<Project>(res);
  },

  getFinancialSummary: async (params?: { status?: ProjectStatus }): Promise<ProjectFinancialSummary[]> => {
    return request<ProjectFinancialSummary[]>('/projects/financial-summary', { params });
  },

  getProject: async (id: string): Promise<Project> => {
    return request<Project>(`/projects/${id}`);
  },

  createProject: async (payload: Partial<Project>): Promise<Project> => {
    return request<Project>('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateProject: async (id: string, payload: Partial<Project>): Promise<Project> => {
    return request<Project>(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  activateProject: async (id: string): Promise<Project> => {
    return request<Project>(`/projects/${id}/activate`, { method: 'POST' });
  },

  // ── Phases & BOQ & VOs & Logs ───────────────────────────────────────────
  addPhase: async (projectId: string, payload: Partial<ProjectPhase>): Promise<ProjectPhase> => {
    return request<ProjectPhase>(`/projects/${projectId}/phases`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deletePhase: async (projectId: string, phaseId: string) => {
    return request(`/projects/${projectId}/phases/${phaseId}`, { method: 'DELETE' });
  },

  listBoq: async (projectId: string, params?: { phase_id?: string; search?: string }): Promise<ProjectBoqItem[]> => {
    const res = await request(`/projects/${projectId}/boq`, { params });
    return normalizeList<ProjectBoqItem>(res).items;
  },

  addBoqItem: async (
    projectId: string,
    payload: Partial<ProjectBoqItem> | Partial<ProjectBoqItem>[]
  ): Promise<ProjectBoqItem | ProjectBoqItem[]> => {
    return request<ProjectBoqItem | ProjectBoqItem[]>(`/projects/${projectId}/boq`, {
      method: 'POST',
      body: JSON.stringify(Array.isArray(payload) ? { items: payload } : payload),
    });
  },

  updateBoqItem: async (
    projectId: string,
    itemId: string,
    payload: Partial<ProjectBoqItem>
  ): Promise<ProjectBoqItem> => {
    return request<ProjectBoqItem>(`/projects/${projectId}/boq/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteBoqItem: async (projectId: string, itemId: string) => {
    return request(`/projects/${projectId}/boq/${itemId}`, { method: 'DELETE' });
  },

  createVariationOrder: async (
    projectId: string,
    payload: { title: string; description?: string; amount_delta: number; days_delta?: number; vo_date?: string }
  ): Promise<ProjectVariationOrder> => {
    return request<ProjectVariationOrder>(`/projects/${projectId}/variation-orders`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitVariationOrder: async (voId: string): Promise<ProjectVariationOrder> => {
    return request<ProjectVariationOrder>(`/projects/variation-orders/${voId}/submit`, { method: 'POST' });
  },

  approveVariationOrder: async (voId: string): Promise<ProjectVariationOrder> => {
    return request<ProjectVariationOrder>(`/projects/variation-orders/${voId}/approve`, { method: 'POST' });
  },

  addProgressLog: async (
    projectId: string,
    payload: { phase_id?: string | null; log_date?: string; completion_percent: number; work_summary: string; issues_and_risks?: string }
  ): Promise<ProjectProgressLog> => {
    return request<ProjectProgressLog>(`/projects/${projectId}/progress-logs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ── Customer Progress Claims ────────────────────────────────────────────
  listClaims: async (params?: {
    project_id?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<ProgressClaim>> => {
    const res = await request('/claims', { params });
    return normalizeList<ProgressClaim>(res);
  },

  getClaim: async (id: string): Promise<ProgressClaim> => {
    return request<ProgressClaim>(`/claims/${id}`);
  },

  createClaim: async (payload: {
    project_id: string;
    claim_type?: 'interim' | 'final';
    claim_date?: string;
    period_from?: string;
    period_to?: string;
    tax_rate?: number;
    advance_deduction?: number | null;
    retention_amount?: number | null;
    other_deductions?: number;
    notes?: string;
    items: ProgressClaimItem[];
  }): Promise<ProgressClaim> => {
    return request<ProgressClaim>('/claims', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitClaim: async (id: string): Promise<ProgressClaim> => {
    return request<ProgressClaim>(`/claims/${id}/submit`, { method: 'POST' });
  },

  postClaim: async (id: string): Promise<ProgressClaim> => {
    return request<ProgressClaim>(`/claims/${id}/post`, { method: 'POST' });
  },

  cancelClaim: async (id: string, reason?: string): Promise<ProgressClaim> => {
    return request<ProgressClaim>(`/claims/${id}/cancel`, {
      method: 'POST',
      body: reason ? JSON.stringify({ reason }) : undefined,
    });
  },

  // ── Subcontractors, Contracts & Bills ───────────────────────────────────
  listSubcontractors: async (params?: { is_active?: boolean; search?: string }): Promise<Subcontractor[]> => {
    return request<Subcontractor[]>('/subcontractors', { params });
  },

  createSubcontractor: async (payload: Partial<Subcontractor>): Promise<Subcontractor> => {
    return request<Subcontractor>('/subcontractors', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listContracts: async (params?: { project_id?: string; subcontractor_id?: string }): Promise<SubcontractorContract[]> => {
    return request<SubcontractorContract[]>('/subcontractors/contracts', { params });
  },

  createContract: async (payload: Partial<SubcontractorContract>): Promise<SubcontractorContract> => {
    return request<SubcontractorContract>('/subcontractors/contracts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  activateContract: async (id: string): Promise<SubcontractorContract> => {
    return request<SubcontractorContract>(`/subcontractors/contracts/${id}/activate`, { method: 'POST' });
  },

  submitContract: async (id: string): Promise<SubcontractorContract> => {
    return request<SubcontractorContract>(`/subcontractors/contracts/${id}/submit`, { method: 'POST' });
  },

  listBills: async (params?: {
    project_id?: string;
    subcontractor_id?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<SubcontractorBill>> => {
    const res = await request('/subcontractors/bills', { params });
    return normalizeList<SubcontractorBill>(res);
  },

  createBill: async (payload: {
    project_id: string;
    subcontractor_id: string;
    contract_id?: string | null;
    bill_date?: string;
    tax_rate?: number;
    advance_deduction?: number | null;
    retention_amount?: number | null;
    other_deductions?: number;
    notes?: string;
    items: SubcontractorBillItem[];
  }): Promise<SubcontractorBill> => {
    return request<SubcontractorBill>('/subcontractors/bills', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitBill: async (id: string): Promise<SubcontractorBill> => {
    return request<SubcontractorBill>(`/subcontractors/bills/${id}/submit`, { method: 'POST' });
  },

  postBill: async (id: string): Promise<SubcontractorBill> => {
    return request<SubcontractorBill>(`/subcontractors/bills/${id}/post`, { method: 'POST' });
  },

  // ── Site Material Issues ────────────────────────────────────────────────
  listMaterialIssues: async (params?: {
    project_id?: string;
    issue_type?: 'issue' | 'return';
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<ProjectMaterialIssue>> => {
    const res = await request('/material-issues', { params });
    return normalizeList<ProjectMaterialIssue>(res);
  },

  createMaterialIssue: async (payload: {
    project_id: string;
    warehouse_id?: string;
    phase_id?: string | null;
    issue_type?: 'issue' | 'return';
    issue_date?: string;
    auto_post?: boolean;
    notes?: string;
    items: Array<{ boq_item_id?: string | null; product_id: string; batch_id?: string | null; quantity: number }>;
  }): Promise<ProjectMaterialIssue> => {
    return request<ProjectMaterialIssue>('/material-issues', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  postMaterialIssue: async (id: string): Promise<ProjectMaterialIssue> => {
    return request<ProjectMaterialIssue>(`/material-issues/${id}/post`, { method: 'POST' });
  },

  cancelMaterialIssue: async (id: string, reason?: string): Promise<ProjectMaterialIssue> => {
    return request<ProjectMaterialIssue>(`/material-issues/${id}/cancel`, {
      method: 'POST',
      body: reason ? JSON.stringify({ reason }) : undefined,
    });
  },
};