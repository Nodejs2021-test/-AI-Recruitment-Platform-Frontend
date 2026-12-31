import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionOptions {
  /** The text already in the answer box when the microphone (re)starts. */
  getText: () => string;
  onText: (text: string) => void;
  /** Whether listening should go on after the browser pauses it. */
  shouldContinue: () => boolean;
}

/** Turns speech into text. Does nothing in browsers without support, where the answer can be typed. */
export function useSpeechRecognition(options: SpeechRecognitionOptions) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const listeningRef = useRef(false);
  const baseTextRef = useRef('');
  const optionsRef = useRef(options);
  useEffect(() => { optionsRef.current = options; });

  const begin = useCallback(() => {
    baseTextRef.current = optionsRef.current.getText();
    try {
      recognitionRef.current.start();
    } catch {
      // Already running.
    }
  }, []);

  const start = useCallback(() => {
    if (!recognitionRef.current) return;
    listeningRef.current = true;
    setIsListening(true);
    begin();
  }, [begin]);

  const stop = useCallback(() => {
    listeningRef.current = false;
    setIsListening(false);
    recognitionRef.current?.stop();
  }, []);

  useEffect(() => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) return;

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onresult = (event: any) => {
      const spoken = Array.from(event.results as ArrayLike<any>, (result) => result[0].transcript).join(' ').trim();
      optionsRef.current.onText([baseTextRef.current.trim(), spoken].filter(Boolean).join(' '));
    };
    recognition.onend = () => {
      if (listeningRef.current && optionsRef.current.shouldContinue()) begin();
    };
    recognitionRef.current = recognition;

    return () => {
      recognition.onend = null;
      recognition.stop();
    };
  }, [begin]);

  return { isListening, start, stop };
}
