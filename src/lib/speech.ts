import type { AppLanguage } from "./i18n";

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;
const MARATHI_MARKERS = /(आहे|नाही|तुमची|माझी|कामे|दाखवा|पूर्ण|जोडा|शोधा|करा)/;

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

  if (preferredLanguage === "hinglish" || preferredLanguage === "minglish") {
    return "en-IN";
  }

  return preferredLanguage === "en" ? "en-IN" : "en-IN";
}

export function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: string,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const lowerTarget = targetLang.toLowerCase();
  const baseLang = lowerTarget.split("-")[0] ?? "en";

  const exact = voices.find((v) => v.lang.toLowerCase() === lowerTarget);
  if (exact) return exact;

  const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(`${baseLang}-`));
  if (prefixMatch) return prefixMatch;

  // Fallback Marathi -> Hindi Devanagari if device has no mr-IN voice
  if (baseLang === "mr") {
    const hindiFallback = voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
    if (hindiFallback) return hindiFallback;
  }

  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? null;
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
  utterance.rate = 1;

  const voices = window.speechSynthesis.getVoices();
  const voice = pickBestVoice(voices, lang);
  if (voice) {
    utterance.voice = voice;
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
