import { useNavigate, useParams } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { Alert } from '@/components/common/Alert.js';
import { Button } from '@/components/common/Button.js';
import { PageLoader } from '@/components/common/Loader.js';
import { ResultScreen } from '@/components/common/ResultScreen.js';
import { BrandLogo } from '@/components/layout/BrandLogo.js';
import { CameraPreview } from '@/features/interviews/components/CameraPreview.js';
import { InterviewAnswerPanel } from '@/features/interviews/components/InterviewAnswerPanel.js';
import { useCamera } from '@/features/interviews/hooks/useCamera.js';
import { useVoiceInterview } from '@/features/interviews/hooks/useVoiceInterview.js';
import { INTERVIEW_STATUSES } from '@/utils/constants.js';

export function VideoInterviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const camera = useCamera();
  const interview = useVoiceInterview(parseInt(id || '0', 10), camera.stop);
  const { phase, startError } = interview;
  const toDashboard = <Button className="w-full sm:w-auto" onClick={() => navigate('/candidate-dashboard')}>Return to Dashboard</Button>;

  if (phase === 'checking') return <PageLoader label="Checking your interview..." />;

  if (phase === 'ended') {
    return (
      <ResultScreen variant="warning" title="Interview not active" action={toDashboard}>
        This interview is {(INTERVIEW_STATUSES[interview.endedStatus]?.label ?? 'closed').toLowerCase()}, so you cannot take or resume it.
      </ResultScreen>
    );
  }

  if (phase === 'finished') {
    return (
      <ResultScreen title="AI Voice Interview Completed!" action={toDashboard}>
        Thank you. Your answers are saved. HR will review them and get back to you.
      </ResultScreen>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6"><BrandLogo /><span className="text-sm text-muted-foreground">Voice interview</span></div>
      </header>
      <main className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-2 lg:gap-10">
        {phase === 'running' ? (
          <>
            <CameraPreview stream={camera.stream} />
            <InterviewAnswerPanel interview={interview} />
          </>
        ) : (
          <>
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold sm:text-3xl">Your voice interview</h1>
                <p className="mt-2 leading-relaxed text-muted-foreground">An AI interviewer asks each question out loud and you answer by speaking. You can type your answer instead at any time, for example for code.</p>
              </div>
              {(startError || camera.error) && <Alert variant="destructive">{startError?.message || camera.error}</Alert>}
              {startError?.isBlocked ? toDashboard : !camera.stream ? (
                <Button size="lg" onClick={camera.request} isLoading={camera.isRequesting}>{!camera.isRequesting && <Camera />} Enable Camera & Microphone</Button>
              ) : (
                <Button size="lg" onClick={interview.start} isLoading={interview.isStarting}>{interview.canResume ? 'Resume Voice Interview' : 'Start Voice Interview Now'}</Button>
              )}
            </div>
            <CameraPreview stream={camera.stream} />
          </>
        )}
      </main>
    </div>
  );
}
