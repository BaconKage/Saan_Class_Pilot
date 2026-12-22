/**
 * The few fixed words the app itself puts on a slide, in the lesson's language.
 * Bilingual lessons use English here. Have a native speaker check a language before selling in it.
 */
export interface SlideWords {
  terms: string;
  activity: (minutes: number) => string;
  minutes: string;
  timeUp: string;
  start: string;
  pause: string;
  resume: string;
  problem: string;
  openSim: string;
  repeats: string;
}

const EN: SlideWords = {
  terms: "Words to remember", activity: (n) => `${n} minute activity`, minutes: "minutes", timeUp: "Time's up",
  start: "Start", pause: "Pause", resume: "Resume", problem: "Problem",
  openSim: "Open the simulation", repeats: "Back to step 1: the cycle repeats",
};

const WORDS: Record<string, SlideWords> = {
  Hindi: {
    terms: "याद रखने योग्य शब्द", activity: (n) => `${n} मिनट की गतिविधि`, minutes: "मिनट", timeUp: "समय समाप्त",
    start: "शुरू करें", pause: "रोकें", resume: "जारी रखें", problem: "प्रश्न",
    openSim: "सिमुलेशन खोलें", repeats: "फिर चरण 1 से: चक्र चलता रहता है",
  },
  Marathi: {
    terms: "लक्षात ठेवण्याचे शब्द", activity: (n) => `${n} मिनिटांची कृती`, minutes: "मिनिटे", timeUp: "वेळ संपली",
    start: "सुरू करा", pause: "थांबवा", resume: "पुढे सुरू ठेवा", problem: "प्रश्न",
    openSim: "सिम्युलेशन उघडा", repeats: "पुन्हा पायरी 1 पासून: चक्र सुरू राहते",
  },
  Bengali: {
    terms: "মনে রাখার শব্দ", activity: (n) => `${n} মিনিটের কাজ`, minutes: "মিনিট", timeUp: "সময় শেষ",
    start: "শুরু করুন", pause: "থামান", resume: "আবার চালু করুন", problem: "প্রশ্ন",
    openSim: "সিমুলেশন খুলুন", repeats: "আবার ধাপ 1 থেকে: চক্র চলতে থাকে",
  },
  Gujarati: {
    terms: "યાદ રાખવાના શબ્દો", activity: (n) => `${n} મિનિટની પ્રવૃત્તિ`, minutes: "મિનિટ", timeUp: "સમય પૂરો",
    start: "શરૂ કરો", pause: "અટકાવો", resume: "ચાલુ રાખો", problem: "પ્રશ્ન",
    openSim: "સિમ્યુલેશન ખોલો", repeats: "ફરી પગલું 1 થી: ચક્ર ચાલુ રહે છે",
  },
  Tamil: {
    terms: "நினைவில் கொள்ள வேண்டிய சொற்கள்", activity: (n) => `${n} நிமிடச் செயல்பாடு`, minutes: "நிமிடங்கள்", timeUp: "நேரம் முடிந்தது",
    start: "தொடங்கு", pause: "நிறுத்து", resume: "தொடர்", problem: "வினா",
    openSim: "உருவகப்படுத்துதலைத் திற", repeats: "மீண்டும் படி 1: சுழற்சி தொடர்கிறது",
  },
  Telugu: {
    terms: "గుర్తుంచుకోవాల్సిన పదాలు", activity: (n) => `${n} నిమిషాల కృత్యం`, minutes: "నిమిషాలు", timeUp: "సమయం ముగిసింది",
    start: "ప్రారంభించు", pause: "ఆపు", resume: "కొనసాగించు", problem: "ప్రశ్న",
    openSim: "సిమ్యులేషన్ తెరవండి", repeats: "మళ్లీ దశ 1 నుండి: చక్రం కొనసాగుతుంది",
  },
  Kannada: {
    terms: "ನೆನಪಿಡಬೇಕಾದ ಪದಗಳು", activity: (n) => `${n} ನಿಮಿಷಗಳ ಚಟುವಟಿಕೆ`, minutes: "ನಿಮಿಷಗಳು", timeUp: "ಸಮಯ ಮುಗಿಯಿತು",
    start: "ಪ್ರಾರಂಭಿಸಿ", pause: "ನಿಲ್ಲಿಸಿ", resume: "ಮುಂದುವರಿಸಿ", problem: "ಪ್ರಶ್ನೆ",
    openSim: "ಸಿಮ್ಯುಲೇಶನ್ ತೆರೆಯಿರಿ", repeats: "ಮತ್ತೆ ಹಂತ 1 ರಿಂದ: ಚಕ್ರ ಮುಂದುವರಿಯುತ್ತದೆ",
  },
  Malayalam: {
    terms: "ഓർത്തിരിക്കേണ്ട വാക്കുകൾ", activity: (n) => `${n} മിനിറ്റ് പ്രവർത്തനം`, minutes: "മിനിറ്റ്", timeUp: "സമയം കഴിഞ്ഞു",
    start: "തുടങ്ങുക", pause: "നിർത്തുക", resume: "തുടരുക", problem: "ചോദ്യം",
    openSim: "സിമുലേഷൻ തുറക്കുക", repeats: "വീണ്ടും ഘട്ടം 1 മുതൽ: ചക്രം തുടരുന്നു",
  },
};

export function slideWords(language?: string): SlideWords {
  return WORDS[language ?? ""] ?? EN;
}
