import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Briefcase, Calendar, ClipboardList, FileText, Shield, Users } from 'lucide-react';
import { RetryAlert } from '@/components/common/Alert.js';
import { DashboardLayout } from '@/components/layout/DashboardLayout.js';
import type { NavItem } from '@/components/layout/Sidebar.js';
import { useGetApplicantsQuery } from '@/features/candidates/services/candidatesApi.js';
import { ApplicantsTab } from '@/features/hr/components/ApplicantsTab.js';
import { AssessmentsTab } from '@/features/hr/components/AssessmentsTab.js';
import { AuditLogTab } from '@/features/hr/components/AuditLogTab.js';
import { InsightsTab } from '@/features/hr/components/InsightsTab.js';
import { InterviewCalendarTab } from '@/features/hr/components/InterviewCalendarTab.js';
import { JobsTab } from '@/features/hr/components/JobsTab.js';
import { StatCards } from '@/features/hr/components/StatCards.js';
import { NO_TEST_FILTERS } from '@/features/hr/types/testFilters.js';
import { useGetDashboardMetricsQuery } from '@/features/interviews/services/interviewsApi.js';

const HEADERS: Record<string, { title: string; subtitle: string }> = {
  pipeline: { title: 'Candidate Pipeline', subtitle: 'Track and review applicants across every hiring stage.' },
  tests: { title: 'Assessments', subtitle: 'Review technical test scores, breakdowns, and reports.' },
  calendar: { title: 'Interview Schedule', subtitle: 'Manage upcoming interviews, reminders, and feedback.' },
  jobs: { title: 'Job Postings', subtitle: 'Create, edit, and manage open positions.' },
  insights: { title: 'Hiring Analytics', subtitle: 'Pipeline distribution and key recruitment metrics.' },
  audit: { title: 'Audit Logs', subtitle: 'System activity and hiring action history.' },
};

export function HRDashboardPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('pipeline');
  // Kept here so they survive switching between sections.
  const [testFilters, setTestFilters] = useState(NO_TEST_FILTERS);
  const [calendarDates, setCalendarDates] = useState(() => ({ month: new Date(), selected: new Date() }));

  const { data: metrics, isError: metricsFailed, isFetching: metricsFetching, refetch: refetchMetrics } = useGetDashboardMetricsQuery();
  const { data: applicants = [], isLoading: applicantsLoading } = useGetApplicantsQuery();

  const navItems: NavItem[] = [
    { key: 'pipeline', label: 'Candidates', icon: <Users className="h-4 w-4" />, badge: applicants.length || undefined },
    { key: 'jobs', label: 'Jobs', icon: <Briefcase className="h-4 w-4" />, badge: metrics?.metrics?.activeJobs },
    { key: 'tests', label: 'Assessments', icon: <ClipboardList className="h-4 w-4" /> },
    { key: 'calendar', label: 'Interviews', icon: <Calendar className="h-4 w-4" />, badge: metrics?.metrics?.scheduledInterviews },
    { key: 'insights', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { key: 'audit', label: 'Audit Logs', icon: <Shield className="h-4 w-4" /> },
  ];
  const { title, subtitle } = HEADERS[activeTab];

  return (
    <DashboardLayout
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      title={title}
      subtitle={subtitle}
      breadcrumbs={[{ label: 'Recruiting workspace', href: '/hr-dashboard' }, { label: title, current: true }]}
      footerItems={[{ key: 'portal', label: 'Public Job Board', icon: <FileText className="h-4 w-4" />, onClick: () => navigate('/') }]}
    >
      {metricsFailed && !metrics && (
        <RetryAlert className="mb-6" onRetry={() => void refetchMetrics()} isRetrying={metricsFetching}>We could not load the dashboard figures.</RetryAlert>
      )}
      {metrics && <StatCards metrics={metrics.metrics} />}

      {activeTab === 'pipeline' && <ApplicantsTab applicants={applicants} isLoading={applicantsLoading} />}
      {activeTab === 'jobs' && <JobsTab />}
      {activeTab === 'tests' && <AssessmentsTab filters={testFilters} onFiltersChange={setTestFilters} />}
      {activeTab === 'calendar' && <InterviewCalendarTab dates={calendarDates} onDatesChange={setCalendarDates} />}
      {activeTab === 'insights' && <InsightsTab statusDistribution={metrics?.statusDistribution} applicants={applicants} />}
      {activeTab === 'audit' && <AuditLogTab />}
    </DashboardLayout>
  );
}
