import { request } from './client';
import type {
  PharmaInteractionRule,
  PharmaUnresolved,
  PharmaSafetyCheck,
  PharmaIngredient,
  PharmaCheckResult,
  PharmaIngestResult,
  PharmaPatient,
  PharmaUnresolvedStatus,
  PharmaSeverity,
  PharmaCheckDecision,
  PharmaCheckSource,
  PharmaPatientProfile,
  PharmaPrescription,
} from '../types/pharma';

export type {
  PharmaCheckResult,
  PharmaSeverity,
} from '../types/pharma';

export const pharmaApi = {
  // الفحص
  check: async (payload: {
    product_ids: string[];
    patient?: PharmaPatient;
    customer_id?: string | null;
    prescription_id?: string | null;
    items?: Array<{ product_id: string; quantity: number }>;
    source_type?: PharmaCheckSource;
    reference_id?: string | null;
    persist?: boolean;
  }): Promise<PharmaCheckResult> => {
    return request<PharmaCheckResult>('/pharma/check', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  patientProfile: async (customerId: string): Promise<PharmaPatientProfile | null> => {
    return request<PharmaPatientProfile | null>(`/pharma/patients/${customerId}/profile`);
  },

  savePatientProfile: async (
    customerId: string,
    payload: Pick<PharmaPatientProfile, 'is_pregnant' | 'is_breastfeeding' | 'allergies' | 'chronic_conditions'>
  ): Promise<PharmaPatientProfile> => {
    return request<PharmaPatientProfile>(`/pharma/patients/${customerId}/profile`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  prescriptions: async (params: {
    customer_id: string;
    status?: 'active' | 'cancelled';
  }): Promise<PharmaPrescription[]> => {
    return request<PharmaPrescription[]>('/pharma/prescriptions', { params });
  },

  createPrescription: async (payload: {
    prescription_number: string;
    customer_id: string;
    patient_name: string;
    prescriber_name?: string | null;
    prescriber_license?: string | null;
    prescribed_date?: string;
    valid_until?: string | null;
    notes?: string | null;
    items: Array<{
      product_id: string;
      prescribed_quantity: number;
      dosage_instructions?: string | null;
    }>;
  }): Promise<PharmaPrescription> => {
    return request<PharmaPrescription>('/pharma/prescriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  cancelPrescription: async (id: string): Promise<{ id: string; status: 'cancelled' }> => {
    return request(`/pharma/prescriptions/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  // الاستيراد من الكتالوج العالمي
  ingest: async (payload?: {
    global_product_id?: string | null;
    min_similarity?: number;
  }): Promise<PharmaIngestResult> => {
    return request<PharmaIngestResult>('/pharma/ingest', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  },

  // القواعد
  rules: async (params?: {
    severity?: PharmaSeverity;
    search?: string;
    limit?: number;
  }): Promise<PharmaInteractionRule[]> => {
    return request<PharmaInteractionRule[]>('/pharma/rules', { params });
  },

  // سجل الفحوصات
  checks: async (params?: {
    decision?: PharmaCheckDecision;
    source_type?: PharmaCheckSource;
    limit?: number;
  }): Promise<PharmaSafetyCheck[]> => {
    return request<PharmaSafetyCheck[]>('/pharma/checks', { params });
  },

  // الأسماء غير المحلولة
  unresolved: async (params?: {
    status?: PharmaUnresolvedStatus;
    search?: string;
    limit?: number;
  }): Promise<PharmaUnresolved[]> => {
    return request<PharmaUnresolved[]>('/pharma/unresolved', { params });
  },

  resolve: async (
    id: string,
    payload: { ingredient_id?: string; ignore?: boolean }
  ): Promise<{ resolved?: boolean; ignored?: boolean; ingest?: PharmaIngestResult }> => {
    return request(`/pharma/unresolved/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // بحث المواد الفعالة
  ingredients: async (q: string): Promise<PharmaIngredient[]> => {
    return request<PharmaIngredient[]>('/pharma/ingredients', { params: { q } });
  },
};
