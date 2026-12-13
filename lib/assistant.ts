export type Language = "English" | "తెలుగు" | "हिन्दी";
export const guide = {
  English: {
    hello:
      "Welcome to MAHI. What would you like to understand about dental care?",
    topics: [
      "Root canals",
      "Book a visit",
      "Urgent symptoms",
      "Clinic information",
    ],
    canal:
      "A root canal treats damaged or infected tissue inside a tooth. The dentist cleans and seals the canals and restores the tooth. A dental examination helps determine whether it is suitable.",
    book: "Open Book Appointment, sign in by email, and choose a dentist and an available time. You can reschedule or cancel a future visit in your portal.",
    emergency:
      "Trouble breathing or swallowing, rapidly increasing mouth or neck swelling, or uncontrolled heavy bleeding needs emergency care now. In India, call 112. For severe tooth pain, a knocked-out permanent tooth or spreading swelling, contact an urgent dentist today.",
    urgent:
      "Seek urgent dental care today for severe pain, a knocked-out permanent tooth or spreading swelling. If breathing or swallowing is difficult or bleeding will not stop, call emergency services now (112 in India).",
    clinic:
      "The clinic directory lists published contact details, dentists and hours. Details appear when the clinic publishes them.",
    fallback:
      "I can guide you through treatments, bookings and urgent care. Choose a topic below or browse the treatment library for a specific procedure.",
    limit:
      "A dentist needs to examine you to make a diagnosis or recommend medication.",
    send: "Send",
    placeholder: "Ask a general dental question…",
    privacy: "Keep names and personal health details out of your question.",
  },
  తెలుగు: {
    hello: "మహి డెంటల్ సహాయకుడికి స్వాగతం. ఏ విషయం గురించి తెలుసుకోవాలనుకుంటున్నారు?",
    topics: ["రూట్ కెనాల్", "అపాయింట్‌మెంట్", "అత్యవసర లక్షణాలు", "క్లినిక్ వివరాలు"],
    canal:
      "పంటి లోపల ఉన్న కణజాలం దెబ్బతిన్నప్పుడు లేదా ఇన్‌ఫెక్షన్ వచ్చినప్పుడు రూట్ కెనాల్ చికిత్స ఉపయోగపడవచ్చు. దంతవైద్యుడు లోపలి నాళాలను శుభ్రం చేసి మూసి, పంటిని పునరుద్ధరిస్తారు.",
    book: "Book Appointment తెరిచి ఇమెయిల్ ద్వారా సైన్ ఇన్ చేయండి. వైద్యుడిని, అందుబాటులో ఉన్న సమయాన్ని ఎంచుకోండి. భవిష్యత్ అపాయింట్‌మెంట్‌ను పోర్టల్‌లో మార్చవచ్చు లేదా రద్దు చేయవచ్చు.",
    emergency:
      "శ్వాస లేదా మింగడంలో ఇబ్బంది, మెడ లేదా నోటిలో వేగంగా పెరుగుతున్న వాపు, ఆగని తీవ్రమైన రక్తస్రావం ఉంటే వెంటనే అత్యవసర వైద్యం పొందండి. భారతదేశంలో 112కి కాల్ చేయండి. తీవ్రమైన పంటి నొప్పి లేదా ఊడిపోయిన శాశ్వత పంటికి ఈరోజే దంతవైద్యుడిని సంప్రదించండి.",
    urgent:
      "తీవ్రమైన పంటి నొప్పి, పెరుగుతున్న వాపు లేదా ఊడిపోయిన శాశ్వత పంటికి ఈరోజే అత్యవసర దంతవైద్యం పొందండి. శ్వాస లేదా మింగడంలో ఇబ్బంది ఉంటే వెంటనే 112కి కాల్ చేయండి.",
    clinic: "క్లినిక్ ప్రచురించిన చిరునామా, వైద్యుల వివరాలు, పని గంటలు క్లినిక్ డైరెక్టరీలో చూడవచ్చు.",
    fallback:
      "క్రింద ఉన్న అంశాల్లో ఒకటి ఎంచుకోండి. చికిత్స గురించి తెలుసుకోవడానికి Treatment Library తెరవండి.",
    limit: "రోగ నిర్ధారణకు లేదా మందుల సలహాకు దంతవైద్యుని పరీక్ష అవసరం.",
    send: "పంపండి",
    placeholder: "మీ సాధారణ దంత ప్రశ్న అడగండి…",
    privacy: "మీ పేరు లేదా వ్యక్తిగత వైద్య వివరాలు పంపవద్దు.",
  },
  हिन्दी: {
    hello:
      "माही डेंटल सहायक में आपका स्वागत है। आप दाँतों की देखभाल के बारे में क्या जानना चाहते हैं?",
    topics: ["रूट कैनाल", "अपॉइंटमेंट", "आपातकालीन लक्षण", "क्लिनिक की जानकारी"],
    canal:
      "दाँत के अंदर के ऊतक खराब या संक्रमित होने पर रूट कैनाल की जरूरत हो सकती है। दंत चिकित्सक अंदर की नलिकाओं को साफ करके भरते हैं और दाँत को बहाल करते हैं।",
    book: "Book Appointment खोलें और ईमेल से साइन इन करें। दंत चिकित्सक और उपलब्ध समय चुनें। भविष्य की बुकिंग पोर्टल से बदल या रद्द कर सकते हैं।",
    emergency:
      "साँस लेने या निगलने में कठिनाई, मुँह या गर्दन में तेजी से बढ़ती सूजन या न रुकने वाला भारी रक्तस्राव हो तो तुरंत आपातकालीन सहायता लें। भारत में 112 पर कॉल करें। तेज दर्द या चोट से स्थायी दाँत बाहर निकलने पर आज ही दंत चिकित्सक से मिलें।",
    urgent:
      "तेज दर्द, फैलती सूजन या चोट से स्थायी दाँत निकलने पर आज ही दंत चिकित्सक से मिलें। साँस लेने या निगलने में कठिनाई हो या भारी खून बहना बंद न हो तो भारत में तुरंत 112 पर कॉल करें।",
    clinic:
      "क्लिनिक द्वारा प्रकाशित पता, डॉक्टरों और समय की जानकारी क्लिनिक डायरेक्टरी में मिलेगी।",
    fallback:
      "नीचे एक विषय चुनें। किसी प्रक्रिया के बारे में पढ़ने के लिए Treatment Library खोलें।",
    limit: "निदान या दवा के लिए दंत चिकित्सक से जाँच करवाएँ।",
    send: "भेजें",
    placeholder: "दाँतों के बारे में सामान्य सवाल पूछें…",
    privacy: "अपना नाम या निजी चिकित्सा विवरण साझा न करें।",
  },
};
export function urgent(q: string) {
  return /can.?t breathe|cannot breathe|hard to (?:breathe|swallow)|struggling to swallow|rapidly (?:increasing|spreading) (?:neck |mouth )?swelling|heavy bleeding|శ్వాస తీసుకోవడం కష్టం|struggling to breathe|difficulty (breathing|swallowing)|trouble (breathing|swallowing)|short(ness)? of breath|can.?t swallow|cannot swallow|bleeding.{0,16}(stop|control)|uncontrolled.{0,12}bleed|శ్వాస|ఊపిరి|మింగలే|సాన్స్|साँस|सांस|निगलने|निगल नहीं|खून.{0,12}नहीं रुक/i.test(
    q,
  );
}
export function priority(q: string) {
  return /knocked.out|severe (?:tooth |dental |gum )?(pain|toothache)|facial swelling|swollen face|spreading swelling|\bpus\b|abscess|तेज दर्द|सूजन|వాపు|తీవ్రమైన నొప్పి/i.test(
    q,
  );
}
