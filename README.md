# CAM-E-ECOSYSTEM 🇨🇲

**L'Écosystème Numérique Complet du Cameroun / Cameroon's Complete Digital Ecosystem**

Built with **React + TypeScript + Tailwind CSS + Vite + Supabase (Auth, PostgreSQL, RLS & Realtime)**, styled in Cameroon's signature **Green (`#007A5E`), Red (`#CE1126`), and Yellow (`#FCD116`)** with a complete top-bar **FR | EN** bilingual toggle (French by default).

## Core Features

1. **Supabase Auth + Database Profiles + 9 Ecosystem Roles**
   - Real Sign Up / Sign In backed by Supabase Auth and `public.profiles` (auto-synced via Postgres trigger).
   - Selectable roles: `Client`, `Provider (Prestataire)`, `Student (Élève/Étudiant)`, `Teacher (Enseignant)`, `Farmer (Agriculteur)`, `Trader (Commerçant)`, `Athlete (Athlète)`, `Artist (Artiste)`, `Doctor (Médecin)`.

2. **Unlimited Dynamic Domains (`AUTRE / OTHER`)**
   - 14 Core Domains on Home: **Carrière & Métiers, Business & Commerce, Agriculture, Éducation, Santé, Sport, Artisanat, Gastronomie, Astronomie, Technologie, Droit, Sécurité, Transport, Culture** + special **`AUTRE / OTHER`** card.
   - Typing any new domain (e.g., *Plongée*, *Apiculture*, *Architecture*, *Aviation*, *Cinéma*) automatically generates the domain page, dedicated AI assistant, local Cameroon providers in FCFA, and guides, persists them to Supabase, and adds the new domain to the Home grid. Never shows "domain not found".

3. **Dedicated Specialized AI Assistant per Domain**
   - **IA Carrière**: Orientation to Cameroonian schools/universities (UY1, ENSP, FMSB, ESSEC, ENAM, ENS, UB), CV generator, salary & job guidance.
   - **IA Business**: FCFA pricing & margins, WhatsApp Business sales, MTN MoMo / Orange Money merchant strategies, CFCE registration.
   - **IA Agriculture**: 5 Cameroon agro-ecological zone planting calendars, disease control, livestock budgets, FCFA market prices.
   - **IA Éducation (Répétiteur)**: Class (`6ème`–`Terminale`), Exam (`BEPC`, `Probatoire`, `BAC`, `GCE`, `ENS`, `ENAM`) and subject tutor with worked exercises and exam correction explanations.
   - **IA Santé**: General health & prevention guidance, Cameroon emergency numbers (SAMU 119 / Pompiers 118), hospital and doctor referrals.
   - **IA Gastronomie, IA Astronomie, IA Sport, IA Artisanat, IA Technologie, IA Droit, IA Sécurité, IA Transport, IA Culture + Every Dynamic Domain AI**.

4. **Education Hub (BEPC, Probatoire, BAC, Concours ENS & ENAM)**
   - Searchable & filterable archive of official-style past exams with full papers, official marking schemes, instant file downloads, and interactive **Explain Correction with AI** walkthroughs.

5. **FCFA Marketplace + WhatsApp-Style Chat + MTN MoMo / Orange Money Checkout**
   - Verified Cameroonian providers in every domain with avatar, city/neighborhood, FCFA pricing, ratings, and **"Devenir Prestataire"** self-registration.
   - Built-in WhatsApp-style messaging with Supabase persistence (`chat_conversations`, `chat_messages`).
   - Interactive **MTN MoMo (`*126#`)** and **Orange Money (`#150#`)** simulation with USSD PIN confirmation, downloadable digital receipt, and order history (`public.orders`).

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
