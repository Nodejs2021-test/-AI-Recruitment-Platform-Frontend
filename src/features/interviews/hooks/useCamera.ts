import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

/** Asks for the camera and microphone, and releases both when the page is left. */
export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  const request = async () => {
    setIsRequesting(true);
    setError('');
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: true }));
    } catch {
      setError('The voice interview needs your camera and microphone. Allow both in your browser settings, then try again.');
      toast.error('Camera and microphone access was not allowed.');
    } finally {
      setIsRequesting(false);
    }
  };

  const stop = () => stream?.getTracks().forEach((track) => track.stop());

  return { stream, error, isRequesting, request, stop };
}
