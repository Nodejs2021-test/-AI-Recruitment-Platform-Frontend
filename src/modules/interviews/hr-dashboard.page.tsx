import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider.js';
import { toast } from 'react-toastify';
import {
  useGetScheduledInterviewsQuery,
  useGetReminderLogsQuery,
  useSendReminderMutation,
  useGetDashboardMetricsQuery,
  useGetAuditLogsQuery,
} from './interviews.api.js';
import {
  useGetApplicantsQuery,
  useUpdateStatusMutation,
} from '@/modules/candidates/candidates.api.js';
import {
  useGetJobsQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useDeleteJobMutation,
  useParseJdMutation,
} from '@/modules/jobs/jobs.api.js';
import { useGetAdminTestsQuery } from '@/modules/assessment/assessment.api.js';
import { JobFormModal } from './job-form-modal.component.js';
import { InterviewReminderModal } from './interview-reminder-modal.component.js';
import { InterviewRequestActions } from './interview-request-actions.component.js';
import { formatInterviewStart, formatTimeZone, getInterviewDay, getLocalDateInputValue } from './interview-time.js';
import { getApiErrorMessage } from '@/utils/api-error.js';
import { APPLICATION_STATUS_LABELS, getStatusBadgeClass } from '@/utils/statusConfig.js';
import { useDebouncedValue } from '@/utils/use-debounced-value.js';
import { Button } from '@/components/ui/Button/index.js';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card/index.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs/index.js';
import { DataTable } from '@/components/ui/DataGrid/index.js';
import type { ColumnDef } from '@/components/ui/DataGrid/index.js';
import { Alert, AlertDescription } from '@/components/ui/Alert/index.js';
import { Badge } from '@/components/ui/Badge/index.js';
import { Progress } from '@/components/ui/Loader/index.js';
import { Input } from '@/components/ui/Input/index.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select/index.js';
import { 
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Switch } from '@/components/ui/Switch/index.js';
import { 
  Briefcase, Users, TrendingUp, Calendar, 
  Plus, CheckCircle2, XCircle, Shield, FileText, Search,
  ChevronLeft, ChevronRight, BarChart3, ClipboardList
} from 'lucide-react';
import { DashboardLayout, type NavItem } from '@/components/layout/DashboardLayout.js';

function formatTimeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (seconds < 60) return 'just now';
  
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
  
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days !== 1 ? 's' : ''} ago`;
  
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks} week${weeks !== 1 ? 's' : ''} ago`;
  
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months !== 1 ? 's' : ''} ago`;
  
  const years = Math.floor(days / 365);
  return `${years} year${years !== 1 ? 's' : ''} ago`;
}

const EMPTY_JOB_FORM = {
  title: '',
  department: 'Engineering',
  experienceRequired: '3+ years',
  employmentType: 'Full-time',
  location: 'Remote',
  salaryRange: '$80,000 - $110,000',
  description: '',
  requiredSkills: '',
  status: 'OPEN',
};

const TEST_OUTCOMES: Record<string, { label: string; badge: string }> = {
  QUALIFIED: { label: 'Qualified', badge: getStatusBadgeClass('QUALIFIED') },
  REVIEW: { label: 'In Review', badge: getStatusBadgeClass('REVIEW') },
  FAILED: { label: 'Not Qualified', badge: getStatusBadgeClass('FAILED') },
};

// Statuses at or beyond shortlisting, where the quick action no longer applies
const SHORTLISTED_OR_LATER = ['SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'HIRED'];

export function HRDashboardPage() {
  const { themeMode, user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('pipeline');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedInterview, setSelectedInterview] = useState<any | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [reminderForm, setReminderForm] = useState({
    date: '',
    timeSlot: '',
    interviewRound: '',
    interviewMode: 'Online',
    location: '',
    additionalInstructions: '',
    customMessage: '',
  });

  // Admin Tests Filters
  const [candidateFilter, setCandidateFilter] = useState('');
  const [jobFilter, setJobFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [passFailFilter, setPassFailFilter] = useState('ALL');
  const [minScoreFilter, setMinScoreFilter] = useState('');

  const testTextFilters = useDebouncedValue(
    useMemo(() => ({ candidateName: candidateFilter, minScore: minScoreFilter }), [candidateFilter, minScoreFilter])
  );

  const { data: scheduledInterviews = [] } = useGetScheduledInterviewsQuery(undefined, { skip: activeTab !== 'calendar' });
  
  const { data: reminderLogs = [], refetch: refetchReminderLogs } = useGetReminderLogsQuery(selectedInterview?.id || 0, {
    skip: !selectedInterview?.id,
  });

  const { data: metricsData, isLoading: metricsLoading, isError: metricsFailed, refetch: refetchMetrics } = useGetDashboardMetricsQuery();
  const { data: applicants = [], isLoading: applicantsLoading } = useGetApplicantsQuery();
  const { data: jobs = [], isLoading: jobsLoading } = useGetJobsQuery({}, { skip: !['jobs', 'tests'].includes(activeTab) });
  const { data: auditLogs = [], isLoading: auditLoading } = useGetAuditLogsQuery(undefined, { skip: activeTab !== 'audit', refetchOnMountOrArgChange: true });

  const { data: adminTestsData, isLoading: adminTestsLoading } = useGetAdminTestsQuery({
    ...testTextFilters,
    jobTitle: jobFilter,
    testStatus: statusFilter,
    passFail: passFailFilter,
  }, { skip: activeTab !== 'tests', refetchOnMountOrArgChange: true });

  const adminTestsList = (adminTestsData?.tests || []).map((test: any) => ({ ...test, id: test.applicationId }));

  const [sendReminderTrigger, { isLoading: isSendingReminder }] = useSendReminderMutation();
  const sendReminderMutation = {
    mutate: async ({ id, data }: { id: number; data: any }) => {
      try {
        const result = await sendReminderTrigger({ id, ...data }).unwrap();
        refetchReminderLogs();
        if (result.log?.status === 'FAILED') {
          toast.error('The reminder email could not be sent. Check the email settings, then try again.');
        } else {
          toast.success('Reminder sent.');
        }
      } catch (err: any) {
        toast.error(err.data?.error || 'Failed to process reminder');
      }
    },
    isPending: isSendingReminder,
  };

  const [updateStatusTrigger, { isLoading: isUpdatingStatus }] = useUpdateStatusMutation();
  const updateStatusMutation = {
    mutate: async ({ id, status }: { id: number; status: string }) => {
      try {
        await updateStatusTrigger({ id, status, notes: '' }).unwrap();
        toast.success(`Status updated: ${APPLICATION_STATUS_LABELS[status] || status}`);
      } catch (err: any) {
        toast.error(err.data?.error || 'Failed to update status');
      }
    },
    isPending: isUpdatingStatus,
  };

  const [createJobTrigger, { isLoading: isCreatingJob }] = useCreateJobMutation();
  const [updateJobTrigger, { isLoading: isUpdatingJob }] = useUpdateJobMutation();
  const saveJobMutation = {
    mutate: async (jobData: any) => {
      try {
        const requiredSkills = typeof jobData.requiredSkills === 'string'
          ? jobData.requiredSkills.split(',').map((s: string) => s.trim()).filter(Boolean)
          : jobData.requiredSkills;
        const formattedJobData = { ...jobData, requiredSkills };

        if (editingJob) {
          await updateJobTrigger({ id: editingJob.id, ...formattedJobData }).unwrap();
        } else {
          await createJobTrigger(formattedJobData).unwrap();
        }
        toast.success(editingJob ? 'Job updated successfully' : 'Job created successfully');
        closeJobForm();
      } catch (err: any) {
        const errorMsg = err.data?.error || 'Failed to save job posting. Please check your inputs.';
        setJobFormError(errorMsg);
        toast.error(errorMsg);
      }
    },
    isPending: isCreatingJob || isUpdatingJob,
  };

  const [deleteJobTrigger, { isLoading: isDeletingJob }] = useDeleteJobMutation();
  const deleteJobMutation = {
    mutate: async (id: number) => {
      try {
        await deleteJobTrigger(id).unwrap();
        toast.success('Job deleted successfully');
        closeJobForm();
      } catch (err: any) {
        toast.error(err.data?.error || 'Failed to delete job');
      }
    },
    isPending: isDeletingJob,
  };

  const updateJobStatusMutation = {
    mutate: async ({ id, status }: { id: number; status: string }) => {
      setIsStatusToggleOpen(false);
      try {
        const fullJob = jobs.find((j: any) => j.id === id);
        if (!fullJob) throw new Error('Job not found');
        const requiredSkills = typeof fullJob.requiredSkills === 'string'
          ? JSON.parse(fullJob.requiredSkills)
          : fullJob.requiredSkills;
        await updateJobTrigger({
          ...fullJob,
          requiredSkills,
          status,
        }).unwrap();
        toast.success('Status updated successfully');
      } catch (err: any) {
        toast.error(err.data?.error || 'Failed to update status');
      } finally {
        setStatusToggleJob(null);
      }
    },
    isPending: isUpdatingJob,
  };

  const [parseJdTrigger, { isLoading: isParsingJd }] = useParseJdMutation();
  const parseJdMutation = {
    mutate: async (file: File) => {
      try {
        const formData = new FormData();
        formData.append('jdFile', file);
        const data = await parseJdTrigger(formData).unwrap();
        setJobForm({
          title: data.title || '',
          department: data.department || 'Engineering',
          experienceRequired: data.experienceRequired || '',
          employmentType: data.employmentType || 'Full-time',
          location: data.location || '',
          salaryRange: data.salaryRange || '',
          description: data.description || '',
          requiredSkills: Array.isArray(data.requiredSkills) ? data.requiredSkills.join(', ') : data.requiredSkills || '',
          status: 'OPEN'
        });
        setJdFile(null);
        setJobFormError('');
        setJobModalTab('manual');
        toast.success('JD parsed successfully. Form auto-filled!');
      } catch (err: any) {
        const message = getApiErrorMessage(err, 'Failed to parse JD. Please try again or create manually.');
        setJobFormError(message);
        toast.error(message);
      }
    },
    isPending: isParsingJd,
  };

  const handleInterviewClick = (interview: any) => {
    setSelectedInterview(interview);
    setReminderForm({
      date: interview.date || '',
      timeSlot: interview.timeSlot || '',
      interviewRound: interview.interviewRound || 'Technical Interview',
      interviewMode: interview.interviewMode || 'Online',
      location: interview.interviewMode === 'Offline' ? (interview.venue || interview.meetingLink || '') : (interview.meetingLink || ''),
      additionalInstructions: interview.additionalInstructions || '',
      customMessage: `Dear ${interview.application?.candidate?.user?.fullName || 'Candidate'},
 
This is a reminder for your upcoming ${interview.interviewRound || 'interview'} for the ${interview.application?.job?.title || 'Job'} position.
 
We look forward to speaking with you!`,
    });
    setIsDetailsModalOpen(true);
  };

  const handleSendReminder = () => {
    if (!selectedInterview) return;
    const payload = {
      interviewRound: reminderForm.interviewRound,
      interviewMode: reminderForm.interviewMode,
      meetingLink: reminderForm.interviewMode === 'Online' ? reminderForm.location : undefined,
      venue: reminderForm.interviewMode === 'Offline' ? reminderForm.location : undefined,
      additionalInstructions: reminderForm.additionalInstructions,
      customMessage: reminderForm.customMessage,
    };
    sendReminderMutation.mutate({
      id: selectedInterview.id,
      data: payload,
    });
  };

  const interviewsByDay = useMemo(() => {
    const byDay: Record<string, any[]> = {};
    scheduledInterviews.forEach((interview: any) => {
      (byDay[getInterviewDay(interview)] ??= []).push(interview);
    });
    return byDay;
  }, [scheduledInterviews]);
  const todayStr = getLocalDateInputValue();
  const selectedDateStr = getLocalDateInputValue(selectedDate);
  const agendaInterviews = interviewsByDay[selectedDateStr] || [];

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const startDayOfWeek = firstDayOfMonth.getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const prevMonthTotalDays = new Date(year, month, 0).getDate();

  const dayCells = [];
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    dayCells.push({
      day: prevMonthTotalDays - i,
      isCurrentMonth: false,
      date: new Date(year, month - 1, prevMonthTotalDays - i)
    });
  }
  for (let d = 1; d <= totalDays; d++) {
    dayCells.push({
      day: d,
      isCurrentMonth: true,
      date: new Date(year, month, d)
    });
  }
  const totalCells = Math.ceil(dayCells.length / 7) * 7;
  const nextDaysCount = totalCells - dayCells.length;
  for (let d = 1; d <= nextDaysCount; d++) {
    dayCells.push({
      day: d,
      isCurrentMonth: false,
      date: new Date(year, month + 1, d)
    });
  }

  const [jobOpen, setJobOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<any | null>(null);
  const [jobFormError, setJobFormError] = useState('');
  const [jobFormFieldErrors, setJobFormFieldErrors] = useState<any>({});
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);

  const [jdFile, setJdFile] = useState<File | null>(null);
  const [jobModalTab, setJobModalTab] = useState('manual');

  const [statusToggleJob, setStatusToggleJob] = useState<any | null>(null);
  const [isStatusToggleOpen, setIsStatusToggleOpen] = useState(false);

  const handleStatusToggleClick = (job: any) => {
    setStatusToggleJob(job);
    setIsStatusToggleOpen(true);
  };

  const resetJobForm = () => {
    setEditingJob(null);
    setJobForm(EMPTY_JOB_FORM);
    setJobFormError('');
    setJobFormFieldErrors({});
    setJobModalTab('manual');
    setJdFile(null);
  };

  const closeJobForm = () => {
    setJobOpen(false);
    resetJobForm();
  };

  const handleNewJobClick = () => {
    resetJobForm();
    setJobOpen(true);
  };

  const handleEditJobClick = (job: any) => {
    resetJobForm();
    setEditingJob(job);
    setJobForm({
      title: job.title,
      department: job.department,
      experienceRequired: job.experienceRequired,
      employmentType: job.employmentType,
      location: job.location,
      salaryRange: job.salaryRange,
      description: job.description,
      requiredSkills: Array.isArray(job.requiredSkills) ? job.requiredSkills.join(', ') : job.requiredSkills || '',
      status: job.status,
    });
    setJobOpen(true);
  };

  const handleSaveJob = () => {
    setJobFormError('');
    setJobFormFieldErrors({});

    const errors: any = {};
    if (!jobForm.title.trim()) errors.title = 'Job title is required';
    else if (jobForm.title.length < 5) errors.title = 'Must be at least 5 characters';
    else if (jobForm.title.length > 100) errors.title = 'Must be less than 100 characters';

    if (!jobForm.department.trim()) errors.department = 'Department is required';
    if (!jobForm.location.trim()) errors.location = 'Location is required';
    if (!jobForm.experienceRequired.trim()) errors.experienceRequired = 'Experience is required';

    if (!jobForm.salaryRange.trim()) errors.salaryRange = 'Salary range is required';
    else if (jobForm.salaryRange.trim().length < 2) {
      errors.salaryRange = 'Invalid salary format';
    }

    if (!jobForm.description.trim()) errors.description = 'Description is required';
    else if (jobForm.description.length < 20) errors.description = 'Description must be at least 20 characters';

    if (!jobForm.requiredSkills.trim()) errors.requiredSkills = 'Required skills are needed';
    else if (jobForm.requiredSkills.split(',').filter((skill) => skill.trim()).length < 2) errors.requiredSkills = 'Provide at least 2 skills';

    if (Object.keys(errors).length > 0) {
      setJobFormFieldErrors(errors);
      return;
    }

    saveJobMutation.mutate(jobForm);
  };

  const pipelineColumns: ColumnDef<any>[] = [
    {
      header: 'Candidate',
      key: 'name',
      render: (app: any) => (
        <div>
          <div className="font-bold">{app.name}</div>
          <div className="text-xs text-muted-foreground font-medium">{app.email} • {app.phone}</div>
        </div>
      )
    },
    {
      header: 'Position',
      key: 'appliedJob',
      className: 'font-medium'
    },
    {
      header: 'Test Score',
      key: 'score',
      render: (app: any) => app.score !== null && app.score !== undefined ? (
        <Badge variant="secondary" className="tabular-nums">{app.score}%</Badge>
      ) : (
        <span className="text-xs font-bold text-muted-foreground">Pending</span>
      )
    },
    {
      header: 'Recommendation',
      key: 'recommendation',
      render: (app: any) => app.recommendation ? (
        <Badge variant="outline" className={`
          ${getStatusBadgeClass(({ SHORTLIST: 'QUALIFIED', REVIEW: 'REVIEW' } as Record<string, string>)[app.recommendation] || 'FAILED')}
        `}>
          {app.recommendation}
        </Badge>
      ) : (
        <span className="text-xs font-bold text-muted-foreground">Pending</span>
      )
    },
    {
      header: 'Status',
      key: 'status',
      render: (app: any) => (
        <Badge variant="outline" className={getStatusBadgeClass(app.status)}>{APPLICATION_STATUS_LABELS[app.status] || app.status.replace(/_/g, ' ')}</Badge>
      )
    },
    {
      header: 'Actions',
      key: 'id',
      className: 'text-right',
      render: (app: any) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => navigate(`/applicant-details/${app.id}`)}>
            Review
          </Button>
          <Button 
            size="icon" 
            variant="outline" 
            className="h-9 w-9 text-green-500 border-green-500/20 bg-green-500/10 hover:bg-green-500/20 hover:text-green-600"
            aria-label={`Shortlist ${app.name}`}
            title="Shortlist"
            disabled={isUpdatingStatus || SHORTLISTED_OR_LATER.includes(app.status)}
            onClick={() => updateStatusMutation.mutate({ id: app.id, status: 'SHORTLISTED' })}
          >
            <CheckCircle2 className="h-4 w-4" />
          </Button>
          <Button 
            size="icon" 
            variant="outline" 
            className="h-9 w-9 text-red-500 border-red-500/20 bg-red-500/10 hover:bg-red-500/20 hover:text-red-600"
            aria-label={`Reject ${app.name}`}
            title="Reject"
            disabled={isUpdatingStatus || app.status === 'REJECTED'}
            onClick={() => {
              if (window.confirm(`Reject ${app.name} for ${app.appliedJob}? They will be notified by email.`)) {
                updateStatusMutation.mutate({ id: app.id, status: 'REJECTED' });
              }
            }}
          >
            <XCircle className="h-4 w-4" />
          </Button>
        </div>
      )
    }
  ];

  const adminTestsColumns: ColumnDef<any>[] = [
    {
      header: 'Candidate',
      key: 'candidateName',
      render: (t: any) => (
        <div>
          <div className="font-bold">{t.candidateName}</div>
          <div className="text-xs text-muted-foreground">{t.candidateEmail}</div>
        </div>
      )
    },
    {
      header: 'Applied Role',
      key: 'jobTitle',
      className: 'font-medium'
    },
    {
      header: 'Score',
      key: 'score',
      render: (t: any) => (
        <Badge variant="secondary" className="font-bold text-xs">{t.score}%</Badge>
      )
    },
    {
      header: 'Pass/Fail',
      key: 'passFail',
      render: (t: any) => (
        <Badge variant="outline" className={TEST_OUTCOMES[t.passFail]?.badge}>
          {TEST_OUTCOMES[t.passFail]?.label || t.passFail}
        </Badge>
      )
    },
    {
      header: 'Status',
      key: 'testStatus',
      render: (t: any) => (
        <Badge variant="outline">{APPLICATION_STATUS_LABELS[t.testStatus] || t.testStatus.replace(/_/g, ' ')}</Badge>
      )
    },
    {
      header: 'Time Taken',
      key: 'timeTaken',
      className: 'text-xs text-muted-foreground font-medium'
    },
    {
      header: 'Actions',
      key: 'applicationId',
      className: 'text-right',
      render: (t: any) => (
        <Button size="sm" variant="outline" className="font-bold" onClick={() => navigate(`/applicant-details/${t.applicationId}`)}>
          View Test Report
        </Button>
      )
    }
  ];

  const jobColumns: ColumnDef<any>[] = [
    {
      header: 'Role',
      key: 'title',
      render: (job: any) => (
        <div>
          <button
            type="button"
            className="font-bold text-primary text-left cursor-pointer hover:underline rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => handleEditJobClick(job)}
          >
            {job.title}
          </button>
          <div className="text-xs text-muted-foreground font-medium">{job.experienceRequired}</div>
        </div>
      )
    },
    {
      header: 'Created At',
      key: 'createdAt',
      className: 'font-medium text-muted-foreground',
      render: (job: any) => formatTimeAgo(job.createdAt)
    },
    {
      header: 'Applicants',
      key: 'applicationCount',
      render: (job: any) => (
        <Badge variant="outline" className="font-bold">
          {job.applicationCount || 0}
        </Badge>
      )
    },
    {
      header: 'Department',
      key: 'department',
      className: 'font-medium'
    },
    {
      header: 'Location',
      key: 'location',
      className: 'font-medium'
    },
    {
      header: 'Status',
      key: 'status',
      render: (job: any) => (
        <div className="flex items-center gap-2">
          <Switch 
            checked={job.status === 'OPEN'} 
            onCheckedChange={() => handleStatusToggleClick(job)}
            aria-label={`Accept applications for ${job.title}`}
          />
          <span className="text-xs font-medium text-muted-foreground">{job.status === 'OPEN' ? 'Active' : 'Inactive'}</span>
        </div>
      )
    }
  ];

  const auditColumns: ColumnDef<any>[] = [
    {
      header: 'Timestamp',
      key: 'timestamp',
      className: 'whitespace-nowrap text-muted-foreground font-medium',
      render: (log: any) => new Date(log.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
    },
    {
      header: 'User',
      key: 'user',
      render: (log: any) => log.user ? (
        <div>
          <div className="font-bold">{log.user.fullName}</div>
          <div className="text-xs text-muted-foreground">{log.user.email}</div>
        </div>
      ) : (
        <span className="font-bold text-muted-foreground">SYSTEM</span>
      )
    },
    {
      header: 'Event',
      key: 'action',
      render: (log: any) => <Badge variant="secondary">{log.action}</Badge>
    },
    {
      header: 'Details',
      key: 'details',
      className: 'font-medium'
    },
    {
      header: 'IP',
      key: 'ipAddress',
      className: 'font-mono text-muted-foreground text-xs',
      render: (log: any) => log.ipAddress || 'Unknown'
    }
  ];

  const CHART_COLORS = themeMode === 'dark'
    ? ['#60a5fa', '#34d399', '#fbbf24', '#a78bfa', '#94a3b8']
    : ['#2563eb', '#10b981', '#d97706', '#475569', '#94a3b8'];

  const hrNavItems: NavItem[] = [
    { key: 'pipeline', label: 'Candidates', icon: <Users className="w-4 h-4" />, badge: applicants.length || undefined },
    { key: 'jobs', label: 'Jobs', icon: <Briefcase className="w-4 h-4" />, badge: metricsData?.metrics?.activeJobs },
    { key: 'tests', label: 'Assessments', icon: <ClipboardList className="w-4 h-4" /> },
    { key: 'calendar', label: 'Interviews', icon: <Calendar className="w-4 h-4" />, badge: metricsData?.metrics?.scheduledInterviews },
    { key: 'insights', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'audit', label: 'Audit Logs', icon: <Shield className="w-4 h-4" /> },
  ];

  const hrTitles: Record<string, { title: string; subtitle: string }> = {
    pipeline: { title: 'Candidate Pipeline', subtitle: 'Track and review applicants across every hiring stage.' },
    tests: { title: 'Assessments', subtitle: 'Review technical test scores, breakdowns, and reports.' },
    calendar: { title: 'Interview Schedule', subtitle: 'Manage upcoming interviews, reminders, and feedback.' },
    jobs: { title: 'Job Postings', subtitle: 'Create, edit, and manage open positions.' },
    insights: { title: 'Hiring Analytics', subtitle: 'Pipeline distribution and key recruitment metrics.' },
    audit: { title: 'Audit Logs', subtitle: 'System activity and hiring action history.' },
  };

  const currentHeader = hrTitles[activeTab] || hrTitles.pipeline;

  return (
    <DashboardLayout
      navItems={hrNavItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      title={currentHeader.title}
      subtitle={currentHeader.subtitle}
      breadcrumbs={[
        { label: 'Recruiting workspace', href: '/hr-dashboard' },
        { label: currentHeader.title, current: true },
      ]}
      footerItems={[
        { key: 'portal', label: 'Public Job Board', icon: <FileText className="w-4 h-4" />, onClick: () => navigate('/') },
      ]}
    >
      <div>
        {metricsLoading && <Progress value={33} className="h-1 mb-6" />}
        {metricsFailed && !metricsData && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription className="flex flex-wrap items-center gap-3">
              We could not load the dashboard figures.
              <Button size="sm" variant="outline" onClick={() => refetchMetrics()}>Try again</Button>
            </AlertDescription>
          </Alert>
        )}
        {metricsData && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6">
            {[
              { label: 'Active Jobs', value: metricsData.metrics.activeJobs, icon: <Briefcase className="w-4 h-4" /> },
              { label: 'Registered Candidates', value: metricsData.metrics.totalCandidates, icon: <Users className="w-4 h-4" /> },
              { label: 'New', value: metricsData.metrics.newApplications, icon: <ClipboardList className="w-4 h-4" /> },
              { label: 'Shortlisted', value: metricsData.metrics.shortlisted, icon: <TrendingUp className="w-4 h-4" /> },
              { label: 'Scheduled', value: metricsData.metrics.scheduledInterviews, icon: <Calendar className="w-4 h-4" /> },
            ].map((card, idx) => (
              <Card key={idx} className="shadow-none">
                <CardContent className="p-4">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
                    <div className="text-muted-foreground/70">{card.icon}</div>
                  </div>
                  <h3 className="text-2xl font-semibold tracking-tight tabular-nums">{card.value}</h3>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="sr-only">
            <TabsList>
              <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
              <TabsTrigger value="tests">Tests</TabsTrigger>
              <TabsTrigger value="calendar">Calendar</TabsTrigger>
              <TabsTrigger value="jobs">Jobs</TabsTrigger>
              <TabsTrigger value="insights">Analytics</TabsTrigger>
              <TabsTrigger value="audit">Audit</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="pipeline" className="mt-0 space-y-4">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-base font-semibold tracking-tight">All Applicants</h2>
            </div>
            
            <Card>
              <CardContent className="p-0">
                <DataTable
                  columns={pipelineColumns}
                  data={applicants}
                  isLoading={applicantsLoading}
                  emptyMessage="No active applications currently in the pipeline."
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Assessment Tests Tab with HR Filters */}
          <TabsContent value="tests" className="mt-0 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" /> Candidate Assessment Tests
              </h2>
            </div>

            {/* Filter Toolbar */}
            <Card className="bg-muted/20 border-border/40">
              <CardContent className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                    <Input
                      aria-label="Candidate name or email"
                      placeholder="Candidate Name / Email"
                      value={candidateFilter}
                      onChange={(e) => setCandidateFilter(e.target.value)}
                      className="pl-9 text-xs"
                    />
                  </div>

                  <Select value={jobFilter} onValueChange={setJobFilter}>
                    <SelectTrigger className="text-xs" aria-label="Job"><SelectValue placeholder="Filter by Job" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Jobs</SelectItem>
                      {[...new Set<string>(jobs.map((j: any) => j.title))].map((title) => (
                        <SelectItem key={title} value={title}>{title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={passFailFilter} onValueChange={setPassFailFilter}>
                    <SelectTrigger className="text-xs" aria-label="Outcome"><SelectValue placeholder="Pass / Fail" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Outcomes</SelectItem>
                      {Object.entries(TEST_OUTCOMES).map(([value, outcome]) => (
                        <SelectItem key={value} value={value}>{outcome.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="text-xs" aria-label="Application status"><SelectValue placeholder="Test Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Statuses</SelectItem>
                      {['ASSESSMENT_QUALIFIED', 'HR_REVIEW', ...SHORTLISTED_OR_LATER, 'REJECTED'].map((status) => (
                        <SelectItem key={status} value={status}>{APPLICATION_STATUS_LABELS[status]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Input
                    aria-label="Minimum score in percent"
                    placeholder="Min Score % (e.g. 70)"
                    type="number"
                    min={0}
                    max={100}
                    value={minScoreFilter}
                    onChange={(e) => setMinScoreFilter(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <DataTable
                  columns={adminTestsColumns}
                  data={adminTestsList}
                  isLoading={adminTestsLoading}
                  emptyMessage="No candidate test attempts found matching the selected filters."
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="calendar" className="mt-0 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Interview Calendar</h2>
                <p className="text-muted-foreground text-sm">View scheduled interviews and send automated reminder logs.</p>
              </div>

              <div className="flex items-center gap-3 bg-card border px-3 py-1.5 rounded-xl shadow-sm">
                <Button variant="ghost" size="icon" onClick={handlePrevMonth} className="h-10 w-10" aria-label="Previous month">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="font-extrabold text-sm min-w-[120px] text-center">
                  {months[month]} {year}
                </span>
                <Button variant="ghost" size="icon" onClick={handleNextMonth} className="h-10 w-10" aria-label="Next month">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Split Calendar Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Panel: Monthly Grid */}
              <div className="lg:col-span-7 space-y-4">
                <Card className="overflow-hidden shadow-sm">
                  <CardContent className="p-0">
                    <div className="grid grid-cols-7 border-b bg-muted/40 text-center text-xs font-black uppercase tracking-wider py-3">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                        <div key={d} className="text-muted-foreground">{d}</div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 divide-x divide-y border-b bg-card">
                      {dayCells.map((cell, idx) => {
                        const dateStr = getLocalDateInputValue(cell.date);
                        const dayInterviews = interviewsByDay[dateStr] || [];
                        const isToday = dateStr === todayStr;
                        const isSelected = dateStr === selectedDateStr;

                        return (
                          <div 
                            key={idx} 
                            onClick={() => setSelectedDate(cell.date)}
                            className={`min-h-[72px] sm:min-h-[110px] p-1 sm:p-2 transition-colors flex flex-col justify-between cursor-pointer border-r border-b ${
                              !cell.isCurrentMonth ? 'bg-muted/10 opacity-40' : 'hover:bg-muted/5'
                            } ${
                              isSelected ? 'bg-primary/5 ring-1 ring-primary/30' : ''
                            }`}
                          >
                            <div className="flex justify-between items-center mb-1">
                              <button
                                type="button"
                                aria-label={`${cell.date.toLocaleDateString(undefined, { dateStyle: 'long' })}, ${dayInterviews.length} interviews`}
                                aria-pressed={isSelected}
                                className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                isToday ? 'bg-primary text-primary-foreground font-black shadow-sm' : 'text-foreground'
                              }`}>
                                {cell.day}
                              </button>
                              {dayInterviews.length > 0 && (
                                <span className="text-[10px] font-black bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                                  {dayInterviews.length}
                                </span>
                              )}
                            </div>

                            <div className="space-y-1 overflow-y-auto max-h-[75px] pr-0.5">
                              {dayInterviews.map((interview: any) => {
                                let statusColor = 'border-zinc-500/20 bg-zinc-500/5 hover:bg-zinc-500/10 text-zinc-600 dark:text-zinc-400';
                                if (interview.status === 'IN_PROGRESS') {
                                  statusColor = 'border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 animate-pulse';
                                } else if (interview.status === 'COMPLETED') {
                                  statusColor = 'border-green-500/20 bg-green-500/5 hover:bg-green-500/10 text-green-600 dark:text-green-400';
                                } else if (interview.status === 'PENDING_APPROVAL') {
                                  statusColor = 'border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 text-amber-700 dark:text-amber-400';
                                } else if (interview.status === 'ACCEPTED') {
                                  statusColor = 'border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 text-blue-700 dark:text-blue-400';
                                } else if (interview.status === 'ALTERNATIVE_TIME_SUGGESTED') {
                                  statusColor = 'border-purple-500/20 bg-purple-500/5 hover:bg-purple-500/10 text-purple-700 dark:text-purple-400';
                                } else if (interview.status === 'UNAVAILABLE') {
                                  statusColor = 'border-orange-500/20 bg-orange-500/5 hover:bg-orange-500/10 text-orange-700 dark:text-orange-400';
                                } else if (interview.status === 'REJECTED') {
                                  statusColor = 'border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-600 dark:text-red-400';
                                } else if (interview.status === 'CONFIRMED' || interview.status === 'RESCHEDULED') {
                                  statusColor = 'border-green-500/20 bg-green-500/5 hover:bg-green-500/10 text-green-600 dark:text-green-400';
                                } else if (interview.status === 'NOT_ATTENDED') {
                                  statusColor = 'border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 text-amber-600 dark:text-amber-400';
                                } else if (interview.status === 'CANCELLED') {
                                  statusColor = 'border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-600 dark:text-red-400';
                                }

                                return (
                                  <div
                                    key={interview.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleInterviewClick(interview);
                                    }}
                                    className={`p-1 rounded border cursor-pointer transition-all duration-200 text-left text-[11px] font-semibold leading-tight truncate ${statusColor}`}
                                  >
                                    {interview.application?.candidate?.user?.fullName || 'Candidate'}
                                    <span className="ml-1 font-normal opacity-75">
                                      · {interview.status.replace(/_/g, ' ')}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Panel: Selected Date Agenda Details */}
              <div className="lg:col-span-5 space-y-4">
                <Card className="h-full flex flex-col">
                  <CardHeader className="border-b pb-4">
                    <CardTitle className="text-lg font-black flex flex-wrap gap-2 items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-primary" />
                        {selectedDateStr === todayStr
                          ? "Today's Agenda"
                          : `Agenda: ${selectedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`}
                      </span>
                      <Badge variant="secondary" className="font-extrabold">
                        {`${agendaInterviews.length} Interview${agendaInterviews.length !== 1 ? 's' : ''}`}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 p-4 overflow-y-auto max-h-[500px] space-y-4">
                    {(() => {
                      if (agendaInterviews.length === 0) {
                        return (
                          <div className="h-64 flex flex-col items-center justify-center text-center text-muted-foreground p-6 border-2 border-dashed border-muted/50 rounded-xl">
                            <Calendar className="w-8 h-8 opacity-20 mb-2" />
                            <p className="text-sm font-semibold">No interviews scheduled for this date.</p>
                            <p className="text-xs mt-1 text-muted-foreground">Select another date from the calendar grid.</p>
                          </div>
                        );
                      }

                      return agendaInterviews.map((interview: any) => {
                        // Check if there are other rounds for this candidate's application
                        const otherRounds = scheduledInterviews.filter((i: any) => 
                          i.application?.candidate?.user?.email === interview.application?.candidate?.user?.email && i.id !== interview.id
                        );

                        let statusLabel = interview.status;
                        let statusColor = 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20 hover:bg-zinc-500/20';

                        if (interview.status === 'SCHEDULED') {
                          statusLabel = 'Scheduled';
                          statusColor = 'bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20';
                        } else if (interview.status === 'PENDING_APPROVAL') {
                          statusLabel = 'Pending approval';
                          statusColor = 'bg-amber-500/10 text-amber-700 border-amber-500/20';
                        } else if (interview.status === 'ACCEPTED') {
                          statusLabel = 'Accepted';
                          statusColor = 'bg-blue-500/10 text-blue-700 border-blue-500/20';
                        } else if (interview.status === 'CONFIRMED' || interview.status === 'RESCHEDULED') {
                          statusLabel = interview.status === 'CONFIRMED' ? 'Confirmed' : 'Rescheduled';
                          statusColor = 'bg-green-500/10 text-green-700 border-green-500/20';
                        } else if (interview.status === 'UNAVAILABLE') {
                          statusLabel = 'Alternative time required';
                          statusColor = 'bg-orange-500/10 text-orange-700 border-orange-500/20';
                        } else if (interview.status === 'ALTERNATIVE_TIME_SUGGESTED') {
                          statusLabel = 'Alternative suggested';
                          statusColor = 'bg-purple-500/10 text-purple-700 border-purple-500/20';
                        } else if (interview.status === 'REJECTED') {
                          statusLabel = 'Rejected';
                          statusColor = 'bg-red-500/10 text-red-700 border-red-500/20';
                        } else if (interview.status === 'IN_PROGRESS') {
                          statusLabel = 'In Progress';
                          statusColor = 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20 hover:bg-cyan-500/20 animate-pulse';
                        } else if (interview.status === 'COMPLETED') {
                          statusLabel = 'Completed';
                          statusColor = 'bg-green-500/10 text-green-500 border-green-500/20 hover:bg-green-500/20';
                        } else if (interview.status === 'NOT_ATTENDED') {
                          statusLabel = 'Not Attended';
                          statusColor = 'bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20';
                        } else if (interview.status === 'CANCELLED') {
                          statusLabel = 'Cancelled';
                          statusColor = 'bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20';
                        }

                        return (
                          <Card
                            key={interview.id}
                            className="border border-border bg-muted/10 p-4 rounded-xl space-y-3 shadow-xs"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-extrabold text-sm text-foreground">
                                  {interview.application?.candidate?.user?.fullName || 'Candidate'}
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                  {interview.application?.candidate?.user?.email || 'No email'}
                                </p>
                              </div>
                              <Badge className={`font-bold ${statusColor}`} variant="outline">
                                {statusLabel}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border/60 text-muted-foreground">
                              <div>
                                <span className="font-bold text-foreground">Round:</span>{' '}
                                {interview.interviewRound || 'Technical Interview'}
                              </div>
                              <div>
                                <span className="font-bold text-foreground">Time:</span>{' '}
                                {formatInterviewStart(interview.startAt, interview.date, interview.timeSlot)} ({formatTimeZone(interview.timeZone, interview.startAt)})
                              </div>
                              <div className="col-span-2">
                                <span className="font-bold text-foreground">Interviewer:</span>{' '}
                                {interview.interviewerName || 'Assigned HR'}
                              </div>
                            </div>

                            <Button size="sm" variant="outline" className="h-9" onClick={() => handleInterviewClick(interview)}>
                              {interview.evaluationReport ? 'View details and AI report' : 'View details'}
                            </Button>

                            {interview.availabilityNote && (
                              <p className="text-xs text-orange-700 dark:text-orange-300">
                                {interview.availabilityNote}
                              </p>
                            )}
                            <InterviewRequestActions interview={interview} user={user} />

                            {/* Candidate Multi-Round History Checklist */}
                            {otherRounds.length > 0 && (
                              <div className="pt-2 border-t border-border/60 space-y-1">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                  Round History for Candidate:
                                </span>
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                  {otherRounds.map((round: any) => {
                                    let rndLabel = round.status;
                                    let rndColor = 'border-zinc-500/20 text-zinc-500 bg-zinc-500/5';
                                    if (round.status === 'SCHEDULED') {
                                      rndLabel = 'Scheduled';
                                      rndColor = 'border-blue-500/20 text-blue-500 bg-blue-500/5';
                                    } else if (round.status === 'IN_PROGRESS') {
                                      rndLabel = 'In Progress';
                                      rndColor = 'border-cyan-500/20 text-cyan-500 bg-cyan-500/5 animate-pulse';
                                    } else if (round.status === 'COMPLETED') {
                                      rndLabel = 'Completed';
                                      rndColor = 'border-green-500/20 text-green-500 bg-green-500/5';
                                    } else if (round.status === 'NOT_ATTENDED') {
                                      rndLabel = 'Not Attended';
                                      rndColor = 'border-amber-500/20 text-amber-500 bg-amber-500/5';
                                    } else if (round.status === 'CANCELLED') {
                                      rndLabel = 'Cancelled';
                                      rndColor = 'border-red-500/20 text-red-500 bg-red-500/5';
                                    }
                                    return (
                                      <Badge 
                                        key={round.id} 
                                        variant="outline" 
                                        className={`text-[9px] py-0 px-1.5 font-bold ${rndColor}`}
                                      >
                                        {round.interviewRound || 'Technical'}: {rndLabel}
                                      </Badge>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </Card>
                        );
                      });
                    })()}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="jobs" className="mt-0 space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold tracking-tight">Job Postings</h2>
              <Button onClick={handleNewJobClick} className="font-bold">
                <Plus className="w-4 h-4 mr-2" /> New Posting
              </Button>
            </div>

            <Card>
              <CardContent className="p-0">
                <DataTable
                  columns={jobColumns}
                  data={jobs}
                  isLoading={jobsLoading}
                  emptyMessage="No job postings found."
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="insights" className="mt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <Card className="h-[450px] flex flex-col">
                <CardHeader>
                  <CardTitle>Pipeline Distribution</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pb-6">
                  {metricsData && (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={metricsData.statusDistribution.map((item: any) => ({
                            ...item,
                            status: APPLICATION_STATUS_LABELS[item.status] || item.status.replace(/_/g, ' ')
                          }))}
                          dataKey="count"
                          nameKey="status"
                          cx="50%"
                          cy="50%"
                          innerRadius={80}
                          outerRadius={110}
                          stroke="none"
                          paddingAngle={4}
                        >
                          {metricsData.statusDistribution.map((_: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: themeMode === 'dark' ? '#18181b' : '#ffffff',
                            borderRadius: 12, border: '1px solid #27272a',
                            boxShadow: '0 10px 20px rgba(0,0,0,0.1)'
                          }}
                        />
                        <Legend 
                          verticalAlign="bottom" 
                          height={36}
                          formatter={(value) => <span className="text-xs font-bold text-muted-foreground">{value}</span>}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
 
              <Card className="h-[450px] flex flex-col">
                <CardHeader>
                  <CardTitle>AI Assessment Scores</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 min-h-0 pb-6">
                  {applicants.some((a: any) => a.score !== null) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={applicants
                           .filter((a: any) => a.score !== null)
                           .map((a: any) => ({ name: (a.name || 'Candidate').split(' ')[0], score: a.score }))}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontWeight: 600 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontWeight: 600 }} domain={[0, 100]} />
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: themeMode === 'dark' ? '#18181b' : '#ffffff',
                            borderRadius: 12, border: '1px solid #27272a'
                          }}
                        />
                        <Bar dataKey="score" fill={CHART_COLORS[0]} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground font-semibold">
                      No assessment data logged yet.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="audit" className="mt-0 space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" /> Audit Trail & System Logs
              </h2>
            </div>
            
            <Card>
              <CardContent className="p-0">
                <DataTable
                  columns={auditColumns}
                  data={auditLogs}
                  isLoading={auditLoading}
                  emptyMessage="No audit logs recorded yet."
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <JobFormModal
        jobOpen={jobOpen}
        onJobOpenChange={(open) => (open ? setJobOpen(true) : closeJobForm())}
        editingJob={editingJob}
        jobFormError={jobFormError}
        setJobFormError={setJobFormError}
        jobModalTab={jobModalTab}
        setJobModalTab={setJobModalTab}
        setJobFormFieldErrors={setJobFormFieldErrors}
        jdFile={jdFile}
        setJdFile={setJdFile}
        onParseJd={(file) => parseJdMutation.mutate(file)}
        isParsingJd={parseJdMutation.isPending}
        jobForm={jobForm}
        setJobForm={setJobForm}
        jobFormFieldErrors={jobFormFieldErrors}
        onSaveJob={handleSaveJob}
        isSavingJob={saveJobMutation.isPending}
        onDeleteJob={(id) => deleteJobMutation.mutate(id)}
        isDeletingJob={deleteJobMutation.isPending}
        isStatusToggleOpen={isStatusToggleOpen}
        setIsStatusToggleOpen={setIsStatusToggleOpen}
        statusToggleJob={statusToggleJob}
        onConfirmStatusChange={() => updateJobStatusMutation.mutate({
          id: statusToggleJob.id,
          status: statusToggleJob.status === 'OPEN' ? 'CLOSED' : 'OPEN'
        })}
        isUpdatingJobStatus={updateJobStatusMutation.isPending}
      />

      <InterviewReminderModal
        isDetailsModalOpen={isDetailsModalOpen}
        onOpenChange={setIsDetailsModalOpen}
        selectedInterview={scheduledInterviews.find((interview) => interview.id === selectedInterview?.id) ?? selectedInterview}
        reminderForm={reminderForm}
        setReminderForm={setReminderForm}
        onSendReminder={handleSendReminder}
        isSendingReminder={sendReminderMutation.isPending}
        reminderLogs={reminderLogs}
      />
    </DashboardLayout>
  );
}

export default HRDashboardPage;
