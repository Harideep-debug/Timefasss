import { NextRequest, NextResponse } from 'next/server';
import { runVisionClueAgent } from '@/lib/agents/visionAgent';
import { ItemCategory } from '@/lib/types';

const MAX_IMAGE_CHARS = 4_000_000;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const category = body.category as ItemCategory | undefined;
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl : undefined;

    if (!title || title.length > 140 || !description || description.length > 1200) {
      return NextResponse.json(
        { error: 'Title (1-140 chars) and description (1-1200 chars) are required.' },
        { status: 400 }
      );
    }

    if (imageUrl && (!imageUrl.startsWith('data:image/') || imageUrl.length > MAX_IMAGE_CHARS)) {
      return NextResponse.json(
        { error: 'Invalid or oversized image data URI.' },
        { status: 400 }
      );
    }

    const clues = await runVisionClueAgent({
      title,
      description,
      category,
      imageUrl
    });

    // Strip hiddenAnswers before returning to client
    const { hiddenAnswers: _secret, ...safeClues } = clues;
    return NextResponse.json({ ok: true, clues: safeClues });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Vision analysis failed' },
      { status: 500 }
    );
  }
}
