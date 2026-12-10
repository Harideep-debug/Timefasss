import { NextRequest, NextResponse } from 'next/server';
import {
  addServerItem,
  adminApproveServerMatch,
  adminConfirmServerHandover,
  getSanitizedState,
  resetServerStore,
  runServerMatchScan
} from '@/lib/serverStore';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session';
import { CampusZone, ItemCategory } from '@/lib/types';

const ALLOWED_IMAGE_PREFIXES = [
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/webp;base64,',
  'data:image/gif;base64,',
  'data:image/svg+xml;utf8,'
];

const ALLOWED_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Audio',
  'ID & Cards',
  'Accessories',
  'Books & Notes',
  'Keys'
];

const ALLOWED_ZONES: CampusZone[] = [
  'Central Library',
  'Innovation Lab',
  'Student Union',
  'Main Cafeteria',
  'Sports Complex',
  'Block-C Auditorium'
];

const MAX_IMAGE_CHARS = 4_000_000;

export async function GET() {
  return NextResponse.json({ ok: true, ...getSanitizedState() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string | undefined;
    const session = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);

    if (action === 'scan') {
      return NextResponse.json({ ok: true, state: runServerMatchScan() });
    }

    if (action === 'reset') {
      if (!session || session.role !== 'officer') {
        return NextResponse.json({ error: 'Signed Desk Officer session required' }, { status: 403 });
      }
      return NextResponse.json({ ok: true, state: resetServerStore() });
    }

    if (action === 'approve') {
      if (!session || session.role !== 'officer') {
        return NextResponse.json({ error: 'Signed Desk Officer session required' }, { status: 403 });
      }
      const matchId = String(body.matchId || '').trim();
      const officerName = session.name || String(body.officerName || 'Desk Officer').slice(0, 80);
      const state = adminApproveServerMatch(matchId, officerName);
      if (!state) return NextResponse.json({ error: 'Match not found' }, { status: 404 });
      return NextResponse.json({ ok: true, state });
    }

    if (action === 'handover') {
      if (!session || session.role !== 'officer') {
        return NextResponse.json({ error: 'Signed Desk Officer session required' }, { status: 403 });
      }
      const matchId = String(body.matchId || '').trim();
      const officerName = session.name || String(body.officerName || 'Desk Officer').slice(0, 80);
      const state = adminConfirmServerHandover(matchId, officerName);
      if (!state) return NextResponse.json({ error: 'Match not found' }, { status: 404 });
      return NextResponse.json({ ok: true, state });
    }

    // Create new lost/found item
    const type = body.type === 'found' ? 'found' : 'lost';
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const category = body.category as ItemCategory;
    const zone = body.zone as CampusZone;
    const timestamp = String(body.timestamp || new Date().toISOString());
    const imageUrl = String(body.imageUrl || '').trim();
    const reporterName = (session?.name || String(body.reporterName || 'Campus User')).slice(0, 80);
    const reporterEmail = (session?.email || String(body.reporterEmail || 'user@university.edu')).slice(0, 120);

    if (!title || title.length > 140 || !description || description.length > 1200) {
      return NextResponse.json(
        { error: 'Title (1-140 chars) and description (1-1200 chars) are required.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_CATEGORIES.includes(category) || !ALLOWED_ZONES.includes(zone)) {
      return NextResponse.json(
        { error: 'Valid campus category and zone are required.' },
        { status: 400 }
      );
    }

    if (Number.isNaN(new Date(timestamp).getTime())) {
      return NextResponse.json({ error: 'Valid ISO timestamp is required.' }, { status: 400 });
    }

    if (imageUrl) {
      const validPrefix = ALLOWED_IMAGE_PREFIXES.some((p) => imageUrl.startsWith(p));
      if (!validPrefix || imageUrl.length > MAX_IMAGE_CHARS) {
        return NextResponse.json(
          { error: 'Invalid or oversized image payload (max 4MB image data URI).' },
          { status: 400 }
        );
      }
    }

    const result = await addServerItem({
      type,
      title,
      category,
      zone,
      description,
      timestamp,
      imageUrl,
      reporterName,
      reporterEmail
    });

    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Request failed' },
      { status: 400 }
    );
  }
}
