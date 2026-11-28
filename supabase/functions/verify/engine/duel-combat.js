import { T, cx, fsin, fcos } from './core.js';
import { eproj, foeBase, hurtFoe } from './foes.js';
import { clearLegend, legendStep } from './legend-duels.js';
import { DUELS } from './duels.js';
import { sense, predictX, choose, dodgeDir, windT, restT, steer } from './brain.js';

// Neue Fassung (enemyRevision 2): weniger Leben, dafür wählt das Boss-Gehirn die Attacke nach Lage,
// die Meister bewegen sich in den Pausen, halten ihren Lieblingsabstand und weichen Schaufel-Sprüngen aus.
export const DUEL_HP2 = { 'D-1': 60, 'D-2': 66, 'D-3': 62, 'D-4': 70, 'D-5': 84 };
// Fassung 3: die Meister sind wieder echte Endgegner – deutlich mehr Leben, eigene neue Attacken je Phase und eine dritte Phase (Zorn)
export const DUEL_HP3 = { 'D-1': 150, 'D-2': 165, 'D-3': 155, 'D-4': 175, 'D-5': 210 };
const EXTRA = {
  'D-1': [['flurry'], ['blink', 'shatter']],
  'D-2': [['anchorstorm'], ['deluge', 'whirl']],
  'D-3': [['dive'], ['carillon', 'bellrain']],
  'D-4': [['scribble'], ['erase', 'web']],
  'D-5': [['hammerfall'], ['starfield', 'supernova']],
};
// Länge der Angriffsphase je Attacke (Frames), sonst 52
const LEN = { flurry: 64, blink: 58, shatter: 60, anchorstorm: 56, deluge: 70, whirl: 62, dive: 56, carillon: 70, bellrain: 60, scribble: 66, erase: 58, web: 52, hammerfall: 60, starfield: 64, supernova: 72 };
const PREF = { 'D-1': 110, 'D-2': 90, 'D-3': 120, 'D-4': 100, 'D-5': 95 };
const clampX = (b, x) => Math.max(11 * T, Math.min(43 * T - b.w, x));
function weight(a, s, b, sig) {
  const ground = !s.air, d = s.dist;
  let w = 0.6;
  if (a === 'lunge' || a === 'return') w = (ground ? 1.4 : 0.5) * (d < 40 ? 0.5 : d > 190 ? 0.6 : 1);
  else if (a === 'fan') w = (d > 100 ? 1.3 : 0.6) + (s.air ? 0.3 : 0);
  else if (a === 'tide' || a === 'forge' || a === 'nova') w = ground ? 1.2 : 0.4;
  else if (a === 'undertow') w = (ground ? 0.8 : 0.4) + (d > 120 ? 0.8 : 0);
  else if (a === 'anchor') w = d > 60 && d < 170 ? 1.1 : 0.6;
  else if (a === 'chime' || a === 'echo') w = d < 110 ? 1.3 : 0.7;
  else if (['rain', 'meteor', 'record', 'palimpsest'].includes(a)) w = 0.9 + (ground && Math.abs(s.vx) < 0.6 ? 0.5 : 0) + (d > 140 ? 0.4 : 0);
  else if (a === 'flurry' || a === 'erase') w = (ground ? 1.4 : 0.6) * (d < 160 ? 1.2 : 0.6);
  else if (a === 'blink' || a === 'hammerfall' || a === 'dive') w = 0.8 + (d > 120 ? 0.8 : 0) + (s.air || s.dy < -16 ? 0.6 : 0);
  else if (a === 'shatter' || a === 'carillon' || a === 'whirl' || a === 'supernova') w = d < 140 ? 1.4 : 0.8;
  else if (['bellrain', 'starfield', 'scribble', 'deluge', 'anchorstorm', 'web'].includes(a)) w = 1.0 + (ground ? 0.3 : 0);
  return w + (sig ? 0.3 : 0);
}
function think(g, b) {
  const s = sense(g, b);
  if (b.state === 'rest') {
    b.y = Math.min(11 * T - b.h, b.y + 2);
    const pref = PREF[b.design.id] || 100, want = s.dist < pref - 30 ? -1 : s.dist > pref + 40 ? 1 : 0;
    b.vx = steer(b.vx || 0, s.dir * want * 1.2 * s.A.speed, 0.15);
    const d = dodgeDir(g, b, s);
    if (d && !b.hopT) { b.vx = (b.x - 11 * T < 30 ? 1 : 43 * T - b.w - b.x < 30 ? -1 : d) * 3.2; b.hopT = b.hopN = 16; b.hopH = 20; g.ev('boing'); }
    // Fassung 3: steht der Held auf einem Sims, springt der Meister hinauf und wieder herab (wie der Held)
    else if (g.enemyRevision >= 3 && !b.hopT && s.ground && s.dy < -24 && s.dist < 160 && (b.jumpCd || 0) < g.frame && g.rand() < s.A.leap) {
      b.jumpCd = g.frame + 50; b.hopT = b.hopN = 30; b.hopH = Math.min(96, -s.dy + 18); b.vx = Math.max(-3.4, Math.min(3.4, (predictX(s, 15) - cx(b)) / 15)); g.ev('boing');
    }
    if (b.hopT > 0) { b.hopT--; b.y = 11 * T - b.h - Math.round(fsin(Math.PI * b.hopT / (b.hopN || 16)) * (b.hopH || 20)); if (b.hopT > (b.hopN || 16) / 2 && Math.abs(s.dx) < 8) b.vx *= 0.7; }
    b.x = clampX(b, b.x + b.vx);
  }
  if (--b.t > 0) return;
  b.vx = 0; b.hopT = 0; b.y = Math.min(b.y, 11 * T - b.h);
  const P = b.design.patterns, X = g.enemyRevision >= 3 && EXTRA[b.design.id];
  const pool = b.phase === 1 ? [...P[0], ...(X ? X[0] : [])] : [...new Set([...P[1], ...P[0], ...(X ? [...X[0], ...X[1]] : [])])];
  const W = {}; for (const a of pool) W[a] = weight(a, s, b, b.phase === 2 && !P[0].includes(a));
  b.action = choose(g, b, W);
  const zorn = g.enemyRevision >= 3 && b.hp * 4 <= b.maxhp;
  const warn = windT(g, (b.phase === 1 ? 46 : 36) * (zorn ? 0.78 : 1), zorn ? 22 : 26);
  b.face = predictX(s, warn) < cx(b) ? -1 : 1;
  b.marks = []; b.state = 'warn'; b.t = warn;
  if (b.action === 'meteor' || b.action === 'rain') { const at = predictX(s, warn); b.marks = [at - 26, at, at + 26]; }
  if (b.action === 'bellrain') { const at = predictX(s, warn); b.marks = [at - 52, at - 26, at, at + 26, at + 52]; }
  if (b.action === 'starfield') { b.marks = []; for (let k = 0; k < 8; k++) b.marks.push(12 * T + k * 4 * T + Math.floor(g.rand() * 2 * T)); }
}

function volley(g,b,kind,speeds) {
  for (const [vx,vy] of speeds) {
    const p = eproj(cx(b), b.y+b.h/2, vx, vy, kind);
    p.dmg = b.phase === 2 ? 3 : 2; g.add(p);
  }
}
function wave(g,b) {
  for (const dir of [-1,1]) {
    const p = eproj(cx(b),11*T-10,dir*2.8,0,'shock'); p.dmg = 2; g.add(p);
  }
}
function ring(g,b,offset) {
  for (let i=0;i<10;i++) {
    const a = i*Math.PI/5+offset;
    const p = eproj(cx(b),b.y+8,0,0,'spore');
    p.vx = fcos(a)*1.8; p.vy = fsin(a)*1.8; p.dmg = 2; p.life = 100;
    p.update = (game,s) => {
      s.x += s.vx; s.y += s.vy;
      if (--s.life <= 0 || game.solid(Math.floor((s.x+3)/T),Math.floor((s.y+3)/T))) s.dead = true;
    };
    g.add(p);
  }
}
function impact(g,b) {
  for (const x of b.marks) {
    const p = eproj(x, T+1, 0, 4.8,'bolt'); p.dmg = 3; g.add(p);
  }
}
function strike(g,b,t) {
  const d = b.face;
  switch (b.action) {
    case 'return': case 'lunge':
      if (t<21) b.x += d*4.6;
      if (b.action==='return' && t>=32 && t<51) b.x -= d*5;
      break;
    case 'anchor':
      if (t===0 || t===20) volley(g,b,'gear',[[d*(t?2.8:1.5),-4]]);
      break;
    case 'undertow':
      if (t<28) { const v=g.p.vx; g.p.vx=Math.sign(cx(b)-cx(g.p))*1.1; g.moveX(g.p); g.p.vx=v; }
      if (t===28) wave(g,b);
      break;
    case 'forge': case 'nova':
      if (t===0) { b.y=11*T-b.h; wave(g,b); g.shake=4; }
      if (t===23 && b.action==='nova') ring(g,b,0.16);
      break;
    case 'tide': if (t===0 || t===32) wave(g,b); break;
    case 'chime': case 'echo':
      if (t===0 || (t===26 && b.action==='echo')) ring(g,b,t ? Math.PI/10 : 0);
      break;
    case 'palimpsest': case 'record': case 'rain': case 'meteor':
      if (t===0 || (b.action==='meteor' && t===24)) impact(g,b);
      break;
    case 'fan': if (t===0) volley(g,b,'spore',[[d*1.5,-4],[d*2,-2.2],[d*2.6,-1]]); break;
    // ----- Fassung 3: neue Attacken -----
    case 'flurry':   // drei schnelle Ausfälle, jeder neu auf den Helden ausgerichtet
      if (t===0 || t===20 || t===40) b.face=cx(g.p)<cx(b)?-1:1;
      if (t%20<12) b.x += b.face*4.2;
      break;
    case 'blink':    // verschwindet und erscheint hinter dem Helden, dann Ausfall
      if (t===0) { b.fade=14; const side=g.p.face>0?-1:1; b.x=Math.max(11*T,Math.min(43*T-b.w,cx(g.p)+side*40-b.w/2)); b.face=-side; g.burst(cx(b),b.y+b.h/2,16,'star',2); }
      if (b.fade>0) b.fade--;
      if (t>=14 && t<34) b.x += b.face*4.6;
      break;
    case 'shatter':  // Glassplitter-Ring, kurz darauf ein zweiter versetzt
      if (t===0) ring(g,b,0); if (t===18) ring(g,b,Math.PI/10); if (t===36 && b.phase===2) ring(g,b,Math.PI/20);
      break;
    case 'anchorstorm': if (t%8===0 && t<40) volley(g,b,'gear',[[d*(1.2+t/16),-4.6+(t%16?0.8:0)]]); break;
    case 'deluge':   // zwei Wellen beidseitig, dann Regen auf die Laufbahn
      if (t===0 || t===24) wave(g,b);
      if (t===40) { b.marks=[cx(g.p)-30,cx(g.p),cx(g.p)+30]; impact(g,b); }
      break;
    case 'whirl':    // Sog zum Meister, dann Ring
      if (t<30) { const v=g.p.vx; g.p.vx=Math.sign(cx(b)-cx(g.p))*1.3; g.moveX(g.p); g.p.vx=v; }
      if (t===30) ring(g,b,0);
      break;
    case 'dive':     // Sturzflug auf die Stelle, wo der Held steht
      if (t===0) { b.diveX=cx(g.p); }
      if (t<24) { b.y=Math.min(11*T-b.h, b.y+3.6); b.x+=Math.sign(b.diveX-cx(b))*Math.min(4,Math.abs(b.diveX-cx(b))/4); }
      if (t===24) { wave(g,b); g.shake=5; }
      if (t>30) b.y=Math.max(11*T-b.h-30,b.y-1.5);
      break;
    case 'carillon': if (t===0 || t===22 || t===44) ring(g,b,t*0.07); break;
    case 'bellrain': if (t===0 || t===26) impact(g,b); break;
    case 'scribble': // Spur aus Einschlägen, die dem Helden folgt
      if (t%9===0 && t<54) { b.marks=[cx(g.p)]; impact(g,b); }
      break;
    case 'erase':    // breite Bodenwelle und Ausfall hinterher
      if (t===0) wave(g,b);
      if (t>=10 && t<30) b.x += d*4.4;
      break;
    case 'web': if (t===0) { volley(g,b,'spore',[[1.6,-4],[2.2,-2.4],[2.8,-1],[-1.6,-4],[-2.2,-2.4],[-2.8,-1]]); } break;
    case 'hammerfall': // Sprung zum Helden, Einschlag mit Beben
      if (t===0) { b.hfx=cx(g.p); }
      if (t<20) { b.x+=Math.sign(b.hfx-cx(b))*Math.min(5,Math.abs(b.hfx-cx(b))/5); b.y=11*T-b.h-Math.round(fsin(Math.PI*t/20)*48); }
      if (t===20) { b.y=11*T-b.h; wave(g,b); ring(g,b,0.3); g.shake=8; }
      break;
    case 'starfield': if (t===0 || t===30) impact(g,b); break;
    case 'supernova': if (t===0) { b.y=11*T-b.h; wave(g,b); } if (t===18) ring(g,b,0); if (t===36) ring(g,b,Math.PI/10); if (t===54) { b.marks=[cx(g.p)-26,cx(g.p),cx(g.p)+26]; impact(g,b); } break;
  }
  b.x = Math.max(11*T,Math.min(43*T-b.w,b.x));
}
function update(g,b) {
  if (b.iframe) b.iframe--; if (b.flash) b.flash--;
  if (b.state==='idle') return;
  if (b.state==='dying') {
    if (--b.t<=0) {
      b.dead=true; g.setGate('.'); g.dropGems(cx(b), b.y, 450);
      g.add({type:'goal',x:41*T,y:11*T-48,w:12,h:48}); g.ev('win2');
    }
    return;
  }
  if (g.p.dead) return;
  if (b.phase===1 && b.hp*2<=b.maxhp) {
    if (b.legend) clearLegend(b);
    b.phase=2; b.state='roar'; b.t=55; b.cyc=0; b.marks=[];
    g.banner={text:b.design.second.toUpperCase(),sub:b.design.name,col:b.colors[2],t:82};
    g.burst(cx(b),b.y+10,26,'star',2.4); g.ev('bossStart');
  }
  if (b.legend) { legendStep(g,b); return; }
  if ((b.state==='roar' || b.state==='rest') && g.enemyRevision >= 2) return think(g,b);
  if (b.state==='roar' || b.state==='rest') {
    if (b.state==='rest') b.y=Math.min(11*T-b.h,b.y+2);
    if (--b.t>0) return;
    const pattern=b.design.patterns[b.phase-1];
    b.action=pattern[b.cyc++ % pattern.length]; b.face=cx(g.p)<cx(b)?-1:1;
    b.marks=[]; b.state='warn'; b.t=b.phase===1?46:36;
    if (b.action==='meteor' || b.action==='rain') b.marks=[cx(g.p)-26,cx(g.p),cx(g.p)+26];
    return;
  }
  if (b.state==='warn') {
    if (b.design.id==='D-2' || b.design.id==='D-4') {
      const pace=b.design.id==='D-2'?0.7:1.25;
      b.x=Math.max(11*T,Math.min(43*T-b.w,b.x+b.face*pace));
    }
    if (b.action==='nova' || b.action==='forge') b.y=Math.max(11*T-b.h-22,b.y-1);
    if (b.design.id==='D-3') b.y=Math.max(11*T-b.h-37,b.y-1.5);
    if (b.action==='record' && b.t===25 || b.action==='palimpsest' && [30,20,10].includes(b.t)) b.marks.push(cx(g.p));
    if (--b.t<=0) { b.state='strike'; b.t=0; }
    return;
  }
  strike(g,b,b.t++);
  const len = g.enemyRevision >= 3 ? (LEN[b.action] || 52) : 52;
  if (b.t>=len) {
    b.state='rest'; b.t=b.phase===1?55:38; b.marks=[]; b.fade=0; if (g.enemyRevision >= 2) b.t=restT(g,b.t,24);
    // Zorn (unter einem Viertel Leben): oft direkt die nächste Attacke, die Pause danach bleibt aber bestehen
    if (g.enemyRevision >= 3 && b.hp*4<=b.maxhp && !b.chained && g.rand()<0.55) { b.chained=true; b.t=1; } else b.chained=false;
  }
}

export function duelBoss(index) {
  const design=DUELS[index], x=31*T, y=11*T-design.h;
  return foeBase({type:'duelist',design,colors:design.colors,x,y,w:design.w,h:design.h,home:{x,y},hp:design.hp,maxhp:design.hp,
    legend:['D-6','D-7'].includes(design.id),armored:true,clock:0,dmg:3,face:-1,phase:1,cyc:0,marks:[],isChief:true,state:'idle',title:design.name.toUpperCase(),update,
    onWound(g,b) {
      if (design.id==='D-1' && b.phase===2 && b.state==='strike' && b.action==='return') {
        const gain=Math.min(5,b.maxhp-b.hp); b.hp+=gain;
        if (gain) g.num(cx(b),b.y-6,'+'+gain,b.colors[2]);
      }
    },
    hurtBy(g,b,damage,dir,source) {
      if (b.state==='idle' || b.state==='dying' || b.state==='roar') return;
      if (b.legend) { g.ev('clink'); return; }
      if (b.state!=='rest') b.shieldF=g.frame;
      let dmg=b.state==='rest'?damage:Math.max(1,Math.floor(damage/(g.enemyRevision >= 2 ? 2 : 3)));
      // Fassung 3: Meister lassen sich nicht wegputzen – höchstens 6 pro Treffer in der Pause, sonst höchstens 3
      if (g.enemyRevision >= 3) dmg=Math.min(dmg,b.state==='rest'?6:3);
      hurtFoe(g,b,dmg,dir,source);
    }});
}
