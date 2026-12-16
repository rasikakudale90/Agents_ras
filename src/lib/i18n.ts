export type AppLanguage = "en" | "hi" | "mr" | "hinglish" | "minglish";

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: AppLanguage;
  shortLabel: string;
  label: string;
}> = [
  { code: "en", shortLabel: "EN", label: "English" },
  { code: "hi", shortLabel: "हिंदी", label: "हिंदी (Hindi)" },
  { code: "mr", shortLabel: "मराठी", label: "मराठी (Marathi)" },
  { code: "hinglish", shortLabel: "Hinglish", label: "Hinglish" },
  { code: "minglish", shortLabel: "Minglish", label: "Minglish" },
];

export interface UiStrings {
  navTasks: string;
  navAgent: string;
  topTasks: string;
  topAssistant: string;
  modeClassic: string;
  modeAgentic: string;
  aiAgentLabel: string;
  classicHeading: string;
  addTask: string;
  searchTasksPlaceholder: string;
  noTasksTitle: string;
  noTasksBody: string;
  agentWelcomePrefix: string;
  agentWelcomeHighlight: string;
  agentWelcomeSubtitle: string;
  composerPlaceholder: string;
  composerHint: string;
  chatHistory: string;
  newChat: string;
  searchChatsPlaceholder: string;
  quickTiles: {
    addLabel: string;
    addPrompt: string;
    pendingLabel: string;
    pendingPrompt: string;
    findLabel: string;
    findPrompt: string;
    priorityLabel: string;
    priorityPrompt: string;
  };
}

export const UI_STRINGS: Record<AppLanguage, UiStrings> = {
  en: {
    navTasks: "Tasks",
    navAgent: "Agent",
    topTasks: "Tasks",
    topAssistant: "Assistant",
    modeClassic: "Classic Mode",
    modeAgentic: "Agentic Mode",
    aiAgentLabel: "AI Agent",
    classicHeading: "Your tasks",
    addTask: "Add Task",
    searchTasksPlaceholder: "Search tasks by title or notes...",
    noTasksTitle: "No tasks yet",
    noTasksBody: "Add your first task to start organizing what matters today.",
    agentWelcomePrefix: "How can I help with ",
    agentWelcomeHighlight: "your tasks",
    agentWelcomeSubtitle:
      "Add, search, update, or complete tasks in English, Hindi, Marathi, Hinglish, or Minglish.",
    composerPlaceholder: "Tell me what you need to get done...",
    composerHint: "Enter to send · Shift+Enter for new line",
    chatHistory: "Chat history",
    newChat: "New Chat",
    searchChatsPlaceholder: "search...",
    quickTiles: {
      addLabel: "Add a task",
      addPrompt: "Add a task: ",
      pendingLabel: "Show pending tasks",
      pendingPrompt: "Show my pending tasks",
      findLabel: "Find a task",
      findPrompt: "Find tasks matching ",
      priorityLabel: "Show high-priority tasks",
      priorityPrompt: "Show my high-priority tasks",
    },
  },
  hi: {
    navTasks: "कार्य",
    navAgent: "सहायक",
    topTasks: "कार्य",
    topAssistant: "सहायक",
    modeClassic: "क्लासिक मोड",
    modeAgentic: "एजेंट मोड",
    aiAgentLabel: "AI एजेंट",
    classicHeading: "आपके कार्य",
    addTask: "कार्य जोड़ें",
    searchTasksPlaceholder: "शीर्षक या नोट्स से कार्य खोजें...",
    noTasksTitle: "अभी कोई कार्य नहीं",
    noTasksBody: "आज के ज़रूरी काम व्यवस्थित करने के लिए अपना पहला कार्य जोड़ें।",
    agentWelcomePrefix: "मैं आपके ",
    agentWelcomeHighlight: "कार्यों में कैसे मदद करूँ",
    agentWelcomeSubtitle:
      "हिंदी, मराठी, English, Hinglish या Minglish में कार्य जोड़ें, खोजें या पूरा करें।",
    composerPlaceholder: "बताइए आपको क्या काम पूरा करना है...",
    composerHint: "भेजने के लिए Enter · नई लाइन के लिए Shift+Enter",
    chatHistory: "चैट इतिहास",
    newChat: "नई चैट",
    searchChatsPlaceholder: "खोजें...",
    quickTiles: {
      addLabel: "नया कार्य जोड़ें",
      addPrompt: "एक नया कार्य जोड़ें: ",
      pendingLabel: "बाकी कार्य दिखाएं",
      pendingPrompt: "मेरे सभी बाकी कार्य दिखाओ",
      findLabel: "कार्य खोजें",
      findPrompt: "इस नाम का कार्य खोजें: ",
      priorityLabel: "उच्च प्राथमिकता कार्य",
      priorityPrompt: "मेरी उच्च प्राथमिकता वाले कार्य दिखाओ",
    },
  },
  mr: {
    navTasks: "कामे",
    navAgent: "सहाय्यक",
    topTasks: "कामे",
    topAssistant: "सहाय्यक",
    modeClassic: "क्लासिक मोड",
    modeAgentic: "एजंट मोड",
    aiAgentLabel: "AI एजंट",
    classicHeading: "तुमची कामे",
    addTask: "काम जोडा",
    searchTasksPlaceholder: "शीर्षक किंवा टिपांनुसार कामे शोधा...",
    noTasksTitle: "अजून कोणतेही काम नाही",
    noTasksBody: "आजची महत्त्वाची कामे नियोजित करण्यासाठी तुमचे पहिले काम जोडा.",
    agentWelcomePrefix: "मी तुमच्या ",
    agentWelcomeHighlight: "कामांमध्ये कशी मदत करू",
    agentWelcomeSubtitle:
      "मराठी, हिंदी, English, Hinglish किंवा Minglish मध्ये कामे जोडा, शोधा किंवा पूर्ण करा.",
    composerPlaceholder: "तुम्हाला कोणते काम पूर्ण करायचे आहे ते सांगा...",
    composerHint: "पाठवण्यासाठी Enter · नवीन ओळीसाठी Shift+Enter",
    chatHistory: "चॅट इतिहास",
    newChat: "नवीन चॅट",
    searchChatsPlaceholder: "शोधा...",
    quickTiles: {
      addLabel: "नवीन काम जोडा",
      addPrompt: "एक नवीन काम जोडा: ",
      pendingLabel: "प्रलंबित कामे दाखवा",
      pendingPrompt: "माझी सर्व प्रलंबित कामे दाखवा",
      findLabel: "काम शोधा",
      findPrompt: "हे काम शोधा: ",
      priorityLabel: "उच्च प्राधान्य कामे",
      priorityPrompt: "माझी उच्च प्राधान्याची कामे दाखवा",
    },
  },
  hinglish: {
    navTasks: "Tasks",
    navAgent: "Agent",
    topTasks: "Tasks",
    topAssistant: "Assistant",
    modeClassic: "Classic Mode",
    modeAgentic: "Agentic Mode",
    aiAgentLabel: "AI Agent",
    classicHeading: "Aapke tasks",
    addTask: "Task Add Karein",
    searchTasksPlaceholder: "Title ya notes se tasks search karein...",
    noTasksTitle: "Abhi koi task nahi hai",
    noTasksBody: "Aaj ke zaroori kaam organize karne ke liye apna pehla task add karein.",
    agentWelcomePrefix: "Main aapke ",
    agentWelcomeHighlight: "tasks mein kaise madad karun",
    agentWelcomeSubtitle:
      "English, Hindi, Marathi, Hinglish ya Minglish mein tasks add, search ya complete karein.",
    composerPlaceholder: "Bataiye aapko kya kaam complete karna hai...",
    composerHint: "Send ke liye Enter · New line ke liye Shift+Enter",
    chatHistory: "Chat history",
    newChat: "New Chat",
    searchChatsPlaceholder: "search karein...",
    quickTiles: {
      addLabel: "Naya task add karein",
      addPrompt: "Ek task add karo: ",
      pendingLabel: "Pending tasks dikhao",
      pendingPrompt: "Mere saare pending tasks dikhao",
      findLabel: "Task dhoondho",
      findPrompt: "Ye task search karo: ",
      priorityLabel: "High-priority tasks",
      priorityPrompt: "Mere high-priority tasks dikhao",
    },
  },
  minglish: {
    navTasks: "Tasks",
    navAgent: "Agent",
    topTasks: "Tasks",
    topAssistant: "Assistant",
    modeClassic: "Classic Mode",
    modeAgentic: "Agentic Mode",
    aiAgentLabel: "AI Agent",
    classicHeading: "Tumchi tasks",
    addTask: "Task Add Kara",
    searchTasksPlaceholder: "Title kinva notes varun tasks shodha...",
    noTasksTitle: "Ajun ekahi task nahi",
    noTasksBody: "Aajchi mahattvachi kaame plan karnyasathi pahila task add kara.",
    agentWelcomePrefix: "Mi tumchya ",
    agentWelcomeHighlight: "tasks madhe kashi madat karu",
    agentWelcomeSubtitle:
      "English, Hindi, Marathi, Hinglish kinva Minglish madhe tasks add, search kinva complete kara.",
    composerPlaceholder: "Tumhala kay kaam purna karayche aahe te sanga...",
    composerHint: "Pathavnyasathi Enter · Navin olishi Shift+Enter",
    chatHistory: "Chat history",
    newChat: "New Chat",
    searchChatsPlaceholder: "shodha...",
    quickTiles: {
      addLabel: "Navin task add kara",
      addPrompt: "Ek navin task add kar: ",
      pendingLabel: "Pending tasks dakhva",
      pendingPrompt: "Majhi sarva pending tasks dakhav",
      findLabel: "Task shodha",
      findPrompt: "Ha task shodh: ",
      priorityLabel: "High-priority tasks",
      priorityPrompt: "Majhi high-priority tasks dakhav",
    },
  },
};
