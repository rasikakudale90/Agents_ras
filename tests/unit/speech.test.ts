import { describe, expect, it } from "vitest";
import {
  detectSpeechLang,
  getRecognitionLang,
  parseClassicVoiceCommand,
  pickBestVoice,
} from "@/lib/speech";

function makeVoice(name: string, lang: string, localService = true): SpeechSynthesisVoice {
  return {
    name,
    lang,
    voiceURI: `${name}-${lang}`,
    localService,
    default: false,
  } as SpeechSynthesisVoice;
}

describe("Multilingual speech language detection & voice ranking", () => {
  it("detects Hindi Devanagari", () => {
    expect(detectSpeechLang("मेरे सभी बाकी कार्य दिखाओ", "hi")).toBe("hi-IN");
  });

  it("detects Marathi Devanagari", () => {
    expect(detectSpeechLang("तुमची कामे पूर्ण करा", "mr")).toBe("mr-IN");
    expect(detectSpeechLang("माझी कामे दाखवा", "en")).toBe("mr-IN");
  });

  it("uses en-IN for English, Hinglish, and Minglish", () => {
    expect(detectSpeechLang("Buy groceries at 8pm", "en")).toBe("en-IN");
    expect(detectSpeechLang("Suresh sir ke sath dinner at 8pm", "hinglish")).toBe("en-IN");
    expect(detectSpeechLang("Majhi sarva pending tasks dakhav", "minglish")).toBe("en-IN");
  });

  it("prioritizes natural Indian voices over generic desktop voices", () => {
    const voices = [
      makeVoice("Microsoft David", "en-US", true),
      makeVoice("Microsoft Ravi", "en-IN", true),
      makeVoice("Microsoft Neerja Online (Natural)", "en-IN", false),
    ];
    const picked = pickBestVoice(voices, "en-IN");
    expect(picked?.name).toBe("Microsoft Neerja Online (Natural)");
  });

  it("respects manually selected preferredVoiceURI", () => {
    const voices = [
      makeVoice("Microsoft Neerja Online (Natural)", "en-IN", false),
      makeVoice("Google हिन्दी", "hi-IN", false),
    ];
    const picked = pickBestVoice(voices, "en-IN", "Google हिन्दी-hi-IN");
    expect(picked?.name).toBe("Google हिन्दी");
  });

  it("maps workspace languages to SpeechRecognition locales", () => {
    expect(getRecognitionLang("en")).toBe("en-IN");
    expect(getRecognitionLang("hi")).toBe("hi-IN");
    expect(getRecognitionLang("mr")).toBe("mr-IN");
    expect(getRecognitionLang("hinglish")).toBe("en-IN");
    expect(getRecognitionLang("minglish")).toBe("en-IN");
  });

  it("parses Classic mode voice commands deterministically", () => {
    expect(parseClassicVoiceCommand("show pending tasks")).toEqual({
      type: "filter",
      status: "pending",
    });
    expect(parseClassicVoiceCommand("बाकी कामे दाखवा")).toEqual({
      type: "filter",
      status: "pending",
    });
    expect(parseClassicVoiceCommand("search release notes")).toEqual({
      type: "search",
      query: "release notes",
    });
    expect(parseClassicVoiceCommand("Add a task to buy milk with high priority")).toEqual({
      type: "create",
      title: "buy milk",
      priority: "HIGH",
    });
  });
});
