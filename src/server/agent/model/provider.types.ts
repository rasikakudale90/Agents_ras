import type { LanguageModel } from "ai";

export type SupportedProvider = "google";

export interface ConfiguredModel {
  readonly provider: SupportedProvider;
  readonly modelId: string;
  readonly model: LanguageModel;
}
