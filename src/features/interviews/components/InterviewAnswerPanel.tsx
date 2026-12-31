import { useId } from 'react';
import { Mic, PenLine, Square, Volume2 } from 'lucide-react';
import { Alert, RetryAlert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { Card } from '@/components/common/Card.js';
import { Field, Textarea } from '@/components/common/Input.js';
import type { VoiceInterview } from '@/features/interviews/hooks/useVoiceInterview.js';
import { cn } from '@/utils/helpers.js';

const MODES = [
  { key: 'voice', label: 'Speak', icon: Mic, name: 'Voice Answer Mode' },
  { key: 'written', label: 'Write', icon: PenLine, name: 'Code / Written Mode' },
] as const;

/** What happens with the answer right now. */
function AnswerStatus({ interview }: { interview: VoiceInterview }) {
  if (interview.isSubmitting) return <Alert variant="info" busy>Sending your answer...</Alert>;
  if (interview.heldMessage) return <RetryAlert onRetry={interview.retryNextQuestion}>{interview.heldMessage} Your answers so far are saved.</RetryAlert>;
  if (interview.needsSubmit) {
    return <RetryAlert onRetry={interview.retrySubmit} retryLabel="Submit interview">The interview is over, but your answers have not been submitted yet. Keep this page open and try again.</RetryAlert>;
  }
  if (interview.countdown !== null) {
    return (
      <Alert variant="warning">
        Sending your answer in {interview.countdown}s.
        <Button variant="outline" size="sm" className="ml-3" onClick={interview.pause}>Pause to edit</Button>
      </Alert>
    );
  }
  if (interview.isPaused) {
    return (
      <Alert>
        Your answer is not sent until you choose to.
        <div className="mt-2 flex gap-2">
          <Button size="sm" onClick={interview.send}>Send answer</Button>
          <Button variant="outline" size="sm" onClick={interview.resume}>Send automatically</Button>
        </div>
      </Alert>
    );
  }
  if (interview.isSpeaking) return null;
  return <p className="text-sm text-muted-foreground">Your answer is sent when you stop speaking or typing for a few seconds.</p>;
}

export function InterviewAnswerPanel({ interview }: { interview: VoiceInterview }) {
  const { mode, isListening, answer } = interview;
  const id = useId();

  return (
    <Card className="space-y-5 p-5 sm:p-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">Prompt {interview.questionNumber}</p>
          <Button variant="ghost" size="sm" onClick={interview.repeatQuestion} disabled={interview.isSpeaking}><Volume2 /> {interview.isSpeaking ? 'Speaking...' : 'Repeat question'}</Button>
        </div>
        <h3 className="break-words text-lg font-semibold leading-relaxed">{interview.question}</h3>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="How to answer">
        {MODES.map(({ key, label, icon: Icon, name }) => (
          <button
            key={key}
            type="button"
            aria-label={name}
            aria-pressed={mode === key}
            onClick={() => interview.changeMode(key)}
            className={cn('flex min-h-10 items-center justify-center gap-2 rounded-md text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', mode === key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
          >
            <Icon aria-hidden="true" className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {!interview.heldMessage && (mode === 'voice' ? (
        <Field
          label="Your answer"
          htmlFor={id}
          hint="What you say appears here. You can correct it at any time."
          action={(
            <Button variant="ghost" size="sm" onClick={isListening ? interview.stopListening : interview.startListening}>
              {isListening ? <><Square /> Stop microphone</> : <><Mic /> Start microphone</>}
            </Button>
          )}
        >
          <Textarea
            id={id}
            rows={5}
            value={answer}
            placeholder={isListening ? 'Listening...' : ''}
            // Editing pauses the microphone, so speech does not overwrite the correction.
            onFocus={interview.stopListening}
            onChange={(event) => interview.setAnswer(event.target.value)}
          />
        </Field>
      ) : (
        <Field label="Your written answer" htmlFor={id}>
          <Textarea id={id} rows={7} value={answer} placeholder="Code, formula or explanation" className="font-mono" onChange={(event) => interview.setAnswer(event.target.value)} />
        </Field>
      ))}

      <AnswerStatus interview={interview} />
    </Card>
  );
}
