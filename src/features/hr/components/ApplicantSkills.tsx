import { useState } from 'react';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Stars } from '@/components/common/StarRating.js';
import type { SkillResult } from '@/features/assessments/components/SkillResults.js';
import { MAX_STARS } from '@/utils/constants.js';
import { toStars } from '@/utils/helpers.js';

const SKILLS_SHOWN = 8;

interface ApplicantSkillsProps {
  app: any;
  testResults?: SkillResult[];
  cvAnalysisFailed: boolean;
}

/** The candidate's own rating of each skill beside the CV estimate and the test result. */
export function ApplicantSkills({ app, testResults, cvAnalysisFailed }: ApplicantSkillsProps) {
  const [showAll, setShowAll] = useState(false);
  const ratings: any[] = app.skillRatings || [];

  const describe = (row: any) => {
    const tested = testResults?.find((result) => result.skill === row.skill?.name);
    return [
      app.skillsRated && (row.cvRating ? `Estimate from the CV: ${toStars(row.cvRating)} of ${MAX_STARS}` : 'No estimate from the CV'),
      tested && (tested.total ? `Test: ${tested.correct} of ${tested.total} correct` : 'Not tested'),
    ].filter(Boolean) as string[];
  };

  return (
    <Card className="space-y-4 p-5 sm:p-6">
      <div className="space-y-1">
        <h3 className="text-base font-semibold">Skills</h3>
        <p className="text-sm text-muted-foreground">
          {ratings.length === 0 ? 'No skills are available yet.'
            : app.skillsRated ? "Stars are the candidate's own ratings."
            : 'The candidate has not rated these skills yet. Stars are estimates from the CV.'}
        </p>
        {app.skillReviewNote && <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Changed by the candidate:</span> {app.skillReviewNote}</p>}
      </div>
      {cvAnalysisFailed && <Alert variant="destructive">The CV could not be analysed yet, so skills from it may be missing.</Alert>}
      {ratings.length > 0 && (
        <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {(showAll ? ratings : ratings.slice(0, SKILLS_SHOWN)).map((row) => (
            <li key={row.id} className="border-t py-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 break-words font-medium">{row.skill?.name || row.skillName}</span>
                <Stars value={toStars(row.rating)} />
              </div>
              {describe(row).map((text) => <p key={text} className="mt-0.5 text-xs text-muted-foreground">{text}</p>)}
            </li>
          ))}
        </ul>
      )}
      {ratings.length > SKILLS_SHOWN && <Button variant="link" size="sm" className="px-0" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show less' : `Show all ${ratings.length} skills`}</Button>}
    </Card>
  );
}
