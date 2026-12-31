import type { ReactNode } from 'react';
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card.js';
import { APPLICATION_STATUSES } from '@/utils/constants.js';

const COLORS = ['#2563eb', '#10b981', '#d97706', '#475569', '#94a3b8'];
const TOOLTIP_STYLE = { borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 };
const AXIS = { axisLine: false, tickLine: false, tick: { fill: '#64748b', fontSize: 12 } };

const ChartCard = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card className="flex h-[420px] flex-col">
    <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
    <CardContent className="min-h-0 flex-1 pb-6">{children}</CardContent>
  </Card>
);

export function InsightsTab({ statusDistribution, applicants }: { statusDistribution?: { status: string; count: number }[]; applicants: any[] }) {
  const statuses = statusDistribution?.map(({ status, count }) => ({ count, status: APPLICATION_STATUSES[status]?.label ?? status.replace(/_/g, ' ') }));
  const scores = applicants
    .filter((app) => (app.score ?? null) !== null)
    .map((app) => ({ name: (app.name || 'Candidate').split(' ')[0], score: app.score }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ChartCard title="Pipeline Distribution">
        {statuses && (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={statuses} dataKey="count" nameKey="status" innerRadius={75} outerRadius={105} stroke="none" paddingAngle={2}>
                {statuses.map(({ status }, index) => <Cell key={status} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend verticalAlign="bottom" formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </ChartCard>
      <ChartCard title="Assessment Scores">
        {scores.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scores} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" {...AXIS} />
              <YAxis domain={[0, 100]} {...AXIS} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#f1f5f9' }} />
              <Bar dataKey="score" name="Score" fill={COLORS[0]} radius={[4, 4, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No assessments completed yet.</p>
        )}
      </ChartCard>
    </div>
  );
}
