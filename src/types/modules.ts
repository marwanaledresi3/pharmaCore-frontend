// types/modules.ts

export type ModuleCategory = 'core' | 'operational' | 'industry';
export type InclusionLevel = 'required' | 'default_enabled' | 'optional' | 'hidden';
export type ActivationSource = 'core' | 'preset' | 'manual';

export interface Industry {
  id: string;
  code: string;
  name: string;
  name_en: string | null;
  description: string | null;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface CompanyIndustry {
  id: string;
  industry_id: string;
  is_primary: boolean;
  code: string;
  name: string;
  name_en: string | null;
  description: string | null;
  icon: string | null;
  created_at: string;
}

export interface ModuleDependency {
  module_id: string;
  code: string;
  name: string;
  dependency_type: 'required' | 'recommended';
}

export interface CompanyModule {
  module_id: string;
  code: string;
  name: string;
  name_en: string | null;
  description: string | null;
  category: ModuleCategory;
  is_core: boolean;
  sort_order: number;
  is_enabled: boolean;
  activation_source: ActivationSource | null;
  config: Record<string, any>;
  enabled_at: string | null;
  disabled_at: string | null;
  dependencies: ModuleDependency[];
}

export interface CompanyModulesState {
  industries: CompanyIndustry[];
  primary_industry: CompanyIndustry | null;
  modules: CompanyModule[];
  enabled_codes: string[];
}

export interface MyModulesResponse {
  enabled_codes: string[];
  primary_industry: CompanyIndustry | null;
  industries: CompanyIndustry[];
}

export interface IndustryPresetItem {
  industry_id: string;
  module_id: string;
  module_code: string;
  module_name: string;
  module_name_en: string | null;
  category: ModuleCategory;
  is_core: boolean;
  inclusion_level: InclusionLevel;
  default_config: Record<string, any>;
}

export const MODULE_CATEGORY_LABELS: Record<ModuleCategory, string> = {
  core: 'وحدات أساسية',
  operational: 'وحدات تشغيلية',
  industry: 'وحدات قطاعات متخصصة',
};