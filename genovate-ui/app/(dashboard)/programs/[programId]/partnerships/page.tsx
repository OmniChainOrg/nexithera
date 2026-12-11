import { PartnershipTable } from '@/components/partnerships/partnership-table';

export default function ProgramPartnershipsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Partnerships</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review collaboration, technology integration, and application inquiries submitted through NexiThera.
        </p>
      </div>
      <PartnershipTable />
    </div>
  );
}
