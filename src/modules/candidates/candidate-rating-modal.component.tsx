import { useState } from 'react';
import { Button } from '@/components/ui/Button/index.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/Modal/index.js';
import { Input } from '@/components/ui/Input/index.js';
import { Badge } from '@/components/ui/Badge/index.js';
import { Alert, AlertDescription } from '@/components/ui/Alert/index.js';
import { AlertCircle, Loader2, Plus, RotateCcw, Sparkles, Star, Trash2 } from 'lucide-react';
import type { CvAnalysis } from './candidates.api.js';

const MAX_STARS = 5;
const POINTS_PER_STAR = 2; // ratings are stored out of 10

interface CandidateRatingModalProps {
  ratingApp: any;
  cvAnalysis?: CvAnalysis | null;
  onClose: () => void;
  onSave: (ratings: { skillName: string; rating: number }[]) => void;
  isPending: boolean;
  onAnalyse: () => void;
  isAnalysing: boolean;
}

const StarRating = ({ label, value, onChange }: { label: string; value: number; onChange: (rating: number) => void }) => (
  <div className="flex items-center gap-1" role="group" aria-label={`Rate ${label}`}>
    {Array.from({ length: MAX_STARS }, (_, index) => index + 1).map((star) => (
      <button
        key={star}
        type="button"
        onClick={() => onChange(star)}
        aria-label={`${star} of ${MAX_STARS} stars`}
        aria-pressed={star === value}
        className="p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-transform active:scale-95 cursor-pointer"
      >
        <Star className={`w-6 h-6 transition-colors ${star <= value ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground/30 hover:text-yellow-500/50'}`} />
      </button>
    ))}
  </div>
);

const sameSkill = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Lets the candidate check the skills found in the CV. Give it a key per application, so it starts fresh. */
export function CandidateRatingModal({
  ratingApp, cvAnalysis, onClose, onSave, isPending, onAnalyse, isAnalysing,
}: CandidateRatingModalProps) {
  const [removed, setRemoved] = useState<string[]>([]);
  const [ownSkills, setOwnSkills] = useState<Record<string, number>>({});
  const [newSkill, setNewSkill] = useState('');

  const allCvSkills = cvAnalysis?.skills ?? [];
  const cvSkills = allCvSkills.filter((skill) => !removed.includes(skill.name));
  const ownNames = Object.keys(ownSkills);
  const unrated = ownNames.filter((name) => !ownSkills[name]);
  const isListed = (name: string) => [...cvSkills.map((skill) => skill.name), ...ownNames].some((listed) => sameSkill(listed, name));

  const requiredSkills: string[] = Array.isArray(ratingApp?.job?.requiredSkills) ? ratingApp.job.requiredSkills : [];
  const suggestions = allCvSkills.length === 0 ? requiredSkills.filter((name) => name && !isListed(name)) : [];

  const addSkill = (input: string) => {
    const name = input.trim();
    setNewSkill('');
    if (!name || isListed(name)) return;
    const fromCv = allCvSkills.find((skill) => sameSkill(skill.name, name));
    if (fromCv) setRemoved((prev) => prev.filter((skill) => skill !== fromCv.name));
    else setOwnSkills((prev) => ({ ...prev, [name]: 0 }));
  };

  const removeOwnSkill = (name: string) => setOwnSkills(({ [name]: _removed, ...rest }) => rest);

  const save = () => onSave([
    ...cvSkills.map((skill) => ({ skillName: skill.name, rating: skill.rating })),
    ...ownNames.map((name) => ({ skillName: name, rating: ownSkills[name] * POINTS_PER_STAR })),
  ]);

  const removeButton = (name: string, onRemove: () => void) => (
    <Button
      variant="ghost"
      size="icon"
      className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg shrink-0"
      onClick={onRemove}
      aria-label={`Remove ${name}`}
    >
      <Trash2 className="w-4 h-4" />
    </Button>
  );

  return (
    <Dialog open={!!ratingApp} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-card border border-border shadow-xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" /> Review Your Skills
          </DialogTitle>
          <DialogDescription className="text-muted-foreground font-medium">
            These skills and ratings come from your CV. Add a skill that is missing or remove one that is wrong.
            Your assessment has 10 questions about your strongest skills.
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

          {cvSkills.length + ownNames.length > 0 ? (
            <ul className="space-y-3 max-h-[320px] overflow-y-auto pr-2">
              {ownNames.map((name) => (
                <li key={name} className="bg-muted/20 p-3 rounded-xl border border-border/80 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-sm block break-words text-foreground mb-1">{name}</span>
                    <StarRating label={name} value={ownSkills[name]} onChange={(stars) => setOwnSkills((prev) => ({ ...prev, [name]: stars }))} />
                  </div>
                  <Badge variant="outline" className="shrink-0 text-xs">{ownSkills[name] ? 'Your rating' : 'Rate this skill'}</Badge>
                  {removeButton(name, () => removeOwnSkill(name))}
                </li>
              ))}
              {cvSkills.map(({ name, rating }) => (
                <li key={name} className="bg-muted/20 p-3 rounded-xl border border-border/80 flex items-center justify-between gap-4">
                  <span className="flex-1 min-w-0 font-bold text-sm break-words text-foreground">{name}</span>
                  <span className="shrink-0 text-sm font-semibold text-foreground">CV rating {rating}/10</span>
                  {removeButton(name, () => setRemoved((prev) => [...prev, name]))}
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-8 text-muted-foreground bg-muted/10 rounded-xl border border-dashed border-border/80">
              <p className="font-bold text-sm">No skills listed yet.</p>
              <p className="text-xs mt-1">Add at least one skill to start the assessment.</p>
            </div>
          )}
          {unrated.length > 0 && (
            <p role="status" className="text-xs font-semibold text-foreground">Rate {unrated.join(', ')} to continue, or remove it.</p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0 border-t pt-4">
          <Button variant="ghost" onClick={onClose} disabled={isPending} className="rounded-xl font-bold">
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={isPending || isAnalysing || unrated.length > 0 || cvSkills.length + ownNames.length === 0}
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
