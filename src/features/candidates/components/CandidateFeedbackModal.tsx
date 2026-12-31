import { useCallback, useEffect } from 'react';
import { toast } from 'react-toastify';
import { RetryAlert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { Loader } from '@/components/common/Loader.js';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/common/Modal.js';
import { useLazyGetRejectionFeedbackQuery } from '@/features/candidates/services/candidatesApi.js';
import type { Application } from '@/features/candidates/types/application.js';
import { getApiErrorMessage } from '@/utils/helpers.js';

const LOAD_ERROR = 'Your feedback could not be loaded. Please try again.';

/** Renders the headings, bullets and paragraphs the feedback is written in. */
function FeedbackText({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
      {text.split('\n').map((line) => line.trim()).filter(Boolean).map((line, index) => {
        if (/^(#+|\d+\.)\s*/.test(line)) {
          return <h3 key={index} className="pt-3 text-base font-semibold text-foreground first:pt-0">{line.replace(/^(#+|\d+\.)\s*/, '')}</h3>;
        }
        if (/^[-*]\s/.test(line)) {
          // "Gap -> Advice" is shown on two lines.
          const [point, ...advice] = line.replace(/^[-*]\s*/, '').split('->').map((part) => part.trim());
          return (
            <div key={index} className="border-l-2 pl-3">
              <p className={advice.length ? 'font-medium text-foreground' : ''}>{point}</p>
              {advice.length > 0 && <p>{advice.join(' -> ')}</p>}
            </div>
          );
        }
        return <p key={index}>{line}</p>;
      })}
    </div>
  );
}

/** Shows why an application was closed. Give it a key per application. */
export function CandidateFeedbackModal({ app, onClose }: { app: Application; onClose: () => void }) {
  const [loadFeedback, { data, error, isFetching }] = useLazyGetRejectionFeedbackQuery();

  const load = useCallback(async () => {
    try {
      await loadFeedback(app.id).unwrap();
    } catch (err) {
      toast.error(getApiErrorMessage(err, LOAD_ERROR));
    }
  }, [app.id, loadFeedback]);

  useEffect(() => { void load(); }, [load]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Application feedback</DialogTitle>
          <DialogDescription>
            For <span className="font-medium text-foreground">{app.job?.title}</span>. This feedback was written by AI from your assessment results.
          </DialogDescription>
        </DialogHeader>
        {isFetching ? <Loader label="Preparing your feedback..." />
          : error ? <RetryAlert onRetry={() => void load()}>{getApiErrorMessage(error, LOAD_ERROR)}</RetryAlert>
          : data && <FeedbackText text={data.feedback} />}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
