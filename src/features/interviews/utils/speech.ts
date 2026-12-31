export type AnswerMode = 'voice' | 'written';

export const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 17 || hour < 5) return 'Hello, Good Evening';
  return hour >= 12 ? 'Hello, Good Afternoon' : 'Hello, Good Morning';
};

/** Coding and logic questions are answered in writing. */
export const detectAnswerMode = (question: string): AnswerMode =>
  /\b(write|code|snippet|formula|pseudo|query|implement)\b/i.test(question || '') ? 'written' : 'voice';

/** Makes a written line sound like speech rather than a read-aloud document. */
const humanize = (text: string) =>
  text
    .replace(/\s*[/\\|*_#`>]+\s*/g, ' ') // symbols that would be read out literally
    .replace(/\s*\(([^)]*)\)\s*/g, ', $1, ') // parentheses become a spoken aside
    .replace(/([,;:])\s+/g, '$1 ')
    .replace(/([.?!])\s+/g, '$1 ... ') // a beat between sentences
    .replace(/\s{2,}/g, ' ')
    .trim();

// Known male voice names across Windows / macOS / Chrome
const MALE_VOICE_NAMES = /guy|davis|andrew|brian|christopher|eric|roger|steffan|tony|jason|george|ryan|thomas|daniel|alex|fred|rishi|mark|david|james|william|liam|oliver/i;
const FEMALE_VOICE_NAMES = /aria|jenny|zira|hazel|samantha|karen|moira|tessa|victoria|susan|linda|heather|emma|sonia|libby|michelle|ana|female/i;

/** The most natural-sounding male English voice available. */
const getNaturalVoice = (): SpeechSynthesisVoice | null => {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  if (voices.length === 0) return null;

  const english = voices.filter(v => v.lang?.toLowerCase().startsWith('en'));
  const pool = english.length > 0 ? english : voices;

  const isMale = (v: SpeechSynthesisVoice) =>
    /\bmale\b/i.test(v.name) || (MALE_VOICE_NAMES.test(v.name) && !FEMALE_VOICE_NAMES.test(v.name));
  const notFemale = (v: SpeechSynthesisVoice) => !FEMALE_VOICE_NAMES.test(v.name);

  // Best first: natural/neural male cloud voices, then known good local male voices
  const preferences = [
    (v: SpeechSynthesisVoice) => /guy|christopher|ryan|andrew|brian|eric/i.test(v.name) && /natural|online|neural/i.test(v.name),
    (v: SpeechSynthesisVoice) => /natural/i.test(v.name) && isMale(v),
    (v: SpeechSynthesisVoice) => /neural/i.test(v.name) && isMale(v),
    (v: SpeechSynthesisVoice) => /online/i.test(v.name) && isMale(v),
    (v: SpeechSynthesisVoice) => /google (uk|us) english male/i.test(v.name),
    (v: SpeechSynthesisVoice) => /^google/i.test(v.name) && isMale(v),
    (v: SpeechSynthesisVoice) => /daniel|alex|tom|oliver|rishi/i.test(v.name),
    isMale,
    // No male voice installed - fall back to the most natural voice we can find
    (v: SpeechSynthesisVoice) => /natural|neural/i.test(v.name) && notFemale(v),
    (v: SpeechSynthesisVoice) => /natural|neural/i.test(v.name),
    (v: SpeechSynthesisVoice) => v.localService === false,
  ];

  for (const matches of preferences) {
    const found = pool.find(matches);
    if (found) return found;
  }
  return pool[0] || null;
};

/** Speaks the lines back to back. onEnd runs after the last one, also when it fails. */
export function speak(lines: string[], onEnd: () => void) {
  window.speechSynthesis.cancel();
  const voice = getNaturalVoice();
  lines.forEach((line, index) => {
    const utterance = new SpeechSynthesisUtterance(humanize(line));
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    // Slightly slow and slightly low: an unhurried conversational tone.
    utterance.rate = 0.94;
    utterance.pitch = 0.95;
    if (index === lines.length - 1) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    window.speechSynthesis.speak(utterance);
  });
}
