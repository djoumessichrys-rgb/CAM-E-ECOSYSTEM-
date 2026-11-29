import { slugifyDomain } from './supabase';
import type { DomainItem, DomainResource, ProviderItem } from '../types';

interface DomainArchetype {
  keywords: string[];
  icon: string;
  accent: string;
  gradient: string;
  cities: { city: string; hood: string }[];
  basePrices: number[];
  unitFr: string;
  unitEn: string;
  tagsFr: string[];
  roleTemplates: { titleFr: string; titleEn: string; bioFr: (d: string) => string; bioEn: (d: string) => string }[];
}

const ARCHETYPES: DomainArchetype[] = [
  {
    keywords: ['plongee', 'diving', 'surf', 'mer', 'ocean', 'peche', 'fishing', 'nautique', 'natation', 'bateau', 'yacht', 'voile', 'aquatique', 'kribi', 'limbe'],
    icon: 'Waves',
    accent: '#0284C7',
    gradient: 'from-cyan-700 via-sky-800 to-blue-950',
    cities: [
      { city: 'Kribi', hood: 'Chutes de la Lobé' },
      { city: 'Limbe', hood: 'Down Beach' },
      { city: 'Douala', hood: 'Bonapriso' },
      { city: 'Kribi', hood: 'Grand Batanga' },
    ],
    basePrices: [25000, 45000, 18000, 60000],
    unitFr: 'sortie / séance',
    unitEn: 'session / trip',
    tagsFr: ['Kribi', 'Limbe', 'Certifié', 'Matériel inclus'],
    roleTemplates: [
      {
        titleFr: 'Moniteur Certifié & Baptême',
        titleEn: 'Certified Instructor & Discovery Session',
        bioFr: (d) => `Encadrement professionnel en ${d} sur la côte camerounaise (Kribi & Limbe). Équipement complet de sécurité fourni et accompagnement débutants à confirmés.`,
        bioEn: (d) => `Professional ${d} coaching along Cameroon's coast (Kribi & Limbe). Full safety gear provided for beginners to advanced explorers.`,
      },
      {
        titleFr: 'Centre & Club Expéditions',
        titleEn: 'Expedition Club & Training Center',
        bioFr: (d) => `Sorties guidées, formations certifiantes et location d'équipement haut de gamme pour pratiquer ${d} en toute sécurité au Cameroun.`,
        bioEn: (d) => `Guided excursions, certification courses, and premium equipment rental to practice ${d} safely in Cameroon.`,
      },
      {
        titleFr: 'Fournisseur Équipement & Maintenance',
        titleEn: 'Gear Specialist & Equipment Supply',
        bioFr: (d) => `Vente, location et entretien du matériel spécialisé pour ${d}. Conseils personnalisés et livraison partout au Cameroun.`,
        bioEn: (d) => `Sales, rentals, and maintenance of specialized ${d} equipment with nationwide Cameroon delivery.`,
      },
      {
        titleFr: 'Guide Privé & Photographie',
        titleEn: 'Private Guide & Media Capture',
        bioFr: (d) => `Expériences privées sur mesure autour de ${d} pour familles, entreprises et touristes avec reportage photo/vidéo HD.`,
        bioEn: (d) => `Tailored private ${d} experiences for families, groups, and visitors including HD photo/video coverage.`,
      },
    ],
  },
  {
    keywords: ['apiculture', 'miel', 'abeille', 'elevage', 'foret', 'botanique', 'jardin', 'horticulture', 'permaculture', 'ecologie', 'environnement', 'pisciculture', 'beekeeping'],
    icon: 'Flower2',
    accent: '#15803D',
    gradient: 'from-emerald-700 via-green-800 to-amber-900',
    cities: [
      { city: 'Ngaoundéré', hood: 'Dang' },
      { city: 'Bafoussam', hood: 'Tamdja' },
      { city: 'Bamenda', hood: 'Oku / Up Station' },
      { city: 'Yaoundé', hood: 'Nsimeyong' },
    ],
    basePrices: [15000, 30000, 20000, 50000],
    unitFr: 'prestation',
    unitEn: 'service',
    tagsFr: ['Bio Cameroun', 'Formation', 'Rentable', 'Terrain'],
    roleTemplates: [
      {
        titleFr: 'Expert Technique & Formateur Terrain',
        titleEn: 'Field Expert & Practical Trainer',
        bioFr: (d) => `Accompagnement complet pour démarrer et rentabiliser votre projet en ${d} au Cameroun : installation, bonnes pratiques et débouchés commerciaux.`,
        bioEn: (d) => `End-to-end coaching to launch and scale your ${d} venture in Cameroon: setup, best practices, and market channels.`,
      },
      {
        titleFr: 'Coopérative & Fournisseur Matériel',
        titleEn: 'Cooperative & Equipment Supplier',
        bioFr: (d) => `Kits de démarrage complets, intrants de qualité et produits 100% camerounais liés à ${d}. Livraison interurbaine assurée.`,
        bioEn: (d) => `Complete starter kits, quality inputs, and 100% Cameroonian products for ${d} with intercity shipping.`,
      },
      {
        titleFr: 'Consultant Étude de Rentabilité (FCFA)',
        titleEn: 'FCFA Business Plan & Yield Consultant',
        bioFr: (d) => `Montage de business plan chiffré en FCFA, recherche de financements agricoles et structuration de coopérative en ${d}.`,
        bioEn: (d) => `Detailed FCFA business plans, agri-financing guidance, and cooperative setup for ${d}.`,
      },
      {
        titleFr: 'Collecteur & Distribution Locale',
        titleEn: 'Buyer & Local Distribution Partner',
        bioFr: (d) => `Conditionnement, certification qualité et commercialisation de vos productions en ${d} vers Yaoundé, Douala et la zone CEMAC.`,
        bioEn: (d) => `Packaging, quality assurance, and distribution of ${d} outputs to Yaoundé, Douala, and CEMAC markets.`,
      },
    ],
  },
  {
    keywords: ['immobilier', 'architecture', 'btp', 'construction', 'genie', 'maison', 'terrain', 'solaire', 'energie', 'electricite', 'plomberie', 'real estate', 'solar'],
    icon: 'Building2',
    accent: '#007A5E',
    gradient: 'from-emerald-800 via-teal-900 to-slate-900',
    cities: [
      { city: 'Douala', hood: 'Bonamoussadi' },
      { city: 'Yaoundé', hood: 'Odza' },
      { city: 'Kribi', hood: 'Dombé' },
      { city: 'Bafoussam', hood: 'Kamkop' },
    ],
    basePrices: [35000, 75000, 25000, 120000],
    unitFr: 'étude / devis',
    unitEn: 'study / quote',
    tagsFr: ['Devis FCFA', 'Agréé', 'Garantie', 'Clé en main'],
    roleTemplates: [
      {
        titleFr: 'Ingénieur / Spécialiste Agréé',
        titleEn: 'Licensed Specialist & Engineer',
        bioFr: (d) => `Études techniques, plans, devis quantitatifs en FCFA et supervision de chantier pour tout projet en ${d} au Cameroun.`,
        bioEn: (d) => `Technical blueprints, FCFA cost estimates, and project supervision for ${d} initiatives across Cameroon.`,
      },
      {
        titleFr: 'Entreprise Clé en Main Cameroun',
        titleEn: 'Turnkey Execution Company',
        bioFr: (d) => `Réalisation complète avec matériaux certifiés, respect des délais et suivi photo/WhatsApp pour résidents et diaspora.`,
        bioEn: (d) => `Full execution with certified materials, clear timelines, and transparent reporting for local and diaspora clients.`,
      },
      {
        titleFr: 'Audit, Maintenance & Dépannage',
        titleEn: 'Audit, Maintenance & Express Repair',
        bioFr: (d) => `Diagnostic rapide, mise aux normes et entretien préventif dans le domaine ${d} à Douala, Yaoundé et environs.`,
        bioEn: (d) => `Fast diagnostics, compliance upgrades, and preventive maintenance in ${d} across Douala & Yaoundé.`,
      },
      {
        titleFr: 'Conseil Investissement & Sécurisation',
        titleEn: 'Investment & Due-Diligence Advisor',
        bioFr: (d) => `Vérification administrative, comparaison des coûts du marché camerounais et accompagnement sécurisé en ${d}.`,
        bioEn: (d) => `Administrative verification, local market benchmarking, and safe advisory for ${d}.`,
      },
    ],
  },
  {
    keywords: ['cinema', 'film', 'mode', 'couture', 'fashion', 'musique', 'design', 'photo', 'danse', 'theatre', 'beaute', 'coiffure', 'maquillage', 'evenement', 'mariage'],
    icon: 'Clapperboard',
    accent: '#CE1126',
    gradient: 'from-rose-700 via-purple-800 to-amber-900',
    cities: [
      { city: 'Douala', hood: 'Bonapriso' },
      { city: 'Yaoundé', hood: 'Bastos' },
      { city: 'Buea', hood: 'Molyko' },
      { city: 'Bafoussam', hood: 'Centre-Ville' },
    ],
    basePrices: [25000, 50000, 15000, 80000],
    unitFr: 'prestation',
    unitEn: 'package',
    tagsFr: ['Créatif', 'Studio Pro', 'Sur mesure', 'Cameroun'],
    roleTemplates: [
      {
        titleFr: 'Studio Créatif & Production Pro',
        titleEn: 'Creative Studio & Pro Production',
        bioFr: (d) => `Direction artistique, création haut de gamme et réalisation professionnelle en ${d} à Douala et Yaoundé.`,
        bioEn: (d) => `Art direction, high-end creation, and professional execution in ${d} across Douala & Yaoundé.`,
      },
      {
        titleFr: 'Formateur & Académie Pratique',
        titleEn: 'Mentor & Practical Academy',
        bioFr: (d) => `Formations intensives, masterclasses et accompagnement portfolio pour percer professionnellement en ${d}.`,
        bioEn: (d) => `Intensive workshops, masterclasses, and portfolio coaching to launch your ${d} career.`,
      },
      {
        titleFr: 'Prestation Événementielle & Sur Mesure',
        titleEn: 'Event & Bespoke Services',
        bioFr: (d) => `Interventions pour mariages, lancements de marques, clips et événements d'entreprise autour de ${d}.`,
        bioEn: (d) => `Tailored bookings for weddings, brand launches, productions, and corporate events in ${d}.`,
      },
      {
        titleFr: 'Agent, Booking & Stratégie Digitale',
        titleEn: 'Booking, Strategy & Digital Growth',
        bioFr: (d) => `Monétisation, visibilité réseaux sociaux et contrats professionnels pour les talents de ${d} au Cameroun.`,
        bioEn: (d) => `Monetization, social visibility, and professional contracts for ${d} talents in Cameroon.`,
      },
    ],
  },
  {
    keywords: ['robotique', 'blockchain', 'crypto', 'ia', 'ai', 'drone', 'aviation', 'espace', 'electronique', 'telecom', 'data', 'gaming', 'esport', 'cyber', 'fintech'],
    icon: 'Rocket',
    accent: '#4F46E5',
    gradient: 'from-indigo-700 via-blue-800 to-emerald-900',
    cities: [
      { city: 'Buea', hood: 'Silicon Mountain' },
      { city: 'Yaoundé', hood: 'Ngoa-Ekellé' },
      { city: 'Douala', hood: 'Akwa' },
      { city: 'Yaoundé', hood: 'Bastos' },
    ],
    basePrices: [30000, 60000, 20000, 90000],
    unitFr: 'session / projet',
    unitEn: 'session / project',
    tagsFr: ['Innovation', 'Certifié', 'Formation', 'Tech 237'],
    roleTemplates: [
      {
        titleFr: 'Ingénieur & Architecte Spécialisé',
        titleEn: 'Lead Engineer & Specialist',
        bioFr: (d) => `Conception, prototypage et déploiement de solutions modernes en ${d} adaptées aux entreprises et startups du Cameroun.`,
        bioEn: (d) => `Design, prototyping, and deployment of modern ${d} solutions tailored to Cameroonian startups & enterprises.`,
      },
      {
        titleFr: 'Lab & Bootcamp de Formation',
        titleEn: 'Innovation Lab & Training Bootcamp',
        bioFr: (d) => `Apprenez ${d} par la pratique : projets réels, mentorat d'ingénieurs camerounais et certification professionnelle.`,
        bioEn: (d) => `Master ${d} hands-on with real projects, Cameroonian engineering mentors, and career certification.`,
      },
      {
        titleFr: 'Fournisseur Matériel & Kits Pro',
        titleEn: 'Pro Hardware & Kits Supplier',
        bioFr: (d) => `Importation, vente et configuration d'équipements professionnels pour ${d} avec support technique local.`,
        bioEn: (d) => `Sourcing, sales, and configuration of pro ${d} equipment with local technical support.`,
      },
      {
        titleFr: 'Consultant Stratégie & Conformité',
        titleEn: 'Strategy & Compliance Consultant',
        bioFr: (d) => `Accompagnement réglementaire, sécurité et intégration business de ${d} en zone CEMAC.`,
        bioEn: (d) => `Regulatory compliance, security, and commercial integration of ${d} across the CEMAC region.`,
      },
    ],
  },
];

const DEFAULT_ARCHETYPE: DomainArchetype = {
  keywords: [],
  icon: 'Compass',
  accent: '#007A5E',
  gradient: 'from-emerald-700 via-teal-800 to-amber-900',
  cities: [
    { city: 'Yaoundé', hood: 'Bastos' },
    { city: 'Douala', hood: 'Bonanjo' },
    { city: 'Bafoussam', hood: 'Tamdja' },
    { city: 'Kribi', hood: 'Centre-Ville' },
  ],
  basePrices: [15000, 25000, 12000, 40000],
  unitFr: 'prestation',
  unitEn: 'service',
  tagsFr: ['Expert Cameroun', 'Vérifié', 'Accompagnement', 'FCFA'],
  roleTemplates: [
    {
      titleFr: 'Spécialiste Principal & Conseil',
      titleEn: 'Lead Specialist & Consultant',
      bioFr: (d) => `Expert reconnu en ${d} au Cameroun. Diagnostic personnalisé, accompagnement sur mesure et conseils pratiques adaptés au marché local.`,
      bioEn: (d) => `Recognized ${d} specialist in Cameroon offering personalized guidance, hands-on service, and local market expertise.`,
    },
    {
      titleFr: 'Centre de Formation & Initiation',
      titleEn: 'Training Center & Coaching',
      bioFr: (d) => `Cours individuels et collectifs, ateliers pratiques et coaching certifiant pour maîtriser ${d} rapidement.`,
      bioEn: (d) => `1-on-1 and group courses, practical workshops, and coaching to master ${d} fast.`,
    },
    {
      titleFr: 'Prestataire Terrain & Équipement',
      titleEn: 'Field Provider & Equipment',
      bioFr: (d) => `Intervention rapide, fourniture de matériel fiable et service complet en ${d} avec paiement sécurisé MTN MoMo / Orange Money.`,
      bioEn: (d) => `Fast service delivery, reliable equipment, and full support for ${d} with MTN MoMo / Orange Money checkout.`,
    },
    {
      titleFr: 'Réseau Pro & Opportunités',
      titleEn: 'Pro Network & Project Partner',
      bioFr: (d) => `Mise en relation avec les meilleurs acteurs camerounais de ${d}, montage de devis FCFA et suivi qualité.`,
      bioEn: (d) => `Connect with top Cameroonian ${d} professionals, transparent FCFA quotes, and quality follow-up.`,
    },
  ],
};

const CAMEROONIAN_NAMES = [
  ['Ing. Marcel Essama', 'Mme Chantal Ngono', 'Cabinet Émergence 237', 'Yvan Kouamé'],
  ['Dr. Landry Mbida', 'Sonia Njikam', 'Atelier Excellence CM', 'Christian Abena'],
  ['Serge-Alain Moukouri', 'Raïssa Tchuente', 'Collectif Horizon 237', 'Ibrahima Mohamadou'],
  ['Pauline Ewane', 'Joël Ndi', 'Hub Pro Cameroun', 'Stéphanie Biya-Ngo'],
];

function titleCase(str: string): string {
  return str
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

function detectArchetype(normalized: string): DomainArchetype {
  for (const arch of ARCHETYPES) {
    if (arch.keywords.some((kw) => normalized.includes(kw))) {
      return arch;
    }
  }
  return DEFAULT_ARCHETYPE;
}

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function generateDynamicDomainBundle(rawInput: string): {
  domain: DomainItem;
  providers: ProviderItem[];
} {
  const cleanName = titleCase(rawInput.replace(/[-_]+/g, ' ')) || 'Nouveau Domaine';
  const slug = slugifyDomain(cleanName);
  const normalized = cleanName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const arch = detectArchetype(normalized);
  const seed = hashString(slug);
  const nameSet = CAMEROONIAN_NAMES[seed % CAMEROONIAN_NAMES.length];

  const resources: DomainResource[] = [
    {
      title_fr: `Guide Complet pour Démarrer en ${cleanName} au Cameroun`,
      title_en: `Complete Starter Guide to ${cleanName} in Cameroon`,
      category: 'Démarrage',
      summary_fr: `Étapes clés, budget estimatif en FCFA, matériel recommandé et erreurs à éviter pour réussir en ${cleanName}.`,
      summary_en: `Key steps, estimated FCFA budget, recommended gear, and essential tips to succeed in ${cleanName}.`,
    },
    {
      title_fr: `Meilleures Villes, Clubs & Opportunités (${cleanName})`,
      title_en: `Top Cities, Clubs & Opportunities (${cleanName})`,
      category: 'Réseau Cameroun',
      summary_fr: `Où pratiquer, se former et trouver des clients ou partenaires en ${cleanName} entre ${arch.cities[0].city}, ${arch.cities[1].city} et ${arch.cities[2].city}.`,
      summary_en: `Where to learn, practice, and find partners for ${cleanName} across ${arch.cities[0].city}, ${arch.cities[1].city}, and ${arch.cities[2].city}.`,
    },
    {
      title_fr: `Réglementation, Sécurité & Rentabilité FCFA — ${cleanName}`,
      title_en: `Regulations, Safety & FCFA Profitability — ${cleanName}`,
      category: 'Pro & Business',
      summary_fr: `Tarifs pratiqués au Cameroun, encaissement MTN MoMo / Orange Money et normes professionnelles pour ${cleanName}.`,
      summary_en: `Cameroon market rates, MTN MoMo / Orange Money billing, and professional standards for ${cleanName}.`,
    },
  ];

  const domain: DomainItem = {
    id: `dyn-${slug}-${Date.now()}`,
    slug,
    name_fr: cleanName,
    name_en: cleanName,
    tagline_fr: `IA experte, prestataires FCFA & ressources en ${cleanName}`,
    tagline_en: `Expert AI, FCFA providers & Cameroon resources for ${cleanName}`,
    description_fr: `Espace complet dédié à ${cleanName} au Cameroun : discutez avec IA ${cleanName}, comparez des prestataires vérifiés en FCFA (${arch.cities[0].city}, ${arch.cities[1].city}, ${arch.cities[2].city}), réservez via MTN MoMo / Orange Money et accédez aux guides pratiques.`,
    description_en: `Complete hub dedicated to ${cleanName} in Cameroon: chat with ${cleanName} AI, browse verified FCFA providers (${arch.cities[0].city}, ${arch.cities[1].city}, ${arch.cities[2].city}), pay via MTN MoMo / Orange Money, and explore local guides.`,
    icon: arch.icon,
    accent_color: arch.accent,
    cover_gradient: arch.gradient,
    ai_name_fr: `IA ${cleanName}`,
    ai_name_en: `${cleanName} AI`,
    ai_specialty_fr: `Expert ${cleanName} • Conseils, Tarifs FCFA & Pratique au Cameroun`,
    ai_specialty_en: `${cleanName} Expert • Guidance, FCFA Pricing & Cameroon Practice`,
    ai_welcome_fr: `Bienvenue dans **IA ${cleanName}** ! Ce domaine vient d'être créé spécialement pour vous sur CAM-E-ECOSYSTEM. Posez-moi toutes vos questions sur **${cleanName}** au Cameroun : comment débuter, quels budgets en FCFA prévoir, les meilleurs sites/formations, l'équipement nécessaire ou comment transformer cette passion en activité rentable !`,
    ai_welcome_en: `Welcome to **${cleanName} AI**! This domain was dynamically created for you on CAM-E-ECOSYSTEM. Ask me anything about **${cleanName}** in Cameroon: how to get started, FCFA budgets, best local spots/training, gear checklists, or how to turn it into a thriving business!`,
    quick_prompts_fr: [
      `Comment débuter en ${cleanName} au Cameroun ?`,
      `Quel budget en FCFA prévoir pour ${cleanName} ?`,
      `Meilleurs endroits, formations et équipements pour ${cleanName}`,
      `Comment rentabiliser une activité dans ${cleanName} au Cameroun ?`,
    ],
    quick_prompts_en: [
      `How to get started with ${cleanName} in Cameroon?`,
      `What FCFA budget should I plan for ${cleanName}?`,
      `Best spots, training & equipment for ${cleanName} in Cameroon`,
      `How to build a profitable business in ${cleanName} in Cameroon?`,
    ],
    resources,
    is_custom: true,
    sort_order: 200,
  };

  const bgPalette = ['d1fae5', 'fef3c7', 'e0f2fe', 'fce7f3'];
  const phonePrefixes = ['677', '699', '675', '694'];

  const providers: ProviderItem[] = arch.roleTemplates.map((tpl, idx) => {
    const loc = arch.cities[idx % arch.cities.length];
    const providerName = nameSet[idx % nameSet.length];
    const p1 = String(10 + ((seed + idx * 17) % 89)).padStart(2, '0');
    const p2 = String(10 + ((seed + idx * 31) % 89)).padStart(2, '0');
    const p3 = String(10 + ((seed + idx * 43) % 89)).padStart(2, '0');
    const ratingVal = idx === 0 ? 4.9 : idx === 1 ? 4.8 : idx === 2 ? 4.9 : 4.7;
    const reviewsVal = 14 + ((seed + idx * 19) % 45);

    return {
      id: `dyn-prov-${slug}-${idx}-${Date.now()}`,
      domain_slug: slug,
      name: providerName,
      title_fr: `${tpl.titleFr} — ${cleanName}`,
      title_en: `${tpl.titleEn} — ${cleanName}`,
      bio_fr: tpl.bioFr(cleanName),
      bio_en: tpl.bioEn(cleanName),
      city: loc.city,
      neighborhood: loc.hood,
      price_fcfa: arch.basePrices[idx % arch.basePrices.length],
      price_unit_fr: arch.unitFr,
      price_unit_en: arch.unitEn,
      rating: ratingVal,
      reviews_count: reviewsVal,
      avatar_url: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(
        `${slug}-${providerName}-${idx}`
      )}&backgroundColor=${bgPalette[idx % bgPalette.length]}`,
      phone: `+237 ${phonePrefixes[idx % phonePrefixes.length]} ${p1} ${p2} ${p3}`,
      is_verified: true,
      is_online: idx !== 3,
      response_time_fr: `~${6 + idx * 3} min`,
      response_time_en: `~${6 + idx * 3} min`,
      tags: [cleanName, loc.city, arch.tagsFr[idx % arch.tagsFr.length]],
    };
  });

  return { domain, providers };
}
