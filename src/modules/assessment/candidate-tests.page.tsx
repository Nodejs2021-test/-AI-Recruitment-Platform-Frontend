import { Link, useNavigate } from 'react-router-dom';
import { useGetCandidateTestsQuery } from './assessment.api.js';
import { Button } from '@/components/ui/Button/index.js';
import { Card, CardContent } from '@/components/ui/Card/index.js';
import { Badge } from '@/components/ui/Badge/index.js';
import { Progress } from '@/components/ui/Loader/index.js';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/Alert/index.js';
import { DashboardLayout } from '@/components/layout/DashboardLayout.js';
import {
  FileText, CheckCircle2, XCircle, Clock, Calendar, ChevronRight, AlertCircle, ListTodo, Briefcase
} from 'lucide-react';

export function CandidateTestsPage() {
  const navigate = useNavigate();

  const { data, isLoading, isError, refetch } = useGetCandidateTestsQuery();
  const tests = data?.tests || [];

  return (
    <DashboardLayout
      navItems={[
        { key: 'applications', label: 'Applications', icon: <ListTodo className="w-4 h-4" />, onClick: () => navigate('/candidate-dashboard') },
        { key: 'tests', label: 'My Tests', icon: <FileText className="w-4 h-4" />, onClick: () => navigate('/candidate/tests') },
      ]}
      activeKey="tests"
      title="My Assessment History"
      subtitle="Test scores, outcomes, and skill analysis for each position you applied for."
      breadcrumbs={[
        { label: 'Candidate dashboard', href: '/candidate-dashboard' },
        { label: 'Assessment history', current: true },
      ]}
      footerItems={[
        { key: 'jobs', label: 'Browse Jobs', icon: <Briefcase className="w-4 h-4" />, onClick: () => navigate('/') },
      ]}
    >
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-4">
            <Progress value={45} className="w-64" />
            <p className="text-xs font-bold text-muted-foreground">Loading test attempts...</p>
          </div>
        ) : isError ? (
          <Alert variant="destructive" className="max-w-xl">
            <AlertCircle className="w-4 h-4" />
            <AlertDescription className="flex flex-wrap items-center gap-3">
              We could not load your tests.
              <Button size="sm" variant="outline" onClick={() => refetch()}>Try again</Button>
            </AlertDescription>
          </Alert>
        ) : tests.length === 0 ? (
          <Alert className="bg-blue-500/10 border-blue-500/20 text-blue-500 max-w-xl mx-auto py-6">
            <AlertCircle className="w-5 h-5 text-blue-500" />
            <AlertTitle className="text-lg font-bold">No Tests Available Yet</AlertTitle>
            <AlertDescription className="text-sm mt-2 leading-relaxed">
              You haven't completed any assessments yet. When you apply for a job and calibrate your skills, your adaptive AI test report will be saved here.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {tests.map((test: any) => {
              const isQualified = test.passFailStatus === 'QUALIFIED';
              const isFailed = test.passFailStatus === 'FAILED';

              return (
                <Card 
                  key={test.applicationId}
                  onClick={() => navigate(`/candidate/tests/${test.applicationId}`)}
                  className={`overflow-hidden border transition-colors hover:border-primary/40 hover:shadow-sm cursor-pointer ${
                    isQualified ? 'border-green-500/30 hover:border-green-500/60' :
                    isFailed ? 'border-red-500/30 hover:border-red-500/60' : 'border-border/60'
                  }`}
                >
                  <CardContent className="p-6 space-y-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground bg-muted/50 px-2 py-0.5 rounded">
                          {test.department}
                        </span>
                        <h3 className="text-xl font-semibold tracking-tight mt-1 text-foreground">
                          {test.jobTitle}
                        </h3>
                      </div>
                      <Badge className={`font-semibold uppercase tracking-wider text-[10px] px-2.5 py-1 ${
                        isQualified ? 'bg-green-500/15 text-green-600 dark:text-green-400 border-green-500/30' :
                        isFailed ? 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30' :
                        'bg-yellow-500/15 text-yellow-600 border-yellow-500/30'
                      }`}>
                        {isQualified ? <CheckCircle2 className="w-3 h-3 mr-1 inline" /> : null}
                        {isFailed ? <XCircle className="w-3 h-3 mr-1 inline" /> : null}
                        {test.passFailStatus === 'REVIEW' ? 'In review' : test.passFailStatus}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-muted/20 p-4 rounded-md border border-border/40">
                      <div>
                        <span className="text-xs font-semibold text-muted-foreground block">Test Score</span>
                        <div className="text-2xl font-semibold text-foreground mt-0.5">
                          {test.score !== null ? `${test.score}%` : 'N/A'}
                        </div>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-muted-foreground block">Time Taken</span>
                        <div className="text-sm font-bold text-foreground mt-1 flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-primary" /> {test.timeTaken}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t text-xs text-muted-foreground font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(test.testDate).toLocaleDateString()}</span>
                      </div>
                      <Link
                        to={`/candidate/tests/${test.applicationId}`}
                        onClick={(event) => event.stopPropagation()}
                        className="flex items-center gap-1 text-primary font-bold hover:underline"
                      >
                        View Detailed Report
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
    </DashboardLayout>
  );
}

export default CandidateTestsPage;
