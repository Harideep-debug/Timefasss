import { AgentLogEntry, CaseItem, MatchCase } from './types';
import { ITEM_ILLUSTRATIONS } from './illustrations';
import { extractCluesHeuristic } from './agents/visionAgent';
import { runMatchDetectiveAgent } from './agents/matchAgent';

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

export function createInitialItems(): CaseItem[] {
  const rawItems: Array<Omit<CaseItem, 'clues'>> = [
    // --- 5 LOST ITEMS ---
    {
      id: 'CASE-409',
      type: 'lost',
      title: 'Matte Black Sony WF-1000XM5 Earbuds',
      category: 'Audio',
      description: 'Left my matte black Sony earbuds charging case on the 2nd floor quiet study desk. Has a small holographic astronaut sticker on the lid.',
      zone: 'Central Library',
      timestamp: hoursAgo(5),
      imageUrl: ITEM_ILLUSTRATIONS.sonyEarbuds,
      reporterName: 'Aarav Mehta',
      reporterEmail: 'aarav.mehta@university.edu',
      status: 'matched'
    },
    {
      id: 'CASE-412',
      type: 'lost',
      title: 'Silver 14" MacBook Sleeve + Calculus Notes',
      category: 'Books & Notes',
      description: 'Brushed silver laptop sleeve with a yellow MATH-204 calculus integral sticky note tucked in the front pocket.',
      zone: 'Innovation Lab',
      timestamp: hoursAgo(7),
      imageUrl: ITEM_ILLUSTRATIONS.macbookSleeve,
      reporterName: 'Maya Lin',
      reporterEmail: 'maya.lin@university.edu',
      status: 'matched'
    },
    {
      id: 'CASE-415',
      type: 'lost',
      title: 'University Smart Campus ID Card',
      category: 'ID & Cards',
      description: 'Dropped my student ID near the espresso counter. CS department 2026 validation hologram, ending in 409.',
      zone: 'Main Cafeteria',
      timestamp: hoursAgo(4),
      imageUrl: ITEM_ILLUSTRATIONS.campusIdCard,
      reporterName: 'Aarav Mehta',
      reporterEmail: 'aarav.mehta@university.edu',
      status: 'matched'
    },
    {
      id: 'CASE-418',
      type: 'lost',
      title: 'Cobalt Blue 32oz Hydro Flask',
      category: 'Accessories',
      description: 'Cobalt blue insulated bottle with an amber pentagon hackathon sticker near the middle.',
      zone: 'Sports Complex',
      timestamp: hoursAgo(18),
      imageUrl: ITEM_ILLUSTRATIONS.hydroFlask,
      reporterName: 'Jordan Vance',
      reporterEmail: 'j.vance@university.edu',
      status: 'open'
    },
    {
      id: 'CASE-421',
      type: 'lost',
      title: 'Espresso Brown Leather Bifold Wallet',
      category: 'ID & Cards',
      description: 'Brown leather wallet with a brass snap closure. Lost after evening lecture in Block-C.',
      zone: 'Block-C Auditorium',
      timestamp: hoursAgo(9),
      imageUrl: ITEM_ILLUSTRATIONS.leatherWallet,
      reporterName: 'Priya Nair',
      reporterEmail: 'priya.nair@university.edu',
      status: 'open'
    },

    // --- 5 FOUND ITEMS ---
    {
      id: 'CLUE-112',
      type: 'found',
      title: 'Black Wireless Earbuds Case w/ Astronaut Decal',
      category: 'Audio',
      description: 'Found matte black Sony earbuds case near Central Library study carrel 2B. Holographic astronaut sticker on the lid.',
      zone: 'Central Library',
      timestamp: hoursAgo(3.5),
      imageUrl: ITEM_ILLUSTRATIONS.sonyEarbuds,
      reporterName: 'Officer Elena Vance',
      reporterEmail: 'desk.officer@university.edu',
      isSensitive: true,
      status: 'matched'
    },
    {
      id: 'CLUE-115',
      type: 'found',
      title: 'Brushed Silver Laptop Sleeve w/ Math Sticky Note',
      category: 'Books & Notes',
      description: 'Turned in at Innovation Lab workbench 4. Silver 14-inch sleeve with yellow MATH-204 calculus note inside.',
      zone: 'Innovation Lab',
      timestamp: hoursAgo(5.5),
      imageUrl: ITEM_ILLUSTRATIONS.macbookSleeve,
      reporterName: 'Lab TA Sam',
      reporterEmail: 'sam.ta@university.edu',
      isSensitive: true,
      status: 'matched'
    },
    {
      id: 'CLUE-119',
      type: 'found',
      title: 'Student Campus ID Card (Protected)',
      category: 'ID & Cards',
      description: 'Picked up near Main Cafeteria coffee line. Blue header University Smart ID with 2026 hologram, CS prefix 409.',
      zone: 'Main Cafeteria',
      timestamp: hoursAgo(2.8),
      imageUrl: ITEM_ILLUSTRATIONS.campusIdCard,
      reporterName: 'Officer Elena Vance',
      reporterEmail: 'desk.officer@university.edu',
      isSensitive: true,
      status: 'matched'
    },
    {
      id: 'CLUE-123',
      type: 'found',
      title: 'Blue Insulated Water Bottle w/ Amber Sticker',
      category: 'Accessories',
      description: 'Found in Student Union atrium seating. Cobalt 32oz flask with pentagon HACK sticker.',
      zone: 'Student Union',
      timestamp: hoursAgo(6),
      imageUrl: ITEM_ILLUSTRATIONS.hydroFlask,
      reporterName: 'Campus Custodian',
      reporterEmail: 'facilities@university.edu',
      isSensitive: true,
      status: 'open'
    },
    {
      id: 'CLUE-127',
      type: 'found',
      title: 'Dorm & Lab Keyset on Red LAB-4 Lanyard',
      category: 'Keys',
      description: 'Two silver brass keys on a split ring with a crimson LAB-4 fabric tag.',
      zone: 'Innovation Lab',
      timestamp: hoursAgo(2),
      imageUrl: ITEM_ILLUSTRATIONS.keychainSet,
      reporterName: 'Officer Elena Vance',
      reporterEmail: 'desk.officer@university.edu',
      isSensitive: true,
      status: 'open'
    }
  ];

  return rawItems.map((item) => ({
    ...item,
    clues: extractCluesHeuristic({
      title: item.title,
      description: item.description,
      category: item.category,
      imageUrl: item.imageUrl
    })
  }));
}

export function createInitialMatchesAndLogs(items: CaseItem[]): {
  matches: MatchCase[];
  logs: AgentLogEntry[];
} {
  const lost = items.filter((i) => i.type === 'lost');
  const found = items.filter((i) => i.type === 'found');
  const matches = runMatchDetectiveAgent(lost, found, []);

  const logs: AgentLogEntry[] = [
    {
      id: 'log-init-1',
      timestamp: hoursAgo(2.5),
      agent: 'VISION_AGENT',
      targetAgent: 'MATCH_AGENT',
      level: 'scan',
      caseRef: 'CLUE-112',
      message: 'Extracted visual traits for CLUE-112: "Sony WF-1000XM5", "Matte Black", "Holographic astronaut sticker on lid" → passed to [MATCH_AGENT].'
    },
    {
      id: 'log-init-2',
      timestamp: hoursAgo(2.4),
      agent: 'MATCH_AGENT',
      targetAgent: 'INTERROGATOR_AGENT',
      level: 'match',
      caseRef: 'MATCH-801',
      message: 'Linked CASE-409 ↔ CLUE-112 (96% confidence: Same Zone Central Library, +1.5h delta) → queued ownership challenge.'
    },
    {
      id: 'log-init-3',
      timestamp: hoursAgo(2.0),
      agent: 'VISION_AGENT',
      targetAgent: 'MATCH_AGENT',
      level: 'scan',
      caseRef: 'CLUE-119',
      message: 'Protected sensitive ID photo (CLUE-119) with Privacy Blur Shield. Extracted 2 non-obvious verification questions.'
    },
    {
      id: 'log-init-4',
      timestamp: hoursAgo(1.5),
      agent: 'MATCH_AGENT',
      targetAgent: 'INTERROGATOR_AGENT',
      level: 'match',
      caseRef: 'MATCH-803',
      message: 'Flagged partial match CASE-418 ↔ CLUE-123 (Sports Complex ↔ Student Union) for claimant verification.'
    }
  ];

  return { matches, logs };
}

export const JUDGE_PRESETS = [
  {
    label: 'Lost: Matte Black Sony Earbuds w/ Astronaut Sticker',
    type: 'lost' as const,
    title: 'Matte Black Sony Earbuds w/ Astronaut Sticker',
    category: 'Audio' as const,
    zone: 'Central Library' as const,
    description: 'Lost my matte black Sony WF-1000XM5 earbuds case near 2nd floor library desks. Has a holographic astronaut sticker on the lid.',
    imageUrl: ITEM_ILLUSTRATIONS.sonyEarbuds
  },
  {
    label: 'Found: Silver MacBook Sleeve w/ Calculus Notes',
    type: 'found' as const,
    title: 'Silver MacBook Sleeve w/ Calculus Notes',
    category: 'Books & Notes' as const,
    zone: 'Innovation Lab' as const,
    description: 'Found a brushed silver 14" MacBook sleeve with a yellow MATH-204 calculus integral sticky note inside.',
    imageUrl: ITEM_ILLUSTRATIONS.macbookSleeve
  },
  {
    label: 'Found: Campus ID Card near Main Cafeteria',
    type: 'found' as const,
    title: 'Campus ID Card near Main Cafeteria',
    category: 'ID & Cards' as const,
    zone: 'Main Cafeteria' as const,
    description: 'Found University Smart Campus ID Card near Main Cafeteria counter with 2026 hologram and CS prefix 409.',
    imageUrl: ITEM_ILLUSTRATIONS.campusIdCard
  }
];
