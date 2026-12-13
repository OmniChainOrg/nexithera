'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  useDeleteAllPartnershipInquiries,
  useDeletePartnershipInquiry,
  usePartnershipInquiries,
  useUpdatePartnershipInquiryStatus,
} from '@/lib/hooks/use-partnerships';
import type { PartnershipInquiry, PartnershipInquiryStatus } from '@/lib/api/partnerships';
import { formatDateTime, titleCase } from '@/lib/utils/formatters';

const PARTNERSHIPS_DASHBOARD_URL =
  process.env.NEXT_PUBLIC_DASHBOARD_PARTNERSHIPS_URL ??
  'https://nexithera-ui-dashboard.onrender.com/partnerships';

type SortKey = 'submitted_at' | 'name' | 'organization' | 'status';

const statusClass: Record<PartnershipInquiryStatus, string> = {
  new: 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
  reviewed: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  archived: 'border-muted bg-muted text-muted-foreground',
};

export function PartnershipTable() {
  const inquiries = usePartnershipInquiries();
  const updateStatus = useUpdatePartnershipInquiryStatus();
  const deleteInquiry = useDeletePartnershipInquiry();
  const deleteAll = useDeleteAllPartnershipInquiries();
  const [sortKey, setSortKey] = useState<SortKey>('submitted_at');
  const [descending, setDescending] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const rows = [...(inquiries.data ?? [])];
    rows.sort((a, b) => {
      const left = sortValue(a, sortKey);
      const right = sortValue(b, sortKey);
      return (left < right ? -1 : left > right ? 1 : 0) * (descending ? -1 : 1);
    });
    return rows;
  }, [inquiries.data, sortKey, descending]);

  const sortBy = (nextKey: SortKey) => {
    if (sortKey === nextKey) setDescending((value) => !value);
    else {
      setSortKey(nextKey);
      setDescending(true);
    }
  };

  if (inquiries.isLoading) return <Card><CardContent className="p-6 text-sm text-muted-foreground">Loading partnership inquiries…</CardContent></Card>;
  if (inquiries.isError) {
    const error = inquiries.error as { message?: string; status?: number };
    if (error.status === 401) {
      return (
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Partnership records are available in the deployed dashboard.{' '}
            <a
              className="font-medium underline underline-offset-2"
              href={PARTNERSHIPS_DASHBOARD_URL}
              target="_blank"
              rel="noreferrer"
            >
              Open Partnerships dashboard
            </a>
          </CardContent>
        </Card>
      );
    }
    const detail = error.message;
    return <Card><CardContent className="p-6 text-sm text-destructive">Could not load partnership inquiries: {detail}</CardContent></Card>;
  }

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center justify-between"><span>Partnership inquiries</span><span className="flex items-center gap-3 text-sm font-normal text-muted-foreground">{sorted.length} records{sorted.length > 0 && <Button variant="destructive" size="sm" disabled={deleteAll.isPending} onClick={() => { if (window.confirm(`Permanently delete all ${sorted.length} partnership inquiries, including test records?`)) deleteAll.mutate(); }}><Trash2 className="h-3.5 w-3.5" />Delete all</Button>}</span></CardTitle></CardHeader>
      <CardContent>
        {sorted.length === 0 ? <p className="text-sm text-muted-foreground">No partnership inquiries have been submitted yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground"><tr>
                <SortableHeader label="Submitter" sortKey="name" activeKey={sortKey} descending={descending} onSort={sortBy} />
                <SortableHeader label="Company" sortKey="organization" activeKey={sortKey} descending={descending} onSort={sortBy} />
                <th className="px-3 py-3">Inquiry type</th><th className="px-3 py-3">Message</th>
                <SortableHeader label="Submitted" sortKey="submitted_at" activeKey={sortKey} descending={descending} onSort={sortBy} />
                <SortableHeader label="Status" sortKey="status" activeKey={sortKey} descending={descending} onSort={sortBy} /><th className="px-3 py-3">Action</th>
              </tr></thead>
              <tbody className="divide-y">
                {sorted.map((inquiry) => {
                  const isExpanded = expanded === inquiry.id;
                  return <tr key={inquiry.id} className="align-top hover:bg-muted/30">
                    <td className="px-3 py-3"><div className="font-medium">{inquiry.first_name} {inquiry.last_name}</div><a className="text-xs text-primary hover:underline" href={`mailto:${inquiry.email}`}>{inquiry.email}</a></td>
                    <td className="px-3 py-3"><div>{inquiry.organization}</div><div className="text-xs text-muted-foreground">{inquiry.role || '—'}</div></td>
                    <td className="px-3 py-3"><div>{inquiry.kind === 'application' ? inquiry.application : titleCase(inquiry.objective ?? 'partnership')}</div><div className="text-xs text-muted-foreground">{titleCase(inquiry.request_type ?? inquiry.kind)}</div></td>
                    <td className="max-w-[280px] px-3 py-3"><button type="button" className="text-left text-muted-foreground hover:text-foreground" onClick={() => setExpanded(isExpanded ? null : inquiry.id)}>{isExpanded ? inquiry.message : truncate(inquiry.message)} <span className="ml-1 inline-flex align-middle text-primary">{isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}</span></button></td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">{formatDateTime(inquiry.submitted_at)}</td>
                    <td className="px-3 py-3"><Badge variant="outline" className={statusClass[inquiry.status]}>{titleCase(inquiry.status)}</Badge></td>
                    <td className="px-3 py-3"><div className="flex flex-wrap gap-2">{inquiry.status === 'new' && <Button variant="outline" size="sm" disabled={updateStatus.isPending || deleteInquiry.isPending} onClick={() => updateStatus.mutate({ id: inquiry.id, status: 'reviewed' })}><Check className="mr-1 h-3.5 w-3.5" />Mark reviewed</Button>}<Button variant="destructive" size="sm" disabled={deleteInquiry.isPending || updateStatus.isPending} onClick={() => { if (window.confirm(`Permanently delete the inquiry from ${inquiry.first_name} ${inquiry.last_name}?`)) deleteInquiry.mutate(inquiry.id); }}><Trash2 className="h-3.5 w-3.5" />Delete</Button></div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SortableHeader({ label, sortKey, activeKey, descending, onSort }: { label: string; sortKey: SortKey; activeKey: SortKey; descending: boolean; onSort: (key: SortKey) => void }) {
  const active = sortKey === activeKey;
  return <th className="px-3 py-3"><button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => onSort(sortKey)}>{label}{active && (descending ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}</button></th>;
}

function sortValue(inquiry: PartnershipInquiry, key: SortKey): string {
  if (key === 'name') return `${inquiry.last_name} ${inquiry.first_name}`.toLowerCase();
  return String(key === 'organization' ? inquiry.organization : inquiry[key]).toLowerCase();
}

function truncate(message: string): string {
  return message.length > 100 ? `${message.slice(0, 100)}…` : message;
}
