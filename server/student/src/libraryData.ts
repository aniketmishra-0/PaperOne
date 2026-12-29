export type NoteItem = {
  id: string
  code: string
  title: string
  titleHi: string
  summary: string
  summaryHi: string
  subj: string
  exams: string[]
  type: 'Formula Sheet' | 'Mind Map' | 'Short Notes'
  lang: 'EN' | 'HI' | 'Bilingual'
  pgs: number
  sz: string
  url: string
  updated: string
}

export type BriefingItem = {
  id: string
  code: string
  date: string
  month: string
  title: string
  titleHi: string
  category: string
  exams: string[]
  lang: 'EN' | 'HI'
  readTime: string
  highlights: string[]
  highlightsHi: string[]
  quizPrompt: string
}

export type Flashcard = {
  id: string
  subj: string
  topic: string
  exams: string[]
  front: string
  formula: string
  back: string
}

export const SAVED_KEY = 'paperone_saved_pdfs_v1'
export const VOTED_KEY = 'paperone_voted_doubts_v1'
export const DOUBT_SUBJECTS = ['Physics', 'Chemistry', 'Maths', 'Biology', 'Quant', 'Reasoning', 'Polity', 'Pedagogy']

export const NOTES: NoteItem[] = [
  {
    id: 'n1',
    code: 'PHY',
    title: 'Electrostatics Formula & Flux Vault',
    titleHi: 'स्थिरवैद्युत सूत्र और फ्लक्स नोट्स',
    summary: "Coulomb's law, Gauss's theorem, electric dipole torque, and hollow sphere field cases.",
    summaryHi: 'कूलॉम का नियम, गॉस प्रमेय, द्विध्रुव आघूर्ण और खोखले गोले के विद्युत क्षेत्र।',
    subj: 'Physics',
    exams: ['jee', 'neet', 'school'],
    type: 'Formula Sheet',
    lang: 'Bilingual',
    pgs: 2,
    sz: '3.3 KB',
    url: '/notes/n-1.pdf',
    updated: 'Dec 2026',
  },
  {
    id: 'n2',
    code: 'CHM',
    title: 'Named Organic Reactions Quick Map',
    titleHi: 'प्रमुख कार्बनिक अभिक्रियाएँ माइंड मैप',
    summary: 'Reagents, intermediates, and selectivity traps for Aldol, Cannizzaro, and Sandmeyer.',
    summaryHi: 'एल्डोल, कैनिज़ारो और सैंडमायर अभिक्रियाओं के अभिकर्मक व शॉर्टकट।',
    subj: 'Chemistry',
    exams: ['jee', 'neet', 'school'],
    type: 'Mind Map',
    lang: 'EN',
    pgs: 2,
    sz: '3.3 KB',
    url: '/notes/n-2.pdf',
    updated: 'Dec 2026',
  },
  {
    id: 'n3',
    code: 'MTH',
    title: 'Calculus Integration & Limits Digest',
    titleHi: 'कलन समाकलन और सीमा संक्षिप्त नोट्स',
    summary: 'Standard integrals, ILATE order, King property shortcuts, and L’Hôpital triggers.',
    summaryHi: 'मानक समाकलन, ILATE नियम और त्वरित सीमा शॉर्टकट।',
    subj: 'Maths',
    exams: ['jee', 'school'],
    type: 'Short Notes',
    lang: 'EN',
    pgs: 2,
    sz: '3.3 KB',
    url: '/notes/n-3.pdf',
    updated: 'Dec 2026',
  },
  {
    id: 'n4',
    code: 'POL',
    title: 'Indian Polity · Articles & Writs Handbook',
    titleHi: 'भारतीय राजव्यवस्था · अनुच्छेद व रिट हैंडबुक',
    summary: 'Fundamental Rights (12–35), DPSP comparisons, and Supreme Court vs High Court writs.',
    summaryHi: 'मौलिक अधिकार (12–35), नीति निदेशक तत्व और रिट अधिकार क्षेत्र।',
    subj: 'Polity',
    exams: ['upsc', 'ssc', 'teaching'],
    type: 'Short Notes',
    lang: 'Bilingual',
    pgs: 2,
    sz: '3.4 KB',
    url: '/notes/n-4.pdf',
    updated: 'Dec 2026',
  },
]

export const BRIEFINGS: BriefingItem[] = [
  {
    id: 'ca-dec-pol',
    code: 'CA',
    date: '28 December 2026',
    month: 'Dec 2026',
    title: 'Polity, Bills & Governance Snapshot',
    titleHi: 'राजव्यवस्था, विधेयक और शासन सारांश',
    category: 'Polity & Governance',
    exams: ['upsc', 'ssc', 'teaching'],
    lang: 'EN',
    readTime: '4 min read',
    highlights: [
      'Review Money Bill (Art. 110) vs Financial Bill (Art. 117) certification and Rajya Sabha limits.',
      'Revisit key Constitutional Amendment procedures under Article 368 (simple vs special + state ratification).',
      'Compare statutory bodies vs constitutional bodies: Election Commission (Art. 324) and Finance Commission (Art. 280).',
      'Track recent Parliamentary committee recommendations on digital governance and citizen data rights.',
    ],
    highlightsHi: [
      'धन विधेयक (अनुच्छेद 110) बनाम वित्त विधेयक (अनुच्छेद 117) के बीच मुख्य अंतर दोहराएँ।',
      'अनुच्छेद 368 के अंतर्गत संविधान संशोधन प्रक्रिया के प्रकार याद रखें।',
      'संवैधानिक बनाम वैधानिक निकायों (निर्वाचन आयोग, वित्त आयोग) की तुलना करें।',
    ],
    quizPrompt: 'Create 3 quick MCQ questions on Money Bill vs Financial Bill and Article 368 for UPSC/SSC practice with answers.',
  },
  {
    id: 'ca-dec-eco',
    code: 'ECO',
    date: '26 December 2026',
    month: 'Dec 2026',
    title: 'Banking Awareness & Economy Capsule',
    titleHi: 'बैंकिंग जागरूकता और अर्थव्यवस्था कैप्सूल',
    category: 'Economy & Banking',
    exams: ['banking', 'ssc', 'upsc'],
    lang: 'EN',
    readTime: '3 min read',
    highlights: [
      'Key policy tools: Repo Rate, SDF, MSF, CRR, and SLR — know which tool directly absorbs surplus liquidity.',
      'Priority Sector Lending (PSL) targets for domestic commercial banks vs RRBs and Small Finance Banks.',
      'Difference between CPI (headline inflation anchor) and WPI (producer-level price movement).',
      'Basel III capital buffers: CET1, Tier 1, and Capital Conservation Buffer quick-recall table.',
    ],
    highlightsHi: [
      'रेपो दर, SDF, MSF, CRR और SLR के कार्य व अंतर समझें।',
      'प्राथमिकता क्षेत्र ऋण (PSL) के लक्ष्य दोहराएँ।',
      'CPI और WPI मुद्रास्फीति सूचकांकों की तुलना याद रखें।',
    ],
    quizPrompt: 'Give me 3 Banking Awareness MCQs covering Repo Rate, PSL targets, and Basel III norms with short explanations.',
  },
  {
    id: 'ca-dec-sci',
    code: 'SCI',
    date: '22 December 2026',
    month: 'Dec 2026',
    title: 'Science, Space & Railway Tech Brief',
    titleHi: 'विज्ञान, अंतरिक्ष और रेलवे तकनीक सारांश',
    category: 'Science & Tech',
    exams: ['railway', 'ssc', 'upsc'],
    lang: 'HI',
    readTime: '4 min read',
    highlights: [
      'Revise GSLV vs LVM3 vs PSLV payload capacities and target orbits (LEO, GTO, SSO).',
      'Hydrogen fuel cells vs Li-ion batteries: energy density, byproducts, and transit applications.',
      'Indian Railways modernization concepts: regenerative braking, Kavach safety layer, and dedicated freight corridors.',
      'Core static science: SI units, electromagnetic spectrum order, and common alloy compositions.',
    ],
    highlightsHi: [
      'PSLV, GSLV और LVM3 की पेलोड क्षमता व कक्षाएँ (LEO, GTO, SSO) दोहराएँ।',
      'हाइड्रोजन ईंधन सेल बनाम लिथियम-आयन बैटरी के प्रमुख उपयोग।',
      'भारतीय रेलवे सुरक्षा प्रणाली (कवच) और पुनर्योजी ब्रेकिंग की मूल अवधारणा।',
      'सामान्य विज्ञान: SI मात्रक, विद्युत चुम्बकीय स्पेक्ट्रम और प्रमुख मिश्रधातुएँ।',
    ],
    quizPrompt: 'Quiz me with 3 short Hindi/English questions on PSLV vs LVM3, Kavach railway safety, and SI units.',
  },
  {
    id: 'ca-nov-gk',
    code: 'GK',
    date: '30 November 2026',
    month: 'Nov 2026',
    title: 'Static GK, Awards & Teaching Pedagogy Notes',
    titleHi: 'स्टैटिक GK, पुरस्कार और शिक्षण शास्त्र नोट्स',
    category: 'Static GK & Education',
    exams: ['ssc', 'railway', 'teaching', 'banking'],
    lang: 'HI',
    readTime: '3 min read',
    highlights: [
      'Indian classical dances and their home states, paired with UNESCO Intangible Cultural Heritage entries.',
      'National parks, biosphere reserves, and Ramsar wetlands — map-based quick elimination tips.',
      'Major child development frameworks: Piaget stages, Vygotsky ZPD, and Kohlberg moral levels.',
      'High-frequency NEP 2020 highlights: 5+3+3+4 structure, foundational literacy, and holistic progress cards.',
    ],
    highlightsHi: [
      'भारत के शास्त्रीय नृत्य और उनके राज्य तथा यूनेस्को विरासत स्थल दोहराएँ।',
      'राष्ट्रीय उद्यान, बायोस्फीयर रिज़र्व और रामसर आर्द्रभूमियों की त्वरित सूची।',
      'बाल विकास सिद्धांत: पियाजे की अवस्थाएँ, वाइगोत्स्की का ZPD और कोहलबर्ग स्तर।',
      'NEP 2020 की प्रमुख बातें: 5+3+3+4 संरचना और समग्र प्रगति कार्ड।',
    ],
    quizPrompt: 'Ask me 3 quick quiz questions on NEP 2020 (5+3+3+4), Piaget stages, and Indian classical dances.',
  },
]

export const FLASHCARDS: Flashcard[] = [
  {
    id: 'fc-1',
    subj: 'Physics',
    topic: 'Electrostatics',
    exams: ['jee', 'neet', 'school'],
    front: "Gauss's Law in integral form",
    formula: '∮ E · dA = q_in / ε₀',
    back: 'Total electric flux through any closed surface equals the net enclosed charge divided by ε₀.',
  },
  {
    id: 'fc-2',
    subj: 'Chemistry',
    topic: 'Physical Chem',
    exams: ['jee', 'neet', 'school'],
    front: 'Nernst Equation at 298 K',
    formula: 'E = E° − (0.0591 / n) log₁₀ Q',
    back: 'Relates electrode/cell potential under non-standard conditions to standard potential and reaction quotient Q.',
  },
  {
    id: 'fc-3',
    subj: 'Maths',
    topic: 'Calculus',
    exams: ['jee', 'school'],
    front: 'Integration by Parts (ILATE)',
    formula: '∫ u dv = uv − ∫ v du',
    back: 'Choose u in priority order: Inverse, Logarithmic, Algebraic, Trigonometric, Exponential.',
  },
  {
    id: 'fc-4',
    subj: 'Quant',
    topic: 'Compound Interest',
    exams: ['ssc', 'banking', 'railway'],
    front: '2-Year CI − SI Difference Shortcut',
    formula: 'CI − SI = P × (R / 100)²',
    back: 'Directly computes the difference between Compound and Simple Interest for 2 years without step expansion.',
  },
  {
    id: 'fc-5',
    subj: 'Quant',
    topic: 'Profit & Loss',
    exams: ['ssc', 'banking', 'railway'],
    front: 'Successive Percentage Change',
    formula: 'Net % = x + y + (xy / 100)',
    back: 'Works for successive discounts (negative values), price hikes, or area change problems.',
  },
  {
    id: 'fc-6',
    subj: 'Polity',
    topic: 'Constitution',
    exams: ['upsc', 'ssc', 'teaching'],
    front: 'Writ Jurisdiction Articles',
    formula: 'Art. 32 (SC) · Art. 226 (HC)',
    back: 'Article 32 enforces Fundamental Rights via the Supreme Court; Article 226 gives High Courts wider writ powers.',
  },
  {
    id: 'fc-7',
    subj: 'Biology',
    topic: 'Cell Division',
    exams: ['neet', 'school'],
    front: 'DNA Content After S-Phase',
    formula: 'Chromosome: 2n → 2n | DNA: 2C → 4C',
    back: 'DNA replicates during S-phase so amount doubles to 4C while chromosome count stays unchanged.',
  },
  {
    id: 'fc-8',
    subj: 'Pedagogy',
    topic: 'Child Development',
    exams: ['teaching'],
    front: "Vygotsky's ZPD Concept",
    formula: 'ZPD = Potential − Independent Level',
    back: 'Zone of Proximal Development is the gap between what a learner does alone and with guided scaffolding.',
  },
]

export function readIdSet(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function writeIdSet(key: string, values: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(values))
  } catch {}
}
