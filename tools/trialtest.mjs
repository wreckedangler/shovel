import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { setPieces, uniqueById, UNIQUES } from '../src/armor.js';
import { WEAPONS } from '../src/weapons.js';
import { isWuTangAnswer } from '../src/names.js';
import { archiveIds, trialOpen, trialRooms } from '../src/trials.js';

const ranks = ['gewoehnlich', 'selten', 'episch', 'legendaer', 'mythisch', 'uralt', 'verboten'];
for (const answer of ['Wutangclan', 'WuTangClan', 'WuTang-Clan', 'Wu Tang Clan', 'WU—TANG_CLAN!',
  'W.U. T.A.N.G. C.L.A.N.', '👐 Wu‑Tang 🐝 Clan 👐', 'Mit dem Wu-Tang-Klan!', 'the Wu-Tang',
  'ＷｕＴａｎｇＣｌａｎ', 'Wu/Tang/Clan', 'Wu-Tang']) assert(isWuTangAnswer(answer), answer);
for (const answer of ['', 'Clan', 'Wu', 'ein anderer Clan', 'Vorwutangclan', 'Wu-Tang-Clandestine'])
  assert.equal(isWuTangAnswer(answer), false, answer);
assert.deepEqual(ranks.map(rank => WEAPONS.filter(w => w.rar === rank).length), [9,8,9,7,5,5,2]);
assert.deepEqual(ranks.map((_,rank) => UNIQUES.filter(u => u.rar === rank).length), [28,24,32,20,8,0,8]);

const save = { cleared: {}, pieces: {} };
for (const id of Object.keys(trialRooms)) assert.equal(trialOpen(id,save), false);
save.cleared['4-10'] = true;
assert(trialOpen('V-1',save));
save.cleared['D-6'] = save.cleared['D-7'] = true;
const steps = {
  'V-3': [[9,9],[14,7]],
  'V-5': [[8,9],[12,7],[17,5]],
};

// Walk from each entrance to its flag with ordinary game controls, including the loaned armour.
for (const [id,room] of Object.entries(trialRooms)) {
  if (id === 'V-6') {
    assert(archiveIds.every(key => save.cleared[key]));
    assert.equal(trialOpen(id,save), false);
    for (const part of setPieces('kathedrale')) save.pieces[part] = true;
  }
  assert(trialOpen(id,save), id);
  const gear = { shovel: 0 };
  if (id === 'V-2') for (const part of setPieces('gegensonne')) gear[uniqueById(part).slot] = part;
  const g = new Game(room, gear, {seed:7, roamerSeed:39});
  const direction = id === 'V-2' ? -1 : 1;
  let stage = 0;
  for (let frame = 0; frame < 1300 && !g.done; frame++) {
    const p = g.p, center = p.x + p.w/2, n = g.trialState?.n || 0;
    let jump = false, down = false, attack = false;
    let x = direction === 1 ? 504 : 40;
    if (!g.trialState?.ready && (id === 'V-1' || id === 'V-2')) {
      x = (direction === 1 ? 12+n*3 : 18-n*3)*16+8;
      jump = n === 0 && p.onGround && Math.abs(x-center) < 52;
      down = !p.onGround;
    } else if (!g.trialState?.ready && id === 'V-6') {
      const bell = (9+n*7)*16;
      if (n === 1 && stage === 0) {
        x = bell+23;
        if (center >= x-1) stage++;
      } else {
        const face = n === 1 ? -1 : 1;
        x = bell-face*8;
        attack = p.face === face && (bell-center)*face > 0 && Math.abs(bell-center) < g.reach+5;
      }
    } else if (!g.coins.length && archiveIds.includes(id)) {
      const coin = g.ents.find(e => e.type === 'coin');
      if (id === 'V-4') {
        if (g.events.some(e => e.name === 'boing')) stage = 1;
        x = stage ? coin.x+6 : 12*16+8;
        jump = p.onGround && x-center < 45;
        down = !p.onGround && !stage;
      } else {
        const platforms = steps[id];
        if (stage < platforms.length && p.onGround && p.y+p.h <= platforms[stage][1]*16+1) stage++;
        x = stage < platforms.length ? platforms[stage][0]*16+8 : coin.x+6;
        jump = p.onGround && Math.abs(center-x) < 59;
      }
    }
    const steer = x-center-p.vx*3;
    g.step({left:steer < -0.8, right:steer > 0.8, jumpP:jump, jump:jump || p.jumping, down, attackP:attack, attack});
  }
  assert(g.trialState.ready && g.done, id);
  assert.equal(g.deaths, 0, id);
  save.cleared[id] = true;
  console.log(id, room.name, g.frame, 'Frames');
}
