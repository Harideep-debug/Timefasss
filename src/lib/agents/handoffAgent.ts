import { CampusZone, HandoffPass } from '../types';

const ZONE_DESK_MAP: Record<CampusZone, { desk: string; query: string }> = {
  'Central Library': {
    desk: 'Central Library Ground Security Kiosk #1',
    query: 'Central Library University Campus Security Desk'
  },
  'Innovation Lab': {
    desk: 'Innovation Lab Reception & Locker Bay B',
    query: 'Innovation Lab University Campus'
  },
  'Student Union': {
    desk: 'Student Union Security Desk #2',
    query: 'Student Union University Campus'
  },
  'Main Cafeteria': {
    desk: 'Main Cafeteria Lost & Found Counter',
    query: 'Main Cafeteria University Campus'
  },
  'Sports Complex': {
    desk: 'Athletics Front Desk & Safety Office',
    query: 'University Sports Complex'
  },
  'Block-C Auditorium': {
    desk: 'Block-C Main Lobby Security Desk',
    query: 'University Auditorium Block C'
  }
};

export function runHandoffCoordinatorAgent(
  matchId: string,
  foundZone: CampusZone,
  verifiedBy: string
): HandoffPass {
  const pin = String(Math.floor(100000 + Math.random() * 900000));
  const passCode = `PASS-${matchId.replace('MATCH-', '')}-${pin.slice(0, 3)}`;
  const entry = ZONE_DESK_MAP[foundZone] || {
    desk: 'Student Union Security Desk #2',
    query: 'Student Union University Campus'
  };
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(entry.query)}`;

  return {
    passCode,
    pin,
    deskLocation: entry.desk,
    mapsUrl,
    pickupWindow: 'Today 09:00 AM – 08:00 PM (48h Hold)',
    issuedAt: new Date().toISOString(),
    verifiedBy
  };
}
