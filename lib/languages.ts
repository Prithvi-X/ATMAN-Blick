import type { LanguageCode } from "./types";

export type LanguageOption = {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  bcp47: string;
  placeholder: string;
  starters: string[];
};

export const LANGUAGES: LanguageOption[] = [
  {
    code: "en",
    nativeName: "English",
    englishName: "English",
    bcp47: "en-IN",
    placeholder: "Type it as it comes. Messy is fine — English, हिंदी, or Hinglish.",
    starters: [
      "I said yes again when I meant no.",
      "I have been busy all day and still feel like I did nothing.",
    ],
  },
  {
    code: "hinglish",
    nativeName: "Hinglish",
    englishName: "Hinglish",
    bcp47: "hi-IN",
    placeholder: "Jo mann mein hai likho — messy is fine.",
    starters: [
      "Kal presentation hai, par main aaj bhi scroll kar raha hoon.",
      "Main sabko manage kar raha hoon, par khud ko miss kar raha hoon.",
    ],
  },
  {
    code: "hi",
    nativeName: "हिंदी",
    englishName: "Hindi",
    bcp47: "hi-IN",
    placeholder: "जैसा मन में आए लिखें — बिखरा हुआ भी ठीक है।",
    starters: [
      "मैं सबको खुश रखने में खुद को भूल रहा हूँ।",
      "आज दिन भर काम किया, फिर भी लग रहा है कुछ किया ही नहीं।",
    ],
  },
  {
    code: "bn",
    nativeName: "বাংলা",
    englishName: "Bengali",
    bcp47: "bn-IN",
    placeholder: "যা মনে আসে লিখুন — এলোমেলো হলেও চলবে।",
    starters: [
      "আমি সবাইকে খুশি রাখতে গিয়ে নিজেকে হারিয়ে ফেলছি।",
      "কালকের কাজ নিয়ে ভাবছি, কিন্তু আজ কিছুই শুরু করতে পারছি না।",
    ],
  },
  {
    code: "ta",
    nativeName: "தமிழ்",
    englishName: "Tamil",
    bcp47: "ta-IN",
    placeholder: "மனதில் வருவதை எழுதுங்கள் — குழப்பமாக இருந்தாலும் பரவாயில்லை.",
    starters: [
      "எல்லோரையும் சந்தோஷப்படுத்துவதில் நானே என்னை மறந்து போகிறேன்.",
      "நாளை வேலை இருக்கிறது, ஆனால் இன்று எதையும் தொடத் தோன்றவில்லை.",
    ],
  },
  {
    code: "te",
    nativeName: "తెలుగు",
    englishName: "Telugu",
    bcp47: "te-IN",
    placeholder: "మనసులో ఉన్నది రాయండి — గందరగోళంగా ఉన్నా పర్వాలేదు.",
    starters: [
      "అందరినీ సంతోషపెట్టడంలో నేను నన్ను మర్చిపోతున్నాను.",
      "రేపటి పని గురించి ఆలోచిస్తున్నాను, కానీ ఈరోజు మొదలుపెట్టలేకపోతున్నాను.",
    ],
  },
  {
    code: "mr",
    nativeName: "मराठी",
    englishName: "Marathi",
    bcp47: "mr-IN",
    placeholder: "मनात येईल तसं लिहा — अस्ताव्यस्त असलं तरी चालेल.",
    starters: [
      "सगळ्यांना आनंदी ठेवताना मी स्वतःला विसरत चाललो आहे.",
      "उद्याच्या कामाचा विचार करतोय, पण आज काहीच सुरू होत नाही.",
    ],
  },
  {
    code: "gu",
    nativeName: "ગુજરાતી",
    englishName: "Gujarati",
    bcp47: "gu-IN",
    placeholder: "મનમાં આવે તે લખો — અવ્યવસ્થિત હોય તો પણ ચાલશે.",
    starters: [
      "બધાને ખુશ રાખવામાં હું મને ભૂલી જઈ રહ્યો છું.",
      "કાલના કામનો વિચાર કરું છું, પણ આજે કંઈ શરૂ થતું નથી.",
    ],
  },
  {
    code: "kn",
    nativeName: "ಕನ್ನಡ",
    englishName: "Kannada",
    bcp47: "kn-IN",
    placeholder: "ಮನಸ್ಸಿಗೆ ಬಂದದ್ದನ್ನು ಬರೆಯಿರಿ — ಗೊಂದಲವಿದ್ದರೂ ಪರವಾಗಿಲ್ಲ.",
    starters: [
      "ಎಲ್ಲರನ್ನೂ ಖುಷಿಪಡಿಸುವಲ್ಲಿ ನಾನೇ ನನ್ನನ್ನು ಮರೆಯುತ್ತಿದ್ದೇನೆ.",
      "ನಾಳೆಯ ಕೆಲಸದ ಬಗ್ಗೆ ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ, ಆದರೆ ಇಂದು ಏನೂ ಶುರುವಾಗುತ್ತಿಲ್ಲ.",
    ],
  },
  {
    code: "ml",
    nativeName: "മലയാളം",
    englishName: "Malayalam",
    bcp47: "ml-IN",
    placeholder: "മനസ്സിൽ വരുന്നത് എഴുതൂ — ആശയക്കുഴപ്പമുണ്ടെങ്കിലും കുഴപ്പമില്ല.",
    starters: [
      "എല്ലാവരെയും സന്തോഷിപ്പിക്കാൻ ശ്രമിക്കുമ്പോൾ ഞാൻ എന്നെത്തന്നെ മറക്കുന്നു.",
      "നാളത്തെ ജോലിയെക്കുറിച്ച് ആലോചിക്കുന്നു, പക്ഷേ ഇന്ന് ഒന്നും തുടങ്ങുന്നില്ല.",
    ],
  },
  {
    code: "pa",
    nativeName: "ਪੰਜਾਬੀ",
    englishName: "Punjabi",
    bcp47: "pa-IN",
    placeholder: "ਜੋ ਮਨ ਵਿੱਚ ਆਵੇ ਲਿਖੋ — ਖਿੰਡਿਆ ਹੋਇਆ ਵੀ ਠੀਕ ਹੈ।",
    starters: [
      "ਸਭ ਨੂੰ ਖੁਸ਼ ਰੱਖਣ ਵਿੱਚ ਮੈਂ ਆਪਣੇ ਆਪ ਨੂੰ ਭੁੱਲ ਰਿਹਾ ਹਾਂ।",
      "ਕੱਲ੍ਹ ਦੇ ਕੰਮ ਬਾਰੇ ਸੋਚਦਾ ਹਾਂ, ਪਰ ਅੱਜ ਕੁਝ ਵੀ ਸ਼ੁਰੂ ਨਹੀਂ ਹੁੰਦਾ।",
    ],
  },
  {
    code: "or",
    nativeName: "ଓଡ଼ିଆ",
    englishName: "Odia",
    bcp47: "od-IN",
    placeholder: "ମନରେ ଯାହା ଆସେ ଲେଖନ୍ତୁ — ଅସଂଗଠିତ ହେଲେ ମଧ୍ୟ ଚଳିବ।",
    starters: [
      "ସମସ୍ତଙ୍କୁ ଖୁସି ରଖିବାକୁ ଯାଇ ମୁଁ ନିଜକୁ ଭୁଲି ଯାଉଛି।",
      "କାଲିର କାମ ବିଷୟରେ ଭାବୁଛି, କିନ୍ତୁ ଆଜି କିଛି ଆରମ୍ଭ ହେଉନାହିଁ।",
    ],
  },
];

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code);

const LANGUAGE_MAP = new Map(LANGUAGES.map((language) => [language.code, language]));

export function getLanguage(code: LanguageCode): LanguageOption {
  return LANGUAGE_MAP.get(code) ?? LANGUAGES[0];
}

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === "string" && LANGUAGE_MAP.has(value as LanguageCode);
}
