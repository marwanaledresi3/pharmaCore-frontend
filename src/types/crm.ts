// types/crm.ts

export type LeadSource =
  | 'website' | 'referral' | 'cold_call' | 'event'
  | 'social_media' | 'advertisement' | 'email_campaign'
  | 'partner' | 'other';

export type LeadStatus =
  | 'new' | 'contacted' | 'qualified' | 'unqualified'
  | 'nurturing' | 'converted' | 'lost';

export type LeadPriority = 'low' | 'medium' | 'high' | 'urgent';

export type OpportunityStatus = 'open' | 'won' | 'lost' | 'abandoned';

export type ActivityType =
  | 'call' | 'meeting' | 'email' | 'task'
  | 'demo' | 'presentation' | 'follow_up' | 'other';

export type ActivityStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export interface Lead {
  id: string;
  company_id: string;
  lead_number: string;
  lead_source: LeadSource;
  lead_status: LeadStatus;
  priority: LeadPriority;
  first_name: string;
  last_name: string | null;
  full_name: string;
  company_name: string | null;
  job_title: string | null;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  industry: string | null;
  company_size: string | null;
  annual_revenue: number | null;
  website: string | null;
  notes: string | null;
  converted_to_customer_id: string | null;
  converted_at: string | null;
  converted_by: string | null;
  assigned_to: string | null;
  assigned_to_name: string | null;
  created_by: string | null;
  created_by_name: string | null;
  lead_score: number;
  last_contact_date: string | null;
  next_follow_up_date: string | null;
  created_at: string;
  updated_at: string;
  converted_customer_name?: string | null;
}

export interface OpportunityStage {
  id: string;
  company_id: string;
  stage_name: string;
  stage_order: number;
  probability_percentage: number;
  is_won_stage: boolean;
  is_lost_stage: boolean;
  color: string | null;
  description: string | null;
  is_active: boolean;
}

export interface SalesOpportunity {
  id: string;
  company_id: string;
  opportunity_number: string;
  opportunity_name: string;
  lead_id: string | null;
  customer_id: string | null;
  stage_id: string;
  stage_name: string;
  stage_color: string | null;
  stage_probability: number;
  expected_revenue: number;
  currency_id: string;
  exchange_rate: number;
  probability_percentage: number;
  weighted_revenue: number;
  expected_close_date: string | null;
  actual_close_date: string | null;
  description: string | null;
  deal_type: string | null;
  competition: string | null;
  decision_makers: string | null;
  status: OpportunityStatus;
  loss_reason: string | null;
  win_reason: string | null;
  assigned_to: string;
  assigned_to_name: string | null;
  created_by: string | null;
  customer_name: string | null;
  lead_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface CrmActivity {
  id: string;
  company_id: string;
  activity_type: ActivityType;
  activity_date: string;
  duration_minutes: number | null;
  lead_id: string | null;
  opportunity_id: string | null;
  customer_id: string | null;
  subject: string;
  description: string | null;
  location: string | null;
  status: ActivityStatus;
  outcome: string | null;
  notes: string | null;
  assigned_to: string | null;
  assigned_to_name: string | null;
  created_by: string | null;
  lead_name: string | null;
  opportunity_name: string | null;
  customer_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateLeadPayload {
  first_name: string;
  last_name?: string | null;
  company_name?: string | null;
  job_title?: string | null;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  industry?: string | null;
  company_size?: string | null;
  annual_revenue?: number | null;
  website?: string | null;
  notes?: string | null;
  lead_source?: LeadSource;
  priority?: LeadPriority;
  assigned_to?: string | null;
  next_follow_up_date?: string | null;
}

export interface CreateOpportunityPayload {
  opportunity_name: string;
  lead_id?: string | null;
  customer_id?: string | null;
  stage_id?: string;
  expected_revenue?: number;
  expected_close_date?: string | null;
  description?: string | null;
  deal_type?: string | null;
  assigned_to?: string;
}

export interface CreateActivityPayload {
  activity_type: ActivityType;
  activity_date: string;
  duration_minutes?: number | null;
  lead_id?: string | null;
  opportunity_id?: string | null;
  customer_id?: string | null;
  subject: string;
  description?: string | null;
  location?: string | null;
  status?: ActivityStatus;
  assigned_to?: string | null;
}