// Prüft Fassung 7: Nach einem Tod kehren getötete Gegner zurück (ohne Beute), mit Fassung 6 nicht.
import { Game } from '../src/game.js';
import { levelById } from '../src/levels.js';
let fail = 0;
for (const [rev, expect] of [[7, true], [6, false]]) {
  const g = new Game(levelById('1-2'), { shovel: 1, armor: 1 }, { seed: 7, enemyRevision: rev });
  const foes = g.ents.filter(e => e.foe && e !== g.boss && !e.golden && Math.abs(e.x - g.spawn.x) > 120);
  if (!foes.length) { console.log('keine Gegner gefunden'); process.exit(1); }
  const f = foes[0], hp0 = f.hp;
  g.hitFoe(f, 999, 1); if (!f.dead) { console.log('Gegner nicht tot'); fail++; }
  const gems0 = g.ents.filter(e => e.type === 'gem' && !e.dead).length;
  g.kill(); for (let i = 0; i < 90; i++) g.step({});
  const back = !f.dead && f.hp === hp0;
  console.log(`Fassung ${rev}: Gegner ${back ? 'zurück' : 'bleibt tot'} (erwartet ${expect ? 'zurück' : 'tot'})`);
  if (back !== expect) fail++;
  if (rev === 7) {
    g.hitFoe(f, 999, 1);
    const gems1 = g.ents.filter(e => e.type === 'gem' && !e.dead).length;
    if (gems1 > gems0 + 0) { console.log('Zurückgekehrter Gegner hat Beute fallen lassen'); fail++; } else console.log('Zurückgekehrter Gegner: keine neue Beute');
  }
}
console.log(fail ? `${fail} Fehler` : 'Alles ok'); process.exit(fail ? 1 : 0);
