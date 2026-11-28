// Silhouetten der Jagdreviere. Die Zeilen sind von Hand gesetzte Pixel.
// 1 = Schatten, 2 = Körper, 3 = Licht; die Außenkante wird beim Backen erzeugt.
const silhouettes = {
  acorn: '....1../..211../.22221./1222221/.13311./..121../..1.1..',
  drop: '...3.../...23../..223../.22221./2233221/.21111./..11...',
  moth: '31...13/221.122/3221223/.23232./.12121./.1...1.',
  stag: '3..3...3..3/13.3...3.31/.133...331./..1222221../....23321../.2222221.../12222221.../.11..11..../.1....1....',
  crab: '21...12/13.3.31/.12221./2222222/1.131.1/1.....1',
  reed: '..3..3./..2112./...332./...12../.2312../..121../...1...',
  jelly: '...3.../.22332./2222222/1331331/.2.2.2./.1.1..1/1...1..',
  frog: '.33.....33./.121...121./..2222222../.223333322./22221112222/.222222222./11.......11',
  louse: '..232.../.22232../2112121./12222221/.1.1.1.1',
  drill: '....3../...232./..121../.2221../22331../..121../.11..1.',
  wasp: '..33..3./...233../13212121/.2121213/..1.1...',
  furnace: '.22....22./1221..1221/.11333311./..222222../.22111122./2223333222/1.211112.1/1.1....1.1',
  shell: '...332../..23232./..21332./...221.3/12222221/.111111.',
  wing: '3.....3/23...32/123.321/.12321./..131../...1...',
  geode: '..333../.32223./1221321/1233321/.12221./21...12',
  oracle: '....3..../...323.../..32123../.3223223./322131223/.3211123./..32123../...323.../....3....',
  viper: '..233../..2113./...12../..22.../.22..21/122221./.1111..',
  newt: '.....33/..22221/322221./.21.21./11...11',
  chimney: '..3.3../...2.../..222../..131../.22122./.11211./.11111.',
  dragon: '3....3....3/23...23..32/223..123321/12232122331/.12222221../...2222221./.122211221./21.11...11.',
  pendulum: '..3.../..1.../..1.../.232../23132./.222../..1...',
  fork: '3.3.3/2.2.2/22222/.131./..2../.2.2.',
  clock: '..33.../.2222../231132./.22321./..211../..1.21./.11..11',
  bell: '....3..../...121.../..22222../..23332../..22122../.2221222./222222222/111333111/....1....',
  cap: '...33.../.23322../32223223/11111111/...321../...221../..11.1..',
  root: '2.3...2/.211.21/..2221./..132../..121../.2.1.2./1..1..1',
  ray: '3.....3/23...32/2223222/.22122./..212../...1.../....1..',
  hydra: '.33..33..33/221..22..122/.21..21..12/..21.12.12./...222222../..22233222./.112222211./.11.....11.',
  wolf: '...3..3./...2321./.222331./2222221./.1.1.11./11....11',
  spider: '3.2.2.3/.23132./.22222./.11111./21.1.12/1.....1',
  crown: '3..3..3/23.2.32/2222222/.23332./.11111./..3.3..',
  whale: '3.....23..../23...2223.../32322222223./.22223322223/..2222223111/...12222221./.....21.....',
  crescent: '...233./..221../.221.../221..../.221.../..223../...1233',
  urchin: '..3.3../.22222./3223323/.22122./3222223/..1.1..',
  mantis: '3..22..3/23.31.32/.21.1.2./..2222../...12.../..21.21./.11...11',
  cloak: '....33..../...2222.../..221122../.22133122./..222222../.22133122./2212222122/12.1..1.21/1........1',
  voidmoth: '3.3...3.3/2331.1332/.2213122./..23232../.211.112./.1.....1.',
  claw: '3.3...3/2.2..32/21.112./.22221./..132../..1.1../.11..11',
  thorn: '...3.../3..2..3/.31213./..222../.21312./.12.21./..1.1..',
  maw: '3...3...3...3/23..23.32..32/.22332333222./.22211111222./2213313133122/2111111111112/.21313131312./..222222222../.21.21.12.12./.1..1...1..1.',
};

const artCache = new Map();
function sprite(e) {
  const key = e.design.shape || e.design.id;
  if (artCache.has(key)) return artCache.get(key);
  const rows = (e.design.art || silhouettes[key]).split('/');
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(...rows.map(row => row.length)) + 2;
  canvas.height = rows.length + 2;
  const ctx = canvas.getContext('2d');
  for (const outline of [true, false]) rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const tone = Number(row[x]);
      if (!tone) continue;
      ctx.fillStyle = outline ? '#191320' : e.colors[tone - 1];
      if (outline) ctx.fillRect(x, y, 3, 3);
      else ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  });
  artCache.set(key, canvas);
  return canvas;
}

import { drawLimbs, drawShield, poseFor } from './boss-anim.js';

export function drawHunter(ctx, e, frame, st, gframe = 0) {
  const x = Math.round(e.x), y = Math.round(e.y);
  const pulse = (frame >> 2) % 2;
  const warned = e.state === 'warn';
  if (warned && e.type !== 'duelist' && (e.action === 'bolt' || e.action === 'rain')) {
    ctx.fillStyle = pulse ? e.colors[2] : e.colors[1];
    for (const dx of e.action === 'rain' ? [-32, 0, 32] : [0]) {
      for (let py = 19; py < 176; py += 10) ctx.fillRect(e.targetX + dx + 1, py, 2, 3);
    }
  }
  if (warned && ['kreide', 'stern'].includes(e.design.id)) {
    ctx.fillStyle = e.colors[2];
    ctx.fillRect(e.tx - 4, e.ty + 7, 9, 1); ctx.fillRect(e.tx, e.ty + 3, 1, 9);
  }
  if (e.type === 'duelist' && warned) {
    ctx.fillStyle = e.colors[2];
    for (const mark of e.marks) for (let y = 20; y < 176; y += 10) ctx.fillRect(Math.round(mark), y, 2, 4);
    if (e.action === 'lunge' || e.action === 'return') {
      for (let i = 1; i < 8; i++) ctx.fillRect(x + e.w / 2 + i * e.face * 11, y + e.h / 2, 5, 1);
    }
  }
  ctx.save();
  const bob = e.state === 'stalk' && Math.abs(e.vx) > 0.1 ? (frame >> 3) % 2 : 0;
  ctx.translate(x + (e.face < 0 ? e.w : 0), y + bob);
  if (e.face < 0) ctx.scale(-1, 1);
  if (e.fade > 0) ctx.globalAlpha = 0.35;
  if (e.flash || (e.state === 'dying' && pulse)) ctx.globalAlpha = 0.5;
  // Beim Ausholen sinkt der Körper auf den Füßen ein, beim Ausfall streckt er sich.
  const load = warned && e.windup ? Math.min(1, 1 - e.t / e.windup) : 0;
  const crouch = Math.round(load * Math.min(4, e.h / 6));
  const thrust = e.state === 'strike' && e.action === 'dash' && e.t > 7 ? 2 : 0;
  // Gliederbewegung: Beine setzen beim Laufen abwechselnd vor, der Oberkörper holt aus und schnellt vor.
  // Flieger und kleine Gestalten bleiben aus einem Stück (Flügelschlag kommt aus render.js).
  const img = sprite(e), fly = e.design.move === 'fly', dw = e.w + crouch + thrust, dh = e.h - bob - crouch - thrust;
  if (fly || e.h < 14) ctx.drawImage(img, -Math.floor(crouch / 2), crouch + thrust, dw, dh);
  else drawLimbs(ctx, img, -Math.floor(crouch / 2), crouch + thrust, dw, dh, poseFor(e, st, e.w / 16));
  if (warned && e.action !== 'rest') {
    ctx.fillStyle = pulse ? '#ffffff' : e.colors[2];
    ctx.fillRect(e.w - 4, -7, 2, 3); ctx.fillRect(e.w - 4, -3, 2, 1);
  }
  ctx.restore();
  // Schutzschild: voll, solange die Panzerung zu ist; schwach, wenn Treffer nur gedämpft durchgehen
  const sh = shieldOf(e);
  if (sh) drawShield(ctx, x + e.w / 2, y + e.h / 2, e.w / 2 + 5, e.h / 2 + 5, e.colors[2], sh, frame, gframe - (e.shieldF ?? -99));
}
function shieldOf(e) {
  if (e.state === 'idle' || e.state === 'dying' || e.state === 'roar' || e.dead) return 0;
  if (e.type === 'hunter' && e.isChief) {
    if (e.rank >= 6 && e.state !== 'stalk') return 1;
    if (e.rank >= 4 && e.state === 'warn') return 0.55;
    return 0;
  }
  if (e.type === 'duelist' && !e.legend && e.armored) return e.state === 'rest' ? 0 : 0.5;
  return 0;
}
