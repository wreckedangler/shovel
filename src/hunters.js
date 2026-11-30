import { T, GRAV, MAXFALL, cx, fsin } from './core.js';
import { foeBase, hurtFoe, eproj } from './foes.js';
import { HUNTS } from './hunts.js';
import { sense, predictX, choose, dodgeDir, windT, restT, steer, chaseJump, airJump, brain } from './brain.js';

// Alle Attacken haben eine sichtbare Ausholzeit. Ziel und Blickrichtung stehen
// ab Beginn der Warnung fest, sodass selbst die letzte Stufe ausweichbar ist.
const footprints = {
  acorn: [13, 16], drop: [12, 12], moth: [22, 11], stag: [37, 34],
  crab: [21, 11], reed: [12, 24], jelly: [17, 19], frog: [34, 24],
  louse: [16, 10], drill: [12, 17], wasp: [20, 10], furnace: [42, 26],
  shell: [19, 16], wing: [25, 12], geode: [17, 14], oracle: [27, 37],
  viper: [24, 10], newt: [18, 12], chimney: [14, 24], dragon: [42, 31],
  pendulum: [14, 21], fork: [12, 23], clock: [17, 18], bell: [32, 36],
  cap: [20, 16], root: [14, 22], ray: [26, 10], hydra: [44, 34],
  wolf: [23, 16], spider: [22, 12], crown: [18, 19], whale: [48, 27],
  crescent: [16, 22], urchin: [18, 16], mantis: [16, 24], cloak: [32, 40],
  voidmoth: [27, 14], claw: [18, 18], thorn: [13, 25], maw: [46, 39],
};
const windupBonus = { dash: 4, jump: 2, quake: 10, shock: 5, arrow: -5, rain: 8, rest: -6 };

/* ---------- Fassung 9: Anführer kämpfen wie Gegner mit Verstand ----------
   Mehr Attacken (je nach KI-Stärke), Kombos aus 2–3 Angriffen, Bestrafen von Fehlschlägen und Landungen,
   unregelmässiger Takt und Rückzug nach dem Angriff. Ausholzeiten bleiben über der Fairness-Grenze (17 Bilder). */
const EXTRA = [['jump', 'shock'], ['dash', 'fan'], ['dash', 'jump'], ['rain', 'jump'], ['shock', 'gear'], ['dash', 'jump'], ['dash', 'bolt'], ['shock', 'fan'], ['jump', 'gear'], ['shock', 'bolt']];
const COMBO = [0, 0.2, 0.4, 0.6, 0.8], PUNISH = [999, 34, 20, 12, 7], JITTER = [0, 0, 0.12, 0.2, 0.28];
export function smartenChief(g, e, index) {
  if (g.enemyRevision < 9 || !e.isChief) return;
  const L = brain(g).level, extra = e.rank >= 6 ? [] : (EXTRA[index] || []).slice(0, L >= 2 ? 2 : L >= 1 ? 1 : 0);
  let pat = [...new Set([...e.pattern, ...extra])];
  if (L >= 3 && pat.length > 2) pat = pat.filter(a => a !== 'rest');
  e.pattern = pat; e.smart9 = true;
}
const lvl = g => brain(g).level;
function action(g, e, beat = 0) {
  const dir = e.face, speed = 1.3 + e.rank * 0.09;
  const x = cx(e), y = e.y + e.h / 2;
  const shot = (x, y, vx, vy, kind) => g.add(eproj(x, y, vx, vy, kind));
  switch (e.action) {
    case 'dash': e.vx = dir * (2.2 + 0.13 * e.rank); break;
    case 'jump': e.vy = -5.2; e.vx = dir * 1.7; break;
    case 'arrow': shot(x, y, dir * 2.8, 0, 'arrow'); break;
    case 'gear': shot(x, y, dir * speed, -3.6, 'gear'); break;
    case 'spore': shot(x, y, dir * speed, -2.8, 'spore'); break;
    case 'fan':
      for (const lift of [-4.2, -2.2, -0.6]) shot(x, y, dir * speed, lift, 'spore');
      break;
    case 'volley': {
      const reaches = [0.6, 1.4, 2.2];
      for (const reach of (g.enemyRevision ? reaches.slice(beat, beat + 1) : reaches)) shot(x, y, dir * speed * reach, -3.6, 'spore');
      break;
    }
    case 'bolt': shot(e.targetX, T + 2, 0, 2.7, 'bolt'); break;
    case 'rain': {
      const lanes = [-32, 0, 32];
      for (const dx of (g.enemyRevision ? lanes.slice(beat, beat + 1) : lanes)) shot(e.targetX + dx, T + 2, 0, 2.7, 'bolt');
      break;
    }
    case 'shock': shot(x, 11 * T - 10, dir * 2.0, 0, 'shock'); break;
    case 'quake':
      for (const d of [-1, 1]) shot(x, 11 * T - 10, d * 2.3, 0, 'shock');
      break;
  }
}

function move(g, e, stride) {
  if (e.design.move === 'fly') {
    e.x += e.vx;
    e.y = e.home.y + fsin((g.frame + e.home.x) / 21) * 9;
  } else {
    e.vy = Math.min(MAXFALL, e.vy + GRAV);
    g.moveX(e); g.moveY(e);
    if (e.design.move === 'hop' && stride && e.onGround && e.t % 35 === 0) e.vy = -3.3;
  }
  // Weder die Vorhut noch der Boss können über die Arenagrenze springen.
  const limit = Math.min(e.right, Math.max(e.left, e.x));
  if (e.x !== limit) { e.x = limit; e.vx = 0; }
}

// Neue Fassung (enemyRevision 2): Anführer planen ihre nächste Attacke nach Lage, suchen den passenden Abstand
// und weichen Schaufel-Sprüngen aus. Das Ziel wird auf die vorhergesagte Position gelegt und steht ab der Warnung fest.
const MELEE = ['dash', 'jump'], GROUND = ['shock', 'quake'], SKY = ['bolt', 'rain'];
function intent(g, e, s) {
  const W = {};
  for (const a of new Set(e.pattern)) {
    W[a] = MELEE.includes(a) ? (s.dist < 130 && !s.air ? 1.4 : 0.5)
      : GROUND.includes(a) ? (s.air ? 0.3 : 1.2)
      : SKY.includes(a) ? 0.8 + (s.air ? 0.6 : 0) + (s.dist > 150 ? 0.4 : 0)
      : a === 'rest' ? 0.3 : (s.dist > 70 ? 1.2 : 0.5);
  }
  return choose(g, e, W);
}
function chiefStalk(g, e) {
  const s = sense(g, e);
  e.face = s.dir;
  if (!e.intent) e.intent = intent(g, e, s);
  const a = e.intent, pref = MELEE.includes(a) || GROUND.includes(a) ? 46 : SKY.includes(a) ? 120 : 100;
  const want = e.design.move === 'guard' ? 0 : s.dist > pref + 25 ? 1 : s.dist < pref - 25 ? -1 : 0;
  e.vx = steer(e.vx, s.dir * want * (0.34 + e.rank * 0.055) * 1.3 * s.A.speed, 0.08);
  const d = e.design.move !== 'fly' && e.onGround ? dodgeDir(g, e, s) : 0;
  if (d) { e.vy = -4.4; e.vx = d * 2.4; g.ev('boing'); }
  else if (e.design.move !== 'fly' && chaseJump(g, e, s)) { /* springt dem Helden auf den Absatz nach */ }
  if (e.design.move !== 'fly') airJump(g, e, s);
  move(g, e, want !== 0);
  if (e.smart9) {
    // Bestrafen: der Held schlägt daneben oder landet nach einem Sprung dicht vor dem Boss
    const L = lvl(g), close = s.dist < 70, whiff = s.atk && close, landed = s.ground && (e.wasAir9 && close);
    e.wasAir9 = s.air;
    if ((whiff || landed) && e.t > PUNISH[L] && (e.punishCd || 0) <= g.frame) {
      e.t = PUNISH[L]; e.punishCd = g.frame + 90;
      if (MELEE.includes(e.pattern.find(x => MELEE.includes(x)) || '')) e.intent = e.pattern.find(x => MELEE.includes(x));
    }
  }
  if (--e.t <= 0 && !g.p.dead) {
    e.action = a; e.intent = null;
    e.targetX = Math.round(predictX(s, 30));
    let w = Math.max(17, 44 - e.rank * 2) + (windupBonus[e.action] || 0);
    if (e.smart9) { const j = JITTER[lvl(g)]; w = Math.round(w * (1 - j + g.rand() * j * 2)); }
    e.state = 'warn'; e.t = windT(g, w, 17);
    e.windup = e.t; e.vx = 0;
  }
}
function updateHunter(g, e) {
  if (e.iframe) e.iframe--;
  if (e.flash) e.flash--;
  if (e.state === 'idle') return;
  if (e.state === 'dying') {
    if (--e.t === 0) {
      e.dead = true;
      g.setGate('.');
      g.dropGems(cx(e), e.y, 130 + e.rank * 15);
      g.add({ type: 'goal', x: e.goalX ?? 60 * T, y: 11 * T - 48, w: 12, h: 48 });
      g.ev('win2');
    }
    return;
  }
  if (e.state === 'roar') {
    if (--e.t <= 0) { e.state = 'stalk'; e.t = e.rank >= 6 ? 1 : 35; }
    return;
  }
  if (e.state === 'stalk' && e.isChief && g.enemyRevision >= 2) return chiefStalk(g, e);
  if (e.state === 'stalk') {
    const dx = cx(g.p) - cx(e);
    const near = Math.abs(dx) < (e.isChief ? 340 : 145);
    e.face = dx < 0 ? -1 : 1;
    const ranged = g.enemyRevision && !e.isChief && !['jump', 'dash', 'shock', 'quake'].includes(e.design.attack);
    const closing = near && Math.abs(dx) > (ranged ? 76 : 17) && e.design.move !== 'guard';
    e.vx = closing ? e.face * (0.34 + e.rank * 0.055) : 0;
    if (near && ranged && Math.abs(dx) < 44 && e.design.move !== 'guard') e.vx = -e.face * 0.48;
    move(g, e, closing);
    if (near && --e.t <= 0 && !g.p.dead) {
      e.action = e.pattern[e.cyc++ % e.pattern.length];
      e.targetX = Math.round(cx(g.p));
      e.state = 'warn'; e.t = Math.max(17, 44 - e.rank * 2);
      if (g.enemyRevision) e.t += windupBonus[e.action] || 0;
      e.windup = e.t;
      e.vx = 0;
    }
    return;
  }
  if (e.state === 'warn') {
    move(g, e, false);
    if (--e.t <= 0) {
      action(g, e);
      e.state = 'strike'; e.t = e.action === 'dash' ? 24 : g.enemyRevision && ['volley', 'rain'].includes(e.action) ? 22 : 15;
    }
    return;
  }
  if (g.enemyRevision) {
    if (['volley', 'rain'].includes(e.action) && (e.t === 15 || e.t === 8)) action(g, e, e.t === 15 ? 1 : 2);
    if (e.action === 'dash' && e.t <= 7) e.vx *= 0.82;
  }
  move(g, e, false);
  if (e.smart9 && e.t === 1 && !g.p.dead) {
    // Kombo: direkt nachsetzen mit kurzer (aber sichtbarer) Ausholzeit
    const L = lvl(g), maxC = 1 + (L >= 4 ? 2 : L >= 2 ? 1 : 0), enr = e.hp * 2 <= e.maxhp;
    if ((e.combo9 || 0) < maxC - 1 && g.rand() < (COMBO[L] + (enr ? 0.15 : 0)) * (e.rank >= 6 ? 0.5 : 1)) {
      e.combo9 = (e.combo9 || 0) + 1;
      const s = sense(g, e); e.face = s.dir;
      const opts = e.pattern.filter(x => x !== 'rest' && x !== e.action);
      e.action = opts.length ? opts[Math.floor(g.rand() * opts.length)] : e.action;
      e.targetX = Math.round(predictX(s, 24));
      e.state = 'warn'; e.t = Math.max(17, Math.round(windT(g, 30 + (windupBonus[e.action] || 0), 17) * 0.75)); e.windup = e.t; e.vx = 0;
      return;
    }
    e.combo9 = 0;
  }
  if (--e.t <= 0) {
    e.state = 'stalk';
    const enraged = e.isChief && e.hp * 2 <= e.maxhp;
    e.t = (enraged ? 46 : 78) - (e.isChief ? 4 : 2) * e.rank + (e.action === 'rest' ? 25 : 0);
    if (g.enemyRevision && e.isChief && e.rank >= 8) e.t = Math.max(enraged ? 32 : 55, e.t);
    if (g.enemyRevision >= 2 && e.isChief) e.t = restT(g, e.t, 24);
    if (e.smart9) {
      // kürzere Pausen, ab Meister Rückzug aus der Schlagweite statt stehen zu bleiben
      const L = lvl(g); e.t = Math.max(18, Math.round(e.t * [1, 0.9, 0.8, 0.72, 0.65][L] * (enraged ? 0.85 : 1))); if (L >= 3 && e.design.move !== 'guard' && Math.abs(cx(g.p) - cx(e)) < 50) { e.vx = -Math.sign(cx(g.p) - cx(e)) * 2.2; if (e.design.move !== 'fly' && e.onGround) e.vy = -3; }
    }
  }
}

function hunter(design, hunt, rank, slot, isChief, revision) {
  const w = revision ? footprints[design.shape][0] : isChief ? 26 + 2 * Math.floor(rank / 2) : 14 + slot;
  const h = revision ? footprints[design.shape][1] : isChief ? 25 + rank : 13 + slot;
  const x = (isChief ? 50 : [10, 20, revision ? 24 : 28][slot]) * T;  // neue Fassung: nicht direkt neben der Laterne (31)
  const y = (design.move === 'fly' ? 9.5 : 11) * T - h;
  const hp = isChief ? (revision >= 2 ? 12 + rank * 5 : 14 + rank * 7) : 1 + Math.floor((rank + slot) / 2);
  return foeBase({ type: 'hunter', design, rank, colors: hunt.colors, x, y, w, h, home: { x, y },
    title: design.name.toUpperCase(), isChief, hp, maxhp: hp,
    dmg: isChief ? 1 + Math.floor(rank / 3) : 1 + Math.floor(rank / 5),
    loot: 9 + rank * 3, face: -1, cyc: 0, state: isChief ? 'idle' : 'stalk', t: 44 + slot * 7,
    pattern: isChief ? hunt.pattern : [design.attack],
    left: (isChief ? 36 : 1) * T, right: (isChief ? 63 : 35) * T - w,
    update: updateHunter,
    hurtBy(g, e, damage, dir, source) {
      if (e.state === 'idle' || e.state === 'roar' || e.state === 'dying') return;
      // Die letzten Wächter öffnen ihre Panzerung erst nach einer Attacke.
      const guarded = e.isChief && e.rank >= 6 && e.state !== 'stalk';
      if (guarded) {
        g.ev('clink'); e.flash = 3; e.iframe = 7; e.shieldF = g.frame; return;
      }
      const braced = e.isChief && e.rank >= 4 && e.state === 'warn';
      if (braced) e.shieldF = g.frame;
      hurtFoe(g, e, braced ? Math.ceil(damage / 3) : damage, dir, source);
    },
  });
}

export function populateHunt(g, index) {
  const hunt = HUNTS[index];
  hunt.monsters.forEach((design, slot) => g.add(hunter(design, hunt, index, slot, false, g.enemyRevision)));
  g.boss = g.add(hunter(hunt.boss, hunt, index, 0, true, g.enemyRevision));
  smartenChief(g, g.boss, index);
}

// Wächter am Ende eines Qualpfads: ein Jagd-Anführer in einer eigenen Arena (Spalten x0..x1, Boden Reihe 11),
// begleitet von zwei zähen Kreaturen seiner Jagd. Gilt als Boss des Levels (Tor schliesst hinter dem Helden).
export function qualWarden(g, index, x0, x1) {
  const hunt = HUNTS[index], rev = g.enemyRevision;
  const chief = hunter(hunt.boss, hunt, index, 0, true, rev);
  const place = (e, x) => { e.x = x; e.home = { x, y: e.y }; e.left = (x0 + 1) * T; e.right = x1 * T - e.w; };
  place(chief, Math.round((x0 + x1) / 2) * T); chief.goalX = (x1 - 3) * T;
  chief.hp = chief.maxhp = Math.round(chief.maxhp * (rev >= 5 ? 2.4 : 1.5));
  g.boss = g.add(chief); smartenChief(g, chief, index);
  hunt.monsters.slice(0, 2).forEach((design, slot) => {
    const m = hunter(design, hunt, index, slot, false, rev);
    place(m, (x0 + 5 + slot * 14) * T); m.hp *= 3; m.maxhp = m.hp; m.elite = 'zaeh';
    g.add(m);
  });
}
