export type UserRole = 'student' | 'officer';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  badgeId: string;
  avatarInitials: string;
}

export type ItemCategory =
  | 'Electronics'
  | 'Audio'
  | 'ID & Cards'
  | 'Accessories'
  | 'Books & Notes'
  | 'Keys';

export const ITEM_CATEGORIES: readonly ItemCategory[] = [
  'Audio',
  'Electronics',
  'ID & Cards',
  'Accessories',
  'Books & Notes',
  'Keys'
] as const;

export type CampusZone =
  | 'Central Library'
  | 'Innovation Lab'
  | 'Student Union'
  | 'Main Cafeteria'
  | 'Sports Complex'
  | 'Block-C Auditorium';

export const CAMPUS_ZONES: readonly CampusZone[] = [
  'Central Library',
  'Innovation Lab',
  'Student Union',
  'Main Cafeteria',
  'Sports Complex',
  'Block-C Auditorium'
] as const;

export type AgentId =
  | 'VISION_AGENT'
  | 'MATCH_AGENT'
  | 'INTERROGATOR_AGENT'
  | 'HANDOFF_AGENT';

export type PipelineStage =
  | 'IDLE'
  | 'SCANNING'
  | 'MATCHING'
  | 'VERIFYING'
  | 'VERIFIED';

export interface VisionClues {
  category: ItemCategory;
  primaryColor: string;
  secondaryColor: string;
  brandOrModel: string;
  distinguishingMarks: string[];
  verificationQuestions: [string, string];
  hiddenAnswers?: [string[], string[]];
  confidence: number;
  engine: 'gemini-2.5-flash' | 'heuristic-vision';
}

export interface CaseItem {
  id: string; // e.g. CASE-409 or CLUE-112
  type: 'lost' | 'found';
  title: string;
  category: ItemCategory;
  description: string;
  zone: CampusZone;
  timestamp: string; // ISO string
  imageUrl: string; // data URI or uploaded base64
  reporterName: string;
  reporterEmail: string;
  isSensitive?: boolean;
  clues: VisionClues;
  status: 'open' | 'matched' | 'verified_handoff';
}

export interface SignalBreakdown {
  visualScore: number; // 0-100 (40% weight)
  locationScore: number; // 0-100 (25% weight)
  timestampScore: number; // 0-100 (20% weight)
  descriptionScore: number; // 0-100 (15% weight)
}

export interface HandoffPass {
  passCode: string;
  pin: string; // 6-digit handoff PIN
  deskLocation: string;
  mapsUrl: string;
  calendarUrl?: string;
  qrPayload?: string;
  pickupWindow: string;
  issuedAt: string;
  verifiedBy: string;
}

export interface VerificationMessage {
  id: string;
  sender: 'interrogator' | 'claimant' | 'system';
  text: string;
  timestamp: string;
}

export interface MatchCase {
  id: string; // MATCH-801
  lostItemId: string;
  foundItemId: string;
  overallConfidence: number; // 0-100
  breakdown: SignalBreakdown;
  reasoning: string;
  zoneDistanceLabel: string;
  timeDeltaLabel: string;
  status: 'pending_verification' | 'verifying' | 'verified_handoff' | 'rejected';
  verificationChat: VerificationMessage[];
  handoffPass?: HandoffPass;
  handedOverAt?: string;
  unblurred: boolean;
}

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  agent: AgentId;
  targetAgent?: AgentId;
  level: 'info' | 'scan' | 'match' | 'verify' | 'handoff' | 'warn';
  message: string;
  caseRef?: string;
}
