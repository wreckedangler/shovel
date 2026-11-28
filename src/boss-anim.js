// Boss-Darstellung: Gliederbewegung und Schutzschild (nur Zeichnen, keine Spiellogik).
// Ein Sprite wird in Oberkörper und Beine geteilt: Beim Laufen setzen die Beinhälften abwechselnd vor,
// beim Ausholen weicht der Oberkörper zurück, beim Zuschlagen schnellt er vor. Funktioniert für die
// gezeichneten Weltbosse genauso wie für die Silhouetten der Jagden und Meisterduelle.

// pose: { step, bob, lunge } in Pixeln (step: Beinversatz, bob: Oberkörper hoch/runter, lunge: Oberkörper nach vorn)
// Zeichnet in lokalen Koordinaten, Blickrichtung = +x (Spiegeln übernimmt der Aufrufer).
export function drawLimbs(ctx, img, dx, dy, dw, dh, pose, split = 0.62) {
  const sw = img.width, sh = img.height, cut = Math.max(1, Math.round(sh * split));
  const topH = Math.round(dh * cut / sh), legH = dh - topH, hw = sw / 2, dhw = dw / 2;
  const st = pose ? pose.step : 0, bob = pose ? pose.bob : 0, lunge = pose ? pose.lunge : 0;
  // hinteres Bein zuerst, dann vorderes, dann Oberkörper darüber
  ctx.drawImage(img, 0, cut, hw, sh - cut, dx - st, dy + topH, dhw, legH);
  ctx.drawImage(img, hw, cut, hw, sh - cut, dx + dhw + st, dy + topH, dhw, legH);
  ctx.drawImage(img, 0, 0, sw, cut, dx + lunge, dy + bob, dw, topH + 1);
}

// Schutzschild: sechseckige Energiehülle mit Wabenmuster und Glühen. strength 0..1 (Abwehr), hitAge Frames seit dem letzten Abprallen.
function hexPath(ctx, cx, cy, rx, ry, rot) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const a = rot + k * Math.PI / 3; const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath();
}
export function drawShield(ctx, cx, cy, rx, ry, col, strength, frame, hitAge = 99) {
  if (strength <= 0) return;
  const a0 = ctx.globalAlpha, pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const hit = hitAge < 14 ? 1 - hitAge / 14 : 0, grow = hit * 5;
  const R = rx + grow, Q = ry + grow, rot = Math.PI / 6;
  ctx.save();
  ctx.lineJoin = 'miter';
  // Füllung und Glühen
  ctx.globalAlpha = a0 * (0.1 + 0.08 * pulse + 0.3 * hit) * strength; ctx.fillStyle = col;
  hexPath(ctx, cx, cy, R, Q, rot); ctx.fill();
  ctx.globalAlpha = a0 * (0.22 + 0.4 * hit) * strength; ctx.strokeStyle = col; ctx.lineWidth = 5;
  hexPath(ctx, cx, cy, R, Q, rot); ctx.stroke();
  // Waben: inneres Sechseck und Speichen, sehr zart
  ctx.globalAlpha = a0 * (0.25 + 0.15 * pulse) * strength; ctx.lineWidth = 1;
  hexPath(ctx, cx, cy, R * 0.55, Q * 0.55, rot); ctx.stroke();
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const a = rot + k * Math.PI / 3; ctx.moveTo(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * Q * 0.55); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * Q); }
  ctx.stroke();
  // Harter Rand
  ctx.globalAlpha = a0 * Math.min(1, 0.45 + 0.5 * strength + hit); ctx.strokeStyle = hit > 0.4 ? '#ffffff' : col; ctx.lineWidth = 2;
  hexPath(ctx, cx, cy, R, Q, rot); ctx.stroke();
  // umlaufender Lichtpunkt auf dem Rand
  const t = (frame * 0.03) % 1, k = Math.floor(t * 6), f = t * 6 - k;
  const a1 = rot + k * Math.PI / 3, a2 = a1 + Math.PI / 3;
  const lx = cx + (Math.cos(a1) * (1 - f) + Math.cos(a2) * f) * R, ly = cy + (Math.sin(a1) * (1 - f) + Math.sin(a2) * f) * Q;
  ctx.globalAlpha = a0 * strength; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(lx) - 1, Math.round(ly) - 1, 3, 3);
  ctx.restore();
  ctx.globalAlpha = a0;
}

// Pose aus dem Bewegungsspeicher des Renderers (render.js posed): Schritt-Phase, Ausholen, Vorstoss
export function poseFor(e, st, scale) {
  const s = e.state || '', u = Math.max(1, Math.round(scale));
  const walking = st && st.walk;
  const step = walking ? Math.round(Math.sin(st.ph) * u * 1.5) : 0;
  const bob = walking ? -Math.round(Math.abs(Math.cos(st.ph)) * u) : 0;
  const wind = ['wind', 'crouch', 'warn', 'swing', 'slamwind', 'sink'].includes(s);
  const strike = ['charge', 'strike', 'sweep', 'pounce', 'leap', 'throw', 'volley'].includes(s);
  const lunge = strike ? u * 2 : wind ? -u : 0;
  return { step, bob: bob + (wind ? u : 0), lunge };
}
