'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { partnershipsApi, type PartnershipInquiryStatus } from '@/lib/api/partnerships';

const queryKey = ['dashboard', 'partnerships'] as const;

export function usePartnershipInquiries(status?: PartnershipInquiryStatus) {
  return useQuery({
    queryKey: [...queryKey, status ?? 'all'],
    queryFn: ({ signal }) => partnershipsApi.list({ status, signal }),
    staleTime: 15_000,
  });
}

export function useUpdatePartnershipInquiryStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PartnershipInquiryStatus }) =>
      partnershipsApi.updateStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
}

export function useDeletePartnershipInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => partnershipsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
}

export function useDeleteAllPartnershipInquiries() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => partnershipsApi.deleteAll(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
}
