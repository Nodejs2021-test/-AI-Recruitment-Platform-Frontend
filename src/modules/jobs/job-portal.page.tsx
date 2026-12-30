import { useEffect, useMemo, useState } from 'react';
import { useGetJobsQuery } from './jobs.api.js';
import { 
  useGetCandidateApplicationsQuery, 
  useApplyJobMutation,
  useGetCandidateProfileQuery,
  useUpdateCvMutation,
  useUpgradeCandidateMutation
} from '@/modules/candidates/candidates.api.js';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider.js';
import { Button } from '@/components/ui/Button/index.js';
import { Input } from '@/components/ui/Input/index.js';
import { Badge } from '@/components/ui/Badge/index.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select/index.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Modal/index.js';
import { Card, CardContent } from '@/components/ui/Card/index.js';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/Alert/index.js';
import { Progress } from '@/components/ui/Loader/index.js';
import { toast } from 'react-toastify';
import { Search, MapPin, Briefcase, Sun, Moon, LogOut, LayoutDashboard, TrendingUp, DollarSign, Clock, AlertCircle, Filter, ChevronDown, ChevronUp, Sparkles, Upload } from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo.js';
import { APPLICATION_STATUS_LABELS, getStatusBadgeClass } from '@/utils/statusConfig.js';
import { getResumeFileError } from '@/utils/resume-file.js';
import { PREMIUM_UPGRADE_ENABLED } from '@/utils/features.js';
import { useDebouncedValue } from '@/utils/use-debounced-value.js';

interface Job {
  id: number;
  title: string;
  department: string;
  experienceRequired: string;
  employmentType: string;
  location: string;
  salaryRange: string;
  description: string;
  requiredSkills: string[];
  status: string;
  matchPercentage?: number;
}

export function JobPortalPage() {
  const { user, logout, themeMode, toggleTheme, updateUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Filters
  const [keyword, setKeyword] = useState('');
  const [department, setDepartment] = useState('all');
  const [location, setLocation] = useState('');
  const [experience, setExperience] = useState('');
  const [highlightedJobId, setHighlightedJobId] = useState<number | null>(null);

  // Upgrade Modal State
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [resumeRequiredJob, setResumeRequiredJob] = useState<Job | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeFileError, setResumeFileError] = useState('');

  // Local applying state to prevent global loading on all cards
  const [applyingJobId, setApplyingJobId] = useState<number | null>(null);

  // Fetch candidate profile to check if they have a stored resume
  const { data: profile, isLoading: isProfileLoading, refetch: refetchProfile } = useGetCandidateProfileQuery(undefined, {
    skip: !user || user.role !== 'CANDIDATE',
  });

  // Query jobs using RTK Query
  const textFilters = useDebouncedValue(useMemo(() => ({ keyword, location, experience }), [keyword, location, experience]));
  const { data: jobs = [], isLoading, isFetching, isError, refetch: refetchJobs } = useGetJobsQuery({
    ...textFilters,
    department: department === 'all' ? '' : department,
    status: 'OPEN'
  });
  // Same request as the unfiltered list, so the department options stay complete.
  const { data: allJobs = [] } = useGetJobsQuery({
    keyword: '', location: '', experience: '', department: '', status: 'OPEN'
  });

  // Query candidate applications using RTK Query
  const { data: applications = [] } = useGetCandidateApplicationsQuery(undefined, {
    skip: !user || user.role !== 'CANDIDATE',
  });

  const getApplicationForJob = (job: Job) => {
    return applications.find((app: any) => app.jobId === job.id);
  };

  // Mutation for applying using RTK Query
  const [applyJob] = useApplyJobMutation();
  const [updateCv, { isLoading: isUploadingResume }] = useUpdateCvMutation();
  const [upgradeCandidate, { isLoading: isUpgrading }] = useUpgradeCandidateMutation();

  // Derive department options from every open job
  const departments = useMemo(() => {
    const unique = new Set<string>();
    allJobs.forEach((j: Job) => {
      if (j.department && j.department.trim()) {
        unique.add(j.department.trim());
      }
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [allJobs]);

  // Handle post-login redirect with ?applyJobId=<id>
  useEffect(() => {
    const rawApplyJobId = searchParams.get('applyJobId');
    if (!rawApplyJobId || !user || user.role?.toUpperCase() !== 'CANDIDATE' || isLoading || jobs.length === 0) {
      return;
    }
    const targetId = Number(rawApplyJobId);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('applyJobId');
    setSearchParams(nextParams, { replace: true });

    if (!Number.isFinite(targetId)) return;
    const targetJob = jobs.find((j: Job) => j.id === targetId);
    if (!targetJob) return;

    setHighlightedJobId(targetId);
    requestAnimationFrame(() => {
      const el = document.getElementById(`job-card-${targetId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    const alreadyApplied = applications.some((app: any) => app.jobId === targetId);
    if (!alreadyApplied) {
      toast.info(`Ready to apply for ${targetJob.title}. Click "Apply Now" to submit.`);
    }
  }, [searchParams, setSearchParams, user, isLoading, jobs, applications]);

  const handleApplyClick = async (job: Job) => {
    if (!user) {
      navigate(`/login?applyJobId=${job.id}`);
      return;
    }
    if (user.role !== 'CANDIDATE') {
      toast.warn('Only candidates can apply for jobs.');
      return;
    }

    let candidateProfile = profile;
    if (isProfileLoading || !candidateProfile) {
      try {
        const result = await refetchProfile();
        if (result.error) {
          toast.error('Could not verify your saved CV. Please try again.');
          return;
        }
        candidateProfile = result.data;
      } catch {
        toast.error('Could not verify your saved CV. Please try again.');
        return;
      }
    }

    const hasResume = candidateProfile?.resumeAvailable
      ?? candidateProfile?.resumes?.some((resume: any) => resume.available !== false)
      ?? false;
    if (!hasResume) {
      setResumeRequiredJob(job);
      setResumeFile(null);
      setResumeFileError('');
      return;
    }

    await submitJobApplication(job);
  };

  const submitJobApplication = async (job: Job) => {
    setApplyingJobId(job.id);
    try {
      await applyJob({ jobId: job.id }).unwrap();
      toast.success('Application submitted. We are analysing your CV.');
      navigate('/candidate-dashboard');
    } catch (err: any) {
      const message = err.data?.error || err.error || 'Failed to submit application. Please try again.';
      if (err.status === 409 && /cv|resume/i.test(message)) {
        setResumeRequiredJob(job);
        setResumeFile(null);
        setResumeFileError('');
      } else {
        toast.error(message);
      }
    } finally {
      setApplyingJobId(null);
    }
  };

  const handleResumeUploadAndApply = async () => {
    if (!resumeRequiredJob || !resumeFile) return;
    const validationError = getResumeFileError(resumeFile);
    if (validationError) {
      setResumeFileError(validationError);
      return;
    }

    const formData = new FormData();
    formData.append('resume', resumeFile);
    try {
      const { parsedData, message } = await updateCv(formData).unwrap();
      if (parsedData?.analysisStatus === 'FAILED') toast.error(message);
      else toast.success('CV uploaded and ready. Submitting your application…');
      setResumeRequiredJob(null);
      setResumeFile(null);
      await submitJobApplication(resumeRequiredJob);
    } catch (err: any) {
      toast.error(err.data?.error || err.error || 'Could not upload your CV. Please try again.');
    }
  };

  const handleUpgradeSubmit = async () => {
    try {
      await upgradeCandidate().unwrap();
      updateUser({ membershipType: 'Premium' });
      toast.success('Successfully upgraded to Premium! AI matching features unlocked.');
      setUpgradeOpen(false);
    } catch (err: any) {
      toast.error(err.data?.error || 'Upgrade failed');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <BrandLogo onClick={() => navigate('/')} />

          <div className="flex items-center gap-2 sm:gap-4">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
              {themeMode === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            {user ? (
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    const role = user.role?.toUpperCase();
                    navigate(role === 'HR' || role === 'ADMIN' ? '/hr-dashboard' : '/candidate-dashboard');
                  }}
                  className="font-semibold gap-1.5"
                >
                  <LayoutDashboard className="w-4 h-4" /> <span className="hidden sm:inline">Dashboard</span>
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-destructive hover:text-destructive/90 font-semibold gap-1.5"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                >
                  <LogOut className="w-4 h-4" /> <span className="hidden sm:inline">Logout</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                  Sign In
                </Button>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Get Started
                </Button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Clean Enterprise Header */}
      <header className="border-b bg-card">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 sm:py-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">Open Positions</p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground mb-2">
              Find your next role
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Browse active openings across departments. Apply with your stored resume and track every stage in one place.
            </p>
          </div>
          {!isLoading && (
            <div className="text-sm text-muted-foreground tabular-nums shrink-0">
              <span className="font-semibold text-foreground">{jobs.length}</span> open {jobs.length === 1 ? 'role' : 'roles'}
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-6 sm:py-12">

        {/* Mobile Filter Toggle */}
        <div className="lg:hidden mb-6">
          <Button 
            variant="outline" 
            className="w-full justify-between font-bold"
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            aria-expanded={showMobileFilters}
          >
            <span className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary" /> Refine Search Filters
            </span>
            {showMobileFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar Filters */}
          <div className={`lg:col-span-1 space-y-6 ${showMobileFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="sticky top-24 p-6 rounded-xl border bg-card/50 backdrop-blur-sm">
              <h3 className="font-semibold text-lg mb-6">Refine Search</h3>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    aria-label="Search by keyword"
                    placeholder="e.g. Frontend Developer" 
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger aria-label="Department">
                    <SelectValue placeholder="All Departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    aria-label="Location"
                    placeholder="e.g. Remote" 
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <div className="relative">
                  <TrendingUp className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    aria-label="Experience"
                    placeholder="e.g. 5+ years" 
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>
          </div>


          {/* Job Listings */}
          <div className="lg:col-span-3">
            {isLoading && <Progress className="h-1.5 mb-8" />}
            
            {isError && (
              <Alert variant="destructive" className="mb-8">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center gap-3">
                  We could not load the open roles.
                  <Button variant="outline" size="sm" onClick={() => refetchJobs()} disabled={isFetching}>Try again</Button>
                </AlertDescription>
              </Alert>
            )}

            {!isLoading && !isError && jobs.length === 0 && (
              <div className="text-center py-24 border-2 border-dashed rounded-xl">
                <Briefcase className="w-16 h-16 mx-auto text-muted mb-4" />
                <h3 className="text-2xl font-bold text-muted-foreground mb-2">No opportunities found</h3>
                <p className="text-muted-foreground">Try adjusting your filters to discover more roles.</p>
              </div>
            )}

            <div className="space-y-4">
              {jobs.map((job: Job) => {
                const app = getApplicationForJob(job);
                return (
                  <Card
                    id={`job-card-${job.id}`}
                    key={job.id}
                    className={`overflow-hidden hover:shadow-lg transition-all ${
                      highlightedJobId === job.id ? 'border-primary ring-2 ring-primary/30' : 'border-muted/60'
                    }`}
                  >
                    <CardContent className="p-0">
                      <div className="grid grid-cols-1 md:grid-cols-3">
                        <div className="md:col-span-2 p-6 md:p-8">
                          <div className="flex flex-wrap gap-2 mb-3">
                            <Badge variant="secondary" className="font-medium">{job.department}</Badge>
                            <Badge variant="outline" className="font-medium">{job.employmentType}</Badge>
                            
                            {user && (user as any).membershipType === 'Premium' && job.matchPercentage !== undefined ? (
                              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 font-medium tabular-nums">
                                {job.matchPercentage}% Match
                              </Badge>
                            ) : PREMIUM_UPGRADE_ENABLED && user?.role === 'CANDIDATE' && user.membershipType !== 'Premium' && (
                              <Badge 
                                variant="outline" 
                                className="text-muted-foreground font-medium cursor-pointer hover:text-foreground hover:border-foreground/30"
                                onClick={() => setUpgradeOpen(true)}
                              >
                                Match % (Premium)
                              </Badge>
                            )}
                          </div>
                          <h2 className="text-2xl font-bold mb-3 tracking-tight">{job.title}</h2>
                          <p className="text-muted-foreground mb-6 line-clamp-3 leading-relaxed">
                            {job.description}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {job.requiredSkills.map((skill: string) => (
                              <Badge key={skill} variant="secondary" className="font-normal">{skill}</Badge>
                            ))}
                          </div>
                        </div>
                        
                        <div className="p-6 md:p-8 border-t md:border-t-0 md:border-l bg-muted/10 flex flex-col justify-between">
                          <div className="space-y-4 mb-8">
                            <div className="flex items-center text-sm font-medium text-muted-foreground">
                              <MapPin className="w-4 h-4 mr-3" /> {job.location}
                            </div>
                            <div className="flex items-center text-sm font-medium text-muted-foreground">
                              <DollarSign className="w-4 h-4 mr-3" /> {job.salaryRange}
                            </div>
                            <div className="flex items-center text-sm font-medium text-muted-foreground">
                              <Clock className="w-4 h-4 mr-3" /> {job.experienceRequired}
                            </div>
                          </div>
                          
                          <div>
                            {!app ? (
                              <Button 
                                className="w-full font-bold" 
                                onClick={() => handleApplyClick(job)} 
                                disabled={applyingJobId === job.id}
                              >
                                {applyingJobId === job.id ? 'Applying...' : 'Apply Now'}
                              </Button>
                            ) : (
                              <div className="text-center p-3 bg-muted/50 rounded-md border">
                                <p className="text-xs font-medium text-muted-foreground mb-1.5">Applied</p>
                                <Badge variant="outline" className={`font-medium ${getStatusBadgeClass(app.status)}`}>
                                  {APPLICATION_STATUS_LABELS[app.status] || app.status.replace(/_/g, ' ')}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* CV required before applying */}
      <Dialog
        open={Boolean(resumeRequiredJob)}
        onOpenChange={(open) => {
          if (!open && !isUploadingResume && applyingJobId === null) {
            setResumeRequiredJob(null);
            setResumeFile(null);
            setResumeFileError('');
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Upload a CV to apply
            </DialogTitle>
            <DialogDescription>
              {resumeRequiredJob
                ? `A saved CV is not available for your account. Upload one to continue applying for ${resumeRequiredJob.title}.`
                : 'A saved CV is not available for your account. Upload a new CV before applying.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <label htmlFor="apply-resume-upload" className="text-sm font-medium">
              Resume file (PDF, DOC, or DOCX; up to 10 MB)
            </label>
            <Input
              id="apply-resume-upload"
              type="file"
              accept=".pdf,.doc,.docx"
              disabled={isUploadingResume || applyingJobId !== null}
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                if (!file) return;
                const validationError = getResumeFileError(file);
                setResumeFileError(validationError || '');
                setResumeFile(validationError ? null : file);
                if (validationError) event.target.value = '';
              }}
            />
            {resumeFile && <p className="text-xs text-muted-foreground">{resumeFile.name}</p>}
            {resumeFileError && <p className="text-sm text-destructive">{resumeFileError}</p>}
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              disabled={isUploadingResume || applyingJobId !== null}
              onClick={() => setResumeRequiredJob(null)}
            >
              Cancel
            </Button>
            <Button
              disabled={!resumeFile || isUploadingResume || applyingJobId !== null}
              onClick={handleResumeUploadAndApply}
            >
              {isUploadingResume || applyingJobId !== null ? 'Uploading and applying…' : 'Upload CV & Apply'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent className="sm:max-w-md bg-card border border-border text-card-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
              <Sparkles className="w-6 h-6 text-amber-500" /> Upgrade to Premium
            </DialogTitle>
            <DialogDescription className="text-muted-foreground font-medium mt-1">
              Unlock the full power of HireDesk's autonomous evaluation suite.
            </DialogDescription>
          </DialogHeader>

          <div className="py-6 space-y-4">
            <div className="border border-amber-500/30 rounded-xl p-5 bg-amber-500/10 space-y-3.5">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-foreground">AI-Powered Job Match Percentage</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">Automatically calculate how well your CV fits every job description instantly.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-foreground">AI CV Analysis</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">Structured extraction of your core skills, certifications, languages, and project experience.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-foreground">AI Resume Improvement Suggestions</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">Get personalized keywords recommendations and increase your ATS matching score.</p>
                </div>
              </div>
            </div>

            <div className="text-center py-2">
              <span className="text-3xl font-bold text-foreground">$19</span>
              <span className="text-muted-foreground text-sm font-medium"> / one-time upgrade</span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setUpgradeOpen(false)} disabled={isUpgrading}>
              Maybe Later
            </Button>
            <Button onClick={handleUpgradeSubmit} disabled={isUpgrading} className="font-semibold">
              {isUpgrading ? 'Upgrading...' : 'Upgrade Now'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default JobPortalPage;
