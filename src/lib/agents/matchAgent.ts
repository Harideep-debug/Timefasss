import { GoogleGenAI } from '@google/genai';
import { CampusZone, CaseItem, MatchCase, SignalBreakdown } from '../types';

const ZONE_COORDS: Record<CampusZone, { x: number; y: number; walkMin: number }> = {
  'Central Library': { x: 0, y: 0, walkMin: 0 },
  'Innovation Lab': { x: 2, y: 1, walkMin: 3 },
  'Student Union': { x: 1, y: -1, walkMin: 2 },
  'Main Cafeteria': { x: 2, y: -2, walkMin: 4 },
  'Sports Complex': { x: -3, y: -2, walkMin: 6 },
  'Block-C Auditorium': { x: -1, y: 2, walkMin: 4 }
};

function computeZoneProximity(z1: CampusZone, z2: CampusZone): { score: number; label: string } {
  if (z1 === z2) {
    return { score: 100, label: `Same Zone (${z1})` };
  }
  const a = ZONE_COORDS[z1];
  const b = ZONE_COORDS[z2];
  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  const mins = Math.max(2, Math.round(dist * 1.8));
  const score = Math.max(15, Math.round(100 - dist * 16));
  return { score, label: `~${mins} min walk (${z1} ↔ ${z2})` };
}

function computeTimestampPlausibility(lostIso: string, foundIso: string): { score: number; label: string } {
  const lostMs = new Date(lostIso).getTime();
  const foundMs = new Date(foundIso).getTime();
  const diffHours = (foundMs - lostMs) / (1000 * 60 * 60);

  if (diffHours < -1) {
    return { score: 15, label: `Found ${Math.abs(Math.round(diffHours))}h before lost report` };
  }
  if (diffHours <= 2) {
    return { score: 98, label: `+${Math.max(12, Math.round(diffHours * 60))}m after loss` };
  }
  if (diffHours <= 12) {
    return { score: 85, label: `+${Math.round(diffHours)}h after loss` };
  }
  if (diffHours <= 48) {
    return { score: 65, label: `+${Math.round(diffHours)}h after loss` };
  }
  return { score: 40, label: `+${Math.round(diffHours / 24)}d drift` };
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

function jaccardOverlap(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  a.forEach((tok) => {
    if (b.has(tok)) intersection += 1;
  });
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function scorePair(lost: CaseItem, found: CaseItem): {
  overallConfidence: number;
  breakdown: SignalBreakdown;
  reasoning: string;
  zoneDistanceLabel: string;
  timeDeltaLabel: string;
} {
  // 1. Visual & Attribute Similarity (40%)
  let visualScore = 0;
  if (lost.category === found.category) visualScore += 45;
  if (lost.clues.primaryColor.toLowerCase() === found.clues.primaryColor.toLowerCase()) visualScore += 25;
  if (lost.clues.brandOrModel.toLowerCase() === found.clues.brandOrModel.toLowerCase()) visualScore += 20;
  const markOverlap = jaccardOverlap(
    tokenize(lost.clues.distinguishingMarks.join(' ')),
    tokenize(found.clues.distinguishingMarks.join(' '))
  );
  visualScore = Math.min(100, Math.round(visualScore + markOverlap * 30));

  // 2. Campus Zone Proximity (25%)
  const zoneInfo = computeZoneProximity(lost.zone, found.zone);
  const locationScore = zoneInfo.score;

  // 3. Timestamp Plausibility (20%)
  const timeInfo = computeTimestampPlausibility(lost.timestamp, found.timestamp);
  const timestampScore = timeInfo.score;

  // 4. Description & Keyword Overlap (15%)
  const descOverlap = jaccardOverlap(
    tokenize(`${lost.title} ${lost.description}`),
    tokenize(`${found.title} ${found.description}`)
  );
  const descriptionScore = Math.min(100, Math.round(descOverlap * 165));

  const overallConfidence = Math.round(
    visualScore * 0.4 +
    locationScore * 0.25 +
    timestampScore * 0.2 +
    descriptionScore * 0.15
  );

  const reasons: string[] = [];
  if (lost.category === found.category) reasons.push(`Category match (${lost.category})`);
  if (visualScore >= 75) reasons.push(`shared visual traits (${found.clues.brandOrModel}, ${found.clues.primaryColor})`);
  if (locationScore >= 75) reasons.push(`close campus proximity (${zoneInfo.label})`);
  if (timestampScore >= 80) reasons.push(`plausible recovery timeline (${timeInfo.label})`);
  if (descriptionScore >= 40) reasons.push(`high clue keyword overlap`);

  const reasoning =
    reasons.length > 0
      ? `Linked via ${reasons.join('; ')}.`
      : `Low-to-moderate cross-signal correlation across campus zones.`;

  return {
    overallConfidence,
    breakdown: {
      visualScore,
      locationScore,
      timestampScore,
      descriptionScore
    },
    reasoning,
    zoneDistanceLabel: zoneInfo.label,
    timeDeltaLabel: timeInfo.label
  };
}

export function runMatchDetectiveAgent(
  lostItems: CaseItem[],
  foundItems: CaseItem[],
  existingMatches: MatchCase[]
): MatchCase[] {
  const existingByPair = new Map<string, MatchCase>();
  for (const m of existingMatches) {
    existingByPair.set(`${m.lostItemId}::${m.foundItemId}`, m);
  }

  const results: MatchCase[] = [];
  let seq = existingMatches.length + 801;

  for (const lost of lostItems) {
    let bestFound: CaseItem | null = null;
    let bestScore = -1;
    let bestEval: ReturnType<typeof scorePair> | null = null;

    for (const found of foundItems) {
      if (lost.category !== found.category) continue;
      const evaluation = scorePair(lost, found);
      if (evaluation.overallConfidence > bestScore && evaluation.overallConfidence >= 55) {
        bestScore = evaluation.overallConfidence;
        bestFound = found;
        bestEval = evaluation;
      }
    }

    if (bestFound && bestEval) {
      const key = `${lost.id}::${bestFound.id}`;
      const existing = existingByPair.get(key);
      if (existing) {
        results.push({
          ...existing,
          overallConfidence: bestEval.overallConfidence,
          breakdown: bestEval.breakdown,
          reasoning: bestEval.reasoning,
          zoneDistanceLabel: bestEval.zoneDistanceLabel,
          timeDeltaLabel: bestEval.timeDeltaLabel
        });
      } else {
        const q1 = bestFound.clues.verificationQuestions[0];
        results.push({
          id: `MATCH-${seq++}`,
          lostItemId: lost.id,
          foundItemId: bestFound.id,
          overallConfidence: bestEval.overallConfidence,
          breakdown: bestEval.breakdown,
          reasoning: bestEval.reasoning,
          zoneDistanceLabel: bestEval.zoneDistanceLabel,
          timeDeltaLabel: bestEval.timeDeltaLabel,
          status: 'pending_verification',
          unblurred: false,
          verificationChat: [
            {
              id: `vmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              sender: 'interrogator',
              text: `I've cross-referenced ${lost.id} with a protected recovery (${bestFound.id}). Before I unblur the evidence photo, please verify: ${q1}`,
              timestamp: new Date().toISOString()
            }
          ]
        });
      }
    }
  }

  return results.sort((a, b) => b.overallConfidence - a.overallConfidence);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Computes semantic clue similarity via Google Gemini Embeddings (gemini-embedding-001)
 * when GEMINI_API_KEY is configured, falling back to Jaccard token overlap offline.
 */
export async function computeSemanticSimilarityWithGemini(
  textA: string,
  textB: string
): Promise<{ score: number; engine: 'gemini-embedding-001' | 'lexical-fallback' }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      score: Math.round(jaccardOverlap(tokenize(textA), tokenize(textB)) * 100),
      engine: 'lexical-fallback'
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const [resA, resB] = await Promise.all([
      ai.models.embedContent({ model: 'gemini-embedding-001', contents: textA }),
      ai.models.embedContent({ model: 'gemini-embedding-001', contents: textB })
    ]);
    const vecA = resA.embeddings?.[0]?.values || [];
    const vecB = resB.embeddings?.[0]?.values || [];
    const sim = cosineSimilarity(vecA, vecB);
    return {
      score: Math.max(0, Math.min(100, Math.round(sim * 100))),
      engine: 'gemini-embedding-001'
    };
  } catch {
    return {
      score: Math.round(jaccardOverlap(tokenize(textA), tokenize(textB)) * 100),
      engine: 'lexical-fallback'
    };
  }
}
