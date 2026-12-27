import type { Language } from "../lib/explain.ts";

/** Localised controls for the optional word-card path. */
export const USE_CARDS = {
  en: "Use word cards",
  hi: "शब्द कार्ड से जवाब दें",
  ta: "சொல் அட்டைகளைப் பயன்படுத்தவும்",
  te: "పదాల కార్డులతో సమాధానం ఇవ్వండి",
  ml: "വാക്ക് കാർഡുകൾ ഉപയോഗിക്കുക",
} satisfies Record<Language, string>;

export const TAP_IN_ORDER = {
  en: "Tap words in order",
  hi: "शब्दों को क्रम से चुनें",
  ta: "சொற்களை வரிசையாகத் தொடவும்",
  te: "పదాలను వరుసగా ఎంచుకోండి",
  ml: "വാക്കുകൾ ക്രമത്തിൽ തൊടുക",
} satisfies Record<Language, string>;
