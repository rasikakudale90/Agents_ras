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

/* -------------------------------------------------------------------------- */
/* Multilingual Voice Input (Web Speech API SpeechRecognition)                */
/* -------------------------------------------------------------------------- */

interface BrowserSpeechRecognitionAlternative {
  readonly transcript: string;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionResultList {
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionResult;
}

interface BrowserSpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognitionErrorEvent {
  readonly error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isVoiceInputSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function getRecognitionLang(preferredLanguage: AppLanguage = "en"): string {
  switch (preferredLanguage) {
    case "hi":
      return "hi-IN";
    case "mr":
      return "mr-IN";
    case "hinglish":
    case "minglish":
    case "en":
    default:
      return "en-IN";
  }
}

export type ClassicVoiceCommand =
  | { type: "filter"; status: "all" | "pending" | "completed" }
  | { type: "search"; query: string }
  | { type: "create"; title: string; priority?: "LOW" | "MEDIUM" | "HIGH" };

export function parseClassicVoiceCommand(transcript: string): ClassicVoiceCommand {
  const cleaned = transcript.trim();
  const lower = cleaned.toLowerCase();

  if (
    /^(show\s+)?(all\s+tasks|all)$/.test(lower) ||
    /^(सभी\s+कार्य|सर्व\s+कामे)\s*(दिखाओ|दाखवा)?$/.test(cleaned)
  ) {
    return { type: "filter", status: "all" };
  }

  if (
    /^(show\s+)?(pending\s+tasks|pending|incomplete\s+tasks)$/.test(lower) ||
    /^(बाकी|प्रलंबित)\s*(कार्य|कामे)?\s*(दिखाओ|दाखवा)?$/.test(cleaned)
  ) {
    return { type: "filter", status: "pending" };
  }

  if (
    /^(show\s+)?(completed\s+tasks|completed|done\s+tasks)$/.test(lower) ||
    /^(पूर्ण)\s*(कार्य|कामे)?\s*(दिखाओ|दाखवा)?$/.test(cleaned)
  ) {
    return { type: "filter", status: "completed" };
  }

  const searchMatch = cleaned.match(/^(?:search|find)\s+(?:for\s+)?(.+)$/i);
  if (searchMatch && searchMatch[1]?.trim()) {
    return { type: "search", query: searchMatch[1].trim() };
  }

  let priority: "LOW" | "MEDIUM" | "HIGH" | undefined;
  let title = cleaned;

  if (/\bhigh\s+priority\b/i.test(title)) {
    priority = "HIGH";
    title = title.replace(/\b(?:with\s+)?high\s+priority\b/gi, "").trim();
  } else if (/\blow\s+priority\b/i.test(title)) {
    priority = "LOW";
    title = title.replace(/\b(?:with\s+)?low\s+priority\b/gi, "").trim();
  }

  title = title.replace(/^(?:add\s+(?:a\s+)?task(?:\s+to)?|create\s+(?:a\s+)?task(?:\s+to)?)\s+/i, "").trim();
  if (!title) title = cleaned;

  return { type: "create", title, priority };
}

function mapRecognitionError(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Please allow mic access in your browser.";
    case "no-speech":
      return "No speech detected. Please try speaking again.";
    case "audio-capture":
      return "No microphone was found on this device.";
    case "network":
      return "Voice recognition needs an active internet connection in this browser.";
    default:
      return "Voice input could not be completed. Please try again.";
  }
}

export interface VoiceInputSession {
  stop: () => void;
  abort: () => void;
}

export function startVoiceInput(options: {
  preferredLanguage?: AppLanguage;
  onStart?: () => void;
  onTranscript: (transcript: string, isFinal: boolean) => void;
  onError?: (message: string) => void;
  onEnd?: () => void;
}): VoiceInputSession | null {
  const Recognition = getSpeechRecognitionConstructor();
  if (!Recognition) {
    options.onError?.("Voice input is not supported in this browser.");
    return null;
  }

  stopSpeaking();

  const recognition = new Recognition();
  recognition.lang = getRecognitionLang(options.preferredLanguage ?? "en");
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    options.onEnd?.();
  };

  recognition.onstart = () => {
    options.onStart?.();
  };

  recognition.onresult = (event) => {
    let combined = "";
    let hasFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      if (!result) continue;
      if (result.isFinal) hasFinal = true;
      const alt = result[0];
      if (alt?.transcript) {
        combined += alt.transcript;
      }
    }
    const text = combined.trim();
    if (text) {
      options.onTranscript(text, hasFinal);
    }
  };

  recognition.onerror = (event) => {
    if (event.error !== "aborted") {
      options.onError?.(mapRecognitionError(event.error));
    }
    finish();
  };

  recognition.onend = () => {
    finish();
  };

  try {
    recognition.start();
  } catch {
    options.onError?.("Could not start microphone listening.");
    finish();
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        finish();
      }
    },
    abort: () => {
      try {
        recognition.abort();
      } catch {
        finish();
      }
    },
  };
}
