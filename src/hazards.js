// Neue Hindernisse (Kartenstand 6): Stampfer, Flammenschlot, Pendelklinge.
// Alle laufen rein nach Bildzähler und Position, ohne Zufall: dieselbe Eingabe ergibt denselben Lauf (Wiederholungen).
const T = 16, K = '#140c1c';
const hit = (a, p) => a.x < p.x + p.w && a.x + a.w > p.x && a.y < p.y + p.h && a.y + a.h > p.y;
const cxP = p => p.x + p.w / 2;

// Stampfer: schwerer Eisenblock an der Decke. Zittert, kracht herunter, bleibt kurz liegen, zieht sich langsam hoch.
export function crusher(px, py) {
  return { type: 'crusher', x: px - 6, y: py, w: 28, h: 18, oy: py, floor: null, state: 'up', t: 40 + (px * 13) % 70, vy: 0,
    update(g, e) {
      if (e.floor == null) { let ty = Math.floor(py / T) + 1; while (ty < g.h && !g.solid(Math.floor((e.x + 14) / T), ty)) ty++; e.floor = ty * T; }
      const p = g.p;
      if (e.state === 'up' && --e.t <= 0) { e.state = 'warn'; e.t = 30; g.ev('creak', e.x, e.y); }
      else if (e.state === 'warn' && --e.t <= 0) { e.state = 'fall'; e.vy = 1; }
      else if (e.state === 'fall') {
        e.vy = Math.min(10, e.vy + 0.9); e.y += e.vy;
        if (e.y + e.h >= e.floor) { e.y = e.floor - e.h; e.state = 'down'; e.t = 34; g.shake = Math.max(g.shake, 4); g.ev('crack', e.x, e.y); g.burst(e.x + 14, e.floor - 2, 14, 'stone', 2.2); }
      } else if (e.state === 'down' && --e.t <= 0) e.state = 'rise';
      else if (e.state === 'rise') { e.y -= 0.8; if (e.y <= e.oy) { e.y = e.oy; e.state = 'up'; e.t = 70; } }
      if (p.dead) return;
      const box = { x: e.x + 1, y: e.y, w: e.w - 2, h: e.h };
      if (e.state === 'fall' && hit(box, p)) g.hurtPlayer(3, Math.sign(cxP(p) - (e.x + 14)) || 1);
      else if (e.state === 'down' && e.t > 26 && hit(box, p)) g.hurtPlayer(2, Math.sign(cxP(p) - (e.x + 14)) || 1);
      else if (e.state !== 'fall' && hit(box, p)) {
        // Der Block ist fest: seitlich wegschieben statt durchlaufen
        if (p.y + p.h - 4 <= e.y) { if (p.vy >= 0) { p.y = e.y - p.h; p.vy = 0; p.onGround = true; } }
        else p.x = cxP(p) < e.x + 14 ? e.x - p.w : e.x + e.w;
      }
    } };
}

// Flammenschlot: Düse im Boden. Ruht, glüht auf, speit eine drei Kacheln hohe Flammensäule.
export function flamejet(px, py) {
  const ph = (px * 7 + py * 3) % 180;
  return { type: 'flame', x: px + 2, y: py + 16 - 50, w: 12, h: 50, nx: px, ny: py + 16, phase: 'off', heat: 0,
    update(g, e) {
      const t = (g.frame + ph) % 180;
      e.phase = t < 100 ? 'off' : t < 130 ? 'warn' : 'on';
      e.heat = e.phase === 'on' ? Math.min(1, (t - 130) / 6) * (t > 172 ? (180 - t) / 8 : 1) : 0;
      if (t === 130) g.ev('fire', e.nx, e.ny);
      const p = g.p;
      if (e.phase === 'on' && e.heat > 0.5 && !p.dead && hit({ x: e.x + 1, y: e.ny - 50 * e.heat, w: 10, h: 50 * e.heat }, p)) g.hurtPlayer(2, Math.sign(cxP(p) - (e.nx + 8)) || 1);
    } };
}

// Pendelklinge: schwingt an einer Kette quer über den Weg
export function pendulum(px, py) {
  const ax = px + 8, ay = py + 2, L = 66, ph = (px * 0.013 + py * 0.07) % 6.283;
  return { type: 'pendel', x: ax - 8, y: ay, w: 16, h: 16, ax, ay, L, ang: 0, bx: ax, by: ay + L, ph,
    update(g, e) {
      const s = g.frame * 0.042 + ph;
      e.ang = Math.sin(s) * 1.15; e.dang = Math.cos(s);
      e.bx = e.ax + Math.sin(e.ang) * e.L; e.by = e.ay + Math.cos(e.ang) * e.L;
      e.x = e.bx - 8; e.y = e.by - 6;   // Kamera und Sichtbarkeit folgen der Klinge
      const p = g.p;
      if (!p.dead && hit({ x: e.bx - 7, y: e.by - 5, w: 14, h: 11 }, p)) g.hurtPlayer(2, Math.sign(e.dang * Math.cos(e.ang)) || 1);
    } };
}

export const HAZARDS = { t: crusher, p: flamejet, l: pendulum };

// Zeichnen (Pixelstil wie Säge und Fallstachel)
export function drawHazard(x, e, f) {
  if (e.type === 'crusher') {
    const sx = Math.round(e.x) + (e.state === 'warn' ? ((f >> 1) & 1) * 2 - 1 : 0), sy = Math.round(e.y);
    // Führungsstangen von der Decke
    const top = e.oy < 20 ? Math.round(e.oy) - 80 : Math.round(e.oy) - 2;
    x.fillStyle = '#3a3448'; x.fillRect(sx + 5, top, 3, sy - top + 2); x.fillRect(sx + 20, top, 3, sy - top + 2);
    x.fillStyle = '#6a6480'; x.fillRect(sx + 6, top, 1, sy - top + 2); x.fillRect(sx + 21, top, 1, sy - top + 2);
    x.fillStyle = K; x.fillRect(sx - 1, sy - 1, 30, 20);
    x.fillStyle = '#5a5468'; x.fillRect(sx, sy, 28, 18);
    x.fillStyle = '#7e7894'; x.fillRect(sx, sy, 28, 3); x.fillStyle = '#3e384c'; x.fillRect(sx, sy + 15, 28, 3);
    // Nieten und Zähne
    x.fillStyle = '#a8a2bc'; for (const nx of [3, 12, 23]) x.fillRect(sx + nx, sy + 6, 2, 2);
    x.fillStyle = K; for (let k = 0; k < 7; k++) x.fillRect(sx + 1 + k * 4, sy + 18, 3, 2);
    x.fillStyle = '#c8ccd8'; for (let k = 0; k < 7; k++) x.fillRect(sx + 2 + k * 4, sy + 18, 1, 1);
    // Warnauge
    x.fillStyle = e.state === 'warn' || e.state === 'fall' ? ((f >> 2) & 1 ? '#ff5030' : '#ffb040') : '#5a2020'; x.fillRect(sx + 12, sy + 10, 4, 3);
    return;
  }
  if (e.type === 'flame') {
    const nx = Math.round(e.nx), ny = Math.round(e.ny);
    x.fillStyle = K; x.fillRect(nx + 2, ny - 5, 12, 5);
    x.fillStyle = '#4a4050'; x.fillRect(nx + 3, ny - 4, 10, 4);
    x.fillStyle = e.phase === 'warn' ? ((f >> 2) & 1 ? '#ffb040' : '#ff5030') : e.phase === 'on' ? '#ffe080' : '#2a2028'; x.fillRect(nx + 5, ny - 5, 6, 2);
    if (e.phase === 'warn' && (f >> 1) & 1) { x.fillStyle = '#ffb040'; x.fillRect(nx + 4 + ((f * 7) % 8), ny - 8 - ((f * 3) % 6), 1, 1); }
    if (e.heat > 0) {
      const h = Math.round(50 * e.heat);
      for (let k = 0; k < h; k++) {
        const w = Math.max(2, Math.round(10 - k / 7 + Math.sin(k * 0.6 + f * 0.5) * 2)), ox = Math.round(Math.sin(k * 0.3 + f * 0.3) * 1.5);
        x.fillStyle = k < h * 0.35 ? '#fff4c0' : k < h * 0.7 ? '#ffb040' : '#ff5030';
        x.fillRect(nx + 8 - (w >> 1) + ox, ny - 5 - k, w, 1);
      }
    }
    return;
  }
  if (e.type === 'pendel') {
    const ax = Math.round(e.ax), ay = Math.round(e.ay);
    if (ay < 20) { x.fillStyle = '#3a3448'; x.fillRect(ax - 1, ay - 80, 2, 78); }
    x.fillStyle = K; x.fillRect(ax - 4, ay - 3, 8, 5); x.fillStyle = '#6a6480'; x.fillRect(ax - 3, ay - 2, 6, 3);
    // Kettenglieder
    for (let k = 3; k < e.L - 6; k += 4) { const kx = Math.round(ax + Math.sin(e.ang) * k), ky = Math.round(ay + Math.cos(e.ang) * k); x.fillStyle = K; x.fillRect(kx - 1, ky - 1, 3, 4); x.fillStyle = (k >> 2) & 1 ? '#b8bcc8' : '#8a8f9e'; x.fillRect(kx, ky, 1, 2); }
    x.save(); x.translate(Math.round(e.bx), Math.round(e.by)); x.rotate(-e.ang);
    // Halbmondklinge
    x.fillStyle = K; x.beginPath(); x.arc(0, -2, 10, 0.15, Math.PI - 0.15); x.fill();
    x.fillStyle = '#c8ccd8'; x.beginPath(); x.arc(0, -2, 9, 0.2, Math.PI - 0.2); x.fill();
    x.fillStyle = '#5a5468'; x.beginPath(); x.arc(0, -4, 7, 0.2, Math.PI - 0.2); x.fill();
    x.fillStyle = '#ffffff'; x.fillRect(-6, 5, 4, 1);
    x.fillStyle = K; x.fillRect(-2, -5, 4, 4); x.fillStyle = '#d4b46a'; x.fillRect(-1, -4, 2, 2);
    x.restore();
  }
}
