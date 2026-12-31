import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { toast } from 'react-toastify';
import { Edit, FileText, KeyRound, Mail, Phone, Trash2, Upload } from 'lucide-react';
import { RetryAlert } from '@/components/common/Alert.js';
import { Avatar } from '@/components/common/Avatar.js';
import { Badge } from '@/components/common/Badge.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Loader } from '@/components/common/Loader.js';
import { Stars } from '@/components/common/StarRating.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/common/Tabs.js';
import { useAuth } from '@/features/auth/hooks/useAuth.js';
import type { ProfileModal } from '@/features/candidates/components/CandidateProfileModals.js';
import { useAnalyseCv } from '@/features/candidates/hooks/useAnalyseCv.js';
import { useGetCandidateProfileQuery, useUpdateCvMutation, useUpgradeCandidateMutation } from '@/features/candidates/services/candidatesApi.js';
import { categorizeSkills } from '@/features/candidates/utils/skillCategories.js';
import { openResumeFile } from '@/services/resumeDownload.js';
import { PREMIUM_UPGRADE_ENABLED } from '@/utils/constants.js';
import { getApiErrorMessage, getResumeFileError, toStars } from '@/utils/helpers.js';

const SKILLS_SHOWN = 4;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 border-t pt-5">
    <h4 className="text-sm font-semibold">{title}</h4>
    {children}
  </section>
);

function StoredCv({ resume }: { resume?: any }) {
  const input = useRef<HTMLInputElement>(null);
  const [updateCv, { isLoading }] = useUpdateCvMutation();

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const problem = getResumeFileError(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    const formData = new FormData();
    formData.append('resume', file);
    try {
      const { parsedData, message } = await updateCv(formData).unwrap();
      if (parsedData?.analysisStatus === 'FAILED') toast.error(message);
      else toast.success('Your CV was updated and your skills were read from it.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update resume CV.'));
    }
  };

  return (
    <Section title="CV">
      {resume
        ? <p className="flex items-center gap-2 text-sm"><FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="truncate">{resume.fileName}</span></p>
        : <p className="text-sm text-muted-foreground">No available CV was found. Upload a PDF, DOC, or DOCX file (up to 10 MB) before applying.</p>}
      <input ref={input} type="file" accept=".pdf,.doc,.docx" className="hidden" aria-label="CV file" onChange={upload} disabled={isLoading} />
      <div className="flex flex-wrap gap-2">
        {resume && <Button variant="outline" size="sm" onClick={() => openResumeFile(resume)}>View CV</Button>}
        <Button variant="outline" size="sm" isLoading={isLoading} onClick={() => input.current?.click()}>
          {!isLoading && <Upload />} {isLoading ? 'Uploading...' : resume ? 'Replace CV' : 'Upload CV'}
        </Button>
      </div>
    </Section>
  );
}

function Membership({ type }: { type: string }) {
  const { updateUser } = useAuth();
  const [upgrade, { isLoading }] = useUpgradeCandidateMutation();

  const upgradeProfile = async () => {
    try {
      await upgrade().unwrap();
      updateUser({ membershipType: 'Premium' });
      toast.success('Your account is now Premium.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to upgrade profile.'));
    }
  };

  return (
    <Section title="Membership">
      <div className="flex items-center justify-between gap-2">
        <Badge variant={type === 'Premium' ? 'success' : 'neutral'}>{type}</Badge>
        {PREMIUM_UPGRADE_ENABLED && type !== 'Premium' && <Button size="sm" onClick={upgradeProfile} isLoading={isLoading}>Upgrade to Premium</Button>}
      </div>
    </Section>
  );
}

function SkillGroup({ title, skills }: { title: string; skills: any[] }) {
  const [expanded, setExpanded] = useState(false);
  const hidden = skills.length - SKILLS_SHOWN;
  return (
    <section>
      <h4 className="mb-1 text-sm font-semibold">{title}</h4>
      <ul className="divide-y">
        {(expanded ? skills : skills.slice(0, SKILLS_SHOWN)).map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0 break-words">{row.skill?.name || row.skillName}</span>
            <Stars value={toStars(row.rating)} />
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <Button variant="link" size="sm" className="px-0" onClick={() => setExpanded((value) => !value)}>{expanded ? 'Show less' : `Show ${hidden} more`}</Button>
      )}
    </section>
  );
}

export function CandidateProfileCard({ onOpenModal }: { onOpenModal: (modal: ProfileModal) => void }) {
  const { user } = useAuth();
  const { data: profile, isLoading } = useGetCandidateProfileQuery();
  const { analyse, isAnalysing } = useAnalyseCv();

  if (isLoading) return <Loader label="Loading your profile..." />;
  if (!profile) return null;

  const experience = [
    ['Experience', `${profile.experienceYears || 0} years`],
    ['Best role match', profile.roleMatch || 'Pending'],
    ['AI confidence', `${profile.confidence || 0}%`],
  ];

  return (
    <Card className="p-4 sm:p-6">
      <Tabs defaultValue="profile">
        <TabsList className="mb-5">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="experience">Experience</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-5">
          <div className="flex items-center gap-3">
            <Avatar name={user?.fullName} className="h-11 w-11 text-sm" />
            <h3 className="min-w-0 break-words text-base font-semibold">{user?.fullName}</h3>
          </div>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="flex items-center gap-2"><Mail aria-hidden="true" className="h-4 w-4 shrink-0" /><span className="truncate">{user?.email}</span></p>
            <p className="flex items-center gap-2"><Phone aria-hidden="true" className="h-4 w-4 shrink-0" />{user?.phoneNumber || 'No phone number'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenModal('profile')}><Edit /> Edit Profile</Button>
            <Button variant="outline" size="sm" onClick={() => onOpenModal('password')}><KeyRound /> Password</Button>
          </div>
          <StoredCv resume={profile.resumes?.find((resume: any) => resume.available !== false)} />
          <Membership type={profile.membershipType} />
          <Section title="Delete account">
            <p className="text-sm text-muted-foreground">Removes your profile, applications and CV permanently.</p>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => onOpenModal('delete')}><Trash2 /> Delete account</Button>
          </Section>
        </TabsContent>

        <TabsContent value="experience">
          <dl className="divide-y text-sm">
            {experience.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-3"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium">{value}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">Read from your CV by AI.</p>
        </TabsContent>

        <TabsContent value="skills" className="space-y-5">
          {profile.cvAnalysis?.status === 'FAILED' && (
            <RetryAlert onRetry={() => void analyse()} isRetrying={isAnalysing} retryLabel={isAnalysing ? 'Analysing your CV...' : 'Analyse again'}>{profile.cvAnalysis.message}</RetryAlert>
          )}
          {profile.skillRatings?.length
            ? Object.entries(categorizeSkills(profile.skillRatings)).map(([title, skills]) => <SkillGroup key={title} title={title} skills={skills} />)
            : <p className="py-6 text-center text-sm text-muted-foreground">No skills yet. They appear here once your CV has been analysed.</p>}
        </TabsContent>
      </Tabs>
    </Card>
  );
}
