import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  useGetApplicantDetailsQuery,
  useAddNoteMutation,
  useUpdateStatusMutation,
} from '@/modules/candidates/candidates.api.js';
import {
  useGetApplicantSlotsQuery,
  useBookInterviewMutation,
} from './interviews.api.js';
import { useGetTestReportQuery, useRetryReportAnalysisMutation } from '@/modules/assessment/assessment.api.js';
import { TestReportDetails } from '@/modules/assessment/test-report-details.component.js';
import type { SkillResult } from '@/modules/assessment/skill-results.component.js';
import { openResumeFile } from '@/services/api/resume-download.js';
import { APPLICATION_STATUS_LABELS as statusLabels } from '@/utils/statusConfig.js';
import { getApiErrorMessage } from '@/utils/api-error.js';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/Button/index.js';
import { Card, CardContent } from '@/components/ui/Card/index.js';
import { Input } from '@/components/ui/Input/index.js';
import { Label } from '@/components/ui/Label/index.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select/index.js';
import { Stars } from '@/components/ui/StarRating/index.js';
import { MAX_STARS, toStars } from '@/utils/star-rating.js';
import { Badge } from '@/components/ui/Badge/index.js';
import { Alert, AlertDescription } from '@/components/ui/Alert/index.js';
import { Progress } from '@/components/ui/Loader/index.js';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar/index.js';
import { Breadcrumb } from '@/components/layout/Breadcrumb.js';
import { formatInterviewStart, formatTimeZone } from './interview-time.js';
import { 
  ArrowLeft, FileText, MessageSquare, Calendar as CalendarIcon, 
  Phone, Mail, Sparkles, AlertTriangle, History
} from 'lucide-react';

// Statuses HR can set by hand; the others are set by the assessment and interview flow.
const MANUAL_STATUSES = ['APPLIED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'HIRED', 'REJECTED'];

export function CandidateDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const applicationId = parseInt(id!, 10);

  const [noteText, setNoteText] = useState('');
  const [newStatus, setNewStatus] = useState('');

  const [selectedSlotId, setSelectedSlotId] = useState<number | ''>('');
  const [interviewerName, setInterviewerName] = useState('');
  const [interviewerEmail, setInterviewerEmail] = useState('');
  const [meetingLink, setMeetingLink] = useState('');

  const [showAllSkills, setShowAllSkills] = useState(false);
  const [activeTab, setActiveTab] = useState<'evaluation' | 'timeline' | 'scheduler' | 'tests'>('evaluation');

  const { data: app, isLoading } = useGetApplicantDetailsQuery(applicationId);

  const { data: slots = [] } = useGetApplicantSlotsQuery(app?.candidateId, {
    skip: !app?.candidateId,
  });

  const hasCompletedTest = app?.score !== null || ['ASSESSMENT_COMPLETED', 'ASSESSMENT_QUALIFIED', 'ASSESSMENT_FAILED', 'HR_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'HIRED'].includes(app?.status);

  const { data: testReport, isLoading: isReportLoading } = useGetTestReportQuery(applicationId, {
    skip: !app || !hasCompletedTest || activeTab === 'scheduler',
  });
  const [retryReportAnalysis, { isLoading: isRetryingAnalysis }] = useRetryReportAnalysisMutation();
  const handleRetryAnalysis = async () => {
    try {
      await retryReportAnalysis(applicationId).unwrap();
      toast.success('The AI analysis is ready.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'The AI analysis could not be created. Please try again.'));
    }
  };

  const [addNoteTrigger, { isLoading: isAddingNote }] = useAddNoteMutation();
  const addNoteMutation = {
    mutate: async (note: string) => {
      try {
        await addNoteTrigger({ id: applicationId, note }).unwrap();
        setNoteText('');
      } catch (err: any) {
        toast.error(err.data?.error || 'Failed to add note');
      }
    },
    isPending: isAddingNote,
  };

  const [updateStatusTrigger, { isLoading: isUpdatingStatus }] = useUpdateStatusMutation();
  const updateStatusMutation = {
    mutate: async (status: string) => {
      try {
        await updateStatusTrigger({ id: applicationId, status, notes: '' }).unwrap();
        const statusLabel = statusLabels[status] || status.replace(/_/g, ' ');
        toast.success(`Status updated successfully: ${statusLabel}`);
      } catch (err: any) {
        toast.error(err.data?.error || 'Failed to update status');
      }
    },
    isPending: isUpdatingStatus,
  };

  const [bookInterviewTrigger, { isLoading: isBookingInterview }] = useBookInterviewMutation();
  const bookInterviewMutation = {
    mutate: async (bookingData: { applicationId: number; slotId: number; interviewerName: string; interviewerEmail: string; meetingLink: string }) => {
      try {
        const result = await bookInterviewTrigger(bookingData).unwrap();
        if (result.interview?.status === 'UNAVAILABLE') {
          toast.warning('Interviewer is unavailable at that time. The request is available for an alternative time.');
        } else {
          toast.success('Interview request sent to the interviewer for approval.');
        }
        setSelectedSlotId('');
      } catch (err: any) {
        toast.error(err.data?.error || 'Failed to schedule interview');
      }
    },
    isPending: isBookingInterview,
  };

  const handleAddNote = () => {
    if (noteText.trim()) {
      addNoteMutation.mutate(noteText.trim());
    }
  };

  const handleUpdateStatus = () => {
    if (newStatus === 'REJECTED' && !window.confirm(`Reject ${app.candidate?.user?.fullName || 'this candidate'}? They will be notified by email.`)) return;
    if (newStatus) {
      updateStatusMutation.mutate(newStatus);
    }
  };

  const handleBookSlot = () => {
    if (!selectedSlotId) {
      toast.error('Please select a slot');
      return;
    }
    if (!interviewerName.trim()) {
      toast.error('Please enter interviewer name');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(interviewerEmail.trim())) {
      toast.error('Enter the email address used by the interviewer to sign in.');
      return;
    }
    if (!/^https?:\/\/\S+$/i.test(meetingLink.trim())) {
      toast.error('Enter a meeting link that starts with https://');
      return;
    }
    bookInterviewMutation.mutate({
      applicationId: app.id,
      slotId: Number(selectedSlotId),
      interviewerName: interviewerName.trim(),
      interviewerEmail: interviewerEmail.trim().toLowerCase(),
      meetingLink: meetingLink.trim(),
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Progress value={50} className="w-64" />
      </div>
    );
  }

  if (!app) {
    return (
      <div className="min-h-screen p-8 bg-background">
        <Alert variant="destructive">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>We could not load this applicant. The application may have been removed.</AlertDescription>
        </Alert>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/hr-dashboard')}>
          <ArrowLeft className="w-4 h-4" /> Back to workspace
        </Button>
      </div>
    );
  }

  const { candidate, job, status, score, recommendation, notes = [], skillRatings = [] } = app;
  const { user, experienceYears, roleMatch, confidence, resumes = [] } = candidate;

  const availableResume = resumes.find((resume: any) => resume.available !== false);

  const parsedCvData = resumes[0]?.parsedData ? (() => {
    try {
      return typeof resumes[0].parsedData === 'string' ? JSON.parse(resumes[0].parsedData) : resumes[0].parsedData;
    } catch (e) {
      return null;
    }
  })() : null;

  const displayedSkills = showAllSkills ? skillRatings : skillRatings.slice(0, 8);

  const getStepStatus = (stepName: string) => {
    const flow = ['APPLIED', 'CV_ANALYZED', 'SKILL_RATED', 'ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED', 'ASSESSMENT_QUALIFIED', 'HR_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'HIRED'];
    const currentIdx = flow.indexOf(status);
    const stepIdx = flow.indexOf(stepName);

    if (status === 'REJECTED' || status === 'ASSESSMENT_FAILED') {
      // Show how far the application got before it was closed.
      const reachedIdx = Math.max(...(app.statusLogs || []).map((log: any) => flow.indexOf(log.newStatus)), score !== null ? flow.indexOf('ASSESSMENT_COMPLETED') : 0);
      return reachedIdx >= stepIdx ? 'completed' : 'upcoming';
    }
    if (currentIdx === stepIdx) return 'current';
    if (currentIdx > stepIdx) return 'completed';
    return 'upcoming';
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-12">
      <nav className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate('/hr-dashboard')} className="font-bold">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Workspace
          </Button>

          <div className="flex items-center gap-3">
            <Badge variant="outline" className="font-bold text-sm">
              Status: {statusLabels[status] || status.replace(/_/g, ' ')}
            </Badge>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <Breadcrumb items={[
          { label: 'Recruiting workspace', href: '/hr-dashboard' },
          { label: 'Applicant pipeline', href: '/hr-dashboard' },
          { label: user?.fullName || 'Applicant', current: true },
        ]} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-1 space-y-6">
            <Card className="overflow-hidden border-t-4 border-t-primary">
              <CardContent className="p-6">
                <div className="text-center pb-6 border-b">
                  <Avatar className="w-24 h-24 mx-auto mb-4 border-2 border-primary/20 shadow-md">
                    <AvatarFallback className="bg-primary/10 text-primary text-2xl font-semibold">
                      {user?.fullName?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <h2 className="text-2xl font-semibold tracking-tight">{user?.fullName}</h2>
                  <p className="text-sm font-medium text-muted-foreground mt-1">Applied for <span className="text-foreground font-bold">{job?.title}</span></p>

                  <div className="flex flex-col gap-2 mt-4 max-w-xs mx-auto text-left">
                    <div className="flex items-center gap-3 text-muted-foreground text-xs font-medium bg-muted/30 px-3 py-2 rounded-lg">
                      <Mail className="w-4 h-4 text-primary shrink-0" />
                      <span className="truncate">{user?.email}</span>
                    </div>
                    <div className="flex items-center gap-3 text-muted-foreground text-xs font-medium bg-muted/30 px-3 py-2 rounded-lg">
                      <Phone className="w-4 h-4 text-primary shrink-0" />
                      <span>{user?.phoneNumber || 'No phone'}</span>
                    </div>
                  </div>
                </div>

                <div className="py-6 border-b space-y-4">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">AI Candidate Profile</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Extracted Experience</span>
                      <span className="font-bold">{experienceYears || 0} Years</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Best Role Match</span>
                      <span className="font-bold text-primary">{roleMatch || 'N/A'}</span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">AI Confidence</span>
                        <span className="font-bold">{confidence || 0}%</span>
                      </div>
                      <Progress value={confidence || 0} className="h-1.5" />
                    </div>
                  </div>
                </div>

                <div className="pt-6 space-y-4">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Submitted Resume</h3>
                  {availableResume ? (
                    <Button 
                      variant="outline" 
                      className="w-full font-bold justify-start"
                      onClick={() => openResumeFile(availableResume)}
                    >
                        <FileText className="w-4 h-4 mr-2 text-primary" /> <span className="truncate">Open {availableResume.fileName}</span>
                    </Button>
                  ) : (
                      <p className="text-xs text-muted-foreground">No available resume file.</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Update Pipeline Status</h3>
                <div className="space-y-3">
                  <Select value={newStatus || (MANUAL_STATUSES.includes(status) ? status : '')} onValueChange={setNewStatus}>
                    <SelectTrigger aria-label="Pipeline status"><SelectValue placeholder={statusLabels[status]} /></SelectTrigger>
                    <SelectContent>
                      {MANUAL_STATUSES.map((option) => (
                        <SelectItem key={option} value={option}>{statusLabels[option]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    onClick={handleUpdateStatus} 
                    disabled={updateStatusMutation.isPending || !newStatus || newStatus === status}
                    className="w-full font-bold"
                  >
                    {updateStatusMutation.isPending ? 'Updating...' : 'Save Pipeline Status'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="flex border-b gap-x-8 gap-y-2 flex-wrap" role="tablist" aria-label="Applicant details">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'evaluation'}
                onClick={() => setActiveTab('evaluation')}
                className={`pb-3 font-bold text-sm border-b-2 transition-all cursor-pointer ${
                  activeTab === 'evaluation' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground'
                }`}
              >
                <Sparkles className="w-4 h-4 inline mr-2 text-primary" /> AI Evaluation & Skills
              </button>

              {/* Display Tests Option ONLY IF candidate has completed at least one test */}
              {hasCompletedTest && (
                <button
                  type="button"
                role="tab"
                aria-selected={activeTab === 'tests'}
                onClick={() => setActiveTab('tests')}
                  className={`pb-3 font-bold text-sm border-b-2 transition-all cursor-pointer ${
                    activeTab === 'tests' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground'
                  }`}
                >
                  <FileText className="w-4 h-4 inline mr-2 text-primary" /> Test Analysis & Report
                </button>
              )}

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'timeline'}
                onClick={() => setActiveTab('timeline')}
                className={`pb-3 font-bold text-sm border-b-2 transition-all cursor-pointer ${
                  activeTab === 'timeline' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground'
                }`}
              >
                <History className="w-4 h-4 inline mr-2 text-primary" /> Application Timeline
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'scheduler'}
                onClick={() => setActiveTab('scheduler')}
                className={`pb-3 font-bold text-sm border-b-2 transition-all cursor-pointer ${
                  activeTab === 'scheduler' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground'
                }`}
              >
                <CalendarIcon className="w-4 h-4 inline mr-2 text-primary" /> Interview Scheduler
              </button>
            </div>

            {activeTab === 'evaluation' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Card className="bg-primary/5 border-primary/20">
                    <CardContent className="p-6">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Assessment Score</span>
                      <div className="text-4xl font-semibold text-primary mt-2">
                        {score !== null ? `${score}%` : 'N/A'}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-primary/5 border-primary/20">
                    <CardContent className="p-6">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">AI Recommendation</span>
                      <div className="text-2xl font-semibold mt-2">
                        {recommendation || 'PENDING'}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold">Skills Rating Matrix</h3>
                      {skillRatings.length > 0 && (
                        <p className="text-sm text-muted-foreground">
                          {app.skillsRated ? "Stars are the candidate's own ratings." : 'The candidate has not rated these skills yet. Stars are estimates from the CV.'}
                        </p>
                      )}
                      {app.skillReviewNote && (
                        <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Changed by the candidate:</span> {app.skillReviewNote}</p>
                      )}
                      {parsedCvData?.analysisStatus === 'FAILED' && (
                        <Alert variant="destructive">
                          <AlertTriangle className="w-4 h-4" />
                          <AlertDescription>The CV could not be analysed yet, so skills from it may be missing.</AlertDescription>
                        </Alert>
                      )}
                      {skillRatings.length === 0 && <p className="text-sm text-muted-foreground">No skills are available yet.</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {displayedSkills.map((sr: any) => {
                        const tested = testReport?.skillResults?.find((result: SkillResult) => result.skill === sr.skill?.name);
                        return (
                          <div key={sr.id} className="p-3 border rounded-xl bg-muted/10 space-y-2">
                            <div className="flex justify-between items-center text-sm font-bold">
                              <span>{sr.skill?.name || sr.skillName}</span>
                              <Stars value={toStars(sr.rating)} />
                            </div>
                            {app.skillsRated && (
                              <p className="text-xs text-muted-foreground">
                                {sr.cvRating ? `Estimate from the CV: ${toStars(sr.cvRating)} of ${MAX_STARS}` : 'No estimate from the CV'}
                              </p>
                            )}
                            {tested && (
                              <p className="text-xs text-muted-foreground">
                                {tested.total ? `Test: ${tested.correct} of ${tested.total} correct` : 'Not tested'}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {skillRatings.length > 8 && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setShowAllSkills(!showAllSkills)}
                        className="font-bold text-xs"
                      >
                        {showAllSkills ? 'Show Less' : `View All (${skillRatings.length}) Skills`}
                      </Button>
                    )}
                  </CardContent>
                </Card>

                {parsedCvData && (
                  <Card>
                    <CardContent className="p-6 space-y-4">
                      <h3 className="text-lg font-bold">Extracted CV Summary</h3>
                      <div className="space-y-3 text-sm text-muted-foreground">
                        {parsedCvData.summary && <p className="leading-relaxed">{parsedCvData.summary}</p>}
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardContent className="p-6 space-y-4">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-primary" /> Internal HR Notes
                    </h3>

                    <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                      {notes.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic">No internal notes added yet.</p>
                      ) : (
                        notes.map((n: any) => (
                          <div key={n.id} className="p-3 rounded-xl border bg-muted/20 text-xs space-y-1">
                            <div className="flex justify-between font-bold text-foreground">
                              <span>{n.author?.fullName || 'HR Member'}</span>
                              <span className="text-muted-foreground font-normal">{new Date(n.createdAt).toLocaleDateString()}</span>
                            </div>
                            <p className="text-muted-foreground">{n.note}</p>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex gap-2 pt-2">
                      <Input 
                        aria-label="New note"
                        placeholder="Add private feedback or note..."
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        className="text-sm"
                      />
                      <Button onClick={handleAddNote} disabled={isAddingNote || !noteText.trim()} className="font-bold">
                        Add Note
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Test Report Tab Content for Admin */}
            {activeTab === 'tests' && (
              <div className="space-y-6">
                {isReportLoading ? (
                  <div className="py-12 text-center space-y-3">
                    <Progress value={50} className="w-64 mx-auto" />
                    <p className="text-xs font-bold text-muted-foreground">Loading Test Report...</p>
                  </div>
                ) : !testReport ? (
                  <Alert>
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>No test report available for this candidate.</AlertDescription>
                  </Alert>
                ) : (
                  <TestReportDetails report={testReport} onRetryAnalysis={handleRetryAnalysis} isRetryingAnalysis={isRetryingAnalysis} />
                )}
              </div>
            )}

            {activeTab === 'timeline' && (
              <Card>
                <CardContent className="p-6">
                  <div className="space-y-6 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-border">
                    {[
                      { key: 'APPLIED', title: 'Application Submitted', desc: 'Candidate created profile & submitted resume.' },
                      { key: 'CV_ANALYZED', title: 'AI CV Analysis', desc: 'CV parsed into skills, experience, and certifications matrix.' },
                      { key: 'SKILL_RATED', title: 'Skills Rated', desc: 'Candidate rated their own skills from 1 to 5 stars.' },
                      { key: 'ASSESSMENT_COMPLETED', title: 'Skills Assessment', desc: `Scored ${score !== null ? `${score}%` : 'N/A'}. Recommendation: ${recommendation || 'None'}` },
                      { key: 'SHORTLISTED', title: 'Shortlisted for Interview', desc: 'Selected by HR to provide availability slots.' },
                      { key: 'INTERVIEW_SCHEDULED', title: 'Interview Confirmed', desc: 'Meeting slot confirmed by HR.' },
                    ].map((step, idx) => {
                      const st = getStepStatus(step.key);
                      return (
                        <div key={idx} className="relative pl-8">
                          <div className={`absolute left-2 top-1.5 w-3.5 h-3.5 rounded-full border-2 ${
                            st === 'completed' ? 'bg-primary border-primary' :
                            st === 'current' ? 'bg-primary border-primary ring-4 ring-primary/20' : 'bg-background border-muted'
                          }`} />
                          <h4 className="font-bold text-sm">{step.title}<span className="sr-only"> ({st})</span></h4>
                          <p className="text-xs text-muted-foreground mt-0.5">{step.desc}</p>
                        </div>
                      );
                    })}
                    {(status === 'REJECTED' || status === 'ASSESSMENT_FAILED') && (
                      <div className="relative pl-8">
                        <div className="absolute left-2 top-1.5 w-3.5 h-3.5 rounded-full border-2 bg-destructive border-destructive" />
                        <h4 className="font-bold text-sm text-destructive">Application Closed</h4>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === 'scheduler' && (
              <Card>
                <CardContent className="p-6 space-y-6">
                  <h3 className="text-lg font-bold">Candidate Availability Slots</h3>
                  <p className="text-sm text-muted-foreground">Choose a future candidate-submitted slot and an existing HR account. The interviewer must approve before you can confirm.</p>

                  {slots.length === 0 ? (
                    <Alert>
                      <AlertTriangle className="w-4 h-4" />
                      <AlertDescription>No availability slots submitted by candidate yet.</AlertDescription>
                    </Alert>
                  ) : (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="slot">Select Availability Slot</Label>
                        <Select value={selectedSlotId.toString()} onValueChange={(val) => setSelectedSlotId(Number(val))}>
                          <SelectTrigger id="slot"><SelectValue placeholder="Choose a slot" /></SelectTrigger>
                          <SelectContent>
                            {slots.map((s: any) => (
                              <SelectItem key={s.id} value={s.id.toString()} disabled={s.status !== 'AVAILABLE'}>
                                {formatInterviewStart(s.startAt, s.date, s.timeSlot)} · {formatTimeZone(s.timeZone, s.startAt)} ({s.status === 'PENDING_APPROVAL' ? 'Awaiting approval' : s.status})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="interviewer-email">Interviewer account email</Label>
                        <Input
                          id="interviewer-email"
                          type="email"
                          placeholder="interviewer@company.com"
                          value={interviewerEmail}
                          onChange={(e) => setInterviewerEmail(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">Must match an active HR or Admin account so only that interviewer can respond.</p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="interviewer-name">Assigned Interviewer</Label>
                        <Input
                          id="interviewer-name"
                          placeholder="e.g. Sarah Jenkins (Tech Lead)" 
                          value={interviewerName}
                          onChange={(e) => setInterviewerName(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="meeting-link">Meeting Link</Label>
                        <Input
                          id="meeting-link"
                          type="url"
                          placeholder="https://meet.google.com/..."
                          value={meetingLink}
                          onChange={(e) => setMeetingLink(e.target.value)}
                        />
                      </div>

                      <Button 
                        onClick={handleBookSlot} 
                        disabled={isBookingInterview || !selectedSlotId || !interviewerName.trim() || !interviewerEmail.trim() || !meetingLink.trim()}
                        className="w-full font-bold"
                      >
                        {isBookingInterview ? 'Sending approval request...' : 'Request interviewer approval'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

export default CandidateDetailsPage;
