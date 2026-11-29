// Held, Fassung 2: aus runden Formen gezeichnet und sauber auf Pixel heruntergerechnet.
// Jedes Rüstungsteil bringt seine eigene Silhouette mit (Helmformen, Hörner, Dornenschultern, Umhänge ...),
// die Farben kommen wie bisher aus den Stufen und Materialien (partOf in sprites.js).
// Gestaltungsraum: 44 × 54 Einheiten, Boden bei y = 50, Blick nach rechts.

export const DW = 44, DH = 58, OY = 4;
const SS = 8; // Zeichenauflösung je Einheit vor dem Herunterrechnen

const bez = (p0, p1, p2, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]]; });
const mixc = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// Stift: malt Farbe und Teile-Kennung, damit später Innenkonturen zwischen Teilen entstehen
class Pen {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = DW * SS; this.c.height = DH * SS;
    this.i = document.createElement('canvas'); this.i.width = DW * SS; this.i.height = DH * SS;
    this.x = this.c.getContext('2d'); this.y = this.i.getContext('2d'); this.n = 0; this.glow = new Set();
    for (const g of [this.x, this.y]) { g.imageSmoothingEnabled = false; g.scale(SS, SS); g.translate(0, OY); }
  }
  part() { this.n += 6; }
  around(cx, cy, k, fn) { for (const g of [this.x, this.y]) { g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); } fn(); for (const g of [this.x, this.y]) g.restore(); }
  _fill(col, part, path) {
    if (part) this.part();
    this.x.fillStyle = col; this.y.fillStyle = `rgb(${this.n},0,0)`;
    for (const g of [this.x, this.y]) { g.beginPath(); path(g); g.fill(); }
  }
  poly(pts, col, part = true) { this._fill(col, part, (g) => { g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); }); }
  ell(cx, cy, rx, ry, col, part = true) { this._fill(col, part, (g) => g.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2)); }
  ln(pts, col, w, part = true) {
    if (part) this.part();
    this.x.strokeStyle = col; this.y.strokeStyle = `rgb(${this.n},0,0)`;
    for (const g of [this.x, this.y]) { g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke(); }
  }
  limb(a, b, w, col) { this.ln([a, b], col, w); }
  // Pixelbild (z. B. die echte Waffe) entlang einer Linie a→b, Spitze bei b; k = Einheiten je Bildpixel
  image(img, a, b, k) {
    this.part();
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), w = img.width * k, h = img.height * k;
    const sil = document.createElement('canvas'); sil.width = img.width; sil.height = img.height;
    const sx = sil.getContext('2d'); sx.drawImage(img, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = `rgb(${this.n},0,0)`; sx.fillRect(0, 0, sil.width, sil.height);
    for (const [g, im] of [[this.x, img], [this.y, sil]]) { g.save(); g.translate(b[0], b[1]); g.rotate(ang); g.imageSmoothingEnabled = false; g.drawImage(im, -w, -h / 2, w, h); g.restore(); }
  }
  glowc(col) { this.glow.add(col.toLowerCase()); return col; }
  horn(p0, p1, p2, r0, col, sh) {
    this.part(); const pts = bez(p0, p1, p2, 16);
    pts.forEach((p, j) => this.ell(p[0], p[1], r0 * (1 - j / pts.length) + 0.3, r0 * (1 - j / pts.length) + 0.3, col, false));
    pts.slice(0, 7).forEach((p, j) => { const r = r0 * 0.55 * (1 - j / 7) + 0.12; this.ell(p[0] + 0.25, p[1] + 0.45, r, r, sh, false); });
  }
}

// Herunterrechnen auf Pixel mit Kontur, Licht von oben links und Innenkanten
function pixelate(pen, scale, K, rim) {
  const w = Math.round(DW * scale), h = Math.round(DH * scale);
  const src = pen.x.getImageData(0, 0, DW * SS, DH * SS).data, ids = pen.y.getImageData(0, 0, DW * SS, DH * SS).data;
  const step = SS / scale, out = document.createElement('canvas'); out.width = w; out.height = h;
  const o = out.getContext('2d'), img = o.createImageData(w, h), d = img.data;
  const idAt = new Int32Array(w * h), kc = [1, 3, 5].map((i) => parseInt(K.slice(i, i + 2), 16));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = Math.min(DW * SS - 1, Math.floor((x + 0.5) * step)), sy = Math.min(DH * SS - 1, Math.floor((y + 0.5) * step)), si = (sy * DW * SS + sx) * 4, di = (y * w + x) * 4;
    if (src[si + 3] > 127) { d[di] = src[si]; d[di + 1] = src[si + 1]; d[di + 2] = src[si + 2]; d[di + 3] = 255; idAt[y * w + x] = ids[si]; }
  }
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const base = new Uint8ClampedArray(d);
  const isK = (i) => base[i] === kc[0] && base[i + 1] === kc[1] && base[i + 2] === kc[2];
  const glow = new Set([...pen.glow].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(',')));
  // Kontur aussen
  const outline = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!op(x, y) && (op(x + 1, y) || op(x - 1, y) || op(x, y + 1) || op(x, y - 1))) outline.push(y * w + x);
  const edge = (x, y) => !op(x, y) || isK((y * w + x) * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (!op(x, y) || isK(i) || glow.has(`${base[i]},${base[i + 1]},${base[i + 2]}`)) continue;
    const lit = edge(x, y - 1) || edge(x - 1, y), dk = edge(x, y + 1) || edge(x + 1, y);
    let r = base[i], g = base[i + 1], b = base[i + 2];
    const dk2 = !dk && (edge(x, y + 2) || edge(x + 2, y)) && !lit;
    if (lit && !dk) { r += (255 - r) * 0.26; g += (255 - g) * 0.26; b += (255 - b) * 0.26; }
    else if (dk && !lit) { r *= 0.6; g *= 0.6; b *= 0.7; }
    else if (dk2) { r *= 0.82; g *= 0.82; b *= 0.86; }
    // Randlicht von hinten links in der Farbe der Rüstung
    if (rim && !op(x - 1, y) && op(x + 1, y)) { r = r * 0.45 + rim[0] * 0.55; g = g * 0.45 + rim[1] * 0.55; b = b * 0.45 + rim[2] * 0.55; }
    // nach unten dunkler: Licht fällt von oben
    const fall = 1 - Math.max(0, (y / h) - 0.55) * 0.5; r *= fall; g *= fall; b *= fall;
    const me = idAt[y * w + x];
    const behind = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => op(x + dx, y + dy) && idAt[(y + dy) * w + x + dx] - me >= 6);
    if (behind) { r = r * 0.35 + kc[0] * 0.65; g = g * 0.35 + kc[1] * 0.65; b = b * 0.35 + kc[2] * 0.65; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  for (const p of outline) { const i = p * 4; d[i] = kc[0]; d[i + 1] = kc[1]; d[i + 2] = kc[2]; d[i + 3] = 255; }
  o.putImageData(img, 0, 0);
  return out;
}

/* ---------- Haltungen ---------- */
// Gelenke je Haltung; die Waffe gehört nur zur Kampfhaltung (im Spiel zeichnet sie der Renderer selbst)
export const POSES = {
  stance: { lean: 0, hipB: [17, 31], kneeB: [12.6, 37.6], ankB: [9.6, 44.6], hipF: [22.6, 31.6], kneeF: [27, 37.4], ankF: [26.6, 44.4], shB: [14, 19], elB: [16, 25], haB: [23, 23.4], shF: [25, 19], elF: [30, 24], haF: [28.4, 28.6], head: [20, 11], weapon: [[19, 19], [42, 42.4]], cape: 1 },
  stand: { hipB: [18, 31], kneeB: [16.4, 37.6], ankB: [15.4, 44.6], hipF: [22, 31.6], kneeF: [24, 37.8], ankF: [24, 44.4], shB: [14, 19], elB: [13.4, 25], haB: [14.4, 30.4], shF: [25, 19], elF: [26.8, 25], haF: [26.4, 30.4], head: [20, 11] },
  run1: { hipB: [17, 31], kneeB: [13.4, 36.6], ankB: [9.6, 42], hipF: [22, 31], kneeF: [27, 35.6], ankF: [28.6, 43], shB: [14, 19], elB: [17.4, 24.4], haB: [21.4, 27], shF: [25, 19], elF: [22.6, 24.6], haF: [20.4, 29], head: [20, 11] },
  pass: { hipB: [18, 31], kneeB: [20.4, 36], ankB: [17.6, 40.6], hipF: [21.6, 31.4], kneeF: [23, 37.6], ankF: [21.6, 44.4], shB: [14, 19], elB: [14.6, 25], haB: [16.4, 30], shF: [25, 19], elF: [25.4, 25], haF: [24.6, 30.4], head: [20, 11] },
  run2: { hipB: [17, 31], kneeB: [21, 36], ankB: [23.4, 43], hipF: [22, 31], kneeF: [18.6, 37], ankF: [14.6, 42.4], shB: [14, 19], elB: [11, 24], haB: [8.6, 28.4], shF: [25, 19], elF: [29.6, 23.4], haF: [32, 27.6], head: [20, 11] },
  air: { hipB: [17, 31], kneeB: [14.4, 35.6], ankB: [15.6, 41], hipF: [22, 31], kneeF: [27, 34.6], ankF: [25.4, 40.4], shB: [14, 19], elB: [11.4, 23], haB: [9.4, 18.6], shF: [25, 19], elF: [29.4, 22], haF: [31.4, 18.4], head: [20, 11] },
  fall: { hipB: [17.6, 31], kneeB: [15.6, 37.4], ankB: [14.4, 44], hipF: [22, 31.4], kneeF: [23.6, 37.6], ankF: [24.4, 44.4], shB: [14, 19], elB: [10.6, 21], haB: [8.4, 15.6], shF: [25, 19], elF: [29.6, 20], haF: [32.4, 15], head: [20, 11] },
  atk: { carry: false, hipB: [17, 31], kneeB: [12.6, 37.6], ankB: [9.6, 44.6], hipF: [22.6, 31.6], kneeF: [27, 37.4], ankF: [26.6, 44.4], shB: [14, 19], elB: [19, 23], haB: [24.6, 22.6], shF: [25, 19], elF: [30, 20], haF: [34.4, 20.6], head: [20, 11] },
  pogo: { carry: false, hipB: [17, 31], kneeB: [14.6, 36], ankB: [15.4, 41.4], hipF: [22, 31], kneeF: [26, 35.6], ankF: [25, 41], shB: [14, 19], elB: [16, 25], haB: [20.6, 30], shF: [25, 19], elF: [26.6, 25.6], haF: [23.6, 32], head: [20, 11] },
};

/* ---------- Bausteine ---------- */
function pal(P) {
  const q = P.pal;
  return { u: mixc(q.a, '#000000', 0.15), m: mixc(q.a, q.A, 0.55), hl: q.A, x: q.x || q.A, X: q.X || q.a, e: q.e || '#ffd27a', v: q.v || '#140c1c', c: q.c || q.x || q.a, C: q.C || q.a, w: q.w || '#efe2c4', y: q.y || '#d4b46a', g: q.g || q.e || '#ffd27a' };
}
function cape(p, c, kind) {
  if (!kind) return;
  const fur = (y0, x0, x1) => { for (let x = x0; x <= x1; x += 1.6) p.ell(x, y0 + Math.sin(x * 1.7) * 0.6, 1.3, 1.6, c.w, false); };
  if (kind === 'kragen') {
    // hoher, gezackter Stehkragen hinter dem Kopf, darunter ein kurzer Schulterumhang
    p.poly([[11, 20], ...bez([10, 13], [12, 2], [16, -1]), [17.4, 4], [18.6, -2.6], [19.6, 4.4], [21.6, 0], [22, 9], [25, 14], [20, 18]], c.c);
    p.poly([[12.6, 18], ...bez([12, 12], [13.6, 5], [16, 2.6]), [18.6, 8], [16, 14]], c.C, false);
    p.poly([...bez([12, 15], [5, 20], [6, 30]), [9, 28], [11, 31], [13, 27], [15, 30], ...bez([16, 26], [17, 19], [16, 15])], c.c);
    return;
  }
  if (kind === 'fluegel') {
    // zwei grosse Schwingen mit Federstaffeln
    for (const [sx, sy, k, col] of [[15, 15, 1, c.C], [14, 17, 0.82, c.c]]) {
      p.poly([[sx, sy], ...bez([sx, sy], [sx - 12 * k, sy - 14 * k], [sx - 18 * k, sy - 16 * k]), [sx - 15 * k, sy - 9 * k], [sx - 19 * k, sy - 6 * k], [sx - 15 * k, sy - 2 * k], [sx - 18 * k, sy + 3 * k], [sx - 13 * k, sy + 5 * k], [sx - 15 * k, sy + 11 * k], [sx - 8 * k, sy + 10 * k], [sx - 7 * k, sy + 16 * k], ...bez([sx - 3 * k, sy + 12 * k], [sx + 1, sy + 6], [sx + 2, sy + 2])], col);
      for (let i = 0; i < 4; i++) p.ln(bez([sx - 1, sy + 1 + i * 2.4], [sx - 8 * k, sy - 4 * k + i * 4 * k], [sx - 15 * k, sy - 9 * k + i * 6 * k]), c.w, 0.5, false);
    }
    return;
  }
  const tat = kind === 'zerfetzt', len = kind === 'kurz' ? 36 : 48, wid = kind === 'kurz' ? 10 : 17;
  const hem = [];
  for (let x = 17 - wid; x <= 15; x += 2) { const d = tat ? ((x * 13) % 7) - 1 : (x % 4 === 0 ? 1.2 : 0); hem.push([x, len + d], [x + 1, len - (tat ? 4 : 0.6)]); }
  // Umhang fällt von den Schultern und weht schräg nach hinten
  p.poly([...bez([16, 13], [4, 15], [17 - wid - 2, len - 8]), ...hem, ...bez([15.6, len - 7], [18, 30], [18, 16])], c.c);
  p.poly([...bez([14, 17], [6, 24], [17 - wid + 1, len - 5]), [17 - wid + 4, len - 2], [17 - wid + 7, len - 4], ...bez([11, len - 5], [12, 31], [16, 21])], c.C, false);
  for (let k = 0; k < 3; k++) p.ln(bez([14 - k * 1.5, 19], [9 - k * 3, 30], [17 - wid + 2 + k * 3, len - 3]), mixc(c.C, '#000000', 0.3), 0.5, false);
  if (kind === 'lamellen') for (let y = 20; y < len - 2; y += 3.4) p.ln(bez([16, y - 3], [10, y], [17 - wid - 1 + (y - 20) * 0.1, y + 2]), c.x, 0.7, false);
  if (kind === 'glasbahnen') for (let k = 0; k < 4; k++) p.ln(bez([15 - k, 18], [9 - k * 2.4, 28], [5 - k * 2.4, len - 3]), p.glowc(c.x), 0.5, false);
  if (kind === 'lang') { p.ell(9, 30, 2.2, 2.6, c.y, false); p.ell(9, 30, 1.2, 1.6, c.x, false); }
  if (kind === 'kurz') fur(14.4, 9.4, 18);
}
// Verjüngtes Glied als Fläche: breit am Ansatz, schmaler am Ende, mit Wölbung (Wade/Oberschenkel)
function seg(p, a, b, wa, wb, col, bulge = 0, part = true) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  const m = [(a[0] + b[0]) / 2 + nx * bulge, (a[1] + b[1]) / 2 + ny * bulge], wm = (wa + wb) / 2 + Math.abs(bulge) * 0.6;
  const side = (k) => bez([a[0] + nx * wa / 2 * k, a[1] + ny * wa / 2 * k], [m[0] + nx * wm / 2 * k, m[1] + ny * wm / 2 * k], [b[0] + nx * wb / 2 * k, b[1] + ny * wb / 2 * k], 10);
  p.poly([...side(1), ...side(-1).reverse()], col, part);
}
function legs(p, c, style, J) {
  const boot = style === 'stiefel' ? c.x : c.u, claw = style === 'krallen';
  // hinteres Bein: Oberschenkel, Knie, Schienbein, Fuss mit angehobener Ferse
  seg(p, J.hipB, J.kneeB, 6, 4.4, c.u, -0.6);
  seg(p, J.kneeB, J.ankB, 4.2, 3.2, c.u, 0.8);
  p.ell(J.kneeB[0], J.kneeB[1], 2.4, 2.1, mixc(c.u, c.m, 0.5), false);
  p.poly([[J.ankB[0] - 2.4, J.ankB[1] - 1.2], [J.ankB[0] + 2, J.ankB[1] - 1], [J.ankB[0] + 5.4, J.ankB[1] + 2.2], [J.ankB[0] - 1.6, J.ankB[1] + 2.4]], boot);
  if (claw) for (const dx of [4.4, 5.8]) p.poly([[J.ankB[0] + dx - 1, J.ankB[1] + 1.4], [J.ankB[0] + dx + 1, J.ankB[1] + 3.2], [J.ankB[0] + dx - 0.2, J.ankB[1] + 2.4]], c.w, false);
  return () => {
    // vorderes Bein: kräftiger Oberschenkel, Kniebuckel mit Flügel, gewölbte Beinschiene, spitzer Eisenschuh
    seg(p, J.hipF, J.kneeF, 7, 5, c.m, 0.9);
    seg(p, J.kneeF, J.ankF, 4.8, 3.6, c.m, -1.1);
    p.ln([[J.kneeF[0] - 0.6, J.kneeF[1] + 2], [J.ankF[0] - 0.2, J.ankF[1] - 1]], c.hl, 0.9, false);
    if (style === 'schienen') p.ln([[J.kneeF[0] + 1.2, J.kneeF[1] + 2], [J.ankF[0] + 1, J.ankF[1] - 1]], c.y, 0.6, false);
    if (style === 'runen') p.ln([[J.kneeF[0] + 0.8, J.kneeF[1] + 2], [J.ankF[0] + 0.6, J.ankF[1] - 1.4]], p.glowc(c.e), 0.7, false);
    // Kniebuckel
    p.poly([[J.kneeF[0] - 2.6, J.kneeF[1] - 1.6], [J.kneeF[0] + 1.6, J.kneeF[1] - 2.6], [J.kneeF[0] + 3, J.kneeF[1] + 0.4], [J.kneeF[0] + 0.4, J.kneeF[1] + 2.8], [J.kneeF[0] - 2.4, J.kneeF[1] + 1.2]], c.hl);
    p.ell(J.kneeF[0] + 0.2, J.kneeF[1] - 0.2, 1.1, 1, mixc(c.hl, '#ffffff', 0.5), false);
    p.poly([[J.kneeF[0] + 2.4, J.kneeF[1] - 1.2], [J.kneeF[0] + 4.6, J.kneeF[1] + 0.6], [J.kneeF[0] + 2.4, J.kneeF[1] + 1.2]], c.m, false);
    // Eisenschuh
    const A = J.ankF, sab = style === 'stiefel' ? c.x : c.m;
    p.poly([[A[0] - 2.6, A[1] - 1.4], [A[0] + 2, A[1] - 1.6], [A[0] + 5, A[1] + 0.2], [A[0] + 8, A[1] + 2.4], [A[0] + 6.6, A[1] + 3.2], [A[0] - 2.8, A[1] + 3.2]], sab);
    for (const dx of [1.2, 3.4]) p.ln([[A[0] + dx, A[1] - 1.2 + dx * 0.35], [A[0] + dx + 0.4, A[1] + 3]], mixc(sab, '#000000', 0.35), 0.5, false);
    p.ln([[A[0] - 2.2, A[1] - 1], [A[0] + 1.8, A[1] - 1.2]], c.hl, 0.7, false);
    if (claw) for (const dx of [7.4, 9]) p.poly([[A[0] + dx - 1.2, A[1] + 1.6], [A[0] + dx + 1.2, A[1] + 3.6], [A[0] + dx - 0.6, A[1] + 3.2]], c.w, false);
  };
}
function hips(p, c, style) {
  p.poly([[14.5, 25], [25, 24.5], [27, 30], [20, 31.5], [13.8, 30.2]], c.m);
  p.ln([[14.4, 25.4], [25.4, 24.9]], c.u, 1.6, false); p.ell(19.8, 25.1, 1.4, 1.1, c.y, false); p.ell(19.8, 25.1, 0.6, 0.5, c.u, false);
}
/* ---------- Hüftschurz (gehört zur Hose), Stil wie Monster Hunter ---------- */
// Jede Hose bringt ihren Schurz mit: hintere Bahn (hinter den Beinen), Beintaschen über dem Schenkel, Tuch vorne.
const TIER_SKIRT = ['leder', 'leder', 'fell', 'wappen', 'platten', 'kristall', 'elf', 'stern', 'knochen', 'runen', 'uhr', 'licht'];
const MAT_SKIRT = { knochen: 'knochen', sumpf: 'blatt', silber: 'feder', mond: 'feder', gold: 'gold', glut: 'runen', leere: 'runen', jade: 'runen', frost: 'platten', rost: 'platten', asche: 'fell', obsidian: 'fell', blut: 'leder',
  glasrose: 'bluete', ebbe: 'ketten', vesper: 'samt', kreide: 'platten', esse: 'schmied', naht: 'baender', schatten: 'fetzen', gegensonne: 'sonne', kathedrale: 'glas', wutang: 'gelb' };
export function skirtKindOf(P) {
  const L = P.look;
  if (!L) return TIER_SKIRT[P.tier] || 'leder';
  if (L.sk) return L.sk;
  const m = MAT_SKIRT[L.m];
  if (L.s === 'krallen' && (L.m === 'asche' || L.m === 'obsidian')) return 'fell';
  if (L.s === 'stiefel' && !['esse', 'glasrose', 'naht', 'wutang', 'gold', 'leere'].includes(L.m)) return 'leder';
  return m || 'leder';
}
// Form-Vorgaben je Schurz: Länge und Breite des Vordertuchs, Saum, Art der Beintaschen, hintere Bahn
const SKIRTS = {
  leder:   { front: [40, 7, 'gerade'], tas: ['lappen', 2], back: [40, 'gerade'], mark: 'niete' },
  fell:    { front: [42, 8, 'zotteln'], tas: ['fell', 3], back: [44, 'zotteln'], mark: 'zahn' },
  ketten:  { front: [39, 7, 'gerade'], tas: ['kette', 3], back: [41, 'gerade'], mark: 'raute', chain: true },
  wappen:  { front: [45, 7, 'spitz'], tas: ['platte', 3], back: [45, 'gerade'], mark: 'wappen' },
  platten: { front: [41, 7, 'platte'], tas: ['platte', 4], back: [42, 'platte'], mark: 'niete' },
  kristall:{ front: [43, 7, 'spitz'], tas: ['kristall', 3], back: [43, 'gerade'], mark: 'kristall' },
  elf:     { front: [48, 6, 'spitz'], tas: ['blatt', 3], back: [48, 'spitz'], mark: 'raute' },
  stern:   { front: [45, 7, 'spitz'], tas: ['platte', 3], back: [46, 'gerade'], mark: 'stern', stars: true },
  knochen: { front: [43, 8, 'fetzen'], tas: ['knochen', 3], back: [44, 'fetzen'], mark: 'schaedel' },
  runen:   { front: [44, 7, 'spitz'], tas: ['platte', 3], back: [44, 'fetzen'], mark: 'rune', glowLines: true },
  uhr:     { front: [43, 7, 'spitz'], tas: ['platte', 4], back: [44, 'gerade'], mark: 'zahnrad' },
  licht:   { front: [48, 7, 'spitz'], tas: ['fluegel', 3], back: [48, 'spitz'], mark: 'sonne', glowEdge: true },
  feder:   { front: [43, 7, 'feder'], tas: ['feder', 4], back: [45, 'feder'], mark: 'raute' },
  blatt:   { front: [42, 8, 'zotteln'], tas: ['blatt', 4], back: [43, 'zotteln'], mark: 'raute' },
  gold:    { front: [45, 8, 'spitz'], tas: ['platte', 3], back: [44, 'gerade'], mark: 'wappen' },
  schmied: { front: [44, 11, 'gerade'], tas: ['lappen', 1], back: [40, 'gerade'], mark: 'hammer', apron: true },
  bluete:  { front: [43, 7, 'blueten'], tas: ['bluete', 4], back: [45, 'blueten'], mark: 'raute' },
  samt:    { front: [48, 6, 'gerade'], tas: ['platte', 2], back: [48, 'gerade'], mark: 'raute' },
  baender: { front: [45, 7, 'baender'], tas: ['lappen', 3], back: [46, 'baender'], mark: 'niete' },
  fetzen:  { front: [44, 8, 'fetzen'], tas: ['lappen', 3], back: [46, 'fetzen'], mark: 'none' },
  sonne:   { front: [44, 7, 'spitz'], tas: ['strahl', 4], back: [44, 'gerade'], mark: 'sonne' },
  glas:    { front: [45, 7, 'spitz'], tas: ['platte', 3], back: [45, 'gerade'], mark: 'raute', glass: true },
  gelb:    { front: [46, 6, 'gerade'], tas: ['lappen', 2], back: [47, 'baender'], mark: 'kreis', sash: true },
};
function hem(x0, x1, y, kind, up = 1) {
  const pts = [], n = Math.max(3, Math.round(Math.abs(x1 - x0) / 1.5)), dir = x1 > x0 ? 1 : -1;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * (i / n), mid = 1 - Math.abs(i / n - 0.5) * 2;
    let yy = y;
    if (kind === 'spitz') yy = y + mid * 2.6;
    else if (kind === 'zotteln' || kind === 'fetzen') yy = y + (i % 2 ? -1.6 : ((i * 7) % 3) * 0.7) * up;
    else if (kind === 'feder' || kind === 'blueten') yy = y + (i % 2 ? -1.2 : 0.8);
    else if (kind === 'baender') yy = y + (i % 2 ? -2.4 : ((i * 5) % 4) * 0.6);
    else if (kind === 'platte') yy = y + (i % 2 ? -0.6 : 0);
    pts.push([x, yy]);
  }
  return dir > 0 ? pts : pts;
}
function skirtBack(p, c, kind, still) {
  const S = SKIRTS[kind] || SKIRTS.leder, len = still ? S.back[0] : Math.min(S.back[0], 42), h = S.back[1], col = c.C;
  p.poly([[14.6, 27], ...bez([10, 31], [6, 37], [5, len]), ...hem(5, 15.6, len, h), [15.6, len - 2], ...bez([15.6, 36], [17, 31], [18, 28])], col);
  p.ln(bez([13, 30], [9, 36], [7.6, len - 1]), mixc(col, '#000000', 0.3), 0.6, false);
  if (S.sash) for (const dx of [0, 2.4]) p.ln(bez([15 + dx, 28], [9 + dx, 36], [4 + dx, len + 2]), c.y, 1, false);
}
function tasset(p, c, type, x, y, w, k, first) {
  const plate = k ? mixc(c.m, '#000000', 0.08 * k) : c.m;
  switch (type) {
    case 'fell': for (let i = 0; i < 4; i++) p.poly([[x - w + i * w * 0.55, y - 1], [x - w + 0.5 + i * w * 0.55, y + 3.4 + (i % 2)], [x - w + 1.1 + i * w * 0.55, y - 0.6]], c.w, first && i === 0); return;
    case 'feder': for (let i = 0; i < 3; i++) p.poly([[x - w + i * w * 0.7, y - 1], ...bez([x - w + i * w * 0.7 - 0.6, y + 2], [x - w + 0.6 + i * w * 0.7, y + 5], [x - w + 1.2 + i * w * 0.7, y - 0.8], 6)], i % 2 ? c.x : c.w, first && i === 0); return;
    case 'blatt': for (let i = 0; i < 3; i++) p.ell(x - w * 0.6 + i * w * 0.6, y + 1.4, 1.2, 2.4, i % 2 ? c.x : c.m, first && i === 0); return;
    case 'bluete': for (let i = 0; i < 3; i++) p.ell(x - w * 0.6 + i * w * 0.6, y + 1.2, 1.5, 1.9, i % 2 ? c.x : c.hl, first && i === 0); return;
    case 'knochen': p.poly([[x - w, y - 1], [x + w * 0.9, y - 1.6], [x + w, y + 1.4], [x - w + 0.4, y + 2.2]], c.w, first); for (let i = 0; i < 3; i++) p.poly([[x - w + 0.8 + i * 1.8, y + 2], [x - w + 1.3 + i * 1.8, y + 4.2], [x - w + 1.8 + i * 1.8, y + 2]], c.w, false); return;
    case 'kristall': p.poly([[x - w, y - 1], [x + w, y - 1.4], [x + w * 0.4, y + 4.4]], c.x, first); p.ln([[x - w + 0.8, y - 0.6], [x + w * 0.3, y + 3.4]], c.hl, 0.5, false); return;
    case 'kette': for (let yy = y - 1; yy < y + 3; yy += 1) p.ln([[x - w, yy], [x + w, yy - 0.5]], k % 2 ? c.u : c.m, 0.9, first && yy === y - 1); return;
    case 'lappen': p.poly([[x - w * 0.8, y - 1], [x + w * 0.8, y - 1.4], [x + w * 0.7, y + 3.2], [x - w * 0.6, y + 3.6]], c.x, first); p.ell(x, y + 1.2, 0.5, 0.5, c.y, false); return;
    case 'fluegel': p.poly([[x - w, y - 1], [x + w, y - 1.6], ...bez([x + w + 2, y + 1], [x + w + 3, y + 3], [x + w * 0.2, y + 3])], p.glowc(c.y), first); return;
    case 'strahl': p.poly([[x - 0.6, y - 1], [x + 0.6, y - 1], [x + 1.8, y + 4], [x - 0.4, y + 3.4]], c.y, first); return;
    default: // platte
      p.poly([[x - w, y - 1], [x + w * 0.9, y - 1.6], [x + w + 0.6, y + 1.6], [x - w + 0.6, y + 2.4]], plate, first);
      p.ln([[x - w + 0.4, y + 2], [x + w + 0.2, y + 1.2]], k === 0 ? c.y : c.hl, 0.5, false); p.ell(x - w + 1.2, y + 0.4, 0.4, 0.4, c.y, false);
  }
}
function skirtFront(p, c, kind, J, still) {
  const S = SKIRTS[kind] || SKIRTS.leder, [type, n] = S.tas;
  // Beintaschen über dem vorderen Oberschenkel
  const t0 = [23.4, 28.6], t1 = [27.6, 34.2];
  for (let k = n - 1; k >= 0; k--) { const u = n > 1 ? k / n : 0; tasset(p, c, type, t0[0] + (t1[0] - t0[0]) * u, t0[1] + (t1[1] - t0[1]) * u, 4.4 - k * 0.3, k, k === n - 1); }
  // Vordertuch (beim Schmied eine breite Lederschürze)
  const len = still ? S.front[0] : Math.min(S.front[0], 41), wid = S.front[1], hk = S.front[2], cl = S.apron ? c.m : S.glass ? c.C : c.c, l = 19.8 - wid / 2, r = 19.8 + wid / 2;
  const sw = still ? 0 : ((J.kneeF[0] + J.kneeB[0]) / 2 - 19.8) * 0.6;
  if (S.chain) for (let y = 29; y < 37; y += 1.1) p.ln([[13.6, y], [26.4, y - 0.4]], (y * 10) % 2 < 1 ? c.u : c.m, 0.9, y === 29);
  p.poly([[l + 0.6, 30.2], [r - 0.4, 29.8], ...bez([r + 0.6 + sw * 0.4, 35], [r + sw, 40], [r - 0.6 + sw, len - 2]), ...hem(r - 0.6 + sw, l - 0.2 + sw, len - 2, hk), ...bez([l - 0.6 + sw, 40], [l - 0.4 + sw * 0.4, 35], [l + 0.6, 30.2])], cl);
  p.ln(hem(l, r - 0.8, len - 3, hk === 'spitz' ? 'spitz' : 'gerade'), S.glowEdge ? p.glowc(c.y) : c.y, 0.7, false);
  p.ln([[l + 0.8, 31.6], [l + 0.4, len - 4]], mixc(cl, '#000000', 0.32), 0.6, false);
  if (S.glass) for (let i = 0; i < 3; i++) p.ell(19.8, 33 + i * 3.4, 1.4, 1.4, p.glowc(i % 2 ? c.x : c.e), false);
  if (S.glowLines) for (const dx of [-1.6, 1.6]) p.ln([[19.8 + dx, 31], [19.8 + dx * 0.8, len - 4]], p.glowc(c.e), 0.5, false);
  if (S.stars) for (const [dx, dy] of [[-1.6, 3], [1.4, 6], [-0.6, 9]]) p.ell(19.8 + dx, 31 + dy, 0.5, 0.5, '#ffffff', false);
  if (S.sash) { p.ln([[14, 28.6], [26, 28]], c.y, 1.6, false); }
  const cx = 19.8, cy = 34.4;
  switch (S.mark) {
    case 'wappen': p.poly([[cx - 1.8, cy - 2], [cx + 1.8, cy - 2], [cx + 1.6, cy + 1], [cx, cy + 2.6], [cx - 1.6, cy + 1]], c.y, false); p.ln([[cx, cy - 1.6], [cx, cy + 1.6]], cl, 0.5, false); break;
    case 'raute': p.poly([[cx, cy - 1.8], [cx + 1.6, cy], [cx, cy + 1.8], [cx - 1.6, cy]], c.y, false); p.poly([[cx, cy - 0.6], [cx + 0.6, cy], [cx, cy + 0.6], [cx - 0.6, cy]], cl, false); break;
    case 'schaedel': p.ell(cx, cy, 1.8, 1.6, c.w, false); p.ell(cx - 0.7, cy - 0.2, 0.45, 0.45, c.v, false); p.ell(cx + 0.7, cy - 0.2, 0.45, 0.45, c.v, false); break;
    case 'zahn': for (const dx of [-1.2, 0, 1.2]) p.poly([[cx + dx - 0.4, cy - 1], [cx + dx, cy + 1.6], [cx + dx + 0.4, cy - 1]], c.w, false); break;
    case 'rune': { const g = p.glowc(c.e); p.ln([[cx, cy - 1.6], [cx + 1.4, cy], [cx, cy + 1.6], [cx - 1.4, cy], [cx, cy - 1.6]], g, 0.6, false); break; }
    case 'zahnrad': for (let k = 0; k < 8; k++) { const a2 = (k / 8) * Math.PI * 2; p.ell(cx + Math.cos(a2) * 1.6, cy + Math.sin(a2) * 1.6, 0.45, 0.45, c.y, false); } p.ell(cx, cy, 1.2, 1.2, c.y, false); p.ell(cx, cy, 0.5, 0.5, cl, false); break;
    case 'sonne': p.ell(cx, cy, 1.4, 1.4, p.glowc(c.y), false); break;
    case 'stern': p.poly([[cx, cy - 2], [cx + 0.5, cy - 0.5], [cx + 2, cy], [cx + 0.5, cy + 0.5], [cx, cy + 2], [cx - 0.5, cy + 0.5], [cx - 2, cy], [cx - 0.5, cy - 0.5]], c.y, false); break;
    case 'kristall': p.poly([[cx, cy - 2], [cx + 1.2, cy], [cx, cy + 2.2], [cx - 1.2, cy]], c.x, false); break;
    case 'hammer': p.ln([[cx - 1.6, cy + 1.6], [cx + 1.2, cy - 1.2]], c.h || c.u, 0.6, false); p.poly([[cx + 0.2, cy - 2.2], [cx + 2.2, cy - 0.2], [cx + 1.4, cy + 0.6], [cx - 0.6, cy - 1.4]], c.hl, false); p.ln([[l + 1.6, 37], [r - 1.6, 37]], mixc(cl, '#000000', 0.3), 0.5, false); break;
    case 'kreis': p.ell(cx, cy, 1.8, 1.8, c.y, false); p.ell(cx, cy, 1, 1, cl, false); break;
    case 'niete': for (const dy of [-1.2, 1.2]) p.ell(cx, cy + dy, 0.5, 0.5, c.y, false); break;
  }
}
const TIER_TORSO = ['leder', 'rund', 'fell', 'koenig', 'dorn', 'kristall', 'elf', 'stern', 'knochen', 'leere', 'uhr', 'licht'];
function torso(p, c, kind, deco) {
  // Rumpf
  p.poly([...bez([11, 14], [18, 10], [27, 12.5]), ...bez([27, 12.5], [28.5, 19], [24, 26.5]), ...bez([24, 26.5], [17, 28], [13.5, 25.5]), ...bez([13.5, 25.5], [9.5, 20], [11, 14])], c.m);
  p.ell(17, 16, 3.6, 2.8, c.hl, false); p.ell(16.2, 15.2, 1.4, 1, '#ffffff', false);
  if (kind === 'leder') { p.ln([[13, 15], [24, 24]], c.x, 1, false); p.ell(15, 21, 1, 1, c.y, false); }
  if (kind === 'fell' || deco.includes('ketten')) for (let y = 18; y < 25; y += 1.6) p.ln([[13.5 + (y - 18) * 0.2, y], [25 - (y - 18) * 0.3, y]], c.u, 0.4, false);
  if (kind === 'koenig') p.poly([[18.5, 15], [20.5, 15], [20.5, 18], [22.5, 18], [22.5, 20], [20.5, 20], [20.5, 24], [18.5, 24], [18.5, 20], [16.5, 20], [16.5, 18], [18.5, 18]], c.x, false);
  if (kind === 'stern') for (const [x, y] of [[16, 20], [21, 17], [19, 22.5], [23, 21]]) p.ell(x, y, 0.6, 0.6, c.y, false);
  if (kind === 'knochen' || deco.includes('rippen')) for (let k = 0; k < 4; k++) p.ln(bez([14, 17 + k * 2], [19, 19 + k * 2], [24, 16.5 + k * 2]), c.w, 0.8, false);
  if (kind === 'leere') for (const s of [[[14, 16], [16.5, 19], [15.5, 22], [18, 25]], [[23, 14], [21, 18], [24, 21]]]) p.ln(s, p.glowc(c.e), 0.6, false);
  if (kind === 'uhr') { p.ell(19.5, 19.5, 3.2, 3.2, c.y, false); p.ell(19.5, 19.5, 2.3, 2.3, c.w, false); p.ln([[19.5, 19.5], [19.5, 17.8]], c.u, 0.5, false); p.ln([[19.5, 19.5], [21, 20.2]], c.u, 0.5, false); }
  if (kind === 'licht') p.ell(19.5, 19, 2.4, 2.4, p.glowc(c.e), false);
  if (kind === 'kristall') for (const [x, y] of [[15, 17], [22, 16]]) p.poly([[x, y + 3], [x + 1, y - 2], [x + 2, y + 3]], c.x, false);
  if (deco.includes('rune')) { const g = p.glowc(c.e); p.ln([[18, 18], [20, 17], [22, 18], [20, 22], [18, 18]], g, 0.6, false); }
  if (deco.includes('kern')) { p.ell(19.5, 19.5, 2.6, 2.6, c.v, false); p.ell(19.5, 19.5, 1.8, 1.8, p.glowc(c.e), false); }
  if (deco.includes('schaedel')) { p.ell(19.5, 19, 2.6, 2.3, c.w, false); p.ell(18.5, 18.8, 0.6, 0.6, c.v, false); p.ell(20.6, 18.8, 0.6, 0.6, c.v, false); p.ln([[18.5, 21], [20.6, 21]], c.v, 0.4, false); }
  if (deco.includes('spiegel')) { p.ell(19.5, 19, 2.8, 3.2, c.hl, false); p.ell(18.8, 18, 1, 1.4, '#ffffff', false); }
  if (deco.includes('schuppen')) for (let y = 16; y < 25; y += 2) for (let x = 14 + ((y / 2) % 2); x < 24; x += 2) p.ell(x, y, 0.9, 0.7, c.x, false);
  if (deco.includes('nieten')) for (const [x, y] of [[14, 16], [24, 15], [15, 23], [23, 23]]) p.ell(x, y, 0.5, 0.5, c.y, false);
}
function pauldron(p, c, kind, deco, front) {
  const [cx, cy, s] = front ? [25.6, 13.6, 1.32] : [13.4, 14.6, 1.0];
  const col = front ? c.m : c.u, spike = (dx, h, w = 1.1, colr = c.w, tilt = 0.6) => p.poly([[cx + dx * s - w, cy - 2.4 * s], [cx + dx * s + tilt * h * 0.3, cy - 2.4 * s - h * s], [cx + dx * s + w, cy - 2.2 * s]], colr, false);
  if (kind === 'leder') { p.ell(cx, cy + 0.6, 3.8 * s, 2.6 * s, front ? c.x : c.u); if (front) { p.ln([[cx - 3 * s, cy + 1], [cx + 3 * s, cy + 1]], c.u, 0.5, false); p.ell(cx, cy, 0.6, 0.6, c.y, false); } return; }
  if (kind === 'fell' || deco.includes('federn')) {
    p.ell(cx - 0.6, cy + 0.4, 5.8 * s, 3.6 * s, kind === 'fell' ? c.w : c.x);
    for (let k = 0; k < 6; k++) p.poly([[cx - 5.4 * s + k * 2 * s, cy + 1.6], [cx - 4.6 * s + k * 2 * s, cy + 4.6 * s], [cx - 3.6 * s + k * 2 * s, cy + 1.6]], kind === 'fell' ? c.w : c.x, false);
    if (front && kind === 'fell') p.ell(cx + 1.6, cy - 1, 1.2, 1, c.y, false);
    return;
  }
  // geschichtete Plattenschulter: Hauptplatte, darunter zwei Lamellen
  const big = kind === 'dorn' || kind === 'knochen' || deco.includes('stacheln') ? 1.15 : kind === 'elf' ? 0.9 : 1;
  for (let k = 2; k >= 1; k--) p.ell(cx + 0.6 * k, cy + 1.9 * k * s, (5.2 - k * 0.5) * s * big, 2.2 * s * big, mixc(col, '#000000', 0.12 * k), false);
  p.ell(cx, cy, 5.4 * s * big, 3.6 * s * big, col);
  if (front) { p.ell(cx - 1, cy - 1, 3.6 * big, 2.1 * big, c.hl, false); p.ell(cx - 2, cy - 1.6, 1.2, 0.7, '#ffffff', false); p.ln(bez([cx - 5.2 * big, cy + 2.2], [cx, cy + 4.4], [cx + 5.4 * big, cy + 1.8]), c.y, 1, false); for (const dx of [-3, 0, 3]) p.ell(cx + dx, cy + 2.8 - Math.abs(dx) * 0.25, 0.45, 0.45, c.y, false); }
  if (kind === 'dorn' || deco.includes('stacheln')) { spike(-3, 4.6); spike(0.4, 6.6, 1.3); spike(3.6, 4.2); }
  if (kind === 'kristall') { for (const [dx, h] of [[-2.6, 6], [0.6, 8.4], [3.4, 5]]) spike(dx, h, 1.3, c.x, 0.2); }
  if (kind === 'elf') { p.poly([[cx - 5 * s, cy - 1], ...bez([cx - 3 * s, cy - 6 * s], [cx + 4 * s, cy - 5 * s], [cx + 7 * s, cy - 2 * s]), [cx + 4 * s, cy]], c.hl, false); }
  if (kind === 'stern') { spike(-1, 4, 1.2, c.y, 0); p.ell(cx - 1 * s, cy - 2.4 * s - 4.4 * s, 0.8, 0.8, '#ffffff', false); }
  if (kind === 'knochen') { p.horn([cx + 1, cy - 2], [cx + 5, cy - 6], [cx + 8, cy - 3], 1.2, c.w, mixc(c.w, '#000000', 0.35)); p.horn([cx - 2, cy - 2], [cx - 3, cy - 7], [cx - 1, cy - 9], 1, c.w, mixc(c.w, '#000000', 0.35)); }
  if (kind === 'leere') for (const [dx, dy, r] of [[-3, -6, 1.2], [1, -8, 1.6], [4, -5, 1]]) p.poly([[cx + dx, cy + dy - r * 1.6], [cx + dx + r, cy + dy], [cx + dx, cy + dy + r * 1.6], [cx + dx - r, cy + dy]], p.glowc(c.e), true);
  if (kind === 'uhr' && front) { for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.ell(cx + Math.cos(a) * 3, cy - 0.5 + Math.sin(a) * 2.2, 0.6, 0.6, c.y, false); } p.ell(cx, cy - 0.5, 1.6, 1.4, c.y, false); p.ell(cx, cy - 0.5, 0.8, 0.7, c.u, false); }
  if (kind === 'licht' && front) p.poly([[cx - 2, cy - 2], ...bez([cx, cy - 8], [cx + 6, cy - 10], [cx + 10, cy - 8]), [cx + 6, cy - 5], [cx + 8, cy - 3], [cx + 3, cy - 1]], p.glowc(c.y), true);
  if (kind === 'koenig' && front) { p.ln(bez([cx - 4, cy - 2.6], [cx, cy - 4], [cx + 4, cy - 2.6]), c.y, 0.8, false); }
  if (deco.includes('dornen')) for (let k = 0; k < 4; k++) p.poly([[cx - 4 + k * 2.6, cy + 2.8], [cx - 3.2 + k * 2.6, cy + 5.4], [cx - 2.4 + k * 2.6, cy + 2.8]], c.x, false);
}
const TIER_HELM = ['eimer', 'rund', 'wikinger', 'topf', 'kamm', 'kristall', 'fluegel', 'sternkrone', 'drache', 'leere', 'uhr', 'sonnenring'];
function helm(p, c, base, deco, fx) {
  const eyes = (col) => { p.ln(bez([20.4, 7.4], [23, 7.2], [26.4, 8.6]), c.v, 1.5, false); p.ln(bez([21.4, 7.6], [23.4, 7.6], [25.6, 8.4]), p.glowc(col || c.e), 0.9, false); };
  const dome = (col = c.m) => {
    p.poly([...bez([15, 9], [15, 2.5], [20, 2]), ...bez([20, 2], [24, 2.6], [25, 7]), [27.6, 9.2], [24.6, 11.6], ...bez([24.6, 11.6], [19, 12.6], [15.6, 11])], col);
    p.ell(18.2, 5, 2.2, 2, c.hl, false); p.ell(17.6, 4.4, 0.8, 0.7, '#ffffff', false);
  };
  const glowEyes = fx.some((f) => f[0] === 'eyes' || f[0] === 'visor') ? (fx.find((f) => f[0] === 'eyes' || f[0] === 'visor')[1] || c.e) : c.e;
  switch (base) {
    case 'eimer':
      p.poly([[15, 3], [25, 3], [26, 11.5], [14.5, 11.5]], c.m); for (const x of [17, 19.5, 22, 24.4]) p.ln([[x, 3.4], [x + 0.3, 11]], c.u, 0.5, false);
      p.ln([[14.6, 6], [25.6, 6]], c.x, 0.9, false); p.ln([[21, 8.2], [25.6, 8.2]], c.v, 1.4, false); p.ell(22.4, 8.2, 0.5, 0.5, p.glowc(glowEyes), false); p.ell(24.4, 8.2, 0.5, 0.5, p.glowc(glowEyes), false);
      p.ln(bez([20, 3], [19, 0], [21, -1.5]), c.g || '#56d065', 0.8); p.ell(22, -1.6, 1.2, 0.7, c.g || '#56d065', false); break;
    case 'rund':
      p.poly([[17, 2.6], ...bez([14, -2], [7, -1], [4, 9]), [6.6, 7], [6, 12], ...bez([9, 5], [13, 2], [18, 4.4])], c.x); dome(); p.ln([[24.6, 6], [26, 11]], c.u, 1, false); eyes(glowEyes); break;
    case 'wikinger':
      dome(); eyes(glowEyes); p.horn([16.6, 5], [11, 4], [10, -1], 1.25, c.w, mixc(c.w, '#000000', 0.35)); p.horn([22.6, 3.6], [27, 1], [25, -3.5], 1.25, c.w, mixc(c.w, '#000000', 0.35)); break;
    case 'kamm':
      p.poly([[15.6, 4], ...bez([14, -2], [18, -7], [27, -3]), [24.6, -1.6], [26, 1], ...bez([22, 1.6], [19, 1], [17.4, 4.4])], c.x); dome(); eyes(glowEyes); p.ln(bez([15.6, 2], [18, -4], [24, -3]), c.X || c.u, 0.4, false); break;
    case 'kristall':
      for (const [x, h, t] of [[14.6, 7, -2], [17, 11, -1], [19.6, 9, 0.6], [22.4, 6.4, 1.6]]) p.poly([[x - 1.6, 4], [x + t, 4 - h], [x + 1.6, 4]], c.x); dome(); eyes(glowEyes); break;
    case 'fluegel':
      for (const dir of [-1, 1]) { const bx = dir < 0 ? 16 : 23.5; p.poly([[bx, 5], ...bez([bx, 5], [bx + dir * 6, -2], [bx + dir * 9, -4]), [bx + dir * 6, 1], [bx + dir * 8, 1], [bx + dir * 4, 5]], c.w); }
      dome(); eyes(glowEyes); break;
    case 'sternkrone':
      dome(); for (const [x, h] of [[16.5, 4], [18.6, 6], [20.8, 4.6], [23, 3.4]]) p.poly([[x - 0.9, 3], [x, 3 - h], [x + 0.9, 3]], c.y, false); for (const [x, y] of [[18.6, -2.6], [16.5, -0.6]]) p.ell(x, y, 0.6, 0.6, '#ffffff', false); eyes(glowEyes); break;
    case 'drache':
      p.horn([16, 4], [10, 2], [8, -3], 1.4, c.w, mixc(c.w, '#000000', 0.35));
      p.poly([...bez([14.5, 9], [15, 1.5], [21, 1.5]), [26, 4.4], [30, 7.4], [29, 9.6], [25.5, 10], [27, 12], [22, 12.6], [15.5, 11.4]], c.w);
      for (const x of [26.4, 27.8]) p.poly([[x, 9.8], [x + 0.6, 11.6], [x + 1.1, 9.8]], c.w, false);
      p.ell(22, 6.6, 1.4, 1.1, c.v, false); p.ell(22.2, 6.6, 0.7, 0.6, p.glowc(glowEyes), false); p.ln([[17, 4], [21, 3]], c.u, 0.5, false); break;
    case 'leere':
      dome(c.u); for (const s of [[[17, 3], [18.5, 5.5], [17.6, 8]], [[22, 3], [21, 5]]]) p.ln(s, p.glowc(c.e), 0.5, false); eyes(glowEyes); break;
    case 'uhr':
      p.ell(19.6, 4, 7.6, 7.6, c.y); p.ell(19.6, 4, 6.4, 6.4, c.v, false);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; p.ell(19.6 + Math.cos(a) * 7.4, 4 + Math.sin(a) * 7.4, 0.8, 0.8, c.y, false); }
      dome(); eyes(glowEyes); break;
    case 'sonnenring':
      for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; p.poly([[19.6 + Math.cos(a - 0.12) * 5, 6 + Math.sin(a - 0.12) * 5], [19.6 + Math.cos(a) * 11, 6 + Math.sin(a) * 11], [19.6 + Math.cos(a + 0.12) * 5, 6 + Math.sin(a + 0.12) * 5]], p.glowc(c.y), k === 0); }
      dome(); eyes(glowEyes); break;
    case 'kapuze':
      p.poly([[13, 14.6], [11.6, 12], [12.6, 10.6], ...bez([11, 1], [20, -1], [24, 0.4]), ...bez([28, 2], [28, 8], [27.6, 10]), [28.4, 12.4], [26, 12], [25, 14]], c.c);
      p.poly([...bez([18, 12], [18, 5], [22, 4]), ...bez([22, 4], [26, 5], [26, 11]), [24, 12.6]], c.v, false);
      p.ell(21.8, 7.6, 0.7, 0.6, p.glowc(glowEyes), false); p.ell(24.4, 7.6, 0.7, 0.6, p.glowc(glowEyes), false); break;
    case 'maske':
      p.poly([...bez([15, 10], [14.5, 2.6], [20, 2.2]), ...bez([20, 2.2], [26, 2.6], [26.4, 9]), [24.6, 13], [18, 13]], c.w);
      p.ell(21.4, 7, 1.2, 1, c.v, false); p.ell(24.6, 7, 1.2, 1, c.v, false); p.ell(21.4, 7, 0.6, 0.5, p.glowc(glowEyes), false); p.ell(24.6, 7, 0.6, 0.5, p.glowc(glowEyes), false);
      p.ln([[20, 10.6], [25.4, 10.6]], c.v, 0.5, false); break;
    case 'kronhelm':
      dome(); p.ln([[15.2, 4], [25, 4]], c.y, 1.4, false); eyes(glowEyes); break;
    case 'giebel':
      p.poly([[15, 11.5], [15, 4.5], [20, -2], [25.5, 4.5], [27.6, 9.2], [24.6, 11.6]], c.m); p.ln([[20, -1.4], [20, 3]], c.hl, 0.7, false); eyes(glowEyes);
      p.poly([[15, 5], [12, 1], [15.6, 3.4]], c.x, false); p.poly([[25, 5], [28, 1], [24.4, 3.4]], c.x, false); break;
    default: // topf
      dome(); p.ln(bez([16.5, 2.8], [20, 1.2], [24, 3.6]), c.y, 1, false); p.ln([[20.6, 2], [20.6, 7]], c.y, 0.8, false); eyes(glowEyes);
      for (const xx of [23, 24.6]) p.ell(xx, 10.2, 0.35, 0.35, c.v, false);
  }
  for (const d of deco) switch (d) {
    case 'hoerner': if (base !== 'wikinger') { p.horn([16.6, 5], [11, 4], [10, -1], 1.25, c.w, mixc(c.w, '#000000', 0.35)); p.horn([22.6, 3.6], [27, 1], [25, -3.5], 1.25, c.w, mixc(c.w, '#000000', 0.35)); } break;
    case 'geweih': for (const s of [[[17, 3], [13, -2], [10, -1]], [[15, 0], [14, -3]], [[23, 3], [26, -2], [29, -1]], [[25, 0], [26, -4]]]) p.ln(bez(s[0], s[1], s[2] || s[1]), c.w, 0.9); break;
    case 'einhorn': p.poly([[20, 2.6], [23.6, -5.6], [22, 2.6]], c.w); break;
    case 'krone': for (const [x, h] of [[16.6, 3], [19, 4.4], [21.4, 3]]) p.poly([[x - 1, 2.6], [x, 2.6 - h], [x + 1, 2.6]], c.y, false); p.ln([[15.4, 3], [23.6, 3]], c.y, 1); break;
    case 'stacheln': for (const [x, h] of [[16, 3.4], [18.6, 4.6], [21.4, 4.2]]) p.poly([[x - 0.9, 2.8], [x + 0.6, 2.8 - h], [x + 1, 2.6]], c.w, false); break;
    case 'federn': p.poly([...bez([17, 3], [12, -3], [9, -1]), ...bez([9, -1], [13, 0], [17.6, 4])], c.x); p.ln(bez([16.6, 3.2], [13, -0.6], [10, -0.8]), c.X || c.u, 0.4, false); break;
    case 'kiefer': for (const x of [21, 22.6, 24.2]) p.poly([[x, 11.2], [x + 0.6, 13.4], [x + 1.2, 11.2]], c.w, false); break;
    case 'schnabel': p.poly([[24.6, 7.6], [30.6, 10.8], [24.4, 11]], c.y); break;
    case 'laterne': p.ln([[20, 2], [20, -1]], c.u, 0.6); p.ell(20, -2.2, 1.4, 1.4, p.glowc(c.e)); break;
    case 'sterne': for (const [x, y] of [[16, -1], [22.6, -2], [25.4, 1]]) p.ell(x, y, 0.55, 0.55, '#ffffff', false); break;
    case 'nieten': for (const [x, y] of [[16.4, 7.6], [17.6, 10.4], [22, 10.4]]) p.ell(x, y, 0.45, 0.45, c.y, false); break;
    case 'dornen': for (const x of [16, 18.4, 20.8, 23.2]) p.poly([[x - 0.7, 3], [x, 0.4], [x + 0.7, 3]], c.x, false); break;
    case 'schellen': for (const x of [14.6, 25.6]) { p.ell(x, 11.4, 1.2, 1.2, c.y); p.ell(x, 11.8, 0.4, 0.4, c.u, false); } break;
  }
}
function shovel(p, a, b, blade) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  p.ln([a, b], blade.h, 1.6); p.ln([[a[0] - nx * 0.4, a[1] - ny * 0.4], [b[0] - nx * 0.4, b[1] - ny * 0.4]], blade.H, 0.5, false);
  const P = (s, t) => [b[0] + ux * s + nx * t, b[1] + uy * s + ny * t];
  p.poly([P(-1, -3), P(-1, 3), P(5, 3.6), P(8.4, 0), P(5, -3.6)], blade.s);
  p.poly([P(0, 1.8), P(4.6, 2.4), P(6.8, 0), P(4, 0.6)], blade.S, false);
  p.ln([P(-1.6, -3.4), P(-1.6, 3.4)], blade.g, 1.1, false);
  if (blade.glow) p.ell(...P(3.4, 0), 1.1, 1.1, p.glowc(blade.glow), false);
}

/* ---------- Zusammensetzen ---------- */
// parts: { helm, brust, umhang, hose } aus partOf (mit look/tier); blade: Farben der Schaufel
export function drawHero2(parts, blade, poseName = 'stance', scale = 1, K = '#140c1c', rim = null) {
  const J = POSES[poseName], p = new Pen();
  const H = parts.helm, B = parts.brust, U = parts.umhang, L = parts.hose;
  const ch = pal(H), cb = pal(B), cu = pal(U), cl = pal(L);
  const look = (P) => P.look || {};
  const tierTorso = typeof look(B).b === 'number' ? TIER_TORSO[look(B).b] : TIER_TORSO[B.tier] || 'koenig';
  const helmBase = H.look ? (typeof H.look.b === 'number' ? TIER_HELM[H.look.b] : H.look.b) : TIER_HELM[H.tier];
  const capeKind = U.look ? U.look.b : U.tier >= 6 ? 'lang' : U.tier >= 3 ? 'kurz' : 'kragen';
  const legStyle = L.look ? L.look.s || 'glatt' : L.tier >= 8 ? 'schienen' : 'glatt';
  cape(p, cu, capeKind, J);
  const skirt = skirtKindOf(L);
  // Bewegungsbilder: Waffe auf dem Rücken (wie in Monster Hunter), Klinge ragt hinter der Schulter hoch
  if (!J.weapon && J.carry !== false && blade && blade.img) { const k = Math.max(1.3, Math.min(1.8, 26 / blade.img.width)); p.image(blade.img, [24, 32], [4.6, 3.4], k); }
  const still = poseName === 'stance' || poseName === 'stand';
  skirtBack(p, cl, skirt, still);
  const front = legs(p, cl, legStyle, J);
  pauldron(p, cb, tierTorso, look(B).d || [], false);
  p.limb(J.shB, J.elB, 4, cb.u); p.limb(J.elB, J.haB, 3.6, cb.u);
  torso(p, cb, tierTorso, look(B).d || []);
  hips(p, cl, legStyle);
  front();
  skirtFront(p, cl, skirt, J, still);
  if (J.weapon) {
    if (blade && blade.img) p.image(blade.img, J.weapon[0], J.weapon[1], Math.max(1.5, Math.min(2.1, 30 / blade.img.width)));
    else shovel(p, J.weapon[0], J.weapon[1], blade);
  }
  p.limb(J.shF, J.elF, 4.6, cb.m); p.limb(J.elF, J.haF, 4, cb.m); p.ell(J.haF[0], J.haF[1], 2.4, 2.2, cb.hl);
  p.ell(J.haB[0], J.haB[1], 2.3, 2.1, cb.hl);
  pauldron(p, cb, tierTorso, look(B).d || [], true);
  p.ell(19.8, 12.6, 4.2, 2.4, ch.u);
  p.around(20.5, 12, 1.22, () => helm(p, ch, helmBase, look(H).d || [], H.fx || []));
  const img = pixelate(p, scale, K, rim && [1, 3, 5].map((i) => parseInt(rim.slice(i, i + 2), 16)));
  img.glow = [...p.glow];
  // Leuchten: die glühenden Pixel weich ausstrahlen lassen (Menüs legen das mit 'lighter' darüber)
  const gl = document.createElement('canvas'); gl.width = img.width; gl.height = img.height;
  const gx = gl.getContext('2d'), sd = img.getContext('2d').getImageData(0, 0, img.width, img.height), gd = gx.createImageData(img.width, img.height);
  const gs = new Set(img.glow.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(',')));
  for (let i = 0; i < sd.data.length; i += 4) if (sd.data[i + 3] && gs.has(`${sd.data[i]},${sd.data[i + 1]},${sd.data[i + 2]}`)) { gd.data.set(sd.data.subarray(i, i + 4), i); }
  gx.putImageData(gd, 0, 0); img.bloom = gl;
  return img;
}
