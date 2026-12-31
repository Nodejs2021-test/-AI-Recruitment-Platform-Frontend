import { useEffect, useRef, useState } from 'react';
import { Mic, VideoOff } from 'lucide-react';

function MicrophoneLevel({ stream }: { stream: MediaStream }) {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    const Context = window.AudioContext || (window as any).webkitAudioContext;
    if (!Context || stream.getAudioTracks().length === 0) return;
    const context: AudioContext = new Context();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.frequencyBinCount);

    let frame = 0;
    const update = () => {
      analyser.getByteFrequencyData(samples);
      const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
      setLevel(Math.min(100, Math.round((average / 128) * 100)));
      frame = requestAnimationFrame(update);
    };
    update();
    return () => {
      cancelAnimationFrame(frame);
      void context.close();
    };
  }, [stream]);

  return (
    <div className="flex items-center gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
      <Mic aria-hidden="true" className="h-4 w-4 shrink-0" /> Microphone
      <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full bg-emerald-600" style={{ width: `${level}%` }} /></div>
    </div>
  );
}

/** The candidate's own picture and microphone level. */
export function CameraPreview({ stream }: { stream: MediaStream | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, [stream]);

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      {stream ? (
        <>
          <video ref={videoRef} autoPlay playsInline muted aria-label="Your camera" className="aspect-video w-full -scale-x-100 bg-muted object-cover" />
          <MicrophoneLevel stream={stream} />
        </>
      ) : (
        <div className="flex aspect-video flex-col items-center justify-center gap-2 bg-muted text-sm text-muted-foreground"><VideoOff aria-hidden="true" className="h-6 w-6" /> Your camera is off</div>
      )}
    </div>
  );
}
