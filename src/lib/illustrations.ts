/**
 * Self-contained crisp SVG data-URI illustrations for CaseTrace items.
 * Guarantees zero external 404s and instant loading on stage.
 */

function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const ITEM_ILLUSTRATIONS = {
  sonyEarbuds: toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
      <defs>
        <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#111827"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill="url(#bg1)"/>
      <circle cx="160" cy="110" r="82" fill="rgba(56,189,248,0.08)" stroke="rgba(56,189,248,0.2)"/>
      <rect x="108" y="64" width="104" height="92" rx="28" fill="#0f172a" stroke="#334155" stroke-width="3"/>
      <path d="M108 98 h104" stroke="#1e293b" stroke-width="3"/>
      <circle cx="160" cy="112" r="4" fill="#38bdf8"/>
      <!-- Astronaut Sticker -->
      <circle cx="182" cy="130" r="14" fill="#f59e0b" opacity="0.9"/>
      <circle cx="182" cy="126" r="6" fill="#0f172a"/>
      <path d="M174 138 q8 -5 16 0" stroke="#0f172a" stroke-width="2" fill="none"/>
      <text x="16" y="204" fill="#94a3b8" font-family="monospace" font-size="11">EVIDENCE // SONY WF-1000XM5</text>
    </svg>
  `),

  macbookSleeve: toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
      <rect width="320" height="220" fill="#0f172a"/>
      <rect x="52" y="42" width="216" height="136" rx="12" fill="#94a3b8" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="64" y="54" width="192" height="112" rx="8" fill="#64748b"/>
      <!-- Calculus Sticky Note -->
      <rect x="178" y="70" width="60" height="58" rx="3" fill="#fde047" transform="rotate(6 208 99)"/>
      <text x="184" y="95" fill="#1e293b" font-family="monospace" font-size="10" transform="rotate(6 208 99)">∫ f(x)dx</text>
      <text x="184" y="110" fill="#1e293b" font-family="monospace" font-size="9" transform="rotate(6 208 99)">MATH-204</text>
      <text x="16" y="204" fill="#94a3b8" font-family="monospace" font-size="11">EVIDENCE // SILVER 14" SLEEVE</text>
    </svg>
  `),

  campusIdCard: toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
      <rect width="320" height="220" fill="#0b1322"/>
      <rect x="62" y="46" width="196" height="124" rx="12" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
      <rect x="62" y="46" width="196" height="30" rx="12" fill="#0284c7"/>
      <text x="76" y="66" fill="#f8fafc" font-family="sans-serif" font-weight="bold" font-size="12">UNIVERSITY CAMPUS ID</text>
      <rect x="78" y="90" width="44" height="54" rx="6" fill="#334155"/>
      <circle cx="100" cy="108" r="11" fill="#64748b"/>
      <path d="M84 138 q16 -14 32 0" fill="#64748b"/>
      <rect x="134" y="94" width="102" height="10" rx="3" fill="#475569"/>
      <rect x="134" y="112" width="76" height="8" rx="3" fill="#334155"/>
      <rect x="134" y="128" width="90" height="12" rx="3" fill="#f59e0b" opacity="0.8"/>
      <text x="16" y="204" fill="#94a3b8" font-family="monospace" font-size="11">PROTECTED // STUDENT ID CARD</text>
    </svg>
  `),

  hydroFlask: toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
      <rect width="320" height="220" fill="#111827"/>
      <rect x="128" y="34" width="64" height="18" rx="5" fill="#1e293b" stroke="#475569" stroke-width="2"/>
      <rect x="120" y="52" width="80" height="130" rx="16" fill="#0284c7" stroke="#38bdf8" stroke-width="2"/>
      <!-- Hackathon Sticker -->
      <polygon points="160,84 182,102 174,126 146,126 138,102" fill="#f59e0b"/>
      <text x="148" y="111" fill="#0f172a" font-family="monospace" font-weight="bold" font-size="10">HACK</text>
      <text x="16" y="204" fill="#94a3b8" font-family="monospace" font-size="11">EVIDENCE // COBALT 32oz FLASK</text>
    </svg>
  `),

  keychainSet: toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
      <rect width="320" height="220" fill="#0f172a"/>
      <circle cx="150" cy="78" r="24" fill="none" stroke="#94a3b8" stroke-width="5"/>
      <rect x="144" y="98" width="12" height="58" rx="3" fill="#cbd5e1"/>
      <rect x="156" y="136" width="10" height="6" fill="#cbd5e1"/>
      <rect x="156" y="146" width="14" height="6" fill="#cbd5e1"/>
      <!-- Red Lanyard Tag -->
      <rect x="108" y="102" width="32" height="56" rx="6" fill="#e11d48" transform="rotate(-14 124 130)"/>
      <text x="114" y="135" fill="#fff" font-family="monospace" font-size="9" transform="rotate(-14 124 130)">LAB-4</text>
      <text x="16" y="204" fill="#94a3b8" font-family="monospace" font-size="11">EVIDENCE // DORM + LAB KEYS</text>
    </svg>
  `),

  leatherWallet: toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
      <rect width="320" height="220" fill="#111827"/>
      <rect x="76" y="56" width="168" height="108" rx="14" fill="#78350f" stroke="#b45309" stroke-width="3"/>
      <rect x="180" y="94" width="72" height="32" rx="8" fill="#92400e" stroke="#d97706" stroke-width="2"/>
      <circle cx="196" cy="110" r="5" fill="#fbbf24"/>
      <text x="16" y="204" fill="#94a3b8" font-family="monospace" font-size="11">PROTECTED // ESPRESSO WALLET</text>
    </svg>
  `)
};
