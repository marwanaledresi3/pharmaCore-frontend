// types/pharma.ts

export type PharmaSeverity = 'contraindicated' | 'major' | 'moderate' | 'minor' | 'unknown';

export type PharmaAction =
  | 'avoid' | 'use_alternative' | 'monitor'
  | 'adjust_dose' | 'separate_timing' | 'inform';

export type PharmaEvidence = 'established' | 'probable' | 'suspected' | 'theoretical';

export type PharmaAlertKind =
  | 'drug_interaction' | 'duplicate_ingredient' | 'therapeutic_duplication'
  | 'allergy' | 'contraindication' | 'pregnancy' | 'black_box' | 'prescription_required';

export type PharmaCheckDecision = 'cleared' | 'blocked' | 'overridden';

export type PharmaCheckSource =
  | 'manual' | 'pos_transaction' | 'sales_order' | 'sales_quotation';

export type PharmaUnresolvedStatus = 'pending' | 'resolved' | 'ignored';

export interface PharmaIngredient {
  id: string;
  display_name: string;
  display_name_ar: string | null;
  atc_codes: string[] | null;
  score?: number;
}

export interface PharmaInteractionRule {
  id: string;
  rule_type: 'ingredient' | 'class';
  ingredient_a_id: string | null;
  ingredient_b_id: string | null;
  ingredient_a: string | null;
  ingredient_b: string | null;
  atc_a: string | null;
  atc_b: string | null;
  severity: PharmaSeverity;
  action: PharmaAction;
  mechanism: string | null;
  description: string | null;
  description_ar: string | null;
  raw_severity: string | null;
  evidence_level: PharmaEvidence;
  source: string | null;
  is_active: boolean;
  updated_at: string;
}

export interface PharmaUnresolved {
  id: string;
  global_product_id: string;
  product_name: string;
  active_ingredient: string | null;
  raw_name: string;
  normalized_name: string | null;
  raw_payload: any;
  best_guess_ingredient_id: string | null;
  best_guess_name: string | null;
  best_guess_score: number | null;
  status: PharmaUnresolvedStatus;
  resolved_ingredient_id: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface PharmaAlert {
  alert_key: string;
  kind: PharmaAlertKind;
  severity: PharmaSeverity;
  action: PharmaAction;
  product_a: string;
  product_b: string | null;
  name_a: string;
  name_b: string | null;
  ingredient_a: string | null;
  ingredient_b: string | null;
  title: string;
  detail: string | null;
  rule_id: string | null;
  source: string | null;
  evidence: string | null;
  blocking: boolean;
  prescription_issue?: string;
}

export interface PharmaPatient {
  allergies?: string[];
  conditions?: string[];
  pregnant?: boolean;
  lactating?: boolean;
  age_years?: number;
}

export interface PharmaPatientProfile {
  customer_id: string;
  is_pregnant: boolean;
  is_breastfeeding: boolean;
  allergies: string[];
  chronic_conditions: string[];
  updated_at: string;
}

export interface PharmaPrescriptionItem {
  id: string;
  product_id: string | null;
  product_name: string;
  prescribed_quantity: number;
  dispensed_quantity: number;
  remaining_quantity: number;
  dosage_instructions: string | null;
}

export interface PharmaPrescription {
  id: string;
  prescription_number: string;
  customer_id: string;
  patient_name: string;
  prescriber_name: string | null;
  prescriber_license: string | null;
  prescribed_date: string;
  valid_until: string | null;
  status: 'active' | 'cancelled';
  notes: string | null;
  created_at: string;
  items: PharmaPrescriptionItem[];
}

export interface PharmaCheckItem {
  product_id: string;
  name: string;
  global_product_id: string | null;
  atc_code: string | null;
  requires_prescription: boolean;
  is_controlled: boolean;
  ingredients: string[] | null;
  mapped: boolean;
}

export interface PharmaCheckResult {
  check_id?: string;
  check_number?: string;
  decision?: PharmaCheckDecision;
  skipped?: boolean;
  reason?: string;
  block_severity?: string;
  items: PharmaCheckItem[];
  alerts: PharmaAlert[];
  patient?: PharmaPatient;
  summary: {
    has_blocking: boolean;
    max_severity: PharmaSeverity | null;
    alert_count: number;
    unmapped_count: number;
    counts?: Record<string, number>;
  };
  checked_at?: string;
}

export interface PharmaSafetyCheck {
  id: string;
  company_id: string;
  check_number: string;
  source_type: PharmaCheckSource;
  reference_id: string | null;
  product_ids: string[];
  patient?: PharmaPatient;
  result: PharmaCheckResult;
  max_severity: PharmaSeverity | null;
  has_blocking: boolean;
  decision: PharmaCheckDecision;
  override_reason: string | null;
  overridden_by: string | null;
  overridden_by_name: string | null;
  overridden_at: string | null;
  performed_by: string | null;
  performed_by_name: string | null;
  performed_at: string;
}

export interface PharmaIngestResult {
  products_scanned: number;
  ingredient_links: number;
  rules_upserted: number;
  unresolved: number;
}

// ═══════════════════════════════════════════════════════════════
// التسميات والألوان (نفس نمط types/modules.ts)
// ═══════════════════════════════════════════════════════════════
export const PHARMA_SEVERITY_LABELS: Record<PharmaSeverity, string> = {
  contraindicated: 'ممنوع',
  major: 'خطير',
  moderate: 'متوسط',
  minor: 'بسيط',
  unknown: 'غير محدد',
};

export const PHARMA_SEVERITY_CLASSES: Record<PharmaSeverity, string> = {
  contraindicated: 'bg-rose-100 text-rose-800 border-rose-300',
  major: 'bg-orange-50 text-orange-800 border-orange-200',
  moderate: 'bg-amber-50 text-amber-800 border-amber-200',
  minor: 'bg-blue-50 text-blue-700 border-blue-200',
  unknown: 'bg-slate-50 text-slate-700 border-slate-200',
};

export const PHARMA_ACTION_LABELS: Record<PharmaAction, string> = {
  avoid: 'تجنّب تماماً',
  use_alternative: 'استخدم بديلاً',
  monitor: 'مراقبة',
  adjust_dose: 'تعديل الجرعة',
  separate_timing: 'فصل التوقيت',
  inform: 'توعية المريض',
};

export const PHARMA_EVIDENCE_LABELS: Record<PharmaEvidence, string> = {
  established: 'مؤكدة',
  probable: 'مرجّحة',
  suspected: 'مشتبهة',
  theoretical: 'نظرية',
};

export const PHARMA_ALERT_KIND_LABELS: Record<PharmaAlertKind, string> = {
  drug_interaction: 'تفاعل دوائي',
  duplicate_ingredient: 'تكرار مادة فعالة',
  therapeutic_duplication: 'تكرار فئة علاجية',
  allergy: 'حساسية',
  contraindication: 'مانع استعمال',
  pregnancy: 'حمل / رضاعة',
  black_box: 'تحذير الصندوق الأسود',
  prescription_required: 'يتطلب وصفة',
};

export const PHARMA_DECISION_LABELS: Record<PharmaCheckDecision, string> = {
  cleared: 'سليم',
  blocked: 'محجوب',
  overridden: 'تم التجاوز',
};

export const PHARMA_DECISION_CLASSES: Record<PharmaCheckDecision, string> = {
  cleared: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  blocked: 'bg-rose-50 text-rose-700 border-rose-200',
  overridden: 'bg-amber-50 text-amber-800 border-amber-200',
};

export const PHARMA_SOURCE_LABELS: Record<PharmaCheckSource, string> = {
  manual: 'فحص يدوي',
  pos_transaction: 'نقطة بيع',
  sales_order: 'أمر بيع',
  sales_quotation: 'عرض سعر',
};

export const PHARMA_UNRESOLVED_LABELS: Record<PharmaUnresolvedStatus, string> = {
  pending: 'بانتظار المراجعة',
  resolved: 'تم الربط',
  ignored: 'مُتجاهَل',
};