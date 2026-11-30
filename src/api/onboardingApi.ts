// api/onboardingApi.ts
import { request } from './client';
import { PublicIndustry } from './authApi';

export type OnboardingStatus = 'not_started' | 'in_progress' | 'completed' | 'skipped';

export interface CompanyBusinessProfile {
  id: string;
  company_id: string;
  source_template_id?: string | null;
  onboarding_status: OnboardingStatus;
  current_step: number;
  completed_steps: number[];

  // 1. الأنشطة
  primary_industry_id?: string | null;
  business_size: 'micro' | 'small' | 'medium' | 'enterprise';

  // 2. طبيعة العمليات
  operation_model: 'b2b' | 'b2c' | 'mixed';
  has_multiple_branches: boolean;
  uses_multi_currency: boolean;
  uses_cost_centers: boolean;
  requires_approval_workflows: boolean;

  // 3. المنتجات والخدمات والتسعير
  offering_type: 'goods' | 'services' | 'manufactured_goods' | 'hybrid';
  uses_global_catalog: boolean;
  default_pricing_policy: 'fixed' | 'auto_markup';
  default_markup_percentage: number;
  tax_enabled: boolean;
  default_tax_rate: number;

  // 4. الإيرادات
  revenue_models: string[];
  accepted_payment_methods: string[];
  uses_delivery_notes: boolean;

  // 5. الشراء والتوريد
  procurement_models: string[];
  requires_po_approval: boolean;

  // 6. المخزون والإنتاج
  tracks_inventory: boolean;
  has_multiple_warehouses: boolean;
  inventory_valuation_method: 'fifo' | 'lifo' | 'average';
  allow_negative_inventory: boolean;
  tracks_batches: boolean;
  tracks_expiry: boolean;
  manufacturing_mode: 'none' | 'simple_assembly' | 'full_mfg';
  requires_manufacturing_qc: boolean;

  // 7. المشاريع والعقود
  project_management_mode: 'none' | 'contracting_boq' | 'internal_projects';
  uses_service_contracts: boolean;
  uses_work_orders: boolean;
  default_retention_percent: number;

  extra_profile?: Record<string, any>;
}

export interface IndustryProfileTemplate {
  id: string;
  industry_id?: string | null;
  industry_code: string;
  template_name: string;
  template_name_en?: string;
  description?: string;
  business_size: CompanyBusinessProfile['business_size'];
  operation_model: CompanyBusinessProfile['operation_model'];
  has_multiple_branches: boolean;
  uses_multi_currency: boolean;
  uses_cost_centers: boolean;
  requires_approval_workflows: boolean;
  offering_type: CompanyBusinessProfile['offering_type'];
  uses_global_catalog: boolean;
  default_pricing_policy: CompanyBusinessProfile['default_pricing_policy'];
  default_markup_percentage: number;
  tax_enabled: boolean;
  default_tax_rate: number;
  revenue_models: string[];
  accepted_payment_methods: string[];
  uses_delivery_notes: boolean;
  procurement_models: string[];
  requires_po_approval: boolean;
  tracks_inventory: boolean;
  has_multiple_warehouses: boolean;
  inventory_valuation_method: CompanyBusinessProfile['inventory_valuation_method'];
  allow_negative_inventory: boolean;
  tracks_batches: boolean;
  tracks_expiry: boolean;
  manufacturing_mode: CompanyBusinessProfile['manufacturing_mode'];
  requires_manufacturing_qc: boolean;
  project_management_mode: CompanyBusinessProfile['project_management_mode'];
  uses_service_contracts: boolean;
  uses_work_orders: boolean;
  default_retention_percent: number;
}

export interface OnboardingStateResponse {
  needs_onboarding: boolean;
  onboarding_status: OnboardingStatus;
  current_step: number;
  completed_steps: number[];
  profile: CompanyBusinessProfile;
  company_industries: Array<{
    industry_id: string;
    is_primary: boolean;
    code: string;
    name: string;
    name_en?: string;
  }>;
  templates: IndustryProfileTemplate[];
  industries?: PublicIndustry[];
}

export const onboardingApi = {
  getState: async (): Promise<OnboardingStateResponse> => {
    return request<OnboardingStateResponse>('/onboarding');
  },

  applyTemplate: async (payload: { industry_id?: string; industry_code?: string }) => {
    return request<OnboardingStateResponse>('/onboarding/apply-template', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  saveStep: async (payload: {
    step: number;
    data: Partial<CompanyBusinessProfile>;
    secondary_industry_ids?: string[];
  }) => {
    return request<OnboardingStateResponse>('/onboarding/step', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  complete: async (data?: Partial<CompanyBusinessProfile>) => {
    return request<{
      applied: { company_id: string; onboarding_completed: boolean };
      enabled_modules: Array<{ code: string; name: string }>;
    }>('/onboarding/complete', {
      method: 'POST',
      body: JSON.stringify({ data }),
    });
  },

  skip: async () => {
    return request<{ success: boolean }>('/onboarding/skip', {
      method: 'POST',
    });
  },
};