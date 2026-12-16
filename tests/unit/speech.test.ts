import { describe, expect, it } from "vitest";
import { detectSpeechLang } from "@/lib/speech";

describe("Multilingual speech language detection", () => {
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
});
