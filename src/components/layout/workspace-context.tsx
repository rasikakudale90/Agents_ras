"use client";

import * as React from "react";
import { UI_STRINGS, type AppLanguage, type UiStrings } from "@/lib/i18n";

export interface WorkspaceUser {
  id: string;
  name: string;
  email: string;
}

interface WorkspaceContextValue {
  appTimezone: string;
  agentAvailable: boolean;
  currentUser: WorkspaceUser | null;
  agentEnabled: boolean;
  setAgentEnabled: (enabled: boolean) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  preferredVoiceURI: string;
  setPreferredVoiceURI: (uri: string) => void;
  t: UiStrings;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  mobileHistoryOpen: boolean;
  setMobileHistoryOpen: (open: boolean) => void;
}

const WorkspaceContext = React.createContext<WorkspaceContextValue | null>(null);

const AGENT_ENABLED_STORAGE_KEY = "agentic_todo_agent_enabled";
const LANGUAGE_STORAGE_KEY = "agentic_todo_language";
const VOICE_URI_STORAGE_KEY = "agentic_todo_voice_uri";
const VALID_LANGUAGES: ReadonlySet<string> = new Set(["en", "hi", "mr", "hinglish", "minglish"]);

export function WorkspaceProvider({
  appTimezone,
  agentAvailable,
  currentUser = null,
  children,
}: {
  appTimezone: string;
  agentAvailable: boolean;
  currentUser?: WorkspaceUser | null;
  children: React.ReactNode;
}) {
  const [agentEnabled, setAgentEnabledState] = React.useState<boolean>(true);
  const [language, setLanguageState] = React.useState<AppLanguage>("en");
  const [preferredVoiceURI, setPreferredVoiceURIState] = React.useState<string>("");
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(AGENT_ENABLED_STORAGE_KEY);
      if (saved === "false") {
        setAgentEnabledState(false);
      } else if (saved === "true") {
        setAgentEnabledState(true);
      }
      const savedLang = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (savedLang && VALID_LANGUAGES.has(savedLang)) {
        setLanguageState(savedLang as AppLanguage);
      }
      const savedVoice = window.localStorage.getItem(VOICE_URI_STORAGE_KEY);
      if (savedVoice) {
        setPreferredVoiceURIState(savedVoice);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const setAgentEnabled = React.useCallback((enabled: boolean) => {
    setAgentEnabledState(enabled);
    try {
      window.localStorage.setItem(AGENT_ENABLED_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLanguage = React.useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setPreferredVoiceURI = React.useCallback((uri: string) => {
    setPreferredVoiceURIState(uri);
    try {
      window.localStorage.setItem(VOICE_URI_STORAGE_KEY, uri);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        appTimezone,
        agentAvailable,
        currentUser,
        agentEnabled,
        setAgentEnabled,
        language,
        setLanguage,
        preferredVoiceURI,
        setPreferredVoiceURI,
        t: UI_STRINGS[language],
        settingsOpen,
        setSettingsOpen,
        mobileHistoryOpen,
        setMobileHistoryOpen,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = React.useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider.");
  }
  return ctx;
}
