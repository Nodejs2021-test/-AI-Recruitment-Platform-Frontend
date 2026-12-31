import { useState } from 'react';
import { Button } from '@/components/ui/Button/index.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Modal/index.js';
import { Input } from '@/components/ui/Input/index.js';
import { StarRating } from '@/components/ui/StarRating/index.js';
import { Alert, AlertDescription } from '@/components/ui/Alert/index.js';
import { AlertCircle, Loader2, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { MAX_STARS, toRating, toStars } from '@/utils/star-rating.js';
import type { CvAnalysis } from './candidates.api.js';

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
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-card border border-border shadow-xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" /> Rate Your Skills
          </DialogTitle>
          <DialogDescription className="text-muted-foreground font-medium">
            Give each skill you want to be tested on 1 to {MAX_STARS} stars. Your 10 questions cover only the skills you rate,
            up to 7 with the highest ratings. Skills without stars are left out.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-5">
          {cvAnalysis?.status === 'FAILED' && (
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4" />
              <AlertDescription className="space-y-3">
                <p>{cvAnalysis.message} You can also add your skills yourself.</p>
                <Button type="button" size="sm" variant="outline" onClick={onAnalyse} disabled={isAnalysing}>
                  {isAnalysing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RotateCcw className="w-4 h-4 mr-2" />}
                  {isAnalysing ? 'Analysing your CV...' : 'Analyse again'}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2">
            <Input
              aria-label="Add a skill"
              placeholder="Add a missing skill (e.g. Docker)"
              maxLength={100}
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addSkill(newSkill)}
              className="rounded-xl border-muted-foreground/20 focus-visible:ring-primary"
            />
            <Button onClick={() => addSkill(newSkill)} type="button" className="rounded-xl bg-primary text-white font-bold flex items-center gap-1.5 px-4">
              <Plus className="w-4 h-4" /> Add
            </Button>
          </div>

          {suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Skills this job asks for. Add the ones you have:</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((name) => (
                  <Button key={name} type="button" size="sm" variant="outline" onClick={() => addSkill(name)} className="h-auto min-h-9 whitespace-normal text-xs">
                    <Plus className="w-3.5 h-3.5 mr-1 shrink-0" /> {name}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {skills.length > 0 ? (
            <ul className="space-y-3 max-h-[320px] overflow-y-auto pr-2">
              {skills.map(({ name, cvRating }) => (
                <li key={name} className="bg-muted/20 p-3 rounded-xl border border-border/80 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-sm block break-words text-foreground">{name}</span>
                    <StarRating label={name} value={stars[name] ?? 0} onChange={(value) => setStars((prev) => ({ ...prev, [name]: value }))} />
                    <span className="text-xs text-muted-foreground">
                      {cvRating ? `Estimate from your CV: ${toStars(cvRating)} of ${MAX_STARS}` : 'Added by you'}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg shrink-0"
                    onClick={() => removeSkill(name)}
                    aria-label={`Remove ${name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-8 text-muted-foreground bg-muted/10 rounded-xl border border-dashed border-border/80">
              <p className="font-bold text-sm">No skills listed yet.</p>
              <p className="text-xs mt-1">Add at least one skill to start the assessment.</p>
            </div>
          )}
          {skills.length > 0 && (
            <p role="status" className="text-sm font-semibold text-foreground">
              {rated.length === 0 ? 'Rate at least one skill to continue.' : `${rated.length} of ${skills.length} skills rated`}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0 border-t pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isPending} className="rounded-xl font-bold">
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={isPending || isAnalysing || rated.length === 0}
            className="font-bold rounded-xl px-6 bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20"
          >
            {isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : 'Start Assessment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default CandidateRatingModal;
