import { PartnershipTable } from '@/components/partnerships/partnership-table';

export default function PartnershipsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Partnerships</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review collaboration, technology integration, and application inquiries submitted through NexiThera.
        </p>
      </div>
      <PartnershipTable />
    </div>
  );
}
