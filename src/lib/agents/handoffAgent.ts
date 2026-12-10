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

  const now = new Date();
  const startSlot = new Date(now.getTime() + 30 * 60 * 1000);
  const endSlot = new Date(startSlot.getTime() + 15 * 60 * 1000);
  const fmtGCal = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    `CaseTrace Item Pickup (${passCode})`
  )}&details=${encodeURIComponent(
    `Present 6-Digit Pickup PIN: ${pin}\nPass Code: ${passCode}\nVerified by: ${verifiedBy}`
  )}&location=${encodeURIComponent(entry.desk)}&dates=${fmtGCal(startSlot)}/${fmtGCal(endSlot)}`;

  const qrPayload = `CASETRACE|${passCode}|${pin}|${foundZone}`;

  return {
    passCode,
    pin,
    deskLocation: entry.desk,
    mapsUrl,
    calendarUrl,
    qrPayload,
    pickupWindow: 'Today 09:00 AM – 08:00 PM (48h Hold)',
    issuedAt: now.toISOString(),
    verifiedBy
  };
}
