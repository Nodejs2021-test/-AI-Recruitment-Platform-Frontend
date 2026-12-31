import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, FileText, ListTodo } from 'lucide-react';
import type { BreadcrumbItem } from '@/components/layout/Breadcrumb.js';
import { DashboardLayout } from '@/components/layout/DashboardLayout.js';

interface AssessmentHistoryLayoutProps {
  title: string;
  subtitle: string;
  breadcrumbs: BreadcrumbItem[];
  children: ReactNode;
}

/** The candidate's dashboard frame with "My Tests" selected. */
export function AssessmentHistoryLayout({ title, subtitle, breadcrumbs, children }: AssessmentHistoryLayoutProps) {
  const navigate = useNavigate();
  return (
    <DashboardLayout
      navItems={[
        { key: 'applications', label: 'Applications', icon: <ListTodo className="h-4 w-4" />, onClick: () => navigate('/candidate-dashboard') },
        { key: 'tests', label: 'My Tests', icon: <FileText className="h-4 w-4" />, onClick: () => navigate('/candidate/tests') },
      ]}
      activeKey="tests"
      title={title}
      subtitle={subtitle}
      breadcrumbs={[{ label: 'Candidate dashboard', href: '/candidate-dashboard' }, ...breadcrumbs]}
      footerItems={[{ key: 'jobs', label: 'Browse Jobs', icon: <Briefcase className="h-4 w-4" />, onClick: () => navigate('/') }]}
    >
      {children}
    </DashboardLayout>
  );
}
