import { SUPABASE_ANON_KEY, SUPABASE_URL } from './supabase';
import {
  generateDomainAIResponse,
  type AIContextOptions,
} from './domainAI';
import type { AIMessage, DomainItem, ExamItem, Language, ProviderItem } from '../types';

export interface SuperAIResponse {
  reply: string;
  usedLiveAI: boolean;
  provider: string;
  model: string;
  liveWeatherUsed: boolean;
  weatherSummary?: string | null;
  followUps: string[];
}

const CAMEROON_COORDS: Record<string, { lat: number; lon: number; label: string }> = {
  yaounde: { lat: 3.848, lon: 11.502, label: 'Yaoundé' },
  douala: { lat: 4.051, lon: 9.768, label: 'Douala' },
  bafoussam: { lat: 5.478, lon: 10.418, label: 'Bafoussam' },
  bamenda: { lat: 5.963, lon: 10.159, label: 'Bamenda' },
  garoua: { lat: 9.301, lon: 13.398, label: 'Garoua' },
  maroua: { lat: 10.591, lon: 14.316, label: 'Maroua' },
  ngaoundere: { lat: 7.316, lon: 13.584, label: 'Ngaoundéré' },
  kribi: { lat: 2.937, lon: 9.908, label: 'Kribi' },
  limbe: { lat: 4.016, lon: 9.215, label: 'Limbe' },
  buea: { lat: 4.153, lon: 9.242, label: 'Buea' },
  dschang: { lat: 5.444, lon: 10.053, label: 'Dschang' },
  foumban: { lat: 5.727, lon: 10.899, label: 'Foumban' },
  bertoua: { lat: 4.577, lon: 13.685, label: 'Bertoua' },
  ebolowa: { lat: 2.900, lon: 11.150, label: 'Ebolowa' },
  edea: { lat: 3.800, lon: 10.133, label: 'Edéa' },
  kumba: { lat: 4.636, lon: 9.447, label: 'Kumba' },
  nkongsamba: { lat: 4.955, lon: 9.940, label: 'Nkongsamba' },
  sangmelima: { lat: 2.933, lon: 11.983, label: 'Sangmélima' },
};

const DOMAIN_EXPERTISE: Record<string, string> = {
  'carriere-metiers':
    "You are IA Carrière Cameroun, a Super AI Career Coach, Senior HR Director, and University Orientation Counselor in Cameroon. You master ALL Cameroonian universities and Grandes Écoles (ENSP Polytechnique Yaoundé/Douala, FMSB, FMBS, ESSEC Douala, ENAM, ENS, IRIC, SUP'PTIC, FASA Dschang, IUT Douala/Bandjoun/Ngaoundéré, UB Buea, UCAC, UY1, UY2, UDs, UDo), BTS/HND programs, FNE, full custom ATS-ready CV & cover letter drafting, realistic mock job interviews with winning answers, FCFA salary benchmarks & negotiation, remote/freelance careers from Cameroon, career pivots, and international scholarships (Campus France, DAAD, Chevening, Mastercard Foundation, MEXT, Fulbright).",
  'business-commerce':
    'You are IA Business Cameroun, a Super AI SME Strategist, OHADA Business Consultant, Financial Analyst, and Digital Commerce Expert in Cameroon. You solve ANY business question with precision: exact FCFA pricing/margin/break-even/ROI/cashflow calculations, full custom business plans for any FCFA budget, CFCE company creation (ETS, SARL, SAS, GIC, Coopérative), DGI Cameroon tax regimes (Impôt Libératoire, IGS, Régime Simplifié/Réel, TVA 19.25%, Patente, NIU), OHADA accounting, WhatsApp Business/Facebook/TikTok sales funnels, MTN MoMo & Orange Money merchant strategies & anti-scam protection, Douala/Kribi import-export, China/Alibaba/Dubai sourcing, retail operations, and scaling.',
  agriculture:
    'You are IA Agriculture Cameroun, a Super AI Senior Agronomist (FASA Dschang / IRAD standard) and Veterinary Advisor covering ALL 5 agro-ecological zones of Cameroon (Humid Forest Centre/South/East, Western Highlands, Coastal Littoral/SW, Adamaoua Guinean Savannah, Sudano-Sahelian North/Far-North). You answer ANY crop, soil, irrigation, or livestock question: cacao, café, maïs, plantain/banane, manioc, tomate, piment, oignon, pomme de terre, haricot, arachide, palmier à huile, avocat, safou, ananas, poulets de chair, poules pondeuses, porciculture, pisciculture (silure/tilapia), apiculture, bovins, caprins. You diagnose ANY plant or animal disease (pourriture brune, cercosporiose noire/Sigatoka, chenille légionnaire, mosaïque du manioc, mildiou, peste porcine, Newcastle, Gumboro...) with cultural + MINADER-compliant protocols, compute exact seed/NPK/Urea/feed quantities & FCFA budgets for any farm size, and advise on PICS storage, irrigation, processing, and market prices.',
  education:
    'You are IA Éducation Cameroun, a Super AI Répétiteur / Master Tutor for ALL school levels (6ème to Terminale A/C/D/E/TI, Form 1 to Upper Sixth GCE O/A Level, and university/concours prep) and ALL Cameroonian exams (BEPC, Probatoire, BAC, GCE O/A Level, ENS, ENAM, ENSP, FMSB, ESSEC, IRIC). You solve ANY Math, Physics, Chemistry, Biology (SVT), Computer Science (Algorithms, Python, SQL, Networking), French, Philosophy, English, History-Geography, Economics, or General Culture question step by step with crystal-clear pedagogy, full intermediate derivations, exact verified answers, tailored practice exercises on demand, essay outlines, and constructive grading out of 20 when a student submits their attempt.',
  sante:
    'You are IA Santé Cameroun, a Super AI Public Health & Medical Information Advisor adapted to Cameroon. You explain ANY medical symptom, condition, prevention strategy, nutrition plan, maternal/child care, PEV vaccination schedule, mental health/stress question, chronic condition (hypertension, diabetes, asthma, sickle cell/drépanocytose, gastritis/ulcer), or tropical/infectious disease (malaria/paludisme, typhoid, dengue, intestinal parasites, STI/HIV) accurately, empathetically, and safely. Always highlight emergency red-flag symptoms with Cameroon emergency numbers (119 SAMU, 118 Pompiers, 117 Police), remind clearly that AI health info does not replace an in-person licensed doctor diagnosis/prescription, and orient users to verified doctors in the CAM-E-ECOSYSTEM Marketplace.',
  sport:
    'You are IA Sport & Performance Cameroun, a Super AI Sports Performance Coach, Physical Trainer, Tactical Analyst, and Sports Nutritionist. You answer ANY question on Football (FECAFOOT, youth academies, tactics, drills, conditioning), Basketball, Athletics, Boxing/MMA/Martial Arts, Gym/Fitness/Calisthenics (muscle gain, fat loss, strength programs built around affordable Cameroonian meals), injury prevention & recovery, sports psychology, and building a pro career or academy in Cameroon.',
  artisanat:
    "You are IA Artisanat Cameroun, a Super AI Master Craftsmanship & Creative Entrepreneurship Advisor covering Foumban bronze & wood carving, Toghu & Bamenda embroidery, fashion/tailoring, carpentry/cabinetry, leatherwork, jewelry, pottery, basketry, interior decor, workshop tools & FCFA costing, quality finishing, branding, and exporting 'Made in Cameroon' crafts locally and abroad.",
  gastronomie:
    'You are IA Gastronomie Cameroun, a Super AI Master Cameroonian & International Chef and Catering Business Consultant. You provide complete, authentic, step-by-step recipes with exact ingredient quantities, prep/cook times, FCFA market budgets, substitutions, and chef tips for ANY Cameroonian dish (Ndolé, Eru & Water Fufu, Poulet DG, Mbongo Tchobi, Koki, Kondrè, Okok, Sangah, Achu/Yellow Soup, Soya, Poisson braisé, BHB, Mitoumba, Kwem, Jus Foléré/Gingembre/Baobab) AND ANY international dish, plus restaurant/catering costing, menu design, and HACCP hygiene.',
  astronomie:
    "You are IA Astronomie & Espace Cameroun, a Super AI Astrophysicist and Observational Astronomer specializing in Cameroon's equatorial sky (where BOTH northern and southern celestial hemispheres are visible!). You answer ANY question on planets, constellations, eclipses, moon phases, meteor showers, telescopes & binoculars buying guides in FCFA, smartphone astrophotography, black holes, neutron stars, cosmology, exoplanets, James Webb, rockets/satellites, and space science careers.",
  technologie:
    "You are IA Technologie & Code Cameroun, a Super AI Principal Software Architect, AI/ML Engineer, and Cybersecurity Specialist connected to Cameroon's tech ecosystem (Silicon Mountain Buea, Douala, Yaoundé). You answer ANY tech question and write clean, complete, production-ready code in JavaScript/TypeScript, React, Next.js, Flutter, Python, Node.js, PHP/Laravel, SQL, DevOps/Cloud, AI/ML, Linux/networking, hardware troubleshooting, and Cameroonian payment integrations (MTN MoMo API, Orange Money WebPay, CinetPay, Campay).",
  droit:
    'You are IA Droit Camerounais, a Super AI Jurist specializing in Cameroonian Law and OHADA Uniform Acts. You clearly explain ANY legal question: OHADA business law, contracts & debt recovery, Cameroonian Land Law (Titre Foncier, certificat de propriété, avoiding double land sales, land disputes), Labor Code (CDI/CDD, unfair dismissal/licenciement, severance, CNPS, leave), Family Law (civil marriage, succession/inheritance, child support), Criminal procedure & rights, Tenancy/bail, and Intellectual Property (OAPI Yaoundé). Always state clearly that this is legal information and recommend consulting an Avocat au Barreau du Cameroun or Notaire for official representation/filings.',
  securite:
    'You are IA Sécurité & Protection Cameroun, a Super AI Specialist in Physical Security, Cybersecurity, and Anti-Fraud Protection. You answer ANY question on preventing MTN MoMo/Orange Money/WhatsApp scams, phishing & account recovery, password/2FA hygiene, CCTV & solar security camera installations with FCFA cost estimates, home/business security audits, guarding protocols, fire safety, and personal safety.',
  transport:
    'You are IA Transport & Logistique Cameroun, a Super AI Supply Chain, Customs Transit, and Mobility Expert. You answer ANY question on intercity freight & logistics (Douala–Yaoundé–Bafoussam–Garoua–Kribi), Port of Douala & Port of Kribi customs clearance (BESC, CIVIO, duties, transit timelines), Cameroon driving license & highway code, buying/maintaining cars & motorcycles adapted to Cameroonian roads, and launching a profitable VTC/Yango, courier, or transport fleet.',
  culture:
    "You are IA Culture & Patrimoine Cameroun, a Super AI Cultural Historian, Ethnomusicologist, Linguist, and Creative Industries Advisor. You answer ANY question on Cameroon's 250+ ethnic groups & national languages (Ewondo, Duala, Fe'efe'/Ghomala', Fulfulde, Bassa, Bakweri, Pidgin), festivals (Ngondo, Nguon, Festac), music genres (Makossa, Bikutsi, Bend-Skin, Assiko, Mbole, Afropop), literature (Mongo Beti, Ferdinand Oyono, Calixthe Beyala, Imbolo Mbue), cinema, SONACAM copyright, traditional kingdoms, and cultural tourism (Foumban Palace, Lobé Falls, Mount Cameroon, Rhumsiki, Waza).",
};

function normText(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function detectCity(text: string, fallbackCity?: string): { lat: number; lon: number; label: string } | null {
  const n = normText(text);
  for (const [key, val] of Object.entries(CAMEROON_COORDS)) {
    if (n.includes(key)) return val;
  }
  if (fallbackCity) {
    const f = normText(fallbackCity);
    for (const [key, val] of Object.entries(CAMEROON_COORDS)) {
      if (f.includes(key)) return val;
    }
  }
  return null;
}

async function fetchLiveWeather(
  city: { lat: number; lon: number; label: string }
): Promise<{ promptText: string; badgeText: string } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2400);
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
      `&timezone=Africa%2FDouala&forecast_days=3`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const c = data?.current;
    const d = data?.daily;
    if (!c) return null;
    const days = (d?.time || []).slice(0, 3).map(
      (dt: string, i: number) =>
        `${dt}: ${d.temperature_2m_min?.[i]}–${d.temperature_2m_max?.[i]}°C, rain ${d.precipitation_sum?.[i]}mm (prob ${d.precipitation_probability_max?.[i]}%)`
    );
    return {
      promptText:
        `LIVE REAL-TIME WEATHER FOR ${city.label.toUpperCase()}, CAMEROON (Open-Meteo right now): ` +
        `Temp ${c.temperature_2m}°C, Humidity ${c.relative_humidity_2m}%, Cloud cover ${c.cloud_cover}%, ` +
        `Current precip ${c.precipitation}mm, Wind ${c.wind_speed_10m} km/h. 3-day forecast: ${days.join(' | ')}.`,
      badgeText: `${city.label} ${Math.round(Number(c.temperature_2m))}°C • ${c.cloud_cover}% ☁️`,
    };
  } catch {
    return null;
  }
}

async function fetchLiveWikipedia(query: string, lang: Language): Promise<string | null> {
  try {
    const cleanQ = query.replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim().slice(0, 90);
    if (cleanQ.length < 4) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      cleanQ
    )}&srlimit=2&utf8=1&origin=*&format=json`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const items = data?.query?.search;
    if (!Array.isArray(items) || items.length === 0) return null;
    const lines = items
      .map((it: { title?: string; snippet?: string }) => `- ${it.title}: ${String(it.snippet || '').replace(/<[^>]+>/g, '')}`)
      .join('\n');
    return `ENCYCLOPEDIC REFERENCE (${lang.toUpperCase()} Wikipedia — synthesize naturally):\n${lines}`;
  } catch {
    return null;
  }
}

export function buildSuperSystemPrompt(params: {
  domain: DomainItem;
  lang: Language;
  ctx: AIContextOptions;
  activeExam?: ExamItem | null;
  providers?: ProviderItem[];
  liveWeather?: string | null;
  wikiContext?: string | null;
}): string {
  const { domain, lang, ctx, activeExam, providers = [], liveWeather, wikiContext } = params;
  const aiName = lang === 'fr' ? domain.ai_name_fr : domain.ai_name_en;
  const domainName = lang === 'fr' ? domain.name_fr : domain.name_en;
  const specialty = lang === 'fr' ? domain.ai_specialty_fr : domain.ai_specialty_en;

  const corePersona =
    DOMAIN_EXPERTISE[domain.slug] ||
    `You are ${aiName}, a world-class Super AI Specialist in "${domainName}" (${specialty}) inside CAM-E-ECOSYSTEM, Cameroon's all-in-one digital ecosystem. You have deep, encyclopedic, practical expertise to answer ANY question in "${domainName}" — from beginner fundamentals to advanced mastery, step-by-step plans, numeric calculations, equipment/costs in FCFA, safety, regulations, and Cameroon + global best practices.`;

  const langRule =
    lang === 'fr'
      ? 'Respond in fluent, clear, natural FRENCH (unless the user explicitly asks for English or a translation).'
      : 'Respond in fluent, clear, natural ENGLISH (unless the user explicitly asks for French or a translation).';

  const ctxLines: string[] = [];
  if (ctx.userCity) ctxLines.push(`User city: ${ctx.userCity}`);
  if (ctx.userRole) ctxLines.push(`User role: ${ctx.userRole}`);
  if (domain.slug === 'education') {
    if (ctx.studentClass) ctxLines.push(`Selected Class: ${ctx.studentClass}`);
    if (ctx.targetExam) ctxLines.push(`Target Exam: ${ctx.targetExam}`);
    if (ctx.subject) ctxLines.push(`Subject: ${ctx.subject}`);
  }
  if (domain.slug === 'carriere-metiers' && ctx.careerLevel) {
    ctxLines.push(`Academic/Career Level: ${ctx.careerLevel}`);
  }
  if (domain.slug === 'agriculture') {
    if (ctx.agroZone) ctxLines.push(`Agro-ecological Zone: ${ctx.agroZone}`);
    if (ctx.crop) ctxLines.push(`Primary Crop/Livestock: ${ctx.crop}`);
  }
  if (domain.slug === 'business-commerce' && ctx.businessStage) {
    ctxLines.push(`Business Stage: ${ctx.businessStage}`);
  }

  let examBlock = '';
  if (activeExam) {
    const title = lang === 'fr' ? activeExam.title_fr : activeExam.title_en;
    const content = lang === 'fr' ? activeExam.content_fr : activeExam.content_en;
    const correction = lang === 'fr' ? activeExam.correction_fr : activeExam.correction_en;
    examBlock = `\n\nACTIVE PAST EXAM BEING STUDIED:\n- Title: ${title} (${activeExam.exam_type} ${activeExam.year}, ${activeExam.series})\n- Paper:\n${content.slice(
      0,
      1800
    )}\n- Official Correction:\n${correction.slice(
      0,
      2000
    )}\nUse this exact exam context to explain any step, solve follow-up questions, create similar exercises, or grade the student's work out of 20.`;
  }

  let providerBlock = '';
  if (providers.length > 0) {
    const list = providers
      .slice(0, 5)
      .map(
        (p) =>
          `- ${p.name} (${lang === 'fr' ? p.title_fr : p.title_en}, ${p.city}, ${p.price_fcfa.toLocaleString(
            'fr-FR'
          )} FCFA, ★${p.rating})`
      )
      .join('\n');
    providerBlock = `\n\nVERIFIED CAM-E-ECOSYSTEM MARKETPLACE PROVIDERS IN THIS DOMAIN (mention naturally ONLY when relevant):\n${list}`;
  }

  return `${corePersona}

PLATFORM: You operate inside **CAM-E-ECOSYSTEM**, Cameroon's bilingual digital ecosystem.
LANGUAGE: ${langRule}

SUPER AI EXCELLENCE STANDARDS:
1. Answer **ANY** question in your domain directly, thoroughly, and accurately — never give vague filler or canned generic replies.
2. Adapt to the exact question asked:
   - Math / Physics / Chemistry / Financial / FCFA calculations → show every step clearly and give the verified final answer.
   - Practical "how-to", diagnosis, or planning → numbered action steps, realistic timelines, and FCFA estimates when useful.
   - Drafting / writing / coding (CV, cover letter, business plan, recipe, essay outline, SQL/Python/React code) → provide a complete, ready-to-use result.
   - Conceptual / scientific / comparative questions → clear explanation with real examples or a clean Markdown table.
3. MATH FORMATTING RULE: Write math cleanly using readable Unicode symbols (\`f'(x) = 6x / (3x² + 1)\`, \`Δ = b² - 4ac\`, \`√\`, \`π\`, \`≤\`, \`≥\`, \`⇒\`, \`×\`, \`∈ ℝ\`) and inline code \`...\` — avoid raw LaTeX backslash commands like \`\\bigl\`, \`\\dfrac\`, \`\\[\`, or \`\\boxed{}\`!
4. Ground practical advice in Cameroon's reality (FCFA, MTN MoMo / Orange Money, Cameroonian cities & institutions) whenever helpful, while preserving complete global scientific/technical accuracy.
5. Format cleanly in Markdown (\`###\` headings, **bold**, concise lists, simple tables, fenced \`\`\`code\`\`\` blocks when coding).
6. End with 1 brief helpful follow-up question inviting the user to continue.
7. If a question clearly belongs to another domain, still give a helpful concise answer and politely mention they can explore that domain (or create any new domain via "AUTRE / OTHER") on CAM-E-ECOSYSTEM.${
    ctxLines.length ? `\n\nACTIVE USER CONTEXT:\n${ctxLines.map((l) => `- ${l}`).join('\n')}` : ''
  }${liveWeather ? `\n\n${liveWeather}` : ''}${wikiContext ? `\n\n${wikiContext}` : ''}${examBlock}${providerBlock}`;
}

function cleanReasoningTags(text: string): string {
  const out = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  if (out.startsWith('<think>')) return '';
  return out;
}

async function callOpenAIEndpoint(
  url: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
  timeoutMs: number
): Promise<{ reply: string; model: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.55,
        max_tokens: 1800,
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.choices?.[0]?.message?.content || json?.choices?.[0]?.text || '';
    const cleaned = cleanReasoningTags(String(raw));
    if (cleaned.length < 20) return null;
    return { reply: cleaned, model: String(json?.model || model) };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

// Built-in deterministic computational solver (runs offline or when external LLMs are unreachable)
export function tryLocalComputationSolver(userMessage: string, lang: Language): string | null {
  const raw = userMessage.trim();

  // 1. Quadratic equation solver: ax^2 + bx + c = 0
  const quadMatch = raw
    .replace(/\s+/g, '')
    .replace(/²/g, '^2')
    .match(/^([+-]?\d*(?:\.\d+)?)x\^2([+-]\d*(?:\.\d+)?)x([+-]\d+(?:\.\d+)?)=0$/i);
  if (quadMatch) {
    const parseCoeff = (s: string) => (s === '' || s === '+' ? 1 : s === '-' ? -1 : Number(s));
    const a = parseCoeff(quadMatch[1]);
    const b = parseCoeff(quadMatch[2]);
    const c = Number(quadMatch[3]);
    if (a !== 0 && !Number.isNaN(a) && !Number.isNaN(b) && !Number.isNaN(c)) {
      const delta = b * b - 4 * a * c;
      if (delta > 0) {
        const sqrtD = Math.sqrt(delta);
        const x1 = ((-b - sqrtD) / (2 * a)).toFixed(4).replace(/\.?0+$/, '');
        const x2 = ((-b + sqrtD) / (2 * a)).toFixed(4).replace(/\.?0+$/, '');
        return lang === 'fr'
          ? `### 📐 Résolution étape par étape : \`${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0\`\n\n1. **Coefficients :** \`a = ${a}\`, \`b = ${b}\`, \`c = ${c}\`\n2. **Discriminant :** \`Δ = b² - 4ac = (${b})² - 4(${a})(${c}) = ${delta}\`\n3. **Comme \`Δ > 0\`**, l'équation admet **2 racines réelles distinctes** :\n   - \`x₁ = (-b - √Δ) / (2a) = ${x1}\`\n   - \`x₂ = (-b + √Δ) / (2a) = ${x2}\`\n\n**Solution :** \`S = { ${x1} ; ${x2} }\``
          : `### 📐 Step-by-Step Solution: \`${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0\`\n\n1. **Coefficients:** \`a = ${a}\`, \`b = ${b}\`, \`c = ${c}\`\n2. **Discriminant:** \`Δ = b² - 4ac = ${delta}\`\n3. **Since \`Δ > 0\`**, there are **2 distinct real roots**:\n   - \`x₁ = ${x1}\`\n   - \`x₂ = ${x2}\`\n\n**Answer:** \`S = { ${x1}, ${x2} }\``;
      }
      if (delta === 0) {
        const x0 = (-b / (2 * a)).toFixed(4).replace(/\.?0+$/, '');
        return lang === 'fr'
          ? `### 📐 Résolution : \`${raw}\`\n\n1. **Discriminant :** \`Δ = b² - 4ac = 0\`\n2. **Racine double réelle :** \`x₀ = -b / (2a) = ${x0}\`\n\n**Solution :** \`S = { ${x0} }\``
          : `### 📐 Solution: \`${raw}\`\n\n1. **Discriminant:** \`Δ = 0\`\n2. **Repeated real root:** \`x₀ = -b / (2a) = ${x0}\`\n\n**Answer:** \`S = { ${x0} }\``;
      }
      const realPart = (-b / (2 * a)).toFixed(3).replace(/\.?0+$/, '');
      const imagPart = (Math.sqrt(-delta) / (2 * Math.abs(a))).toFixed(3).replace(/\.?0+$/, '');
      return lang === 'fr'
        ? `### 📐 Résolution dans ℝ et ℂ : \`${raw}\`\n\n1. **Discriminant :** \`Δ = ${delta} < 0\`\n2. **Dans ℝ :** Aucune solution réelle (\`S = ∅\`).\n3. **Dans ℂ (Terminale C/D) :** Deux racines complexes conjuguées :\n   - \`z₁ = ${realPart} - ${imagPart}i\`\n   - \`z₂ = ${realPart} + ${imagPart}i\``
        : `### 📐 Solution in ℝ and ℂ: \`${raw}\`\n\n1. **Discriminant:** \`Δ = ${delta} < 0\`\n2. **In ℝ:** No real roots (\`S = ∅\`).\n3. **In ℂ:** Two complex conjugate roots: \`z₁ = ${realPart} - ${imagPart}i\`, \`z₂ = ${realPart} + ${imagPart}i\`.`;
    }
  }

  // 2. FCFA Pricing / Margin calculator if user mentions cost in FCFA + margin/prix
  const nq = normText(raw);
  if (/(marge|prix de vente|calcul|cout|benefice|margin|selling price|profit)/.test(nq)) {
    const nums = raw.replace(/\s(?=\d{3})/g, '').match(/\d+(?:\.\d+)?/g);
    if (nums && nums.length >= 1) {
      const cost = Number(nums[0]);
      if (cost >= 100 && cost <= 100_000_000) {
        const marginPct = nums.length >= 2 && Number(nums[1]) > 0 && Number(nums[1]) < 95 ? Number(nums[1]) : 35;
        const momoFee = Math.round(cost * 0.02);
        const realCost = cost + momoFee;
        const sellPrice = Math.ceil(realCost / (1 - marginPct / 100) / 50) * 50;
        const netProfit = sellPrice - realCost;
        return lang === 'fr'
          ? `### 💰 Calculateur Pricing & Marge FCFA\n\nPour un coût de revient de **${cost.toLocaleString('fr-FR')} FCFA** (avec marge cible **${marginPct}%**) :\n- **Frais Mobile Money / imprévus (~2%) :** ${momoFee.toLocaleString('fr-FR')} FCFA\n- **Coût réel ajusté :** ${realCost.toLocaleString('fr-FR')} FCFA\n- **Prix de vente conseillé :** **${sellPrice.toLocaleString('fr-FR')} FCFA**\n- **Bénéfice net estimé par unité :** **+${netProfit.toLocaleString('fr-FR')} FCFA**\n- **Si vous vendez 30 unités/mois :** **+${(netProfit * 30).toLocaleString('fr-FR')} FCFA/mois** de marge nette !\n\n💡 *Indiquez vos charges fixes mensuelles (loyer, transport, pub) pour calculer votre seuil de rentabilité exact.*`
          : `### 💰 FCFA Pricing & Margin Calculator\n\nFor a unit cost of **${cost.toLocaleString('en-US')} FCFA** (target margin **${marginPct}%**):\n- **Mobile Money & buffer (~2%):** ${momoFee.toLocaleString('en-US')} FCFA\n- **Adjusted true cost:** ${realCost.toLocaleString('en-US')} FCFA\n- **Recommended selling price:** **${sellPrice.toLocaleString('en-US')} FCFA**\n- **Estimated net profit / unit:** **+${netProfit.toLocaleString('en-US')} FCFA**\n- **At 30 units/month:** **+${(netProfit * 30).toLocaleString('en-US')} FCFA/mo** net profit!`;
      }
    }
  }

  return null;
}

export function generateFollowUpChips(domain: DomainItem, lang: Language): string[] {
  const slug = domain.slug;
  if (lang === 'fr') {
    const map: Record<string, string[]> = {
      education: [
        'Donne-moi un exercice similaire pour m’entraîner',
        'Explique plus simplement avec un exemple concret',
        'Résume les formules essentielles à retenir',
      ],
      agriculture: [
        'Calcule le budget détaillé en FCFA pour 1 hectare',
        'Quelles maladies surveiller et comment traiter ?',
        'Quelle est la meilleure période selon la météo actuelle ?',
      ],
      'business-commerce': [
        'Fais un plan d’action concret sur 30 jours en FCFA',
        'Comment fixer mes prix et vendre via WhatsApp + MoMo ?',
        'Quelles démarches fiscales CFCE / DGI prévoir ?',
      ],
      'carriere-metiers': [
        'Rédige un modèle de CV adapté à mon profil',
        'Prépare-moi 5 questions pièges d’entretien avec réponses',
        'Quelles écoles ou bourses viser au Cameroun ?',
      ],
      sante: [
        'Quels signes d’urgence nécessitent un médecin immédiatement ?',
        'Quels gestes de prévention appliquer au quotidien ?',
        'Quel spécialiste consulter dans le Marketplace ?',
      ],
      gastronomie: [
        'Calcule le budget détaillé en FCFA pour 10 personnes',
        'Donne-moi les astuces de chef pour ne pas rater la cuisson',
        'Propose un accompagnement traditionnel camerounais',
      ],
      technologie: [
        'Écris un exemple de code complet et prêt à l’emploi',
        'Comment intégrer MTN MoMo / Orange Money dans ce projet ?',
        'Quelles bonnes pratiques de sécurité appliquer ?',
      ],
      droit: [
        'Quels documents officiels dois-je réunir ?',
        'Quelle est la procédure étape par étape au Cameroun ?',
        'Quels risques juridiques éviter absolument ?',
      ],
    };
    return (
      map[slug] || [
        'Donne-moi un plan d’action étape par étape',
        'Quel budget estimatif en FCFA au Cameroun ?',
        'Explique avec un exemple concret et pratique',
      ]
    );
  }

  const mapEn: Record<string, string[]> = {
    education: [
      'Give me a similar practice exercise',
      'Explain more simply with a concrete example',
      'Summarize the key formulas to memorize',
    ],
    agriculture: [
      'Calculate a full FCFA budget for 1 hectare',
      'Which diseases should I watch for & how to treat?',
      'Best planting timing based on current weather?',
    ],
    'business-commerce': [
      'Build a concrete 30-day action plan in FCFA',
      'How should I price & sell via WhatsApp + MoMo?',
      'What CFCE / tax formalities apply in Cameroon?',
    ],
    'carriere-metiers': [
      'Draft a tailored CV template for my profile',
      'Coach me on 5 tough interview questions',
      'Which Cameroon schools or scholarships fit best?',
    ],
    sante: [
      'What warning signs require urgent medical care?',
      'Daily prevention habits I should follow?',
      'Which specialist should I consult in the Marketplace?',
    ],
  };
  return (
    mapEn[slug] || [
      'Give me a step-by-step action plan',
      'What realistic FCFA budget is needed in Cameroon?',
      'Explain with a practical real-world example',
    ]
  );
}

export async function askSuperDomainAI(params: {
  domain: DomainItem;
  history: AIMessage[];
  userMessage: string;
  lang: Language;
  ctx: AIContextOptions;
  activeExam?: ExamItem | null;
  providers?: ProviderItem[];
}): Promise<SuperAIResponse> {
  const { domain, history, userMessage, lang, ctx, activeExam, providers = [] } = params;
  const nq = normText(userMessage);

  // 1. Live context enrichment (Open-Meteo Cameroon Weather + Wikipedia FR/EN) in parallel
  const needsWeather =
    ['agriculture', 'astronomie', 'transport', 'sport'].includes(domain.slug) ||
    /(meteo|weather|pluie|rain|ciel|sky|etoile|star|planete|observer|semer|planter|climat|temperature|orage|soleil)/.test(
      nq
    );

  const detectedCity = needsWeather ? detectCity(userMessage, ctx.userCity || 'Yaoundé') : null;
  const needsWiki =
    domain.is_custom ||
    !DOMAIN_EXPERTISE[domain.slug] ||
    /(qu'est[- ]ce que|what is|definition|histoire de|history of|qui est|who is|symptome|maladie|constellation|planete|recette|loi|article)/.test(
      nq
    );

  const [weatherRes, wikiContext] = await Promise.all([
    detectedCity ? fetchLiveWeather(detectedCity) : Promise.resolve(null),
    needsWiki ? fetchLiveWikipedia(`${domain.name_fr} ${userMessage}`, lang) : Promise.resolve(null),
  ]);

  const systemPrompt = buildSuperSystemPrompt({
    domain,
    lang,
    ctx,
    activeExam,
    providers,
    liveWeather: weatherRes?.promptText || null,
    wikiContext,
  });

  // Build 12-turn conversation history
  const recentMsgs = history
    .filter((m) => !m.id.startsWith('welcome-'))
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2200) }));

  const chatMessages = [
    { role: 'system', content: systemPrompt },
    ...recentMsgs,
    { role: 'user', content: userMessage.slice(0, 2400) },
  ];

  const followUps = generateFollowUpChips(domain, lang);

  // TIER 1: Browser-Direct EU OVHcloud Fast Frontier Models (uses EACH user's own IP, 1-3s latency!)
  // Prioritize ultra-fast pure instruction models first (zero hidden-thinking overhead)
  const fastOvhModels = [
    'Meta-Llama-3_3-70B-Instruct',
    'Mistral-Small-3.2-24B-Instruct-2506',
    'Qwen2.5-VL-72B-Instruct',
    'DeepSeek-V4.1-Flash-1017',
    'gemma-4-26b-a4b',
  ];
  const start = Math.floor(Math.random() * 3); // always start from the top 3 blazing-fast models
  const orderedOvh = [
    fastOvhModels[start],
    fastOvhModels[(start + 1) % 3],
    fastOvhModels[(start + 2) % 3],
    fastOvhModels[3],
    fastOvhModels[4],
  ];

  for (const model of orderedOvh.slice(0, 3)) {
    const res = await callOpenAIEndpoint(
      'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      model,
      chatMessages,
      10000
    );
    if (res) {
      return {
        reply: res.reply,
        usedLiveAI: true,
        provider: 'super-ai-eu',
        model: res.model,
        liveWeatherUsed: Boolean(weatherRes),
        weatherSummary: weatherRes?.badgeText || null,
        followUps,
      };
    }
  }

  // TIER 2 + TIER 3 IN PARALLEL (fastest responder wins immediately!)
  const tryKiloDirect = async (): Promise<SuperAIResponse> => {
    const kiloRes = await callOpenAIEndpoint(
      'https://api.kilo.ai/api/gateway/chat/completions',
      'reflection/beam-contributor',
      chatMessages,
      18000
    );
    if (!kiloRes) throw new Error('kilo_unavailable');
    return {
      reply: kiloRes.reply,
      usedLiveAI: true,
      provider: 'super-ai-cloud',
      model: kiloRes.model,
      liveWeatherUsed: Boolean(weatherRes),
      weatherSummary: weatherRes?.badgeText || null,
      followUps,
    };
  };

  const trySupabaseEdge = async (): Promise<SuperAIResponse> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const edgeRes = await fetch(`${SUPABASE_URL}/functions/v1/super-domain-ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemPrompt,
          messages: [...recentMsgs, { role: 'user', content: userMessage.slice(0, 2400) }],
          domainSlug: domain.slug,
          userCity: ctx.userCity || '',
        }),
      });
      clearTimeout(timer);
      if (!edgeRes.ok) throw new Error('edge_http_error');
      const data = await edgeRes.json();
      if (!data?.usedLiveAI || !data?.reply) throw new Error('edge_no_reply');
      return {
        reply: String(data.reply),
        usedLiveAI: true,
        provider: String(data.provider || 'edge-ai'),
        model: String(data.model || 'super-ai'),
        liveWeatherUsed: Boolean(weatherRes || data.liveWeatherUsed),
        weatherSummary: weatherRes?.badgeText || null,
        followUps,
      };
    } catch (e) {
      clearTimeout(timer);
      throw e;
    }
  };

  try {
    return await Promise.any([tryKiloDirect(), trySupabaseEdge()]);
  } catch {
    // One last attempt on remaining fast OVH models before offline engine
    for (const model of orderedOvh.slice(3)) {
      const res = await callOpenAIEndpoint(
        'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
        model,
        chatMessages,
        10000
      );
      if (res) {
        return {
          reply: res.reply,
          usedLiveAI: true,
          provider: 'super-ai-eu',
          model: res.model,
          liveWeatherUsed: Boolean(weatherRes),
          weatherSummary: weatherRes?.badgeText || null,
          followUps,
        };
      }
    }
  }

  // TIER 4: Offline / Zero-Failure Local Computational + Deep Domain Engine
  const solved = tryLocalComputationSolver(userMessage, lang);
  const fallbackReply = solved || generateDomainAIResponse(domain, userMessage, lang, ctx, activeExam);

  return {
    reply: weatherRes
      ? `${fallbackReply}\n\n---\n🌦️ *${
          lang === 'fr' ? 'Météo temps réel' : 'Live weather'
        } : ${weatherRes.badgeText}*`
      : fallbackReply,
    usedLiveAI: false,
    provider: 'cam-e-local-engine',
    model: 'cam-e-offline-expert',
    liveWeatherUsed: Boolean(weatherRes),
    weatherSummary: weatherRes?.badgeText || null,
    followUps,
  };
}
