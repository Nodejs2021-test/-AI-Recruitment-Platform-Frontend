import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Calendar, FileSearch, FileText, ListTodo } from 'lucide-react';
import type { BreadcrumbItem } from '@/components/layout/Breadcrumb.js';
import { DashboardLayout } from '@/components/layout/DashboardLayout.js';
import type { NavItem } from '@/components/layout/Sidebar.js';
import { useGetCandidateApplicationsQuery } from '@/features/candidates/services/candidatesApi.js';
import { hasInterviewStage, type CandidateSection } from '@/features/candidates/types/application.js';

interface CandidateLayoutProps {
  active: CandidateSection;
  title: string;
  subtitle: string;
  breadcrumbs: BreadcrumbItem[];
  children: ReactNode;
}

/** The frame and menu shared by every candidate page. */
export function CandidateLayout({ active, title, subtitle, breadcrumbs, children }: CandidateLayoutProps) {
  const navigate = useNavigate();
  const { data: applications = [] } = useGetCandidateApplicationsQuery();

  const navItems: NavItem[] = [
    { key: 'applications', label: 'Applications', icon: <ListTodo className="h-4 w-4" />, badge: applications.length || undefined, onClick: () => navigate('/candidate-dashboard') },
    ...(applications.some(hasInterviewStage)
      ? [{ key: 'availability', label: 'Availability', icon: <Calendar className="h-4 w-4" />, onClick: () => navigate('/candidate-dashboard?tab=availability') }]
      : []),
    { key: 'resume-optimizer', label: 'Resume Optimizer', icon: <FileSearch className="h-4 w-4" />, onClick: () => navigate('/candidate-dashboard?tab=resume-optimizer') },
    { key: 'tests', label: 'My Tests', icon: <FileText className="h-4 w-4" />, onClick: () => navigate('/candidate/tests') },
  ];

  return (
    <DashboardLayout
      navItems={navItems}
      activeKey={active}
      title={title}
      subtitle={subtitle}
      breadcrumbs={[{ label: 'Candidate workspace', href: '/candidate-dashboard' }, ...breadcrumbs]}
      footerItems={[{ key: 'jobs', label: 'Browse Jobs', icon: <Briefcase className="h-4 w-4" />, onClick: () => navigate('/') }]}
    >
      {children}
    </DashboardLayout>
  );
}
