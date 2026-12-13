import { api } from './client';

export type PartnershipInquiryStatus = 'new' | 'reviewed' | 'archived';

export interface PartnershipInquiry {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  organization: string;
  role: string | null;
  kind: 'partnership' | 'application';
  objective: string | null;
  application: string | null;
  request_type: string | null;
  message: string;
  raw_payload: Record<string, unknown>;
  metadata: Record<string, unknown>;
  status: PartnershipInquiryStatus;
  submitted_at: string;
  updated_at: string;
}

export const partnershipsApi = {
  list: (options?: { status?: PartnershipInquiryStatus; limit?: number; offset?: number; signal?: AbortSignal }) => {
    const { signal, ...query } = options ?? {};
    return api.get<PartnershipInquiry[]>('/api/v1/dashboard/program/partnerships', { query, signal });
  },
  updateStatus: (id: string, status: PartnershipInquiryStatus) =>
    api.patch<{ id: string; status: PartnershipInquiryStatus; updated_at: string }>(
      `/api/v1/dashboard/program/partnerships/${encodeURIComponent(id)}`,
      { status },
    ),
  delete: (id: string) =>
    api.delete<void>(`/api/v1/dashboard/program/partnerships/${encodeURIComponent(id)}`),
  deleteAll: () => api.delete<void>('/api/v1/dashboard/program/partnerships'),
};
