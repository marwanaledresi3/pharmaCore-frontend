// api/crmApi.ts
import { request, normalizeList } from './client';
import { PaginatedResult } from '../types';
import {
  Lead, SalesOpportunity, OpportunityStage, CrmActivity,
  CreateLeadPayload, CreateOpportunityPayload, CreateActivityPayload,
} from '../types/crm';

export interface LeadFilters {
  status?: string;
  priority?: string;
  lead_source?: string;
  assigned_to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface OpportunityFilters {
  status?: string;
  stage_id?: string;
  assigned_to?: string;
  customer_id?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ActivityFilters {
  activity_type?: string;
  status?: string;
  lead_id?: string;
  opportunity_id?: string;
  customer_id?: string;
  assigned_to?: string;
  page?: number;
  limit?: number;
}

export const crmApi = {
  // ═══════════════════════════════════════
  // Leads
  // ═══════════════════════════════════════
  leads: {
    list: async (params?: LeadFilters): Promise<PaginatedResult<Lead>> => {
      const res = await request('/crm/leads', { params });
      return normalizeList<Lead>(res);
    },
    getOne: async (id: string): Promise<Lead> => {
      return request<Lead>(`/crm/leads/${id}`);
    },
    create: async (payload: CreateLeadPayload): Promise<Lead> => {
      return request<Lead>('/crm/leads', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    update: async (id: string, payload: Partial<CreateLeadPayload>): Promise<Lead> => {
      return request<Lead>(`/crm/leads/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    remove: async (id: string): Promise<{ id: string; deleted: boolean }> => {
      return request(`/crm/leads/${id}`, { method: 'DELETE' });
    },
    convert: async (id: string): Promise<{ lead_id: string; customer_id: string }> => {
      return request(`/crm/leads/${id}/convert`, { method: 'POST' });
    },
  },

  // ═══════════════════════════════════════
  // Opportunities
  // ═══════════════════════════════════════
  opportunities: {
    list: async (params?: OpportunityFilters): Promise<PaginatedResult<SalesOpportunity>> => {
      const res = await request('/crm/opportunities', { params });
      return normalizeList<SalesOpportunity>(res);
    },
    getOne: async (id: string): Promise<SalesOpportunity> => {
      return request<SalesOpportunity>(`/crm/opportunities/${id}`);
    },
    create: async (payload: CreateOpportunityPayload): Promise<SalesOpportunity> => {
      return request<SalesOpportunity>('/crm/opportunities', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    update: async (id: string, payload: Partial<CreateOpportunityPayload & { status?: string; loss_reason?: string; win_reason?: string }>): Promise<SalesOpportunity> => {
      return request<SalesOpportunity>(`/crm/opportunities/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    remove: async (id: string): Promise<{ id: string; deleted: boolean }> => {
      return request(`/crm/opportunities/${id}`, { method: 'DELETE' });
    },
  },

  // ═══════════════════════════════════════
  // Stages
  // ═══════════════════════════════════════
  stages: {
    list: async (): Promise<OpportunityStage[]> => {
      const res = await request<{ data: OpportunityStage[] }>('/crm/stages');
      return res?.data || [];
    },
  },

  // ═══════════════════════════════════════
  // Activities
  // ═══════════════════════════════════════
  activities: {
    list: async (params?: ActivityFilters): Promise<PaginatedResult<CrmActivity>> => {
      const res = await request('/crm/activities', { params });
      return normalizeList<CrmActivity>(res);
    },
    create: async (payload: CreateActivityPayload): Promise<CrmActivity> => {
      return request<CrmActivity>('/crm/activities', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    update: async (id: string, payload: Partial<CreateActivityPayload>): Promise<CrmActivity> => {
      return request<CrmActivity>(`/crm/activities/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
  },
};