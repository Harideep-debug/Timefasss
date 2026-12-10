import { NextRequest, NextResponse } from 'next/server';
import { verifyServerAnswer } from '@/lib/serverStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const answer = String(body.answer || '').trim();
    const matchId = String(body.matchId || '').trim();
    const verifiedBy = String(body.verifiedBy || 'Volty Verifier').slice(0, 80);

    if (!answer || answer.length > 300 || !matchId) {
      return NextResponse.json(
        { error: 'Valid matchId and answer (1-300 chars) are required.' },
        { status: 400 }
      );
    }

    const result = await verifyServerAnswer({
      matchId,
      answer,
      verifiedBy
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification failed' },
      { status: 500 }
    );
  }
}
