import { NextRequest, NextResponse } from 'next/server';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken
} from '@/lib/session';
import { UserRole, UserSession } from '@/lib/types';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ ok: false, user: null }, { status: 200 });
  }
  return NextResponse.json({ ok: true, user: session });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.action === 'signout') {
      const res = NextResponse.json({ ok: true, user: null });
      res.cookies.set(SESSION_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0
      });
      return res;
    }

    const user = body.user as UserSession | undefined;
    if (!user || !user.email || !user.name) {
      return NextResponse.json({ error: 'Valid user profile required' }, { status: 400 });
    }

    const role: UserRole = user.role === 'officer' ? 'officer' : 'student';
    const cleanUser: UserSession = {
      id: String(user.id || `usr-${Date.now()}`).slice(0, 60),
      name: String(user.name).slice(0, 80),
      email: String(user.email).slice(0, 120),
      role,
      badgeId: String(user.badgeId || 'CASE-USER').slice(0, 24),
      avatarInitials: String(user.avatarInitials || 'CT').slice(0, 4)
    };

    const token = signSessionToken(cleanUser);
    const res = NextResponse.json({ ok: true, user: cleanUser });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 86400
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid session request' }, { status: 400 });
  }
}
