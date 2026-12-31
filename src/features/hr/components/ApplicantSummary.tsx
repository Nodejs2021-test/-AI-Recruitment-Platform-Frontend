import { FileText, Mail, Phone } from 'lucide-react';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { openResumeFile } from '@/services/resumeDownload.js';

export function ApplicantSummary({ app }: { app: any }) {
  const { user, experienceYears, roleMatch, confidence, resumes = [] } = app.candidate;
  const resume = resumes.find((item: any) => item.available !== false);
  const facts = [['Experience', `${experienceYears || 0} years`], ['Best role match', roleMatch || 'N/A'], ['AI confidence', `${confidence || 0}%`]];

  return (
    <Card className="divide-y">
      <div className="p-5">
        <h2 className="break-words text-lg font-semibold">{user?.fullName}</h2>
        <p className="text-sm text-muted-foreground">Applied for {app.job?.title}</p>
        <div className="mt-4 space-y-2 text-sm">
          <p className="flex items-center gap-2"><Mail aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="truncate">{user?.email}</span></p>
          <p className="flex items-center gap-2"><Phone aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />{user?.phoneNumber || 'No phone'}</p>
        </div>
      </div>
      <div className="p-5">
        <h3 className="text-sm font-semibold">From the CV</h3>
        <dl className="mt-2 space-y-1.5 text-sm">
          {facts.map(([label, value]) => <div key={label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{label}</dt><dd className="text-right">{value}</dd></div>)}
        </dl>
        {resume ? (
          <Button variant="outline" className="mt-4 w-full" onClick={() => openResumeFile(resume)}><FileText /> <span className="truncate">Open {resume.fileName}</span></Button>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">No available resume file.</p>
        )}
      </div>
    </Card>
  );
}
