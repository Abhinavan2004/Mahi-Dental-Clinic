import { guide, urgent, priority, type Language } from "./assistant";
import {
  fdis,
  universal,
  purposes,
  toothName,
  fromNumber,
  type Numbering,
} from "./teeth";
import { categories, procedureById } from "./treatments";
import data from "../data/clinical.json";
export type Reply = {
  text: string;
  actions?: { label: string; route: string }[];
  urgent?: boolean;
};
export const ui = {
  English: {
    tooth: "Find a tooth",
    problem: "Explore a concern",
    treatment: "3D treatments",
    clear: "Clear chat",
    local: "On-device guide",
    open: "Show tooth in 3D",
    example: "See example in 3D",
    watch: "Watch 3D guide",
    ambiguous: "Which numbering system is on your chart?",
    invalid: "Enter a permanent tooth number, such as FDI 46 or Universal #30.",
    numbers: "How do tooth numbers work?",
    explanation:
      "FDI uses a quadrant (1 upper right, 2 upper left, 3 lower left, 4 lower right) and a position from 1 at the centre to 8 at the wisdom tooth. Universal counts from #1 on the upper right to #16 on the upper left, then #17 on the lower left to #32 on the lower right.",
    sample: "Example locations",
    cloud: "Cloud answers unavailable",
    opt: "Use OpenAI for general questions. Only the question and language are sent.",
  },
  తెలుగు: {
    tooth: "పంటిని గుర్తించండి",
    problem: "దంత సమస్యలు",
    treatment: "3D చికిత్సలు",
    clear: "చాట్ తొలగించండి",
    local: "ఈ పరికరంలో గైడ్",
    open: "పంటిని 3Dలో చూడండి",
    example: "ఉదాహరణను 3Dలో చూడండి",
    watch: "3D గైడ్ చూడండి",
    ambiguous: "మీ చార్ట్‌లో ఏ సంఖ్యా పద్ధతి ఉంది?",
    invalid: "సరైన సంఖ్యను ఇవ్వండి. ఉదాహరణకు FDI 46 లేదా Universal #30.",
    numbers: "పళ్ల సంఖ్యల అర్థం ఏమిటి?",
    explanation:
      "FDIలో మొదటి అంకె దవడ భాగాన్ని సూచిస్తుంది. 1 పై కుడి, 2 పై ఎడమ, 3 కింది ఎడమ, 4 కింది కుడి. రెండో అంకె మధ్య పన్ను నుంచి జ్ఞానదంతం వరకు 1 నుంచి 8. Universalలో పై కుడి నుంచి ఎడమకు 1–16, కింది ఎడమ నుంచి కుడికి 17–32.",
    sample: "ఉదాహరణ స్థానాలు",
    cloud: "ఆన్‌లైన్ సమాధానం అందుబాటులో లేదు",
    opt: "సాధారణ ప్రశ్నలకు OpenAI ఉపయోగించండి. ప్రశ్న, భాష మాత్రమే పంపబడతాయి.",
  },
  हिन्दी: {
    tooth: "दाँत खोजें",
    problem: "दाँत की समस्या",
    treatment: "3D उपचार",
    clear: "चैट साफ़ करें",
    local: "डिवाइस पर गाइड",
    open: "दाँत को 3D में देखें",
    example: "उदाहरण 3D में देखें",
    watch: "3D गाइड देखें",
    ambiguous: "आपके चार्ट में कौन सी प्रणाली है?",
    invalid: "सही नंबर डालें। जैसे FDI 46 या Universal #30।",
    numbers: "दाँतों के नंबर कैसे पढ़ें?",
    explanation:
      "FDI में पहला अंक मुँह का हिस्सा बताता है। 1 ऊपर दायाँ, 2 ऊपर बायाँ, 3 नीचे बायाँ, 4 नीचे दायाँ। दूसरा अंक बीच के दाँत से अक्ल की दाढ़ तक 1 से 8 होता है। Universal में ऊपर दाएँ से बाएँ 1–16 और नीचे बाएँ से दाएँ 17–32 होते हैं।",
    sample: "उदाहरण स्थान",
    cloud: "ऑनलाइन उत्तर उपलब्ध नहीं है",
    opt: "सामान्य प्रश्नों के लिए OpenAI का उपयोग करें। केवल सवाल और भाषा भेजे जाएँगे।",
  },
};
const names = {
  తెలుగు: [
    ["పై దవడ కుడివైపు", "పై దవడ ఎడమవైపు", "కింది దవడ ఎడమవైపు", "కింది దవడ కుడివైపు"],
    [
      "మధ్య ముందుపన్ను",
      "పక్క ముందుపన్ను",
      "కోర పన్ను",
      "మొదటి ప్రీమోలర్",
      "రెండో ప్రీమోలర్",
      "మొదటి దవడ పన్ను",
      "రెండో దవడ పన్ను",
      "జ్ఞానదంతం",
    ],
    ["కొరకడానికి ఉపయోగపడుతుంది.", "చీల్చడానికి ఉపయోగపడుతుంది.", "నమలడానికి ఉపయోగపడుతుంది."],
  ],
  हिन्दी: [
    ["ऊपर दाईं ओर", "ऊपर बाईं ओर", "नीचे बाईं ओर", "नीचे दाईं ओर"],
    [
      "बीच का सामने वाला दाँत",
      "बगल का सामने वाला दाँत",
      "कैनाइन",
      "पहला प्रीमोलर",
      "दूसरा प्रीमोलर",
      "पहली दाढ़",
      "दूसरी दाढ़",
      "अक्ल की दाढ़",
    ],
    [
      "यह भोजन काटने में मदद करता है।",
      "यह भोजन फाड़ने में मदद करता है।",
      "यह भोजन चबाने में मदद करता है।",
    ],
  ],
};
const labels: Record<string, [string, string, RegExp]> = {
  "tooth-pain": [
    "పంటి నొప్పి",
    "दाँत में दर्द",
    /toothache|tooth pain|teeth hurt|दांत में दर्द/i,
  ],
  "yellow-teeth": ["పసుపు పళ్లు", "पीले दाँत", /yellow|stained teeth/i],
  "missing-teeth": ["లేని పళ్లు", "गायब दाँत", /missing tooth|missing teeth/i],
  "broken-teeth": ["విరిగిన పన్ను", "टूटा दाँत", /broken|cracked|chipped/i],
  "bleeding-gums": ["చిగుళ్ల రక్తస్రావం", "मसूड़ों से खून", /gum.*bleed|bleeding gums/i],
  "crooked-teeth": ["వంకర పళ్లు", "टेढ़े दाँत", /crooked|crowded/i],
  sensitivity: ["పంటి సున్నితత్వం", "दाँत में झनझनाहट", /sensitiv/i],
  "receding-gums": ["చిగుళ్లు వెనక్కి తగ్గడం", "पीछे हटते मसूड़े", /receding|recession/i],
  "bad-breath": ["నోటి దుర్వాసన", "मुँह से बदबू", /bad breath|halitosis/i],
  cavities: ["పంటి క్షయం", "दाँत में सड़न", /cavit|decay|పుచ్చు|कीड़ा/i],
};
type Concern = (typeof data.concerns)[number];
export function concernTitle(c: Concern, l: Language) {
  return l === "English" ? c.title : labels[c.id][l === "తెలుగు" ? 0 : 1];
}
export function concernReply(c: Concern, l: Language): Reply {
  const text =
    l === "English"
      ? c.causes + " " + c.when
      : l === "తెలుగు"
        ? concernTitle(c, l) +
          " సమస్యకు వేర్వేరు కారణాలు ఉండవచ్చు. కారణం తెలుసుకోవడానికి దంతవైద్యుడిని కలవండి."
        : "इस समस्या के कई कारण हो सकते हैं। जाँच के लिए दंत चिकित्सक से मिलें।";
  return {
    text:
      text +
      "\n" +
      ui[l].sample +
      " · FDI " +
      fdis.filter((n) => c.teeth.includes(n)).join(", "),
    actions: [{ label: ui[l].example, route: "problems/" + c.id }],
  };
}
export function toothReply(
  n: number,
  l: Language,
  system: Numbering = "FDI",
): Reply {
  const i = n % 10,
    t = l === "English" ? null : names[l];
  const name = t
    ? t[0][Math.floor(n / 10) - 1] + " · " + t[1][i - 1]
    : toothName(n);
  return {
    text:
      name +
      "\nFDI " +
      n +
      " · Universal #" +
      universal(n) +
      "\n" +
      (t ? t[2][i < 3 ? 0 : i === 3 ? 1 : 2] : purposes[i - 1]),
    actions: [
      {
        label: ui[l].open,
        route: "explorer/" + n + "/" + system.toLowerCase(),
      },
    ],
  };
}
export function treatmentReply(
  p: (typeof data.procedures)[number],
  l: Language,
): Reply {
  const text =
    p.id === "root-canal"
      ? guide[l].canal
      : l === "English"
        ? p.condition + " " + p.stages.join(" ") + " " + p.recovery
        : p.title +
          "\n" +
          (l === "తెలుగు"
            ? "చికిత్స దశలు, ప్రయోజనాలు, ప్రమాదాలు ఆంగ్ల 3D గైడ్‌లో చూడండి."
            : "इलाज के चरण, लाभ और जोखिम अंग्रेज़ी 3D गाइड में देखें।");
  return {
    text,
    actions: [{ label: ui[l].watch, route: "procedure/" + p.id }],
  };
}
export function guidedReply(
  raw: string,
  l: Language,
  contact = "",
): Reply | undefined {
  const g = guide[l],
    w = ui[l],
    q = raw
      .trim()
      .replace(/[०-९౦-౯]/g, (c) =>
        String(c.charCodeAt(0) - (c.charCodeAt(0) >= 0xc66 ? 0xc66 : 0x966)),
      ),
    lower = q.toLowerCase();
  if (urgent(q) || q === g.topics[2])
    return { text: g.emergency, urgent: true };
  if (priority(q)) return { text: g.urgent, urgent: true };
  if (/prescrib|dosage|diagnos|which antibiotic|నాకు ఏ మందు|दवा बताओ/i.test(q))
    return { text: g.limit };
  if (q === g.topics[1] || /\bbook\b|appointment|అపాయింట్|अपॉइंट/i.test(q))
    return { text: g.book, actions: [{ label: g.topics[1], route: "book" }] };
  if (q === g.topics[3] || /clinic|क्लिनिक|క్లినిక్|address|hours/i.test(q))
    return {
      text: contact || g.clinic,
      actions: [{ label: g.topics[3], route: "clinic/contact" }],
    };
  const match = q.match(
    /(?:\b(fdi|universal)\s*(?:tooth\s*)?(?:no\.?\s*)?|(?:\btooth|\bteeth|పంటి|పన్ను|दाँत|दांत)\s*(?:number|no\.?|नंबर|నంబర్)?\s*|(?=#)|^(?=\d{1,2}[?.!]?$))(#?)\s*(\d{1,2})(?!\d)/i,
  );
  let found: Reply | undefined;
  if (match) {
    const n = Number(match[3]),
      f = fromNumber(n, "FDI"),
      u = fromNumber(n, "Universal"),
      system = match[1]?.toLowerCase();
    if (!system && !match[2] && f && u)
      found = {
        text: w.ambiguous,
        actions: [
          {
            label: "FDI " + n + " · " + toothName(f),
            route: "explorer/" + f + "/fdi",
          },
          {
            label: "Universal #" + n + " · " + toothName(u),
            route: "explorer/" + u + "/universal",
          },
        ],
      };
    else {
      const useFDI = system === "fdi" || (!system && !match[2] && !!f),
        id = useFDI ? f : u;
      found = id
        ? toothReply(id, l, useFDI ? "FDI" : "Universal")
        : { text: w.invalid };
    }
  }
  if (
    !found &&
    (q === w.numbers ||
      /numbering|tooth numbers|teeth numbers|what is fdi/i.test(q))
  )
    return {
      text: w.explanation,
      actions: [{ label: w.open, route: "explorer/46/fdi" }],
    };
  const exact = data.procedures.find((p) =>
    lower.includes(p.title.toLowerCase()),
  );
  if (exact && !found) return treatmentReply(exact, l);
  const c = data.concerns.find(
    (c) =>
      lower.includes(c.title.toLowerCase()) ||
      labels[c.id][2].test(q) ||
      labels[c.id].slice(0, 2).some((s) => q.includes(String(s))),
  );
  if (c) {
    const a = concernReply(c, l);
    return found
      ? {
          text: found.text + "\n" + a.text,
          actions: [...(found.actions || []), ...(a.actions || [])],
        }
      : a;
  }
  if (found) return found;
  const aliases: Record<string, RegExp> = {
    "root-canal": /root canal|\brct\b|రూట్|रूट/i,
    emax: /e[ .-]?max/i,
    "wisdom-removal": /wisdom tooth|wisdom teeth/i,
    checkup: /check[ -]?up|dental exam/i,
    "full-arch": /all[ -]on[ -][46]/i,
    scaling: /teeth cleaning|dental cleaning|स्केलिंग|స్కేలింగ్/i,
    braces: /orthodont|బ్రేసెస్|ब्रेसेस/i,
    implant: /ఇంప్లాంట్|इम्प्लांट|इंप्लांट/i,
  };
  const a = Object.keys(aliases).find((k) => aliases[k].test(q));
  const p = a
    ? procedureById(a)
    : (categories.find((g) => lower.includes(g.name.toLowerCase()))
        ?.guides[0] ??
      data.procedures.find((p) => lower.includes(p.id.replaceAll("-", " "))));
  if (p) return treatmentReply(p, l);
}
