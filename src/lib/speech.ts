import type { AppLanguage } from "./i18n";

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;
const MARATHI_MARKERS = /(आहे|नाही|तुमची|माझी|कामे|दाखवा|पूर्ण|जोडा|शोधा|करा)/;

const NATURAL_VOICE_HINTS = [
  "natural",
  "online",
  "google",
  "neerja",
  "prabhat",
  "swara",
  "madhur",
  "aarohi",
  "manohar",
  "heera",
  "ravi",
  "lekha",
  "rishi",
  "veena",
];

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function detectSpeechLang(text: string, preferredLanguage: AppLanguage = "en"): string {
  if (DEVANAGARI_REGEX.test(text)) {
    if (preferredLanguage === "mr" || MARATHI_MARKERS.test(text)) {
      return "mr-IN";
    }
    return "hi-IN";
  }

  if (preferredLanguage === "hi") return "hi-IN";
  if (preferredLanguage === "mr") return "mr-IN";
  if (preferredLanguage === "hinglish") return "en-IN";
  if (preferredLanguage === "minglish") return "en-IN";

  return "en-IN";
}

function scoreVoice(
  voice: SpeechSynthesisVoice,
  targetLang: string,
  preferredLanguage: AppLanguage = "en",
): number {
  const lowerTarget = targetLang.toLowerCase();
  const baseLang = lowerTarget.split("-")[0] ?? "en";
  const vLang = voice.lang.toLowerCase();
  const vName = voice.name.toLowerCase();

  let score = 0;

  if (vLang === lowerTarget) {
    score += 100;
  } else if (vLang.startsWith(`${baseLang}-`)) {
    score += 70;
  } else if (baseLang === "mr" && vLang.startsWith("hi")) {
    score += 55;
  } else if (
    (preferredLanguage === "hinglish" || preferredLanguage === "minglish") &&
    (vLang.startsWith("hi") || vLang.startsWith("mr"))
  ) {
    // Prefer Indian Hindi/Marathi voice over US/UK English when en-IN is missing
    score += 50;
  } else if (vLang.startsWith("en-in")) {
    score += 45;
  } else if (vLang.startsWith("en-gb")) {
    score += 15;
  } else if (vLang.startsWith("en")) {
    score += 10;
  } else {
    return -1;
  }

  for (const hint of NATURAL_VOICE_HINTS) {
    if (vName.includes(hint)) {
      score += 18;
    }
  }

  if (!voice.localService) {
    score += 8;
  }

  return score;
}

export function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: string,
  preferredVoiceURI?: string,
  preferredLanguage: AppLanguage = "en",
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  if (preferredVoiceURI) {
    const manual = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (manual) return manual;
  }

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const s = scoreVoice(voice, targetLang, preferredLanguage);
    if (s > bestScore) {
      bestScore = s;
      best = voice;
    }
  }

  return best;
}

let activeStopCallback: (() => void) | null = null;

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
  if (activeStopCallback) {
    const cb = activeStopCallback;
    activeStopCallback = null;
    cb();
  }
}

export function speakText(
  text: string,
  options: {
    preferredLanguage?: AppLanguage;
    preferredVoiceURI?: string;
    onStart?: () => void;
    onEnd?: () => void;
  } = {},
): boolean {
  if (!isSpeechSupported()) return false;
  const trimmed = text.trim();
  if (!trimmed) return false;

  stopSpeaking();

  const lang = detectSpeechLang(trimmed, options.preferredLanguage ?? "en");
  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = lang;
  utterance.rate = 0.95;

  const voices = window.speechSynthesis.getVoices();
  const voice = pickBestVoice(
    voices,
    lang,
    options.preferredVoiceURI,
    options.preferredLanguage ?? "en",
  );
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }

  activeStopCallback = options.onEnd ?? null;

  utterance.onend = () => {
    if (activeStopCallback === options.onEnd) {
      activeStopCallback = null;
    }
    options.onEnd?.();
  };

  utterance.onerror = () => {
    if (activeStopCallback === options.onEnd) {
      activeStopCallback = null;
    }
    options.onEnd?.();
  };

  options.onStart?.();
  window.speechSynthesis.speak(utterance);
  return true;
}
