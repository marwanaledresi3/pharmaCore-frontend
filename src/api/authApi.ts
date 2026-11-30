// api/authApi.ts
import { request } from './client';
import {
  User,
  Role,
  ProvisioningSummary,
  ProvisioningStatus,
} from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════════

export interface PublicIndustry {
  id: string;
  code: string;
  name: string;
  name_en?: string;
  description?: string;
  icon?: string;
}

export interface RegisterCompanyPayload {
  company: {
    name: string;
    name_english: string;
    currency_code: string;
    tax_number?: string;
    address?: string;
    industry_id?: string;
    industry_code?: string;
    industry_ids?: string[];
    logo_url?: string;
  };
  owner: {
    name: string;
    email: string;
    password: string;
  };
}

export interface OnboardingSummary {
  needs_onboarding: boolean;
  onboarding_status: 'not_started' | 'in_progress' | 'completed' | 'skipped';
  current_step: number;
  completed_steps: number[];
}

export interface LoginResponse {
  user: User;
  token: string;
  onboarding?: OnboardingSummary | null;
  provisioning?: ProvisioningSummary;
}

export interface MeResponse extends User {
  roles?: Role[];
  permissions?: string[];
  onboarding?: OnboardingSummary | null;
  provisioning?: ProvisioningSummary;
}

export interface RegisterCompanyResponse {
  company: {
    id: string;
    name: string;
    name_en?: string | null;
    currency_id: string;
    default_markup_percentage?: number | null;
    created_at?: string;
  };
  user: {
    id: string;
    company_id: string;
    name: string;
    email: string;
    phone?: string | null;
    user_type: string;
    is_active: boolean;
    created_at?: string;
  };
  provisioning: ProvisioningSummary & { job_id: string };
  token: string;
}

export interface RefreshProvisioningTokenResponse {
  token: string;
  provisioning: ProvisioningSummary;
}

// ═══════════════════════════════════════════════════════════════════════════
// API
// ═══════════════════════════════════════════════════════════════════════════

export const authApi = {
  getIndustries: async (): Promise<PublicIndustry[]> => {
    return request<PublicIndustry[]>('/auth/industries', {
      skipAuth: true,
    });
  },

  login: async (email: string, password: string): Promise<LoginResponse> => {
    return request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });
  },

  registerCompany: async (
    payload: RegisterCompanyPayload
  ): Promise<RegisterCompanyResponse> => {
    return request<RegisterCompanyResponse>('/auth/register-company', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },

  getMe: async (): Promise<MeResponse> => {
    return request<MeResponse>('/auth/me');
  },

  refreshProvisioningToken: async (): Promise<RefreshProvisioningTokenResponse> => {
    return request<RefreshProvisioningTokenResponse>('/auth/refresh-provisioning-token', {
      method: 'POST',
    });
  },

  changePassword: async (current_password: string, new_password: string) => {
    return request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    });
  },

  externalLogin: async (email: string, password: string) => {
    return request('/auth/external-login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// Provisioning API (منفصل لأن مساره مختلف: /provisioning، ليس /auth)
// ═══════════════════════════════════════════════════════════════════════════

export const provisioningApi = {
    getStatus: async (companyId: string): Promise<ProvisioningStatus> => {
    return request<ProvisioningStatus>(`/provisioning/${companyId}/status`, {
      noCache: true,  // ← مهم جداً
    });
  },

  retry: async (companyId: string): Promise<{
    job_id: string;
    status: string;
    reset_steps: number;
  }> => {
    return request(`/provisioning/${companyId}/retry`, {
      method: 'POST',
    });
  },
};