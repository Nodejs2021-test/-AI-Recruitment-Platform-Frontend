import { Card } from '@/components/common/Card.js';

const STATS = [
  ['activeJobs', 'Active jobs'],
  ['totalCandidates', 'Registered candidates'],
  ['newApplications', 'New applications'],
  ['shortlisted', 'Shortlisted'],
  ['scheduledInterviews', 'Scheduled interviews'],
] as const;

export function StatCards({ metrics }: { metrics: Record<string, number> }) {
  return (
    <Card className="mb-6 grid grid-cols-2 gap-px overflow-hidden bg-border sm:grid-cols-3 lg:grid-cols-5">
      {STATS.map(([key, label]) => (
        <div key={key} className="bg-card p-4 last:col-span-2 lg:last:col-span-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{metrics[key]}</p>
        </div>
      ))}
    </Card>
  );
}
