function safeHex(hex: string | undefined, fallback: string): string {
  if (!hex) return fallback;
  return /^#[0-9A-Fa-f]{6}$/.test(hex.trim()) ? hex.trim() : fallback;
}

export function buildGarmentIllustrationSvg(opts: {
  garmentType: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  silhouette?: string;
  neckline?: string;
  sleeveStyle?: string;
  view?: 'front' | 'back' | 'side';
  sketchMode?: boolean;
}): string {
  const c1 = opts.sketchMode ? 'none' : safeHex(opts.primaryColor, '#4F1D96');
  const c2 = opts.sketchMode ? 'none' : safeHex(opts.secondaryColor, '#0B1B4B');
  const accent = opts.sketchMode ? '#0F172A' : safeHex(opts.accentColor, '#F4B400');
  const stroke = opts.sketchMode ? '#1E293B' : '#E2E8F0';
  const bg = opts.sketchMode ? '#F8FAFC' : '#081233';
  const gridStroke = opts.sketchMode ? '#E2E8F0' : 'rgba(255,255,255,0.06)';
  const gt = opts.garmentType.toLowerCase();
  const isDressOrGown = gt.includes('dress') || gt.includes('gown') || gt.includes('skirt');
  const isPantsOrShorts = gt.includes('pant') || gt.includes('short');
  const isBag = gt.includes('bag');
  const isShoe = gt.includes('shoe');
  const viewLabel = (opts.view || 'front').toUpperCase();
  const isBack = opts.view === 'back';
  const isSide = opts.view === 'side';
  const isOversized = (opts.silhouette || '').toLowerCase().includes('oversized');
  const shoulderW = isOversized ? 96 : 80;
  const sleeveless = (opts.sleeveStyle || '').toLowerCase().includes('sleeveless');

  let bodySvg = '';
  if (isPantsOrShorts) {
    const legH = gt.includes('short') ? 105 : 210;
    bodySvg = `
      <rect x="140" y="95" width="120" height="22" rx="4" fill="${c1}" stroke="${stroke}" stroke-width="2.2"/>
      <path d="M140 117 L132 ${117 + legH} L188 ${117 + legH} L200 175 L212 ${117 + legH} L268 ${117 + legH} L260 117 Z" fill="${c1}" stroke="${stroke}" stroke-width="2.2"/>
      <line x1="200" y1="117" x2="200" y2="175" stroke="${accent}" stroke-width="1.6" stroke-dasharray="4 3"/>
      <rect x="148" y="132" width="32" height="36" rx="3" fill="${c2}" stroke="${accent}" stroke-width="1.4"/>
      <rect x="220" y="132" width="32" height="36" rx="3" fill="${c2}" stroke="${accent}" stroke-width="1.4"/>
    `;
  } else if (isBag) {
    bodySvg = `
      <path d="M150 135 C150 75, 250 75, 250 135" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
      <path d="M115 135 L285 135 L298 310 L102 310 Z" fill="${c1}" stroke="${stroke}" stroke-width="2.5"/>
      <path d="M115 135 L200 205 L285 135" fill="${c2}" stroke="${accent}" stroke-width="2"/>
      <circle cx="200" cy="205" r="9" fill="${accent}" stroke="${stroke}" stroke-width="1.5"/>
    `;
  } else if (isShoe) {
    bodySvg = `
      <path d="M90 250 L130 165 L195 170 L250 230 C288 242, 315 262, 310 282 L88 282 Z" fill="${c1}" stroke="${stroke}" stroke-width="2.5"/>
      <path d="M84 282 L314 282 L310 302 L86 302 Z" fill="${c2}" stroke="${accent}" stroke-width="2"/>
      <line x1="175" y1="185" x2="215" y2="210" stroke="${accent}" stroke-width="2.5"/>
      <line x1="188" y1="196" x2="228" y2="221" stroke="${accent}" stroke-width="2.5"/>
    `;
  } else if (isDressOrGown) {
    const skirtFlare = (opts.silhouette || '').toLowerCase().includes('a-line') ? 115 : 88;
    bodySvg = `
      ${!sleeveless && !isSide ? `<path d="M${200 - shoulderW} 92 L${150 - shoulderW} 195 L${172 - shoulderW} 205 L${205 - shoulderW} 135" fill="${c2}" stroke="${stroke}" stroke-width="2"/>
      <path d="M${200 + shoulderW} 92 L${250 + shoulderW} 195 L${228 + shoulderW} 205 L${195 + shoulderW} 135" fill="${c2}" stroke="${stroke}" stroke-width="2"/>` : ''}
      <path d="M${200 - shoulderW} 92 L175 78 Q200 ${isBack ? 84 : 112} 225 78 L${200 + shoulderW} 92 L${200 + 48} 190 L${200 + skirtFlare} 355 Q200 368 ${200 - skirtFlare} 355 L${200 - 48} 190 Z" fill="${c1}" stroke="${stroke}" stroke-width="2.4"/>
      <line x1="152" y1="190" x2="248" y2="190" stroke="${accent}" stroke-width="3"/>
      <path d="M200 190 L185 358 M200 190 L215 358" stroke="${accent}" stroke-width="1" stroke-dasharray="4 4" opacity="0.7"/>
    `;
  } else {
    const hemY = isSide ? 295 : 295;
    const widthX = isSide ? 48 : shoulderW;
    bodySvg = `
      ${!sleeveless && !isSide ? `<path d="M${200 - widthX} 95 L${152 - widthX} 215 L${180 - widthX} 224 L${206 - widthX} 145" fill="${c2}" stroke="${stroke}" stroke-width="2"/>
      <path d="M${200 + widthX} 95 L${248 + widthX} 215 L${220 + widthX} 224 L${194 + widthX} 145" fill="${c2}" stroke="${stroke}" stroke-width="2"/>` : ''}
      <path d="M${200 - widthX} 95 L170 76 Q200 ${isBack ? 82 : 104} 230 76 L${200 + widthX} 95 L${200 + widthX - 10} ${hemY} L${200 - widthX + 10} ${hemY} Z" fill="${c1}" stroke="${stroke}" stroke-width="2.4"/>
      ${!isBack ? `<line x1="200" y1="102" x2="200" y2="${hemY}" stroke="${accent}" stroke-width="2" stroke-dasharray="${gt.includes('jacket') || gt.includes('shirt') ? '0' : '5 3'}"/>` : ''}
      <rect x="${200 - widthX + 22}" y="175" width="32" height="38" rx="3" fill="${c2}" stroke="${accent}" stroke-width="1.3"/>
      ${!isSide ? `<rect x="${200 + widthX - 54}" y="175" width="32" height="38" rx="3" fill="${c2}" stroke="${accent}" stroke-width="1.3"/>` : ''}
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420" width="400" height="420">
    <defs>
      <linearGradient id="fvGlow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#8A2BE2" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#00D4FF" stop-opacity="0.08"/>
      </linearGradient>
    </defs>
    <rect width="400" height="420" rx="16" fill="${bg}"/>
    ${!opts.sketchMode ? '<rect width="400" height="420" rx="16" fill="url(#fvGlow)"/>' : ''}
    <g stroke="${gridStroke}" stroke-width="1">
      <line x1="40" y1="0" x2="40" y2="420"/><line x1="120" y1="0" x2="120" y2="420"/>
      <line x1="200" y1="0" x2="200" y2="420"/><line x1="280" y1="0" x2="280" y2="420"/>
      <line x1="360" y1="0" x2="360" y2="420"/><line x1="0" y1="70" x2="400" y2="70"/>
      <line x1="0" y1="170" x2="400" y2="170"/><line x1="0" y1="270" x2="400" y2="270"/>
      <line x1="0" y1="365" x2="400" y2="365"/>
    </g>
    ${bodySvg}
    <text x="20" y="32" font-family="JetBrains Mono, monospace" font-size="11" fill="${accent}" letter-spacing="1.5">${viewLabel} // ${opts.garmentType.toUpperCase()}</text>
    <text x="20" y="400" font-family="JetBrains Mono, monospace" font-size="10" fill="${stroke}" opacity="0.7">${(opts.silhouette || 'Tailored').slice(0, 26)} · ${(opts.neckline || 'Standard').slice(0, 22)}</text>
  </svg>`;
}

export function buildSeamlessTextileTileSvg(opts: {
  patternType: string;
  colors: string[];
  scale: number;
  spacing: number;
  repeatMode: 'grid' | 'half_drop' | 'brick' | 'mirror';
}): string {
  const cBg = safeHex(opts.colors[0], '#0B1B4B');
  const c1 = safeHex(opts.colors[1], '#8A2BE2');
  const c2 = safeHex(opts.colors[2], '#F4B400');
  const c3 = safeHex(opts.colors[3], '#00D4FF');
  const size = 120;
  const r = Math.max(8, Math.min(34, 18 * opts.scale));
  const pt = opts.patternType.toLowerCase();
  const offset = opts.repeatMode === 'half_drop' || opts.repeatMode === 'brick' ? size / 2 : 0;

  let motif = '';
  if (pt.includes('floral') || pt.includes('botanical')) {
    motif = `
      <g transform="translate(60,60)">
        <circle cx="0" cy="${-r * 0.7}" r="${r * 0.45}" fill="${c1}" opacity="0.88"/>
        <circle cx="${r * 0.7}" cy="0" r="${r * 0.45}" fill="${c1}" opacity="0.88"/>
        <circle cx="0" cy="${r * 0.7}" r="${r * 0.45}" fill="${c1}" opacity="0.88"/>
        <circle cx="${-r * 0.7}" cy="0" r="${r * 0.45}" fill="${c1}" opacity="0.88"/>
        <circle cx="0" cy="0" r="${r * 0.32}" fill="${c2}"/>
      </g>`;
  } else if (pt.includes('check') || pt.includes('plaid') || pt.includes('woven')) {
    motif = `
      <rect x="0" y="${20 + opts.spacing * 0.2}" width="120" height="${r * 0.6}" fill="${c1}" opacity="0.55"/>
      <rect x="${20 + opts.spacing * 0.2}" y="0" width="${r * 0.6}" height="120" fill="${c2}" opacity="0.55"/>
      <line x1="0" y1="90" x2="120" y2="90" stroke="${c3}" stroke-width="2" opacity="0.7"/>
      <line x1="90" y1="0" x2="90" y2="120" stroke="${c3}" stroke-width="2" opacity="0.7"/>`;
  } else {
    motif = `
      <polygon points="60,${60 - r} ${60 + r},60 60,${60 + r} ${60 - r},60" fill="${c1}" opacity="0.85" stroke="${c2}" stroke-width="2"/>
      <circle cx="60" cy="60" r="${r * 0.28}" fill="${c3}"/>
      <circle cx="0" cy="${offset}" r="${r * 0.25}" fill="${c2}" opacity="0.8"/>
      <circle cx="120" cy="${offset}" r="${r * 0.25}" fill="${c2}" opacity="0.8"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
    <rect width="120" height="120" fill="${cBg}"/>
    ${motif}
  </svg>`;
}

export function buildPatternLayoutSvg(opts: {
  title: string;
  baseSize: string;
  seamAllowanceMm: number;
  pieces: { name: string; widthCm: number; heightCm: number; grainline: string; cutCount: string }[];
}): string {
  const pieces = opts.pieces.slice(0, 6);
  const cols = 3;
  const cellW = 190;
  const cellH = 175;
  const svgH = Math.ceil(Math.max(1, pieces.length) / cols) * cellH + 72;

  const rects = pieces
    .map((p, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 22 + col * cellW;
      const y = 52 + row * cellH;
      const w = Math.max(55, Math.min(155, p.widthCm * 2.2));
      const h = Math.max(60, Math.min(130, p.heightCm * 1.6));
      return `
        <g>
          <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgba(0,212,255,0.08)" stroke="#00D4FF" stroke-width="1.6" stroke-dasharray="5 3"/>
          <rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" fill="rgba(138,43,226,0.12)" stroke="#FFFFFF" stroke-width="1.2"/>
          <line x1="${x + w / 2}" y1="${y + 14}" x2="${x + w / 2}" y2="${y + h - 14}" stroke="#F4B400" stroke-width="1.2" marker-end="url(#arrow)"/>
          <text x="${x + 8}" y="${y + h + 16}" font-family="JetBrains Mono, monospace" font-size="10" fill="#FFFFFF">${p.name.slice(0, 22)}</text>
          <text x="${x + 8}" y="${y + h + 29}" font-family="JetBrains Mono, monospace" font-size="9" fill="#94A3B8">${p.widthCm}x${p.heightCm}cm · ${p.cutCount}</text>
        </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 ${svgH}" width="610" height="${svgH}">
    <rect width="610" height="${svgH}" rx="12" fill="#07102B"/>
    <text x="22" y="28" font-family="JetBrains Mono, monospace" font-size="11" fill="#F4B400">PATTERN CAD DRAFT // SIZE ${opts.baseSize} // SA ${opts.seamAllowanceMm}mm (REQUIRES PHYSICAL FITTING)</text>
    <line x1="470" y1="24" x2="570" y2="24" stroke="#00D4FF" stroke-width="2"/>
    <text x="470" y="37" font-family="JetBrains Mono, monospace" font-size="9" fill="#00D4FF">10 CM CALIBRATION BAR</text>
    ${rects}
  </svg>`;
}

export function buildVirtualModelSvg(opts: {
  name: string;
  skinTone?: string;
  hairstyle?: string;
  pose?: string;
  garmentColor?: string;
  accentColor?: string;
  lighting?: string;
}): string {
  const skin = safeHex(opts.skinTone, '#B67B5B');
  const outfit = safeHex(opts.garmentColor, '#8A2BE2');
  const accent = safeHex(opts.accentColor, '#F4B400');
  const tilt = (opts.pose || '').toLowerCase().includes('walk') ? 'rotate(-3 200 220)' : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440" width="360" height="440">
    <defs>
      <radialGradient id="studioSpot" cx="50%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#8A2BE2" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#060D24" stop-opacity="1"/>
      </radialGradient>
    </defs>
    <rect width="360" height="440" rx="16" fill="url(#studioSpot)"/>
    <g transform="${tilt}">
      <ellipse cx="180" cy="74" rx="22" ry="26" fill="${skin}"/>
      <path d="M156 68 C156 40, 204 40, 204 68 C206 52, 188 38, 174 42 Z" fill="#1E1B2E"/>
      <rect x="172" y="96" width="16" height="18" fill="${skin}"/>
      <path d="M135 114 L225 114 L212 225 L148 225 Z" fill="${outfit}" stroke="#FFFFFF" stroke-width="1.5"/>
      <path d="M148 225 L212 225 L234 360 L126 360 Z" fill="#0B1B4B" stroke="${accent}" stroke-width="1.6"/>
      <line x1="164" y1="360" x2="164" y2="405" stroke="${skin}" stroke-width="10" stroke-linecap="round"/>
      <line x1="196" y1="360" x2="196" y2="405" stroke="${skin}" stroke-width="10" stroke-linecap="round"/>
      <line x1="135" y1="116" x2="112" y2="215" stroke="${skin}" stroke-width="9" stroke-linecap="round"/>
      <line x1="225" y1="116" x2="248" y2="215" stroke="${skin}" stroke-width="9" stroke-linecap="round"/>
    </g>
    <text x="18" y="28" font-family="JetBrains Mono, monospace" font-size="10" fill="#00D4FF">ADULT MODEL (18+) // ${(opts.lighting || 'Studio').toUpperCase()}</text>
    <text x="18" y="424" font-family="JetBrains Mono, monospace" font-size="10" fill="#E2E8F0">${opts.name.slice(0, 24)} · ${(opts.pose || 'Runway').slice(0, 18)}</text>
  </svg>`;
}

export function buildBrandEmblemSvg(brandName: string, primaryHex?: string, accentHex?: string): string {
  const initials = brandName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'FV';
  const c1 = safeHex(primaryHex, '#8A2BE2');
  const c2 = safeHex(accentHex, '#F4B400');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <rect width="240" height="240" rx="28" fill="#081233" stroke="${c2}" stroke-width="2"/>
    <circle cx="120" cy="108" r="64" fill="none" stroke="${c1}" stroke-width="3"/>
    <circle cx="120" cy="108" r="54" fill="none" stroke="${c2}" stroke-width="1.2" stroke-dasharray="6 4"/>
    <text x="120" y="122" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="700" font-size="44" fill="#FFFFFF">${initials}</text>
    <text x="120" y="206" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="2" fill="${c2}">${brandName.slice(0, 20).toUpperCase()}</text>
  </svg>`;
}

export function downloadSvgFile(svgMarkup: string, filename: string) {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadSvgAsPng(svgMarkup: string, filename: string, scale = 2) {
  const img = new Image();
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = (img.width || 400) * scale;
    canvas.height = (img.height || 400) * scale;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
