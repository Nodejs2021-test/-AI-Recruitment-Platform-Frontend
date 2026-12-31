import { useState } from 'react';
import { Button } from '@/components/common/Button.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/common/Modal.js';
import { Input } from '@/components/common/Input.js';
import { StarRating } from '@/components/common/StarRating.js';
import { RetryAlert } from '@/components/common/Alert.js';
import { Plus, Trash2 } from 'lucide-react';
import { MAX_STARS } from '@/utils/constants.js';
import { toRating, toStars } from '@/utils/helpers.js';
import type { CvAnalysis } from '@/features/candidates/services/candidatesApi.js';

interface CandidateRatingModalProps {
  ratingApp: any;
  cvAnalysis?: CvAnalysis | null;
  onClose: () => void;
  onSave: (ratings: { skillName: string; rating: number }[]) => void;
  isPending: boolean;
  onAnalyse: () => void;
  isAnalysing: boolean;
}

const sameSkill = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Lets the candidate check the skills found in the CV. Give it a key per application, so it starts fresh. */
export function CandidateRatingModal({
  ratingApp, cvAnalysis, onClose, onSave, isPending, onAnalyse, isAnalysing,
}: CandidateRatingModalProps) {
  // Ratings the candidate saved earlier. Before that, the application only holds estimates from the CV.
  const saved: { name: string; stars: number }[] = ratingApp?.status === 'SKILL_RATED'
    ? (ratingApp.skill_ratings ?? []).filter((row: any) => row.skill?.name).map((row: any) => ({ name: row.skill.name, stars: toStars(row.rating) }))
    : [];
  const [removed, setRemoved] = useState<string[]>([]);
  const [stars, setStars] = useState<Record<string, number>>(() => Object.fromEntries(saved.map((skill) => [skill.name, skill.stars])));
  const [addedNames, setAddedNames] = useState<string[]>(() => saved.map((skill) => skill.name));
  const [newSkill, setNewSkill] = useState('');

  const allCvSkills = cvAnalysis?.skills ?? [];
  const cvSkills = allCvSkills.filter((skill) => !removed.includes(skill.name));
  const ownNames = addedNames.filter((name) => !allCvSkills.some((skill) => sameSkill(skill.name, name)));
  const skills: { name: string; cvRating?: number }[] = [
    ...ownNames.map((name) => ({ name })), ...cvSkills.map((skill) => ({ name: skill.name, cvRating: skill.rating })),
  ];
  const rated = skills.filter((skill) => stars[skill.name]);
  const isListed = (name: string) => skills.some((skill) => sameSkill(skill.name, name));

  const requiredSkills: string[] = Array.isArray(ratingApp?.job?.requiredSkills) ? ratingApp.job.requiredSkills : [];
  const suggestions = allCvSkills.length === 0 ? requiredSkills.filter((name) => name && !isListed(name)) : [];

  const addSkill = (input: string) => {
    const name = input.trim();
    setNewSkill('');
    if (!name || isListed(name)) return;
    const fromCv = allCvSkills.find((skill) => sameSkill(skill.name, name));
    if (fromCv) setRemoved((prev) => prev.filter((skill) => skill !== fromCv.name));
    else setAddedNames((prev) => [name, ...prev]);
  };

  const removeSkill = (name: string) => {
    setStars(({ [name]: _removed, ...rest }) => rest);
    setAddedNames((prev) => prev.filter((skill) => skill !== name));
    setRemoved((prev) => [...prev, name]);
  };

  const save = () => onSave(rated.map(({ name }) => ({ skillName: name, rating: toRating(stars[name]) })));

  return (
    <Dialog open={!!ratingApp} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Rate Your Skills</DialogTitle>
          <DialogDescription>
            Give each skill you want to be tested on 1 to {MAX_STARS} stars. Your 10 questions cover only the skills you rate,
            up to 7 with the highest ratings. Skills without stars are left out.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {cvAnalysis?.status === 'FAILED' && (
            <RetryAlert onRetry={onAnalyse} isRetrying={isAnalysing} retryLabel={isAnalysing ? 'Analysing your CV...' : 'Analyse again'}>
              {cvAnalysis.message} You can also add your skills yourself.
            </RetryAlert>
          )}

          <div className="flex gap-2">
            <Input
              aria-label="Add a skill"
              placeholder="Add a missing skill (e.g. Docker)"
              maxLength={100}
              value={newSkill}
              onChange={(event) => setNewSkill(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && addSkill(newSkill)}
            />
            <Button type="button" variant="outline" onClick={() => addSkill(newSkill)}><Plus /> Add</Button>
          </div>

          {suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Skills this job asks for. Add the ones you have:</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((name) => (
                  <Button key={name} type="button" size="sm" variant="outline" onClick={() => addSkill(name)} className="h-auto min-h-9 whitespace-normal"><Plus /> {name}</Button>
                ))}
              </div>
            </div>
          )}

          {skills.length > 0 ? (
            <>
              <ul className="max-h-[320px] divide-y overflow-y-auto rounded-lg border">
                {skills.map(({ name, cvRating }) => (
                  <li key={name} className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-medium">{name}</span>
                      <StarRating label={name} value={stars[name] ?? 0} onChange={(value) => setStars((prev) => ({ ...prev, [name]: value }))} />
                      <span className="text-xs text-muted-foreground">
                        {cvRating ? `Estimate from your CV: ${toStars(cvRating)} of ${MAX_STARS}` : 'Added by you'}
                      </span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive" onClick={() => removeSkill(name)} aria-label={`Remove ${name}`}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
              <p role="status" className="text-sm font-medium">
                {rated.length === 0 ? 'Rate at least one skill to continue.' : `${rated.length} of ${skills.length} skills rated`}
              </p>
            </>
          ) : (
            <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No skills listed yet. Add at least one skill to start the assessment.</p>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={isPending}>Cancel</Button>
          <Button onClick={save} disabled={isAnalysing || rated.length === 0} isLoading={isPending}>Start Assessment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
