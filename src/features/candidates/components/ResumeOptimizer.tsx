import { Alert } from '@/components/common/Alert.js';
import { Badge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card.js';
import { Field, Textarea } from '@/components/common/Input.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/common/Select.js';
import { OptimizedResumeEditor } from '@/features/candidates/components/OptimizedResumeEditor.js';
import { CUSTOM_JOB, type useResumeOptimizer } from '@/features/candidates/hooks/useResumeOptimizer.js';
import { useGetJobsQuery } from '@/features/jobs/services/jobsApi.js';

const STRONG_MATCH = 50;

interface ResumeOptimizerProps {
  optimizer: ReturnType<typeof useResumeOptimizer>;
  storedCvName?: string;
}

export function ResumeOptimizer({ optimizer, storedCvName }: ResumeOptimizerProps) {
  const { data: jobs = [] } = useGetJobsQuery({});
  const { match, resume, isMatching, isOptimizing } = optimizer;
  const isStrong = Boolean(match && match.matchPercentage >= STRONG_MATCH);

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Job description</CardTitle>
          <CardDescription>Choose an open position or paste any job description.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Job posting" htmlFor="optimizer-job">
            <Select value={optimizer.selectedJobId} onValueChange={(id) => optimizer.selectJob(id, jobs)}>
              <SelectTrigger id="optimizer-job"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={CUSTOM_JOB}>Paste my own description</SelectItem>
                {jobs.map((job) => <SelectItem key={job.id} value={String(job.id)}>{job.title} ({job.department})</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Description" htmlFor="optimizer-description">
            <Textarea
              id="optimizer-description"
              rows={14}
              value={optimizer.jobDescription}
              onChange={(e) => optimizer.setJobDescription(e.target.value)}
              placeholder="Responsibilities, expectations and required skills"
            />
          </Field>
          {storedCvName
            ? <p className="break-words text-sm text-muted-foreground">Your stored CV will be used: <span className="font-medium text-foreground">{storedCvName}</span></p>
            : <Alert variant="warning">Upload a CV in your profile first.</Alert>}
          <Button className="w-full" onClick={optimizer.analyseMatch} isLoading={isMatching} disabled={!optimizer.jobDescription.trim()}>
            {isMatching ? 'Comparing...' : 'Analyze Match'}
          </Button>
        </CardContent>
      </Card>

      <div className="lg:col-span-2">
        {resume ? (
          <OptimizedResumeEditor resume={resume} onChange={optimizer.setResume} onBack={() => optimizer.setResume(null)} />
        ) : match ? (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b">
              <div className="space-y-1.5">
                <CardTitle>Match report</CardTitle>
                <CardDescription>Based on skills, experience and keywords. Written by AI.</CardDescription>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-3xl font-semibold tabular-nums">{match.matchPercentage}%</p>
                <Badge variant={isStrong ? 'success' : 'warning'}>{isStrong ? 'Strong match' : 'Low match'}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              {match.missingSkills?.length > 0 && (
                <section className="space-y-2">
                  <h4 className="text-sm font-semibold">Missing skills</h4>
                  <div className="flex flex-wrap gap-2">{match.missingSkills.map((skill) => <Badge key={skill} variant="danger">{skill}</Badge>)}</div>
                </section>
              )}
              {match.suggestions?.length > 0 && (
                <section className="space-y-2">
                  <h4 className="text-sm font-semibold">Recommendations</h4>
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
                    {match.suggestions.map((suggestion, index) => <li key={index}>{suggestion}</li>)}
                  </ul>
                </section>
              )}
              <div className="flex flex-col items-start justify-between gap-3 border-t pt-6 sm:flex-row sm:items-center">
                <p className="text-sm text-muted-foreground">Create a version of your resume tailored to this job.</p>
                <Button variant={isStrong ? 'outline' : 'default'} onClick={optimizer.generateResume} isLoading={isOptimizing}>
                  {isOptimizing ? 'Generating...' : 'Generate Tailored Resume'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="px-6 py-16 text-center">
            <h3 className="text-base font-semibold">See how your CV fits a job</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Your match score, missing skills and recommendations appear here after you analyze a job description.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
