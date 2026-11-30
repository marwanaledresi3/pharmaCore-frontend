// api/modulesApi.ts
import { request } from './client';
import {
  CompanyModulesState,
  Industry,
  IndustryPresetItem,
  MyModulesResponse,
} from '../types/modules';

export const modulesApi = {
  getMyModules: async (): Promise<MyModulesResponse> => {
    return request<MyModulesResponse>('/modules/my');
  },

  getCompanyState: async (): Promise<CompanyModulesState> => {
    return request<CompanyModulesState>('/modules');
  },

  listIndustries: async (): Promise<Industry[]> => {
    return request<Industry[]>('/modules/industries');
  },

  getIndustryPresets: async (
    industryId: string
  ): Promise<{ industry: Industry; presets: IndustryPresetItem[] }> => {
    return request(`/modules/industries/${industryId}/presets`);
  },

  setCompanyIndustries: async (payload: {
    primary_industry_id: string;
    industry_ids?: string[];
    apply_presets?: boolean;
  }): Promise<CompanyModulesState & { applied_modules_count: number }> => {
    return request('/modules/company/industries', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  applyIndustryPresets: async (
    industryId: string
  ): Promise<CompanyModulesState & { applied_modules_count: number }> => {
    return request(`/modules/industries/${industryId}/apply`, {
      method: 'POST',
    });
  },

  enableModule: async (
    code: string,
    payload?: { config?: Record<string, any>; auto_enable_dependencies?: boolean }
  ): Promise<CompanyModulesState> => {
    return request<CompanyModulesState>(`/modules/${code}/enable`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  disableModule: async (code: string): Promise<CompanyModulesState> => {
    return request<CompanyModulesState>(`/modules/${code}/disable`, {
      method: 'POST',
    });
  },

  updateModuleConfig: async (code: string, config: Record<string, any>) => {
    return request(`/modules/${code}/config`, {
      method: 'PATCH',
      body: JSON.stringify({ config }),
    });
  },
};