// Spam-Prüfung: Ein Bot steht am Boss und haut bei jeder Gelegenheit drauf (beste Ausrüstung, unverwundbar,
// jeder Treffer wird gezählt und geheilt). Vergleicht Gegnerfassung 4 mit der aktuellen: Draufhauen allein soll
// nicht mehr reichen – länger und deutlich schmerzhafter.
// node tools/spamtest.mjs [Level-IDs …]
import { Game } from '../src/game.js';
import { levelById } from '../src/levels.js';
import { cx } from '../src/core.js';
const IDS = process.argv.slice(2).length ? process.argv.slice(2) : ['1-B', '2-B', 'D-1', 'D-5', 'Q-1', 'Q-2'];
const GEAR = { '1-B': 2, '2-B': 4, '3-B': 6 };
function fight(L, rev) {
  const n = GEAR[L.id] ?? 11, g = new Game(L, { shovel: n, helm: n, brust: n, umhang: n, hose: n }, { seed: 7, roamerSeed: 11, enemyRevision: rev });
  const b = g.boss; let dmg = 0, t = 0;
  if (L.qualBoss) { g.p.x = (L.qualBoss.x0 + 3) * 16; g.p.y = 9 * 16; }
  for (; t < 60 * 240 && !(b.dead || b.state === 'dying'); t++) {
    const p = g.p, dx = cx(b) - cx(p), inp = {};
    if (Math.abs(dx) > 14) { inp.right = dx > 0; inp.left = dx < 0; } else if (p.face !== Math.sign(dx)) { inp.right = dx > 0; inp.left = dx < 0; }
    if (Math.abs(dx) < 40) inp.attackP = t % 2 === 0;
    g.step(inp);
    if (g.p.hp < g.p.maxhp) { dmg += g.p.maxhp - g.p.hp; g.p.hp = g.p.maxhp; }
    if (g.p.dead) { g.p.dead = false; g.p.hp = g.p.maxhp; dmg += 5; }
  }
  return { s: (t / 60).toFixed(1), dmg, won: b.dead || b.state === 'dying' };
}
for (const id of IDS) {
  const L = levelById(id), a = fight(L, 4), c = fight(L, undefined);
  if (a.won && c.won && +c.s < +a.s * 1.2) { console.log('ZU LEICHT wegzuklopfen: ' + id); process.exitCode = 1; }
  console.log(`${id.padEnd(5)} Fassung 4: ${a.s.padStart(6)} s ${String(a.dmg).padStart(4)} Schaden${a.won ? '' : ' (kein Sieg)'}  ·  aktuell: ${c.s.padStart(6)} s ${String(c.dmg).padStart(4)} Schaden${c.won ? '' : ' (kein Sieg)'}`);
}
