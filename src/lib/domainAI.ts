import type { DomainItem, ExamItem, Language } from '../types';

export interface AIContextOptions {
  studentClass?: string;
  targetExam?: string;
  subject?: string;
  careerLevel?: string;
  agroZone?: string;
  crop?: string;
  businessStage?: string;
  healthTopic?: string;
  userCity?: string;
  userRole?: string;
}

function norm(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function hasAny(q: string, keywords: string[]): boolean {
  return keywords.some((kw) => q.includes(kw));
}

export function generateExamExplanationPrompt(exam: ExamItem, lang: Language): string {
  if (lang === 'fr') {
    return `Explique-moi étape par étape la correction de l'épreuve : ${exam.title_fr} (${exam.exam_type} ${exam.year} — ${exam.subject_fr})`;
  }
  return `Explain step by step the official correction for: ${exam.title_en} (${exam.exam_type} ${exam.year} — ${exam.subject_en})`;
}

export function generateExamWalkthroughReply(exam: ExamItem, lang: Language): string {
  if (lang === 'fr') {
    return `### 🎓 Explication Pédagogique — ${exam.title_fr}

Voici la méthode complète de votre **IA Répétiteur** pour maîtriser ce sujet **${exam.exam_type} (${exam.year})** (Durée : ${exam.duration_minutes} min • Coef : ${exam.coefficient}) :

#### 1. Comprendre les attentes du jury camerounais
- **Matière :** ${exam.subject_fr} (${exam.series})
- **Piège classique :** Ne sautez aucune étape intermédiaire de justification ! Au ${exam.exam_type}, la démarche rapporte souvent **60% des points**, même si une erreur de calcul survient en fin de question.

#### 2. Lecture guidée du corrigé officiel
${exam.correction_fr}

#### 3. Astuces pour décrocher la mention Bien / Très Bien
1. **Gestion du temps :** Consacrez 10 minutes à lire tout le sujet, puis attaquez les exercices où vous êtes le plus à l'aise pour sécuriser vos points.
2. **Présentation :** Encadrez toujours vos résultats numériques avec leurs unités (cm, V, mol/L, FCFA...) et soulignez les titres de parties en dissertation.
3. **Vérification rapide :** Remplacez vos solutions dans l'équation de départ pour confirmer qu'il n'y a aucune erreur de signe.

💡 *Posez-moi maintenant une question précise sur une ligne du corrigé (par exemple : « Pourquoi utilise-t-on Thalès ici ? » ou « Donne-moi un exercice similaire pour m'entraîner ») !*`;
  }

  return `### 🎓 Step-by-Step Tutor Walkthrough — ${exam.title_en}

Here is your **Education AI Tutor** guide to mastering this **${exam.exam_type} (${exam.year})** paper (Duration: ${exam.duration_minutes} min • Coef: ${exam.coefficient}):

#### 1. What Cameroon Examiners Look For
- **Subject:** ${exam.subject_en} (${exam.series})
- **Key Tip:** Show every intermediate step clearly! In ${exam.exam_type} marking schemes, the method carries **up to 60% of the marks**, even if a minor arithmetic slip occurs at the end.

#### 2. Guided Breakdown of the Official Solution
${exam.correction_en}

#### 3. High-Score Exam Strategy
1. **Time boxing:** Spend 10 minutes scanning the full paper, then secure quick points on your strongest section first.
2. **Clarity & Units:** Box every final numeric answer with exact units (cm, V, mol/L, FCFA) and use explicit paragraph transitions in essays.
3. **Sanity check:** Plug roots back into the original equation or verify conservation laws before moving on.

💡 *Ask me any follow-up question on a specific line above (e.g. "Explain step 2 more slowly" or "Give me a similar practice exercise")!*`;
}

export function generateDomainAIResponse(
  domain: DomainItem,
  userMessage: string,
  lang: Language,
  ctx: AIContextOptions = {},
  activeExam?: ExamItem | null
): string {
  const q = norm(userMessage);
  const slug = domain.slug;

  // If discussing an active exam in Education Hub
  if (activeExam && hasAny(q, ['etape', 'step', 'corrige', 'correction', 'explique', 'explain', 'exercice', 'similaire', 'similar', 'pourquoi', 'why'])) {
    if (hasAny(q, ['similaire', 'similar', 'autre exercice', 'practice', 'entrainer'])) {
      return lang === 'fr'
        ? `### ✍️ Exercice d'Entraînement Similaire (${activeExam.exam_type} — ${activeExam.subject_fr})

Pour vérifier que tu as bien assimilé **${activeExam.title_fr}**, essaie ceci :

**Énoncé :**
${
  activeExam.subject_fr.toLowerCase().includes('math')
    ? `1. Résoudre l'équation associée : $x^2 - 5x + 6 = 0$ (ou dans ℂ : $z^2 - 2z + 5 = 0$ si Terminale).\n2. Étudier les variations de la fonction $h(x) = (2x - 1)e^{-x}$ sur ℝ et déterminer son maximum.\n3. Calculer la probabilité de tirer 2 boules vertes dans une urne contenant 4 vertes et 3 rouges.`
    : activeExam.subject_fr.toLowerCase().includes('philo') || activeExam.subject_fr.toLowerCase().includes('culture')
    ? `Propose en 5 lignes : (a) une amorce contextualisée au Cameroun, (b) une problématique précise, et (c) un plan détaillé (Thèse / Antithèse / Synthèse ou Plan en 2 parties) sur le thème : « Innovation numérique et développement durable en Afrique centrale ».`
    : `1. Définis les 2 notions fondamentales mobilisées dans le corrigé ci-dessus.\n2. Refais le calcul principal en doublant la donnée initiale et vérifie la cohérence de l'unité finale.`
}

📝 *Envoie-moi ta réponse même partielle : je la corrige immédiatement avec une note sur 20 !*`
        : `### ✍️ Similar Practice Exercise (${activeExam.exam_type} — ${activeExam.subject_en})

Let's test your mastery of **${activeExam.title_en}**:

**Prompt:**
${
  activeExam.subject_en.toLowerCase().includes('math')
    ? `1. Solve $x^2 - 5x + 6 = 0$ (or $z^2 - 2z + 5 = 0$ in ℂ for Terminale/A-Level).\n2. Find the derivative and maximum of $h(x) = (2x - 1)e^{-x}$.\n3. Compute the probability of drawing 2 green balls from an urn with 4 green and 3 red balls.`
    : `Write a 5-line outline containing: (a) a Cameroon-grounded hook, (b) a sharp research question, and (c) a structured 2- or 3-part plan on "Digital Innovation & Sustainable Growth in Central Africa".`
}

📝 *Reply with your attempt and I will grade it out of 20 with personalized coaching!*`;
    }
    return generateExamWalkthroughReply(activeExam, lang);
  }

  // 1. CARRIERE & METIERS
  if (slug === 'carriere-metiers') {
    const level = ctx.careerLevel || 'BAC';
    if (hasAny(q, ['cv', 'resume', 'curriculum', 'lettre', 'motivation'])) {
      return lang === 'fr'
        ? `### 📄 Générateur de CV Professionnel — Norme Recruteurs Cameroun (${level})

Voici un modèle prêt à adapter, plébiscité par les DRH à **Douala (Bonanjo/Akwa)** et **Yaoundé** :

**1. En-tête clair (sans infos superflues)**
- **NOM & PRÉNOM** — *Titre du poste visé (ex: Comptable Junior / Développeur Web / Commercial Terrain)*
- 📍 ${ctx.userCity || 'Yaoundé / Douala'}, Cameroun • 📞 +237 6XX XX XX XX • ✉️ email@domaine.cm • LinkedIn

**2. Accroche de 3 lignes (Impact immédiat)**
> *Titulaire d'un(e) ${level}, rigoureux(se) et bilingue (FR/EN), avec une forte maîtrise terrain de [compétence 1] et [compétence 2]. Prêt(e) à contribuer immédiatement aux objectifs de croissance de votre entreprise.*

**3. Compétences clés (Mots-clés ATS)**
- **Techniques :** Pack Office / Excel avancé, Gestion de projet, Outils métier, Bilinguisme Français-Anglais
- **Humaines :** Sens du résultat, Relation client, Travail d'équipe, Intégrité

**4. Expériences & Projets (Verbes d'action + chiffres)**
- *Au lieu de* « J'ai vendu des produits », écrivez : **« Développé un portefeuille de 45 clients et augmenté le chiffre d'affaires mensuel de +25% via WhatsApp Business & MoMo. »**

**5. Formation & Certifications**
- Diplôme le plus élevé en premier (Université / Grande École, année, mention).

💡 *Envoyez-moi votre filière, vos 2 dernières expériences et le poste visé : je vous rédige votre CV complet sur mesure ! Vous pouvez aussi réserver **Clarisse Mballa (DRH)** dans le Marketplace à 15 000 FCFA.*`
        : `### 📄 Professional Cameroonian CV Blueprint (${level})

Here is the structure preferred by HR leaders in **Douala & Yaoundé**:

**1. Clean Header**
- **FULL NAME** — *Target Job Title*
- 📍 ${ctx.userCity || 'Yaoundé / Douala'}, Cameroon • 📞 +237 6XX XX XX XX • Email • LinkedIn

**2. 3-Line Executive Summary**
> *Bilingual (FR/EN) ${level} holder skilled in [Skill 1] and [Skill 2], passionate about delivering measurable impact in fast-moving Cameroonian enterprises.*

**3. Quantified Achievements (Action + Numbers)**
- Instead of "Handled sales", write: **"Grew client portfolio by 45 accounts and boosted monthly revenue by 25% using digital outreach & Mobile Money."**

**4. Core Skills & Education**
- List technical tools, French/English fluency, and highest diploma first.

💡 *Reply with your field & target role and I'll draft your complete CV text right now — or book **Clarisse Mballa** in the Marketplace!*`;
    }

    if (hasAny(q, ['bac', 'oriente', 'orientation', 'ecole', 'universite', 'concours', 'ensp', 'fmsb', 'essec', 'enam', 'bepc', 'probatoire'])) {
      return lang === 'fr'
        ? `### 🧭 Feuille de Route d'Orientation au Cameroun (Niveau : ${level})

Voici les meilleures filières et écoles selon votre profil :

#### 1. Filières Scientifiques & Tech (BAC C, D, E, TI)
- **Ingénierie & Numérique :** ENSP (Polytechnique Yaoundé & Douala), SUP'PTIC, IUT de Douala/Bandjoun/Ngaoundéré, College of Technology (UB Buea). *Débouchés : IA, Génie Civil, Énergie, Télécoms.*
- **Santé :** FMSB Yaoundé, FMBS Douala, Université de Buea (Médecine, Pharmacie, Odontostomatologie).
- **Agronomie & Agro-industrie :** FASA (Université de Dschang) — très forte employabilité avec la politique d'import-substitution (SND30).

#### 2. Filières Gestion, Droit & Administration (BAC A, B, G, C, D)
- **Business & Finance :** ESSEC Douala, UCAC (Yaoundé), IUG. *Métiers : Audit, Contrôle de gestion, Marketing Digital, Banque.*
- **Fonction Publique & Diplomatie :** ENAM, IRIC, ENS (Enseignement).

#### 3. Voies Professionnelles Rapides (Après BEPC / Probatoire / BAC)
- BTS / HND en 2 ans (Informatique, Logistique & Transport, Comptabilité, Énergie Solaire) : insertion rapide dans les PME à Douala et Yaoundé.

🎯 **Prochaine étape :** Dites-moi vos 3 matières préférées et votre budget annuel estimé — je vous sélectionne les **3 meilleures écoles exactes** + le calendrier des concours !`
        : `### 🧭 Career & University Orientation in Cameroon (Level: ${level})

#### 1. STEM, Engineering & Health
- **Engineering & Tech:** ENSP Polytechnic (Yaoundé/Douala), SUP'PTIC, IUT Douala/Bandjoun, UB College of Technology (Buea). *High growth: Software/AI, Civil Engineering, Solar Energy.*
- **Medicine & Life Sciences:** FMSB Yaoundé, FMBS Douala, University of Buea.
- **Agribusiness:** FASA (University of Dschang) — booming demand under Cameroon's SND30.

#### 2. Business, Law & Public Leadership
- **Finance & Management:** ESSEC Douala, UCAC Yaoundé — ideal for Audit, FinTech, Banking, and Supply Chain.
- **Public Service:** ENAM, IRIC, ENS.

#### 3. Fast-Track Career Routes (2-Year HND / BTS)
- Logistics & Port Transit, Software Development, Solar Installation, Accounting — strong hiring across Douala & Yaoundé SMEs.

🎯 *Tell me your top 3 subjects and whether you prefer public or private institutions so I can narrow down your exact 3 best options!*`;
    }

    return lang === 'fr'
      ? `### 💼 Analyse Emploi & Carrière au Cameroun (${level})

Les secteurs les plus porteurs et rémunérateurs actuellement à **Douala, Yaoundé, Kribi et Buea** :

1. **Tech, Data & Intégration Mobile Money** — *250 000 à 1 200 000+ FCFA/mois* (Développeurs Full-Stack, Cybersécurité, Produit Digital).
2. **Logistique, Transit Portuaire & Supply Chain** (Ports de Douala & Kribi) — *200 000 à 800 000 FCFA/mois*.
3. **Agro-industrie & Transformation Locale** (Ingénieurs FASA, Qualité, Commercial Agro) — *fort potentiel entrepreneurial*.
4. **Finance, Audit OHADA & Conformité** — *250 000 à 950 000 FCFA/mois*.
5. **Énergies Renouvelables / Solaire & BTP** — *demande explosive dans toutes les régions*.

🚀 **Actions immédiates :**
- Inscrivez-vous au **FNE (Fonds National de l'Emploi)** et optimisez votre profil LinkedIn bilingue (FR/EN).
- Demandez-moi : *« Aide-moi à rédiger mon CV »* ou *« Prépare-moi à un entretien d'embauche »* !`
      : `### 💼 High-Demand Careers & Salary Benchmarks in Cameroon (${level})

Top hiring sectors across **Douala, Yaoundé, Kribi & Buea**:

1. **Software, AI & FinTech / Mobile Money** — *250,000 to 1,200,000+ FCFA/mo*
2. **Port Logistics, Customs & Supply Chain** (Douala & Kribi Ports) — *200,000 to 800,000 FCFA/mo*
3. **Modern Agribusiness & Food Processing** — *high startup & corporate upside*
4. **OHADA Finance, Audit & Banking** — *250,000 to 950,000 FCFA/mo*
5. **Solar Energy & Civil Engineering** — *strong nationwide demand*

🚀 *Ask me to draft your CV, simulate a job interview, or recommend specific schools based on your grades!*`;
  }

  // 2. BUSINESS & COMMERCE
  if (slug === 'business-commerce') {
    const stage = ctx.businessStage || 'Commerce / PME';
    if (hasAny(q, ['prix', 'marge', 'pricing', 'tarif', 'cout', 'calcul'])) {
      return lang === 'fr'
        ? `### 💰 Stratégie de Pricing & Marges en FCFA (${stage})

Ne fixez jamais vos prix uniquement au « feeling » ! Utilisez la formule gagnante adaptée au marché camerounais :

#### 1. Formule du Prix de Vente Rentable
\`Coût de revient réel = Prix d'achat + Transport/Douane + Emballage + Frais MoMo/OM (1 à 2%) + Charges fixes (loyer/électricité/data ÷ volume)\`

- **Produits à forte rotation (alimentation, détail) :** Marge nette cible **15% à 25%**
- **Mode, cosmétiques, accessoires :** Marge cible **35% à 60%** (coefficient ×1,6 à ×2,2)
- **Services / Prestations / Restauration :** Marge brute cible **50% à 70%**

#### 2. Astuces Psychologiques qui vendent au Cameroun
- **Prix paliers FCFA :** \`4 900 FCFA\` ou \`9 500 FCFA\` convertissent mieux que \`5 000\` ou \`10 000\`.
- **Offres Packs (Bundles) :** *« 1 unité = 5 000 FCFA | Pack de 3 = 13 500 FCFA + livraison offerte à Akwa/Bastos »* — augmente le panier moyen de +35% !
- **Prévoir la négociation :** Si vous vendez en boutique/marché, intégrez une marge de négociation de 10% pour pouvoir offrir un « petit geste » sans sacrifier votre bénéfice.

📊 *Donnez-moi votre produit et son coût d'achat en FCFA : je calcule immédiatement votre prix idéal et votre seuil de rentabilité !*`
        : `### 💰 FCFA Pricing & Margin Strategy (${stage})

#### 1. True Cost Formula
\`True Unit Cost = Purchase Price + Shipping/Customs + Packaging + MoMo/OM Fee (1–2%) + Overhead per unit\`

- **Fast-moving goods:** Target **15%–25%** net margin
- **Apparel, beauty, accessories:** Target **35%–60%** margin
- **Services & catering:** Target **50%–70%** gross margin

#### 2. High-Converting Local Pricing Tactics
- Use **FCFA bundle pricing** (*1 for 5,000 FCFA | 3 for 13,500 FCFA + free local delivery*) to raise average order value by ~35%.
- Always factor in Mobile Money cashout fees when quoting thin-margin items.

📊 *Share your product and purchase cost in FCFA — I'll compute your exact optimal selling price and break-even point!*`;
    }

    if (hasAny(q, ['momo', 'orange', 'mobile money', 'whatsapp', 'vendre', 'marketing', 'client'])) {
      return lang === 'fr'
        ? `### 📱 Playbook Vente WhatsApp + MTN MoMo / Orange Money

Transformez votre smartphone en machine à ventes au Cameroun :

1. **Catalogue WhatsApp Business structuré :** Photos propres sur fond clair, prix clair en **FCFA**, bouton de commande rapide et réponses enregistrées (\`/tarif\`, \`/livraison\`, \`/momo\`).
2. **Statuts WhatsApp à 3 temps (sans spammer) :**
   - *Matin (8h) :* Arrivage / coulisses de préparation (crée la confiance)
   - *Midi (12h30) :* Offre du jour avec prix FCFA + preuve client (capture d'avis satisfait)
   - *Soir (19h) :* Dernières pièces disponibles + appel à l'action
3. **Encaissement Pro MTN MoMo & Orange Money :**
   - Demandez un **Code Marchand MoMo / OM** (frais réduits pour vos clients, zéro limite personnelle).
   - **Règle d'or anti-arnaque :** Vérifiez TOUJOURS votre solde réel via \`*126#\` ou \`#150#\` — ne vous fiez jamais uniquement à un SMS reçu !
   - Exigez **50% d'acompte Mobile Money** pour les commandes sur mesure ou expéditions interurbaines (Douala ↔ Yaoundé ↔ Bafoussam).
4. **Publicité Facebook/TikTok ciblée Cameroun :** Commencez avec \`3 000 à 5 000 FCFA/jour\` ciblé sur Douala/Yaoundé avec bouton « Envoyer un message WhatsApp ».

💡 *Besoin d'un audit complet ? Contactez **Brice Kamdem (Consultant PME)** dans le Marketplace !*`
        : `### 📱 WhatsApp Business + MTN MoMo / Orange Money Sales Playbook

1. **Clean WhatsApp Catalog:** Crisp photos, transparent FCFA prices, and quick replies (\`/price\`, \`/delivery\`, \`/momo\`).
2. **High-Trust Merchant Payments:** Open an official **MTN MoMo / Orange Money Merchant Code** so customers pay with lower fees, and ALWAYS verify balances via \`*126#\` / \`#150#\` before shipping.
3. **Smart Deposit Policy:** Collect a **50% Mobile Money deposit** on custom or intercity orders to eliminate cancellations.
4. **Targeted Local Ads:** Run 3,000–5,000 FCFA/day Click-to-WhatsApp ads focused on Douala, Yaoundé, or Bafoussam.

💡 *Want tailored help? Chat with **Brice Kamdem** in our Business Marketplace!*`;
    }

    if (hasAny(q, ['cfce', 'ets', 'sarl', 'creer', 'entreprise', 'rccm', 'niu', 'impot', 'formal'])) {
      return lang === 'fr'
        ? `### 🏛️ Créer une Entreprise au Cameroun via le CFCE (72h)

1. **Établissement (ETS — Entreprise Individuelle) :**
   - *Idéal pour :* Commerçants, prestataires indépendants, boutiques.
   - *Frais officiels CFCE :* ~**41 500 à 55 000 FCFA**.
   - *Documents obtenus :* RCCM, Attestation d'Immatriculation (NIU gratuit en ligne sur *impots.cm*), Plan de localisation.
2. **SARL (Société à Responsabilité Limitée) :**
   - *Idéal pour :* PME, associés, marchés d'entreprises & banques.
   - *Capital minimum :* Libre (souvent à partir de 100 000 FCFA sous seing privé au CFCE si capital < 1 000 000 FCFA).
   - *Coût estimatif :* **60 000 à 150 000 FCFA** selon recours au notaire.
3. **Régime Fiscal :**
   - CA < 10 M FCFA/an → **Impôt Libératoire** (forfait trimestriel simple).
   - CA 10 M à 50 M FCFA/an → **Régime Simplifié**.

👉 *Vous pouvez vous faire accompagner clé en main par **Nadine Ngo Nyobe (Experte CFCE & OHADA)** dans l'onglet Marketplace !*`
        : `### 🏛️ Registering a Business in Cameroon via CFCE (72 Hours)

1. **Sole Proprietorship (ETS):** Best for traders & solo providers. Official CFCE fees: ~**41,500–55,000 FCFA** (includes RCCM + free NIU tax ID via *impots.cm*).
2. **Limited Liability Company (SARL):** Best for SMEs, partners, and corporate tenders. Approx. **60,000–150,000 FCFA**.
3. **Tax Tiers:** Under 10M FCFA annual turnover falls under the simplified *Impôt Libératoire*.

👉 *Book **Nadine Ngo Nyobe** in the Business Marketplace for turnkey registration!*`;
    }

    return lang === 'fr'
      ? `### 🚀 Idées de Business Rentables au Cameroun (avec budget progressif)

Selon votre capital de départ en **FCFA** :

- **100 000 – 250 000 FCFA :**
  1. **Jus naturels & snacks locaux conditionnés** (Foléré, Gingembre, Baobab, Chips de plantain) livrés aux bureaux de Douala/Yaoundé.
  2. **Service de lavage auto mobile / pressing avec collecte WhatsApp.**
  3. **Achat-revente ciblé** (accessoires smartphones, friperie triée haut de gamme, cosmétiques bio locaux).
- **300 000 – 1 000 000 FCFA :**
  1. **Élevage de 300 à 500 poulets de chair** (cycle rapide de 45 jours).
  2. **Mini-point de distribution vivres de l'Ouest vers Douala/Yaoundé** (huile rouge, plantain, pommes de terre, haricots).
  3. **Agence de livraison moto express** pour e-commerçants WhatsApp.

🎯 *Indiquez-moi votre budget exact en FCFA et votre ville : je vous construis un mini business plan chiffré sur 90 jours !*`
      : `### 🚀 Profitable Business Ideas in Cameroon by FCFA Budget

- **100,000 – 250,000 FCFA:** Bottled natural drinks (Foléré/Ginger) & plantain chips for offices; mobile car wash; curated WhatsApp e-commerce.
- **300,000 – 1,000,000 FCFA:** 300–500 broiler poultry cycle (45 days); West-to-Douala food produce supply; express bike delivery for online shops.

🎯 *Tell me your exact FCFA budget and city — I'll generate a 90-day profit & cashflow plan!*`;
  }

  // 3. AGRICULTURE
  if (slug === 'agriculture') {
    const zone = ctx.agroZone || 'Centre / Sud / Est (Forêt humide)';
    const crop = ctx.crop || 'Maïs / Plantain / Cacao';

    if (hasAny(q, ['maladie', 'pourriture', 'cacao', 'parasite', 'traiter', 'traitement', 'insecte', 'jaun'])) {
      return lang === 'fr'
        ? `### 🩺 Diagnostic & Lutte Phytosanitaire (${zone})

#### Focus : Pourriture brune du cacao (*Phytophthora megakarya*) & Maladies fongiques
1. **Symptômes d'alerte :** Taches brunes qui s'étendent rapidement sur les cabosses en saison des pluies, avec un léger duvet blanchâtre.
2. **Lutte culturale (Indispensable — 50% du succès) :**
   - **Récolte sanitaire** toutes les semaines : retirez et enterrez les cabosses malades hors de la parcelle.
   - **Taille d'aération & désherbage** pour réduire l'humidité stagnante sous les cacaoyers.
3. **Traitement préventif recommandé (normes MINADER) :**
   - Fongicides cupriques (oxyde de cuivre) ou systémiques homologués **tous les 14 à 21 jours** durant les pics de pluie (juin–octobre).
   - Portez toujours gants, masque et bottes lors de la pulvérisation.

🌿 *Pour le maïs (chenille légionnaire) :* traitement précoce au cœur du cornet (biopesticide à base de Neem ou insecticide homologué dès les premières feuilles perforées).
👉 *Besoin d'une visite terrain ? Contactez **Ing. Ibrahim Oumarou (FASA Dschang)** dans le Marketplace !*`
        : `### 🩺 Crop Disease Diagnostics & Control (${zone})

#### Cocoa Black Pod (*Phytophthora megakarya*) Protocol:
1. **Sanitary harvesting:** Remove and bury infected pods weekly outside the plantation.
2. **Canopy pruning & drainage:** Improve airflow to cut excess humidity during rainy peaks.
3. **Preventive spraying:** Apply MINADER-approved copper-based fungicides every 14–21 days during heavy rains using full protective gear.

🌿 *For maize fall armyworm:* Act early at whorl stage with neem-based biopesticides or approved targeted treatments.
👉 *Book **Eng. Ibrahim Oumarou (FASA Dschang)** in the Marketplace for a field visit!*`;
    }

    if (hasAny(q, ['prix', 'marche', 'sac', 'fcfa', 'vendre', 'mercuriale'])) {
      return lang === 'fr'
        ? `### 📈 Mercuriale Indicatives des Marchés du Cameroun (FCFA)

Références moyennes observées (Mokolo, Mfoundi, Mboppi, Bafoussam — *varie selon saison*) :

| Produit | Unité | Fourchette Prix (FCFA) | Conseil Vente |
|---|---|---|---|
| **Maïs sec grain** | Sac 100 kg | 22 000 – 30 000 FCFA | Stocker en sac PICS hermétique 2-3 mois après récolte (+30% marge) |
| **Plantain (gros régime)** | Régime | 3 500 – 6 500 FCFA | Forte demande fêtes & Douala/Yaoundé |
| **Tomate fraîche** | Cagette 20 kg | 6 000 – 16 000 FCFA | Produire en contre-saison (irriguée) pour tripler le prix |
| **Manioc frais / Bâtons** | Sac / Bassine | 12 000 – 18 000 FCFA | Transformer en farine/gari/tapioca = ×2 valeur ajoutée |
| **Cacao grade 1** | Kg bord champ | 2 500 – 4 500+ FCFA | Fermentation 6 jours + séchage soleil propre = prime qualité |
| **Poulet de chair (vif)** | Sujet (2 kg+) | 3 500 – 4 500 FCFA | Cibler ventes directes restaurants & fins de mois |

💡 *Astuce IA Agriculture :* Utilisez des **sacs PICS** pour éviter les charançons sans produit chimique et vendre quand les prix remontent !`
        : `### 📈 Cameroon Agricultural Market Price Benchmarks (FCFA)

Indicative wholesale ranges (Mfoundi, Mokolo, Mboppi, Bafoussam — *seasonal*):
- **Dry Maize (100 kg bag):** 22,000 – 30,000 FCFA *(store in PICS hermetic bags for +30% off-season gain)*
- **Plantain (large bunch):** 3,500 – 6,500 FCFA
- **Fresh Tomato (20 kg crate):** 6,000 – 16,000 FCFA *(off-season irrigation triples profits)*
- **Grade-1 Cocoa (per kg):** 2,500 – 4,500+ FCFA *(proper 6-day fermentation boosts price)*
- **Broiler Chicken (live 2kg+):** 3,500 – 4,500 FCFA`;
    }

    if (hasAny(q, ['poulet', 'aviculture', 'elevage', 'porc', 'poisson', 'pisciculture', 'budget'])) {
      return lang === 'fr'
        ? `### 🐓 Budget Estimatif — Élevage de 500 Poulets de Chair (45 jours)

Estimation réaliste en **FCFA** (hors construction bâtiment) :
1. **Poussins d'un jour (500 × 650 FCFA) :** 325 000 FCFA
2. **Alimentation complète (Démarrage + Croissance + Finition, ~40 sacs) :** 720 000 FCFA
3. **Prophylaxie, vaccins, vitamines & chauffage/litière :** 110 000 FCFA
4. **Imprévus & eau/électricité :** 65 000 FCFA
- **Coût total estimé :** **~1 220 000 FCFA**

#### Revenus prévisionnels (taux de survie 94% = 470 poulets vendus)
- Vente à **3 800 FCFA/poulet** = **1 786 000 FCFA**
- **Bénéfice net estimé par bande (45 jours) :** **~500 000 à 560 000 FCFA**

⚠️ *Clé de réussite :* Respect strict du vide sanitaire (14 jours), calendrier vaccinal (Newcastle, Gumboro) et sécurisation des clients avant le 35ème jour. Réservez **Dr. Mireille Essomba (Vétérinaire)** dans le Marketplace !`
        : `### 🐓 Estimated FCFA Budget — 500 Broiler Chickens (45-Day Cycle)

- **Day-old chicks (500 × 650 FCFA):** 325,000 FCFA
- **Starter/Grower/Finisher feed (~40 bags):** 720,000 FCFA
- **Vaccines, vitamins, heating & litter:** 110,000 FCFA
- **Buffer & utilities:** 65,000 FCFA
- **Total investment:** ~**1,220,000 FCFA**
- **Projected revenue (470 birds × 3,800 FCFA):** **1,786,000 FCFA** → **~500,000+ FCFA net profit in 45 days!**`;
    }

    return lang === 'fr'
      ? `### 🌱 Calendrier Cultural & Recommandations — ${zone} (${crop})

#### 1. Fenêtres optimales de semis
- **Grande campagne (1ère saison des pluies) :** Préparation du sol en **Février**, semis dès les 2 premières pluies régulières (**15 Mars – 15 Avril**).
- **Petite campagne (2ème saison — zones bimodales Centre/Sud/Ouest) :** Semis du **15 Août au 15 Septembre** (idéal pour maïs cycle court 90 jours, haricot et maraîchage).
- **Grand Nord (zone unimodale) :** Semis **fin Mai à Juin** (mil, sorgho, maïs, coton, oignon en contre-saison).

#### 2. Bonnes pratiques pour doubler vos rendements
1. Utilisez des **semences certifiées IRAD** (Maïs CMS 8704, Plants PIF de plantain, boutures de manioc améliorées).
2. Respectez les écartements : Maïs **80 cm × 40 cm** (2 grains/poquet), Plantain **3 m × 2 m** (1 666 pieds/ha).
3. Apportez de la matière organique (fiente compostée) + engrais NPK 20-10-10 puis Urée à la floraison.

🌦️ *Dites-moi la superficie de votre parcelle (ex: 1 hectare) et votre ville : je calcule vos quantités exactes de semences, d'engrais et votre budget FCFA !*`
      : `### 🌱 Planting Calendar & Modern Farming Guide — ${zone} (${crop})

- **Major Rainy Season (Centre/South/West/Littoral):** Land prep in **February**, sow **March 15 – April 15**.
- **Second Season:** Sow **August 15 – September 15** (short-cycle maize, beans, vegetables).
- **Northern Cameroon:** Main sowing **late May – June**.

**Yield boosters:** Use certified **IRAD seeds** (CMS maize, PIF plantain), proper spacing (Maize 80×40 cm), and balanced compost + NPK fertilization. Tell me your farm size (e.g., 1 hectare) for an exact FCFA input budget!`;
  }

  // 4. EDUCATION (REPETITEUR)
  if (slug === 'education') {
    const cls = ctx.studentClass || 'Terminale D';
    const exam = ctx.targetExam || 'BAC';
    const subj = ctx.subject || 'Mathématiques';

    if (hasAny(q, ['complexe', 'complex', 'z²', 'trigonometrique', 'exponentielle'])) {
      return lang === 'fr'
        ? `### 📐 Cours Express Répétiteur (${cls} • ${exam}) — Les Nombres Complexes

#### 1. L'essentiel à retenir par cœur
- Un nombre complexe s'écrit sous forme algébrique : **$z = a + ib$** avec $i^2 = -1$.
- **Module :** $|z| = \sqrt{a^2 + b^2}$ (c'est la distance $OM$).
- **Argument $\\theta$ :** $\\cos\\theta = \\frac{a}{|z|}$ et $\\sin\\theta = \\frac{b}{|z|}$.
- **Forme exponentielle :** $z = |z|e^{i\\theta}$.

#### 2. Exercice type BAC Cameroun (avec corrigé pas à pas)
**Énoncé :** Résoudre dans ℂ : $z^2 - 4z + 8 = 0$, puis écrire $z_1$ sous forme exponentielle.
- **Étape 1 (Discriminant) :** $\\Delta = (-4)^2 - 4(1)(8) = 16 - 32 = -16 = (4i)^2$.
- **Étape 2 (Solutions) :** $z_1 = \\frac{4 + 4i}{2} = 2 + 2i$ et $z_2 = 2 - 2i$.
- **Étape 3 (Module & Argument) :** $|z_1| = \\sqrt{2^2 + 2^2} = \\sqrt{8} = 2\\sqrt{2}$.
  $\\cos\\theta = \\frac{2}{2\\sqrt{2}} = \\frac{\\sqrt{2}}{2}$ et $\\sin\\theta = \\frac{\\sqrt{2}}{2} \\Rightarrow \\theta = \\frac{\\pi}{4}$.
- **Conclusion :** **$z_1 = 2\\sqrt{2} e^{i\\pi/4}$**.

✍️ **À toi de jouer !** Calcule le module et l'argument de $z = 1 + i\\sqrt{3}$ et envoie-moi ta réponse pour correction !`
        : `### 📐 AI Tutor Lesson (${cls} • ${exam}) — Complex Numbers

1. **Key Formulas:** $z = a + ib$ ($i^2 = -1$), modulus $|z| = \sqrt{a^2 + b^2}$, argument $\\cos\\theta = a/|z|$, $\\sin\\theta = b/|z|$, exponential form $z = |z|e^{i\\theta}$.
2. **Worked BAC Example:** Solve $z^2 - 4z + 8 = 0$:
   - $\\Delta = 16 - 32 = -16 = (4i)^2 \\Rightarrow z_1 = 2 + 2i$.
   - $|z_1| = 2\\sqrt{2}$, $\\theta = \\pi/4 \\Rightarrow z_1 = 2\\sqrt{2}e^{i\\pi/4}$.

✍️ **Your turn!** Find the modulus and argument of $z = 1 + i\\sqrt{3}$ and send me your answer!`;
    }

    if (hasAny(q, ['thales', 'pythagore', 'bepc', 'triangle', '3eme'])) {
      return lang === 'fr'
        ? `### 📏 Atelier BEPC (3ème) — Théorème de Thalès & Pythagore

#### Rappel rapide des conditions (ne jamais les oublier sur la copie !)
Dans un triangle $ABC$, si $M \\in [AB]$, $N \\in [AC]$ et **$(MN) // (BC)$**, alors d'après le théorème de Thalès :
$$\\frac{AM}{AB} = \\frac{AN}{AC} = \\frac{MN}{BC}$$

#### Exercice type BEPC Cameroun
Soit $ABC$ rectangle en $A$ avec $AB = 6\\text{ cm}$, $AC = 8\\text{ cm}$. On place $M \\in [AB]$ tel que $AM = 3\\text{ cm}$ et $(MN) // (BC)$.
1. **Pythagore :** $BC^2 = AB^2 + AC^2 = 36 + 64 = 100 \\Rightarrow BC = 10\\text{ cm}$.
2. **Thalès :** $\\frac{AM}{AB} = \\frac{3}{6} = \\frac{1}{2} \\Rightarrow AN = \\frac{1}{2} \\times 8 = 4\\text{ cm}$ et $MN = \\frac{1}{2} \\times 10 = 5\\text{ cm}$.

🎯 *Veux-tu un exercice sur la **réciproque de Thalès** ou sur la **factorisation** pour préparer ton BEPC ?*`
        : `### 📏 BEPC Tutor Workshop — Thales & Pythagoras

When $M \\in [AB]$, $N \\in [AC]$ and $(MN) // (BC)$: $AM/AB = AN/AC = MN/BC$.
- Given right triangle $ABC$ with $AB=6, AC=8$: $BC = \\sqrt{36+64} = 10\\text{ cm}$.
- With $AM = 3$: ratio $= 3/6 = 1/2 \\Rightarrow AN = 4\\text{ cm}, MN = 5\\text{ cm}$.

🎯 *Ready for a Thales converse exercise or algebra factorization drill?*`;
    }

    if (hasAny(q, ['philo', 'dissertation', 'enam', 'ens', 'culture generale'])) {
      return lang === 'fr'
        ? `### ✍️ Méthodologie d'Excellence — ${exam} (${cls})

#### Structure imparable pour décrocher 15/20+
1. **Introduction (3 temps obligatoires) :**
   - *Amorce :* Fait d'actualité, constat ou citation pertinente.
   - *Problématique :* Question centrale montrant la tension du sujet (ne jamais recopier le sujet mot pour mot).
   - *Annonce du plan :* Fluide et naturelle.
2. **Développement :**
   - *Philosophie (BAC A/C/D) :* **Thèse** (ex: Descartes, Hegel) → **Antithèse** (ex: Marx, Rousseau, Marcien Towa) → **Synthèse / Dépassement** (ex: Bergson, Kant, Ebénézer Njoh Mouellé).
   - *Concours ENAM / Culture Générale :* **Plan juridique en 2 parties (I. A/B — II. A/B)** avec références précises (Constitution 1996, SND30, Code CTD 2019, zone CEMAC).
3. **Conclusion :** Bilan clair + réponse franche à la problématique + ouverture intelligente.

📚 *Consulte aussi nos **Anciennes Épreuves BAC, ENS et ENAM** dans l'Éducation Hub ! Donne-moi un sujet précis et je te bâtis le plan détaillé en 10 secondes.*`
        : `### ✍️ Essay & Competitive Exam Mastery — ${exam} (${cls})

1. **Introduction:** Context hook → sharp problem statement → clear plan announcement.
2. **Body:**
   - *Philosophy (BAC):* Thesis → Antithesis → Synthesis citing thinkers (Descartes, Kant, Marx, Marcien Towa, Njoh Mouellé).
   - *ENAM / Public Policy:* Structured **2-Part Plan (I. A/B — II. A/B)** citing Cameroon's 1996 Constitution, SND30, and CEMAC policies.
3. **Conclusion:** Direct answer + thoughtful opening.

📚 *Send me any past essay prompt and I will craft a detailed distinction-level outline!*`;
    }

    return lang === 'fr'
      ? `### 🎓 Ton Répétiteur IA est prêt ! (${cls} • ${exam} • ${subj})

Voici comment nous allons cartonner ensemble pour ton **${exam}** :

1. **Explication de cours simplifiée :** Indique-moi le chapitre difficile en **${subj}** (ex: suites numériques, dosage acide-base, génétique, commentaires composés, SQL...).
2. **Entraînement sur d'anciens sujets camerounais :** Je te propose des exercices calibrés MINESEC / OBC et je corrige tes réponses étape par étape.
3. **Fiches de révision express :** Formules clés + pièges fréquents au ${exam}.

💡 *Rends-toi aussi dans l'onglet **Annales Examens** ou dans **Éducation Hub** pour télécharger les épreuves officielles BEPC, Probatoire, BAC, ENS et ENAM et cliquer sur « Expliquer avec l'IA » !*`
      : `### 🎓 Your AI Tutor is Ready! (${cls} • ${exam} • ${subj})

Let's prepare you for distinction in **${exam}**:
1. **Clear Lesson Breakdown:** Tell me which chapter in **${subj}** feels hard.
2. **Past-Paper Drills:** Practice real Cameroon MINESEC/OBC-style exercises with step-by-step feedback.
3. **Quick Revision Sheets:** Essential formulas and common examiner traps.

💡 *Explore **Education Hub** to download official BEPC, Probatoire, BAC, ENS & ENAM past papers and trigger instant AI walkthroughs!*`;
  }

  // 5. SANTE
  if (slug === 'sante') {
    if (hasAny(q, ['palu', 'malaria', 'fievre', 'typhoide', 'maux', 'tete', 'symptome'])) {
      return lang === 'fr'
        ? `### 🩺 Information Santé — Fièvre, Paludisme vs Fièvre Typhoïde

⚠️ *Ces informations sont générales et ne remplacent jamais un diagnostic médical.*

#### 1. Points de vigilance au Cameroun
- **Paludisme :** Fièvre souvent élevée, frissons, courbatures, maux de tête, nausées. **Réflexe obligatoire :** faire un **TDR (Test de Diagnostic Rapide)** ou une **Goutte Épaisse** en pharmacie/laboratoire AVANT de prendre un antipaludéen (évite l'automédication dangereuse).
- **Fièvre typhoïde :** Fièvre persistante en plateau, douleurs abdominales, grande fatigue, troubles digestifs — nécessite un bilan prescrit par un médecin.

#### 2. Signes d'URGENCE (Consulter immédiatement)
- Fièvre > 39,5°C persistante, convulsions, vomissements incoercibles, essoufflement, confusion ou raideur de la nuque (surtout chez l'enfant ou la femme enceinte).
- **Urgences Cameroun :** **SAMU 119** • **Pompiers 118**.

👨‍⚕️ **Orientation recommandée :** Cliquez sur l'onglet **Marketplace** pour discuter immédiatement avec **Dr. Alain-Serge Manga (Généraliste FMSB)** ou commander un prélèvement rapide à domicile avec **BioCam Labo** !`
        : `### 🩺 Health Info — Fever, Malaria vs Typhoid in Cameroon

⚠️ *General information only — never a substitute for an in-person clinical exam.*

- **Malaria:** High fever, chills, headaches, body aches. Always request a **Rapid Diagnostic Test (RDT)** or blood smear before starting antimalarials.
- **Typhoid:** Persistent fever with abdominal pain and fatigue — requires physician evaluation and lab work.
- **Red-flag emergencies:** Convulsions, breathing trouble, confusion, persistent vomiting, or high fever in young children/pregnancy → Call **SAMU 119** or go immediately to the nearest emergency hospital.

👨‍⚕️ *Open the **Marketplace** tab to message **Dr. Alain-Serge Manga (FMSB)** or **Dr. Estelle Kuete (Pediatrician)**!*`;
    }

    if (hasAny(q, ['hopital', 'hopitaux', 'chu', 'clinique', 'medecin', 'yaounde', 'douala'])) {
      return lang === 'fr'
        ? `### 🏥 Hôpitaux de Référence & Orientation Médicale au Cameroun

- **Yaoundé :** CHU de Yaoundé (Melen), Hôpital Central de Yaoundé, Hôpital Général (Ngousso), Hôpital Gynéco-Obstétrique et Pédiatrique (HGOPY), Centre Hospitalier d'Essos (CNPS).
- **Douala :** Hôpital Général de Douala (Beedi), Hôpital Laquintinie (Akwa), Hôpital Gynéco-Obstétrique de Douala (Yassa).
- **Autres Régions :** Hôpital Régional de Bafoussam, Bamenda, Buea, Limbe, Garoua, Maroua, Ngaoundéré, Bertoua et Ebolowa.
- **Numéros vitaux :** SAMU **119** • Pompiers **118** • Urgences Police **117**.

👉 *Pour une télé-orientation ou prise de rendez-vous rapide, contactez nos médecins vérifiés dans le **Marketplace Santé** !*`
        : `### 🏥 Reference Hospitals & Doctor Orientation in Cameroon

- **Yaoundé:** Yaoundé University Teaching Hospital (CHU), Central Hospital, General Hospital (Ngousso), HGOPY.
- **Douala:** Douala General Hospital, Laquintinie Hospital, Douala Gyneco-Obstetric Hospital (Yassa).
- **Emergency Numbers:** SAMU **119** • Fire Rescue **118**.

👉 *Browse verified doctors in the **Health Marketplace** tab for quick consultations!*`;
    }

    return lang === 'fr'
      ? `### ❤️ Prévention & Bien-être au Cameroun

⚠️ *Information générale de prévention — consultez un professionnel de santé pour tout suivi personnel.*

1. **Hypertension & Diabète (en hausse au Cameroun) :** Faites contrôler votre tension artérielle et votre glycémie au moins 2 fois/an, réduisez les cubes industriels très salés et l'excès de sucre, et marchez 30 minutes/jour.
2. **Prévention Paludisme :** Dormez sous moustiquaire imprégnée (MILDA), éliminez les eaux stagnantes autour du domicile.
3. **Santé Maternelle & Infantile (PEV) :** Respectez les consultations prénatales (CPN) et le calendrier vaccinal gratuit du MINSANTE dès la naissance (BCG, Polio, Penta, Rougeole, Fièvre Jaune).

👨‍⚕️ *Souhaitez-vous être orienté vers un généraliste, un pédiatre ou un laboratoire d'analyses dans votre ville ?*`
      : `### ❤️ Preventive Health Guide for Cameroon

⚠️ *General preventive guidance — always consult a licensed doctor for personal care.*

1. **Hypertension & Diabetes:** Check blood pressure & fasting glucose twice yearly, cut excess sodium/sugary drinks, and walk 30 min daily.
2. **Malaria Prevention:** Sleep under treated nets (LLIN) and clear standing water around homes.
3. **Maternal & Child Care:** Follow prenatal visits and Cameroon's free EPI infant vaccine schedule.

👨‍⚕️ *Tell me your city and specialty needed so I can orient you to a verified doctor in the Health Marketplace!*`;
  }

  // 6. GASTRONOMIE
  if (slug === 'gastronomie') {
    if (hasAny(q, ['ndole', 'crevette', 'arachide'])) {
      return lang === 'fr'
        ? `### 🍲 Recette Authentique du Ndolé Royal (6 personnes — Budget ~14 000 FCFA)

#### Ingrédients & Budget Marché Cameroun
- Feuilles de Ndolé lavées/essorées (1 kg) : **2 500 FCFA**
- Arachides fraîches décortiquées (500 g) : **1 500 FCFA**
- Viande de bœuf (700 g) + Crevettes fraîches/séchées (300 g) : **6 500 FCFA**
- Épices : oignons, ail, gingembre, poireau, huile végétale, piment : **2 000 FCFA**
- Accompagnement : Miondo, bâtons de manioc ou plantains mûrs frits : **1 500 FCFA**

#### Préparation Étape par Étape
1. **Bouillir la viande** avec ail, gingembre, oignon et sel jusqu'à tendreté (garder le bouillon !).
2. **Bouillir les arachides** 15 min puis mixer finement avec un peu d'oignon et d'ail.
3. **Cuire la pâte d'arachide** dans le bouillon de viande à feu moyen pendant 20 min en remuant régulièrement pour éviter qu'elle n'attache.
4. **Incorporer le Ndolé** préalablement effeuillé et pressé, la viande et les crevettes séchées. Laisser mijoter 15 min.
5. **Touche finale (Sauté d'oignons) :** Faire revenir des lamelles d'oignons et les crevettes fraîches dans l'huile chaude, puis verser brûlant sur le Ndolé au moment de servir !

👨‍🍳 *Envie de commander un buffet Ndolé clé en main ? Contactez **Chef Sandrine Ngo Bikoi** dans le Marketplace !*`
        : `### 🍲 Authentic Royal Ndolé Recipe (Serves 6 — ~14,000 FCFA Budget)

1. Simmer beef with garlic, ginger, and onion; reserve the rich broth.
2. Boil raw peanuts 15 min, blend smooth, and cook gently in the broth for 20 min stirring constantly.
3. Fold in washed bitterleaves (Ndolé) and beef; simmer 15 min.
4. Sizzle sliced onions & fresh prawns in hot oil and pour over the top right before serving with Miondo or fried ripe plantains!

👨‍🍳 *Order catering from **Chef Sandrine Ngo Bikoi** in the Gastronomy Marketplace!*`;
    }
    if (hasAny(q, ['eru', 'water fufu', 'fufu'])) {
      return lang === 'fr'
        ? `### 🥘 Réussir un Vrai Eru & Water Fufu (Spécialité Sud-Ouest)

1. **Base viande :** Faites cuire longuement peau de bœuf (*canda*), viande de bœuf et poisson fumé/stockfish jusqu'à ce qu'il reste très peu d'eau.
2. **Waterleaf :** Ajoutez le *waterleaf* (ou épinards frais) haché — il va libérer son eau naturellement.
3. **Feuilles d'Eru :** Ajoutez progressivement les feuilles d'Eru finement coupées et mélangez délicatement.
4. **Huile rouge & écrevisses :** Versez généreusement l'huile de palme rouge de qualité, les écrevisses moulues (*crayfish*) et piment entier. Laissez mijoter 10 min à feu doux sans couvrir pour garder la couleur verte vibrante !
5. Servez bien chaud avec du **Water Fufu** ou du **Garri**.`
        : `### 🥘 Authentic Eru & Water Fufu Guide

1. Tenderize cow skin (*canda*), beef, and smoked fish/stockfish down to minimal broth.
2. Add chopped waterleaf, then fold in finely shredded Eru leaves.
3. Stir in ground crayfish, fresh pepper, and rich red palm oil; simmer uncovered 10 min so the greens stay vibrant. Serve with hot Water Fufu or Garri!`;
    }
    return lang === 'fr'
      ? `### 🍽️ IA Gastronomie — Cuisine & Restauration au Cameroun

Voici nos conseils pratiques pour vos projets culinaires :
- **Traiteur Mariage (150 pers. Douala/Yaoundé) :** Comptez **5 000 à 12 000 FCFA/invité** (soit 750 000 à 1 800 000 FCFA) incluant 3 plats chauds (Ndolé, Poulet DG, Kondré/Poisson braisé), accompagnements et service.
- **Lancer une Braiserie / Fast-food rentable :** Emplacement passant (carrefour/campus), 3 plats signatures maîtrisés, hygiène irréprochable, livraison WhatsApp + paiement MTN MoMo/OM.

👉 *Demandez-moi la recette exacte du **Ndolé**, **Eru**, **Poulet DG**, **Kondré** ou **Mbongo Tchobi**, ou réservez un chef dans le Marketplace !*`
      : `### 🍽️ Cameroon Gastronomy AI — Recipes & Catering

- **Wedding Catering (150 guests):** Budget **5,000 – 12,000 FCFA/guest** covering 3 signature dishes (Ndolé, Poulet DG, Grilled Fish/Kondré) and full service.
- Ask me for exact step-by-step recipes and FCFA budgets for **Ndolé, Eru, Poulet DG, Kondré, Achu, or Koki**!`;
  }

  // 7. ASTRONOMIE
  if (slug === 'astronomie') {
    return lang === 'fr'
      ? `### 🔭 IA Astronomie — Observer l'Univers depuis le Cameroun

Grâce à sa latitude proche de l'équateur (**2°N à 13°N**), le Cameroun est l'un des meilleurs pays d'Afrique pour observer **plus de 90% de la voûte céleste** (hémisphères Nord ET Sud) !

1. **Objets spectaculaires visibles depuis le Cameroun :**
   - **Constellations :** Orion, la Croix du Sud (*Crux*), le Scorpion, la Grande Ourse et le cœur lumineux de la Voie Lactée !
   - **Planètes :** Jupiter (et ses 4 lunes galiléennes visibles même aux jumelles 10×50), Saturne et ses anneaux, Vénus et Mars.
2. **Meilleurs sites sans pollution lumineuse :**
   - **Mont Cameroun (Buea)**, **Plateau de l'Adamaoua (Ngaoundéré)**, **Hauts Plateaux de l'Ouest (Dschang/Bana)** et les plages éloignées de **Kribi** en saison sèche (**Novembre – Février**).
3. **Budget Premier Matériel (FCFA) :**
   - Jumelles astronomiques 10×50 : **35 000 – 65 000 FCFA** (idéal pour débuter !)
   - Télescope Newton 114/900 ou Dobson 150 mm : **150 000 – 350 000 FCFA**
4. **Études d'Astrophysique :** Licence Physique-Maths (UY1, UB, UDs) → Master Astrophysique / Sciences Spatiales (Afrique du Sud SARAO, Europe, Canada).

✨ *Réservez une soirée télescope avec **Dr. Franck Ndongmo** ou le **Club Astro Mont Cameroun** dans le Marketplace !*`
      : `### 🔭 Astronomy AI — Stargazing from Equatorial Cameroon

Located between **2°N and 13°N**, Cameroon offers views of **over 90% of both northern and southern skies**!
1. **Highlights:** Orion, the Southern Cross, Scorpius, Milky Way core, Jupiter's moons, and Saturn's rings.
2. **Top Dark-Sky Sites (Dry Season Nov–Feb):** Mount Cameroon flanks (Buea), Adamaoua Plateau (Ngaoundéré), West Highlands (Dschang), and dark coastal beaches near Kribi.
3. **Starter Gear in FCFA:** 10×50 binoculars (35,000–65,000 FCFA) or 114–150mm Newtonian/Dobsonian telescope (150,000–350,000 FCFA).

✨ *Book a live telescope night with **Dr. Franck Ndongmo** in the Astronomy Marketplace!*`;
  }

  // 8. SPORT
  if (slug === 'sport') {
    return lang === 'fr'
      ? `### ⚽ IA Sport & Performance Cameroun

1. **Programme Football / Athlétisme (Semaine Type) :**
   - *Lundi :* Technique individuelle + vivacité / appuis (45 min)
   - *Mercredi :* Fractionné vitesse (10 × 30m) + gainage abdos-lombaires
   - *Vendredi :* Situations de match / jeu réduit haute intensité
   - *Samedi :* Récupération active + étirements (sommeil 8h minimum !)
2. **Nutrition Sportive 100% Camerounaise :**
   - *Avant effort (2h30) :* Plantain bouilli ou riz + haricots + eau.
   - *Récupération (30 min après) :* Poisson braisé / œufs / poulet + avocat + banane douce + jus de foléré peu sucré.
3. **Orientation Sportive :**
   - **INJS (Institut National de la Jeunesse et des Sports, Yaoundé) :** Concours après BAC (professeurs d'EPS, entraîneurs, management du sport).
   - **Académies :** École de Football des Brasseries du Cameroun (Douala), ANAFOOT, Kadji Sport Academies (KSA).

🏆 *Réservez un coaching personnalisé avec **Coach Emmanuel Nkoulou (CAF B)** ou **Vanessa Mbarga** dans le Marketplace !*`
      : `### ⚽ Sports & Performance AI Cameroon

1. **Weekly Athlete Plan:** Combine technical ball/drill sessions (Mon), explosive sprints + core stability (Wed), match-intensity conditioning (Fri), and active recovery + 8h sleep.
2. **Local Cameroonian Sports Nutrition:** Boiled plantain/rice + beans pre-workout; grilled fish/eggs + avocado + banana + light foléré post-workout.
3. **Pathways:** INJS Yaoundé (national sports institute) and top academies (Brasseries, ANAFOOT, Kadji Sport Academies).

🏆 *Book **Coach Emmanuel Nkoulou (CAF B)** or **Vanessa Mbarga** in the Sports Marketplace!*`;
  }

  // 9. TECHNOLOGIE
  if (slug === 'technologie') {
    return lang === 'fr'
      ? `### 💻 IA Technologie & Code Cameroun

1. **Intégrer MTN MoMo & Orange Money dans votre App :**
   - *Option rapide (Agrégateurs locaux) :* **NotchPay**, **CinetPay**, **Campay** ou **Fapshi** — une seule API REST gère MoMo + Orange Money + Cartes Visa avec webhooks instantanés.
   - *Option directe :* Portail MTN MoMo Open API & Orange Developer (nécessite RCCM/NIU pour la production).
2. **Roadmap Full-Stack 6 Mois :**
   - Mois 1-2 : HTML, CSS/Tailwind, JavaScript/TypeScript + Git/GitHub.
   - Mois 3-4 : React / Next.js ou Flutter (mobile) + APIs REST.
   - Mois 5-6 : PostgreSQL + **Supabase** (Auth, RLS, Realtime) + déploiement d'un vrai projet local.
3. **Hubs Tech Cameroun :** Silicon Mountain (Buea — ActivSpaces, Mountain Hub), OngolaLab (Yaoundé), KmerTech (Douala).

🚀 *Besoin d'un développeur ou designer ? Discutez avec **Kevin Talla** ou **Yasmine Ndjock** dans le Marketplace !*`
      : `### 💻 Cameroon Technology & Code AI

1. **MTN MoMo & Orange Money APIs:** Use local aggregators (**NotchPay, Fapshi, Campay, CinetPay**) for fast single-API integration with instant webhooks, or direct MTN/Orange developer portals.
2. **6-Month Full-Stack Path:** TypeScript + Tailwind → React/Flutter → PostgreSQL & Supabase (Auth + RLS) → ship a live Cameroonian product!
3. **Ecosystem Hubs:** Silicon Mountain (Buea), ActivSpaces (Douala/Buea), OngolaLab (Yaoundé).`;
  }

  // 10. DROIT
  if (slug === 'droit') {
    return lang === 'fr'
      ? `### ⚖️ IA Droit Camerounais & OHADA

*Information juridique générale — consultez un avocat inscrit au Barreau du Cameroun pour tout acte officiel.*

1. **Vérifier un Titre Foncier avant d'acheter un terrain (Vital !) :**
   - Exigez la copie du titre foncier et demandez un **Certificat de Propriété récent** directement à la Conservation Foncière du département (vérifie l'identité du propriétaire, les hypothèques ou litiges).
   - Faites vérifier les bornes par un géomètre assermenté et passez **obligatoirement devant un Notaire** pour l'acte de vente !
2. **Code du Travail Camerounais :**
   - Tout CDI/CDD doit être écrit, salaire ≥ SMIG, déclaration obligatoire à la **CNPS**, respect du préavis légal et motif réel en cas de licenciement.
3. **Actes Uniformes OHADA :** Choisissez entre **ETS** (simple), **SARL** (responsabilité limitée aux apports) ou **SAS** (idéale pour startups et investisseurs).

🏛️ *Besoin d'un conseil formel ? Contactez **Me Rodrigue Tchatchoua** ou **Étude Me Sylvie Atangana** dans le Marketplace !*`
      : `### ⚖️ Cameroon Law & OHADA AI

*Educational guidance only — consult a licensed Cameroon Bar lawyer or notary for formal legal action.*

1. **Land Title Verification:** Always request a fresh *Certificat de Propriété* directly from the Land Registry (*Conservation Foncière*), inspect survey beacons, and complete the deed exclusively through a licensed **Notary**.
2. **Labor Code:** Written contracts, CNPS registration, statutory notice periods, and documented grounds for dismissal.
3. **OHADA Entities:** Compare ETS, SARL (limited liability), and SAS (investor-friendly for startups).`;
  }

  // 11. SECURITE
  if (slug === 'securite') {
    return lang === 'fr'
      ? `### 🛡️ IA Sécurité & Anti-Arnaques Cameroun

1. **Stop aux Arnaques MTN MoMo / Orange Money :**
   - **Piège classique :** Un inconnu vous envoie un faux SMS de dépôt et appelle en panique pour demander un remboursement. **Ne remboursez JAMAIS sans vérifier votre solde réel via \`*126#\` ou \`#150#\` !**
   - Ne partagez jamais votre code PIN ni aucun code OTP par téléphone (MTN et Orange ne le demandent jamais).
   - Signalez les cyber-arnaques à l'**ANTIC** (*cir.antic.cm*).
2. **Vidéosurveillance Solaire Résistante aux Coupures :**
   - Kit 4 caméras HD + NVR + onduleur/solaire avec accès smartphone 4G : **180 000 à 350 000 FCFA** installé.
3. **Cybersécurité PME :** Activez la double authentification (2FA), sauvegardez vos données comptables hors ligne + cloud chiffré chaque semaine.

🔒 *Contactez **CamGuard Solaire & CCTV** ou **Ing. Patrick Mvele** dans le Marketplace Sécurité !*`
      : `### 🛡️ Security & Cyber Protection AI Cameroon

1. **Mobile Money Anti-Scam Golden Rule:** Never trust an incoming deposit SMS alone — ALWAYS dial \`*126#\` or \`#150#\` to verify your real balance, and never share PIN/OTP codes.
2. **Power-Outage-Proof CCTV:** 4-camera solar/battery HD kit with 4G smartphone viewing costs ~180,000–350,000 FCFA installed.
3. **SME Cyber Hygiene:** Enable 2FA everywhere and maintain weekly encrypted cloud + offline backups.`;
  }

  // 12. TRANSPORT
  if (slug === 'transport') {
    return lang === 'fr'
      ? `### 🚚 IA Transport & Logistique Cameroun

1. **Budget Déménagement & Fret Interurbain (Estimations FCFA) :**
   - Déménagement intra-urbain (Douala ou Yaoundé) : **45 000 – 120 000 FCFA** selon volume.
   - Trajet **Douala ↔ Yaoundé** (camionnette/camion) : **120 000 – 280 000 FCFA**.
   - Expédition colis express interurbain (Douala, Yaoundé, Bafoussam, Kribi, Garoua) : **2 500 – 10 000 FCFA**.
2. **Documents Obligatoires en Circulation :** Permis de conduire, Carte Grise, Assurance valide (carte rose), Visite technique à jour, Vignette automobile et extincteur/triangle.
3. **Rentabiliser une Flotte VTC / Livraison :** Suivi GPS, contrat clair avec le chauffeur, entretien préventif tous les 5 000 km et encaissement journalier via Mobile Money.

👉 *Réservez **Express 237 Logistique**, **Prestige Drive** ou **Déménagement Serein CM** dans le Marketplace !*`
      : `### 🚚 Transport & Logistics AI Cameroon

- **Moving Estimates:** Intra-city 45,000–120,000 FCFA; Douala ↔ Yaoundé 120,000–280,000 FCFA; Express parcels from 2,500–10,000 FCFA.
- **Mandatory Vehicle Papers:** Driver's license, registration (*Carte Grise*), valid insurance, technical inspection, road tax (*vignette*), safety kit.
- Book verified logistics partners directly in the **Transport Marketplace**!`;
  }

  // 13. ARTISANAT & 14. CULTURE
  if (slug === 'artisanat') {
    return lang === 'fr'
      ? `### 🪵 IA Artisanat Camerounais — Savoir-Faire, Devis & Export

1. **Repères Prix Artisanat Sur Mesure (FCFA) :**
   - Tenue **Toghu / Ndop** brodée sur mesure : **45 000 – 150 000 FCFA** selon densité de broderie.
   - Salon complet bois massif (Bubinga / Moabi) : **350 000 – 1 200 000 FCFA**.
   - Sculpture bronze / bois d'ébène de Foumban : **25 000 – 250 000 FCFA**.
2. **Développer & Exporter son Atelier :**
   - Photographiez vos pièces en lumière naturelle, créez un catalogue WhatsApp/Instagram bilingue (FR/EN) pour la diaspora (Europe, USA, Canada) et utilisez DHL/Chronopost + paiement sécurisé.
3. **Hauts Lieux :** Village Artisanal de Foumban, Centre Artisanal de Yaoundé (Intendance), Marché des Fleurs (Douala).`
      : `### 🪵 Cameroon Crafts & Artisanship AI

- **Bespoke FCFA Ranges:** Custom embroidered Toghu/Ndop outfit (45,000–150,000 FCFA), solid Bubinga/Moabi living room set (350,000–1,200,000 FCFA), Foumban bronze/wood sculptures (25,000–250,000 FCFA).
- **Diaspora Export Tip:** Showcase craftsmanship with crisp bilingual catalogs and clear production lead times.`;
  }

  if (slug === 'culture') {
    return lang === 'fr'
      ? `### 🎭 IA Culture & Patrimoine Camerounais

1. **Grands Festivals Incontournables :**
   - **Le Ngondo** (Douala, Décembre) — Fête traditionnelle du peuple Sawa sur les berges du Wouri.
   - **Le Nguon** (Foumban) — Patrimoine culturel immatériel UNESCO du Royaume Bamoun.
   - **Festival des Arts & Cultures (FESTICO / FENAC)** & **Nyem-Nyem** (Adamaoua).
2. **Salutations en Langues Nationales :**
   - **Duala :** *Mbolo !* (Bonjour) — *Na som !* (Merci)
   - **Ewondo :** *Mbolo !* (Bonjour) — *Akeva !* (Merci)
   - **Ghomala' (Bamiléké) :** *O la'a kè ?* (Comment vas-tu ?) — *Nà'a pù !* (Merci)
   - **Fulfulde :** *Jam waali !* (Bonjour) — *Useko !* (Merci)
3. **Droits d'Auteur :** Déclarez vos œuvres musicales à la **SONACAM** pour percevoir vos redevances et sécuriser vos contrats de scène.`
      : `### 🎭 Cameroon Culture & Heritage AI

1. **Iconic Festivals:** **Ngondo** (Douala, Sawa heritage on the Wouri River), **Nguon** (Foumban, UNESCO Bamoun heritage), and regional arts festivals nationwide.
2. **National Language Greetings:** Duala (*Mbolo / Na som*), Ewondo (*Mbolo / Akeva*), Ghomala' (*O la'a kè?*), Fulfulde (*Jam waali / Useko*).
3. **Artist Rights:** Register tracks with **SONACAM** to safeguard royalties across Cameroon.`;
  }

  // DYNAMIC / CUSTOM DOMAINS (Unlimited — works intelligently for ANY domain in the world!)
  const domainName = lang === 'fr' ? domain.name_fr : domain.name_en;

  if (hasAny(q, ['budget', 'prix', 'cout', 'tarif', 'fcfa', 'combien', 'cost', 'price'])) {
    return lang === 'fr'
      ? `### 💰 Estimation Budget FCFA — ${domainName} au Cameroun

Voici les ordres de grandeur réalistes pour vous lancer ou réserver un service en **${domainName}** au Cameroun :

1. **Découverte / Initiation :** \`12 000 – 30 000 FCFA\` par séance ou prestation de base.
2. **Formation pratique / Équipement de démarrage :** \`60 000 – 250 000 FCFA\` selon le niveau de matériel choisi.
3. **Projet professionnel / Clé en main :** \`300 000 FCFA+\` avec devis détaillé et paiement échelonné sécurisé.

💡 **Conseil CAM-E :** Comparez les 4 prestataires vérifiés de l'onglet **Marketplace** pour **${domainName}**, discutez directement avec eux via le Chat intégré pour obtenir un devis exact, puis réglez en toute sécurité par **MTN MoMo ou Orange Money** !`
      : `### 💰 FCFA Budget Guide — ${domainName} in Cameroon

Typical realistic cost tiers in Cameroon for **${domainName}**:
1. **Discovery / Single Session:** \`12,000 – 30,000 FCFA\`
2. **Starter Kit / Practical Training:** \`60,000 – 250,000 FCFA\`
3. **Pro / Turnkey Project:** \`300,000+ FCFA\` with milestone billing.

💡 *Compare the verified providers in the **Marketplace** tab for **${domainName}**, chat for a custom quote, and check out securely via **MTN MoMo or Orange Money**!*`;
  }

  if (hasAny(q, ['business', 'rentab', 'argent', 'client', 'gagner', 'lancer', 'entreprise', 'profit', 'money'])) {
    return lang === 'fr'
      ? `### 📈 Transformer « ${domainName} » en Activité Rentable au Cameroun

Plan d'action concret en 4 étapes :

1. **Positionnement & Niche :** Ciblez une demande claire dans les grands pôles (Douala, Yaoundé, Kribi, Bafoussam, Buea) où les clients cherchent de la fiabilité et de la transparence en FCFA.
2. **Offres en 3 Niveaux :** Créez un pack Découverte accessible, un pack Standard (le plus vendu) et un pack Premium VIP.
3. **Acquisition Locale :** Inscrivez-vous immédiatement comme **Prestataire sur CAM-E-ECOSYSTEM** (bouton *« Devenir Prestataire »* en haut de cette page !), publiez vos réalisations sur WhatsApp Business/TikTok et acceptez **MTN MoMo & Orange Money**.
4. **Formalisation :** Déclarez un ETS au CFCE (~45 000 FCFA) dès vos premiers clients réguliers pour facturer des entreprises.

🚀 *Dites-moi votre ville et votre budget de départ : je vous aide à bâtir votre offre commerciale !*`
      : `### 📈 Building a Profitable Business in "${domainName}" in Cameroon

1. **Clear Positioning:** Focus on quality & transparent FCFA pricing across Douala, Yaoundé, Kribi, Bafoussam, or Buea.
2. **3-Tier Packaging:** Offer Entry, Standard (best-seller), and VIP packages.
3. **Fast Client Acquisition:** Click **"Become a Provider"** right on this domain page to list your services on CAM-E-ECOSYSTEM, showcase proof on WhatsApp/TikTok, and accept **MTN MoMo & Orange Money**.
4. **Formalize:** Register an ETS at CFCE (~45,000 FCFA) to win corporate contracts.`;
  }

  return lang === 'fr'
    ? `### ✨ Guide Expert — ${domainName} au Cameroun

Voici une feuille de route claire préparée par **${domain.ai_name_fr}** pour réussir dans le domaine **${domainName}** :

#### 1. Par où commencer dès aujourd'hui ?
- **Clarifiez votre objectif :** Découverte personnelle, formation certifiante ou lancement d'une activité rémunératrice en **${domainName}**.
- **Appuyez-vous sur des experts locaux :** Nous avons déjà identifié des spécialistes vérifiés en **${domainName}** dans l'onglet **Marketplace** avec leurs tarifs en FCFA et leur ville.

#### 2. Équipement, Qualité & Sécurité
- Commencez toujours par louer ou tester avec un encadrant certifié avant d'investir dans du matériel coûteux.
- Demandez un devis détaillé et vérifiez les avis clients directement dans le Chat CAM-E-ECOSYSTEM.

#### 3. Ressources & Étapes suivantes
- Consultez l'onglet **Ressources & Guides** de cette page pour nos fiches pratiques sur **${domainName}**.
- Posez-moi une question plus ciblée : *« Quel budget FCFA prévoir ? »*, *« Quelles sont les meilleures villes au Cameroun pour ${domainName} ? »* ou *« Comment en faire un business rentable ? »*`
    : `### ✨ Expert Roadmap — ${domainName} in Cameroon

Prepared by **${domain.ai_name_en}** specifically for **${domainName}**:

1. **Start Smart:** Define whether your goal is personal mastery, accredited training, or a commercial venture in **${domainName}**.
2. **Connect Locally:** Explore the verified **${domainName}** providers already listed in the **Marketplace** tab with transparent FCFA rates and in-app chat.
3. **Safety & Gear First:** Begin with guided sessions or rentals before buying expensive specialized equipment.

💡 *Ask me something specific like "What FCFA budget do I need?", "Best cities in Cameroon for ${domainName}", or "How to monetize ${domainName}"!*`;
}
