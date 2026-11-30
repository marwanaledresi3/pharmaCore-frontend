// api/journalEntriesApi.ts
import { request, normalizeList } from './client';
import { Account, JournalEntry, PaginatedResult } from '../types';

export interface JournalEntryLineInput {
  account_id: string;
  cost_center_id?: string | null;
  debit: number;
  credit: number;
  description?: string;
}

export interface CreateJournalEntryPayload {
  entry_date: string;
  description: string;
  project_id?: string | null;
  reference_number?: string;
  source_type?: string;
  source_id?: string;
  status?: 'draft' | 'pending_approval' | 'posted';
  lines: JournalEntryLineInput[];
}

export interface UpdateJournalEntryPayload {
  entry_date?: string;
  description?: string;
  project_id?: string | null;
  reference_number?: string | null;
  lines?: JournalEntryLineInput[];
}

export interface ListJournalEntriesParams {
  status?: string;
  source_type?: string;
  project_id?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface TrialBalanceRow {
  account_id?: string;
  code: string;
  name: string;
  account_type?: string;
  total_debit: number;
  total_credit: number;
  balance: number;
}

function normalizeLines(lines: JournalEntryLineInput[] = []) {
  return lines.map((line) => ({
    account_id: line.account_id,
    cost_center_id: line.cost_center_id || null,
    debit: Number(line.debit) || 0,
    credit: Number(line.credit) || 0,
    description: line.description ? String(line.description).trim() : '',
  }));
}

export const journalEntriesApi = {
  list: async (
    params?: ListJournalEntriesParams
  ): Promise<PaginatedResult<JournalEntry>> => {
    const res = await request<unknown>('/journal-entries', { params });
    return normalizeList<JournalEntry>(res);
  },

  getOne: async (id: string): Promise<JournalEntry> => {
    return request<JournalEntry>(`/journal-entries/${id}`);
  },

  create: async (data: CreateJournalEntryPayload): Promise<JournalEntry> => {
    const payload = {
      entry_date: data.entry_date,
      description: data.description.trim(),
      project_id: data.project_id ?? undefined,
      reference_number: data.reference_number?.trim() || undefined,
      source_type: data.source_type || 'manual',
      source_id: data.source_id,
      status: data.status || 'draft',
      lines: normalizeLines(data.lines),
    };

    return request<JournalEntry>('/journal-entries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (
    id: string,
    data: UpdateJournalEntryPayload
  ): Promise<JournalEntry> => {
    const payload: Record<string, any> = {};

    if (data.entry_date !== undefined) payload.entry_date = data.entry_date;
    if (data.description !== undefined) payload.description = data.description.trim();
    if (data.project_id !== undefined) payload.project_id = data.project_id || null;
    if (data.reference_number !== undefined) {
      payload.reference_number = data.reference_number
        ? String(data.reference_number).trim()
        : null;
    }
    if (Array.isArray(data.lines)) {
      payload.lines = normalizeLines(data.lines);
    }

    return request<JournalEntry>(`/journal-entries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  delete: async (id: string): Promise<{ success: boolean; message: string }> => {
    return request(`/journal-entries/${id}`, {
      method: 'DELETE',
    });
  },

  post: async (id: string): Promise<JournalEntry> => {
    return request<JournalEntry>(`/journal-entries/${id}/post`, {
      method: 'POST',
    });
  },

  unpost: async (id: string): Promise<JournalEntry> => {
    return request<JournalEntry>(`/journal-entries/${id}/unpost`, {
      method: 'POST',
    });
  },

  listPostable: async (): Promise<Account[]> => {
    const res = await request('/accounts/postable');
    const normalized = normalizeList<Account>(res);
    return normalized.items;
  },

  // === Journal Entries ===
  listJournalEntries: async (params?: {
    status?: 'draft' | 'posted';
    project_id?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<JournalEntry>> => {
    const res = await request('/journal-entries', { params });
    return normalizeList<JournalEntry>(res);
  },

  getJournalEntry: async (id: string): Promise<JournalEntry> => {
    return request<JournalEntry>(`/journal-entries/${id}`);
  },

  createJournalEntry: async (data: {
    entry_date: string;
    description?: string;
    project_id?: string | null;
    source_type?: string;
    source_id?: string;
    lines: Array<{
      account_id: string;
      cost_center_id?: string | null;
      debit?: number;
      credit?: number;
      description?: string;
    }>;
  }): Promise<JournalEntry> => {
    const body: any = {
      entry_date: data.entry_date.slice(0, 10),
      description: data.description || 'قيد يدوي',
      source_type: data.source_type || 'manual',
      lines: normalizeLines(data.lines as JournalEntryLineInput[]),
    };
    if (data.project_id !== undefined) body.project_id = data.project_id || null;
    if (data.source_id) body.source_id = data.source_id;

    return request<JournalEntry>('/journal-entries', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  postJournalEntry: async (id: string) => {
    return request(`/journal-entries/${id}/post`, {
      method: 'POST',
    });
  },

  unpostJournalEntry: async (id: string) => {
    return request(`/journal-entries/${id}/unpost`, {
      method: 'POST',
    });
  },

  deleteJournalEntry: async (id: string) => {
    return request(`/journal-entries/${id}`, {
      method: 'DELETE',
    });
  },

  getTrialBalance: async (params?: {
    date_from?: string;
    date_to?: string;
    as_of_date?: string;
    cost_center_id?: string;
    project_id?: string;
  }) => {
    const res = await request<unknown>('/journal-entries/trial-balance', {
      params,
    });
    if (Array.isArray(res)) return res;
    if (res && typeof res === 'object' && 'data' in res && Array.isArray((res as any).data)) {
      return (res as any).data;
    }
    return [];
  },
};