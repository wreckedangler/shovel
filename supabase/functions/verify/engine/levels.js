// Levels werden aus 20 Kacheln breiten Segmenten zusammengesetzt (14 Reihen hoch).
// Kürzere Segmente werden oben mit Luft aufgefüllt.
//
// Kacheln:  # Boden   = Plattform (von unten durchspringbar)   D Erde (grabbar)
//           S Stein (ab Eisen-Schaufel)   ^ Stacheln   B Sprungpilz
// Objekte:  P Start   C Laterne/Checkpoint   E Ziel   G Edelstein   h Apfel
//           T Truhe   i Schild   b Käfer   o Blorb   v Fledermaus   M Boss   Q Altar

export const ROWS = 14; // Standardhöhe; Levels dürfen höher sein (siehe 1-3)

function seg(...rows) {
  while (rows.length < ROWS) rows.unshift('');
  return rows;
}
function build(segs) {
  const out = Array.from({ length: ROWS }, () => '');
  for (const s of segs) {
    const w = Math.max(...s.map(r => r.length));
    s.forEach((r, i) => { out[i] += r.padEnd(w, '.'); });
  }
  return out;
}
const G3 = '####################';
const CEIL = [G3, G3];

/* ---------- 1-1 Moosweg ---------- */
const L1 = build([
  seg('..............G.G...',
      '....................',
      '.............===....',
      '.P.i...i.D..........', G3, G3, G3),
  seg('..........GGG.......',
      '....................',
      '...............##...',
      '...i..b.....DD.##...', G3, G3, G3),
  seg('......GG............',
      '....................',
      '....................',
      '..........b.........',
      '####...####^^^######',
      '####...#############',
      '####...#############'),
  seg('..............G.....',
      '.............===....',
      '....................',
      '.........===........',
      '................DDD.',
      '.....===........DDD.',
      '..C....h........DDD.', G3, G3, G3),
  seg('.....v..............',
      '....................',
      '....................',
      '......===..===......',
      '....................',
      '####............####',
      '####............####',
      '####............####'),
  seg('..............SSS...',
      '....b....i....STS...', G3, G3, G3),
  seg('...GGG..............',
      '....................',
      '....................',
      '...........o....E...', G3, G3, G3),
]);

/* ---------- 1-2 Wurzelhöhlen ---------- */
const L2 = build([
  seg(...CEIL, '', '', '', '', '',
      '...........G.G.G....',
      '....................',
      '..........=======...',
      '.P.i...D......o.....', G3, G3, G3),
  seg(...CEIL, '', '', '', '', '', '', '', '',
      '......D...D...D.....',
      '####..............##',
      '####..............##',
      '####^^^^^^^^^^^^^^##'),
  seg(...CEIL,
      '...........G........',
      '..........===.......',
      '....................',
      '......===......v....',
      '....................',
      '..........===.......',
      '....................',
      '......===...........',
      '..C.................', G3, G3, G3),
  seg(G3, G3, G3, G3, G3, G3, G3, G3,
      '......DD.......D....',
      '......DD....o..D....',
      '......DD.......D....', G3, G3, G3),
  seg(...CEIL, '', '', '', '', '', '', '',
      '........===.........',
      '..o..............o..',
      '######.......#######',
      '######.......#######',
      '######.......#######'),
  seg(...CEIL, '', '', '', '', '',
      '....GGG.............',
      '....................',
      '...===.......SSS....',
      '.........o...STS..E.', G3, G3, G3),
]);

/* ---------- 1-3 Dornenkamm ---------- */
const WALL = '..........##########';
const L3 = build([
  seg('...........GGG......',
      '....................',
      '....................',
      '....................',
      '.P.i....B...........',
      '##########...#######',
      '##########...#######',
      '##########^^^#######'),
  seg('....v.....v....v....',
      '....................',
      '....................',
      '......=...=...=.....',
      '....................',
      '###^^^^^^^^^^^^^^###', G3, G3),
  seg('...........GGG......',
      '....................',
      WALL, WALL, WALL, WALL, WALL,
      '...i...B..##########', G3, G3, G3),
  seg('......b.............',
      '##########...#######', '##########...#######', '##########...#######',
      '##########...#######', '##########...#######', '##########...#######',
      '##########...#######', '##########...#######', '##########...#######'),
  seg('..C.................',
      '######..............',
      '######..............',
      '######...o..........',
      '######..####........',
      '######..####...v....',
      '######..####........', G3, G3, G3),
  seg('....GGG.............',
      '....................',
      'SSS===..............',
      'STS...b....B....E...', G3, G3, G3),
]);

// Geheimer Himmelspfad über dem Dornenkamm: 6 zusätzliche Reihen oben.
// Pilz auf dem Plateau → Schaufel-Sprung → Wolkenplattform → Kette aus 12 Erdblöcken → Altar.
function addSky(map, n, place) {
  const w = map[0].length;
  const sky = Array.from({ length: n }, () => '.'.repeat(w).split(''));
  const rows = [...sky, ...map.map(r => r.split(''))];
  for (const [x, y, str] of place) for (let i = 0; i < str.length; i++) rows[y][x + i] = str[i];
  return rows.map(r => r.join(''));
}
const SKY = [
  [64, 4, 'j'], [62, 5, '====='], [63, 6, 'G'], [63, 10, 'B'],
  [105, 5, '====='], [107, 4, 'Q'],
];
for (let k = 0; k < 12; k++) SKY.push([69 + k * 3, 6, 'D']);
for (let k = 0; k < 6; k++) SKY.push([70 + k * 6, 3, 'G']);
const L3S = addSky(L3, 6, SKY);

/* ---------- 1-B Bau des Rostmaulwurfs ---------- */
const LB = [
  '####################################',
  '####################################',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '..............===.......===........#',
  '.P..h..C..................M........#',
  '####################################',
  '####################################',
  '####################################',
];


/* ================= Welt 2: Uhrturm von Zahnfels ================= */
// Neue Zeichen: m waagrechte / n senkrechte Schwebeplattform · V Dampfrohr · R Erz (ab Adamantium)
//               z Zahnrad (Gefahr, aber Schaufel-Sprung möglich) · k Zahnritter · u Kuckuck · W Boss Pendelwerk

/* ---------- 2-1 Zahnradgasse ---------- */
const W21 = build([
  seg('...........GGG......',
      '....................',
      '..........=====.....',
      '.P.i......k.........', G3, G3, G3),
  seg('........GGG.........',
      '....................',
      '....................',
      '....m......m........',
      '.i..................',
      '###..............###',
      '###..............###',
      '###..............###'),
  seg('....G..........G....',
      '....................',
      '....................',
      '....z....k.....z....', G3, G3, G3),
  seg('..............GGG...',
      '.............====...',
      '', '', '', '',
      '.................RRR',
      '..C.....i.....V..RTR', G3, G3, G3),
  seg('...............GGG..',
      '..............######',
      '..............######',
      '..............######',
      '..............######',
      '..........n...######',
      '..............######',
      '..............######',
      '..............######', G3, G3, G3),
  seg('#####...............',
      '#####...............',
      '#####.....GGGG......',
      '#####....======.....',
      '#####...............',
      '#####...............',
      '#####...............',
      '#####.....k......E..', G3, G3, G3),
]);

/* ---------- 2-2 Dampfschacht (senkrecht) ---------- */
function grid(w, h) { return Array.from({ length: h }, (_, y) => (y === 0 ? '#'.repeat(w) : '#' + '.'.repeat(w - 2) + '#').split('')); }
function put(g, list) { for (const [x, y, str] of list) for (let i = 0; i < str.length; i++) g[y][x + i] = str[i]; return g.map(r => r.join('')); }
const W22 = put(grid(24, 40), [
  [1, 2, 'RRR'], [1, 3, 'RTR'], [17, 3, 'E'], [9, 1, 'u'],
  [1, 4, '===='], [14, 4, '#########'],
  [8, 6, 'm'], [9, 5, 'GG'],
  [3, 8, '===='],
  [8, 10, '====='],
  [11, 12, 'G'], [11, 14, 'G'],
  [11, 17, 'V'], [13, 17, '===='],
  [20, 18, 'C'], [19, 19, '===='], [20, 16, 'G'],
  [17, 24, 'n'], [1, 24, 'z'], [21, 23, 'G'],
  [12, 27, '===='], [13, 26, 'GG'],
  [3, 29, '======='],
  [6, 31, 'G'], [6, 33, 'G'],
  [12, 33, 'z'],
  [2, 36, 'P'], [4, 36, 'i'], [6, 36, 'V'], [15, 36, 'k'], [20, 36, 'h'],
  [0, 37, '#'.repeat(24)], [0, 38, '#'.repeat(24)], [0, 39, '#'.repeat(24)],
]);

/* ---------- 2-3 Glockenstuhl ---------- */
const W23 = build([
  seg('..........GGG.......',
      '..........m.........',
      '.P..................',
      '#######.........####',
      '#######.........####',
      '#######.........####'),
  seg('..............GGG...',
      '........GGG.........',
      '.......=====........',
      '..........u.........',
      '', '', '',
      '...V..........V.....',
      '#####^^^^^^^^#######', G3, G3),
  seg('......====..........',
      '..C...k....z....k...', G3, G3, G3),
  seg('....GG..............',
      '....................',
      '...........#########',
      '...........#########',
      '...........#########',
      '......n....#########',
      '...........#########',
      '...........#########', G3, G3, G3),
  seg('........u......RRR..',
      '...k...........RTR..',
      G3, G3, G3, G3, G3, G3, G3, G3, G3),
  seg('#####...............',
      '#####...............',
      '#####...GGG.........',
      '#####...............',
      '#####...............',
      '#####...z....E......', G3, G3, G3),
]);

/* ---------- 2-B Pendelwerk ---------- */
const WB = [
  '####################################',
  '####################################',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '..............m.........m..........#',
  '.P..h..C..................W........#',
  '####################################',
  '####################################',
  '####################################',
];


/* ================= Welt 3: Pilzwald von Moderbrück ================= */
// Neue Zeichen: c Bröckelpilz (zerfällt) · s Sporenspucker · N Boss Morchelmutter
// Geheimnisse: F falsche Wand · H unsichtbarer Block · O Schaufelmünze · Y Geheimtür

/* ---------- 3-1 Moderpfad ---------- */
const P31 = build([
  seg('..........GGG.......', '....................', '..........ccccc.....', '.P.i................', G3, G3, G3),
  seg('......G....G....G...', '', '', '', '###cccccccccccccc###', '###..............###', '###..............###'),
  seg('..............GGG...', '.............=====..', '', '', '', '', '', '....s......B........', G3, G3, G3),
  seg('...........GGG......', '..........##########', '..........##########', '..........##########', '..........##########', '..........##########', '..........##########', '..C....V..##########', G3, G3, G3),
  seg('...o................', '##########..........', '##########..........', '##########..ccc.....', '##########..........', '##########......ccc.', '##########..........', '##########..........', G3, G3, G3),
  seg('....GGG.............', '', '', '......s.....B...E...', G3, G3, G3),
]);

/* ---------- 3-2 Leuchtgrotte ---------- */
const P32 = build([
  seg(...CEIL, '', '', '', '', '', '....GG.....GG.......', '', '........ccc.........', '.P.i......o.........', G3, G3, G3),
  seg(...CEIL, '', '', '.............GGG....', '...........=====....', '', '', '', '', '...V................', '#####^^^^^^^^^^#####', G3, G3),
  seg(...CEIL, '', '', '', '', '..............GGG...', '.............cccc...', '', '........ccc.........', '..C.................', G3, G3, G3),
  seg(G3, G3, G3, G3, G3, G3, G3, '....................', '....v.........v.....', '', '', '####cccccccccccc####', '####............####', '####............####'),
  seg(G3, G3, G3, G3, G3, G3, G3, '', '', '', '..........o.........', G3, G3, G3),
  seg(...CEIL, '', '', '', '', '', '....GGG.............', '', '...===..............', '........s.....E.....', G3, G3, G3),
]);

/* ---------- 3-3 Riesenstiel ---------- */
const P33 = build([
  seg('...........GGG......', '', '', '.P..................', G3, G3, G3),
  seg('....GG....GG....GG..', '', '', '', '##...B.....B.....###', '##...............###', '##...............###'),
  seg('........GG..........', '', '.......ccc..........', '...s....C...s.......', G3, G3, G3),
  seg('...........GGG......', '..........##########', '..........##########', '..........##########', '..........##########', '..........##########', '..........##########', '..i....B..##########', G3, G3, G3),
  seg('...o........v.......', '#####cccccc#########', '#####......#########', '#####......#########', '#####......#########', '#####......#########', '#####......#########', '#####......#########', '#####......#########', '#####......#########'),
  seg('#####...............', '#####...............', '#####...............', '#####...............', '#####...............', '#####...............', '#####.....s.....E...', G3, G3, G3),
]);

/* ---------- 3-B Morchelmutter ---------- */
const PB = [
  '####################################',
  '####################################',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '...................................#',
  '..............ccc.......ccc........#',
  '.P..h..C...B..............N........#',
  '####################################',
  '####################################',
  '####################################',
];

/* ================= Geheimlevels ================= */
const G1 = build([
  seg(...CEIL, '', '', '', '', '', '...DDDD......DDDD...', '...DDDD......DDDD...', '...DODD......DDOD...', '.P.DDDD...i..DDDD...', G3, G3, G3),
  seg(...CEIL, '', '', '', '', '', '....GGGGGGGGGGGG....', '', '...DDDDDDDDDDDDDD...', '....................', G3, G3, G3),
  seg(...CEIL, '', '', '', '......GGGGGG........', '', '....DDDDDDDDDD......', '....DDDDDDDDDD......', '....DDDDDDDDDD...O..', '....DDDDDDDDDD...T.E', G3, G3, G3),
]);
const G2 = build([
  seg('........GGG.........', '', '......m.......m.....', '.P.i................', '####............####', '####............####', '####............####'),
  seg('....G...G...G.......', '', '', '...z...z...z...O....', G3, G3, G3),
  seg('..O.........GGG.....', '............########', '............########', '............########', '......n.....########', '............########', '............########', '............########', G3, G3, G3),
  seg('...T.....O.....E....', G3, G3, G3, G3, G3, G3, G3, G3, G3, G3),
]);
const G3L = build([
  seg('........GGG.........', '', '.......cccc.........', '.P.i................', G3, G3, G3),
  seg('..G.....G.....G.....', '', '', '..........B.........', '##cccc..cccc....####', '##..............####', '##..............####'),
  seg('...............O....', '.............=====..', '', '', '', '', '', '..........V.........', G3, G3, G3),
  seg('....GGG.............', '', '', '......s.....E.......', G3, G3, G3),
]);
const GX = build([
  seg('..........GGG.......', '', '.........=====......', '.P.i....^^....k.....', G3, G3, G3),
  seg('.....G.....G........', '', '......m....m........', '', '####............####', '####............####', '####^^^^^^^^^^^^####'),
  seg('...........GGG......', '..........##########', '..........##########', '..........##########', '..........##########', '..........##########', '..........##########', '..z....V..##########', G3, G3, G3),
  seg('....k.....k.........', '##########cccccc####', '##########......####', '##########......####', '##########......####', '##########......####', '##########......####', '##########......####', '##########......####', '##########......####', '##########......####'),
  seg('...O........Q.....E.', G3, G3, G3, G3, G3, G3, G3, G3, G3, G3),
]);

// Nachträglich eingebaute Geheimnisse: [x, y, Zeichen]. Jede Stelle wird geprüft.
function secrets(map, list) {
  const rows = map.map(r => r.split(''));
  for (const [x, y, ch, expect] of list) {
    const cur = rows[y] && rows[y][x];
    if (cur !== (expect || '.')) throw new Error(`Geheimnis bei ${x},${y}: erwartet '${expect || '.'}', gefunden '${cur}'`);
    rows[y][x] = ch;
  }
  return rows.map(r => r.join(''));
}
const room = (x0, x1, y, extra = []) => [...Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y, '.', '#']), ...extra];

import { DUEL_LEVELS } from './duels.js';
export const SECRET_WORLD = { id: '?', name: 'Geheimnisse', levels: ['1-G', '2-G', '3-G', 'X-0', ...DUEL_LEVELS.map(l => l.id)] };
import { HUNT_LEVELS } from './hunts.js';

export const WORLDS = [
  { id: 1, name: 'Wurzelgrund', levels: ['1-1', '1-2', '1-3', '1-B'] },
  { id: 2, name: 'Uhrturm von Zahnfels', levels: ['2-1', '2-2', '2-3', '2-B'] },
  { id: 3, name: 'Pilzwald von Moderbrück', levels: ['3-1', '3-2', '3-3', '3-B'] },
  { id: 4, name: 'Die zehn Jagdreviere', levels: HUNT_LEVELS.map(level => level.id) },
];


/* ---------- Qualpfade: von Hand gebaute Albtraum-Levels ---------- */
// L Fallstachel   Z/U Kreissäge (waagrecht/senkrecht)   A Pfeilwerfer   K Kippboden   I Trollblock
const Q1M = [
  "####################################################################################################",
  "####################################################################################################",
  ".........................L.....L....L.......................####################..L.......L.........",
  "............................................................####################....................",
  "............................................................####################....................",
  "............................................................####################....................",
  "............................................................####################....................",
  "....................................................................................................",
  "...........G.G.............O........................I................O..............................",
  ".........................G.......G.................O................................................",
  ".P.....C...........A.....................C.................A.....Z.......Z.....C..........A.......E.",
  "#######################KKKK...KKKK########.m.....m....############################KK..KK..##########",
  "#######################...........########............############################........##########",
  "#######################^^^^^^^^^^^########^^^^^^^^^^^^############################^^^^^^^^##########"];
const Q2M = [
  "....................................................................................................................",
  "....................................................................................................................",
  "....................................................................................................................",
  "....................................................................................................................",
  "....................................................................................................................",
  "...........................................................O.................I......................................",
  "....................................................................................................................",
  ".......................G............................................A..................................O............",
  ".........O.......G........................G........G....######...####............C...Z.......G......................",
  "......................####....C..Z......................######...####..#####...##########.......................E...",
  "..P..............###..####...#########KKKK..cccc........######...####..#####...##########...####..KKKK..############",
  "########...####..###..####...#########............#####B######...####..#####...##########...####........############",
  "########...####..###..####...#########............############...####..#####...##########...####........############",
  "########...####..###..####...#########............############...####..#####...##########...####........############"];
const Q3M = [
  "#..................#",
  "#..................#",
  "#..................#",
  "#..................#",
  "#..................#",
  "#....E.............#",
  "#..#####...........#",
  "#..................#",
  "#.......===.I......#",
  "#.............ZG...#",
  "#............====..#",
  "#........C.........#",
  "#.......====.......#",
  "#....O.............#",
  "#...====...........#",
  "#..................#",
  "#........====......#",
  "#..................#",
  "#.............====.#",
  "#..........G.......#",
  "#.........===......#",
  "#..................#",
  "#....====..........#",
  "#..................A",
  "#===...............#",
  "#.....G............#",
  "#...====...........#",
  "#.................O#",
  "#........KKK.......#",
  "#...............C..#",
  "#.............====.#",
  "#...........G......#",
  "#.........====.....#",
  "#O....Z............#",
  "#....====..........#",
  "#..................#",
  "#===...............#",
  "#......G...........#",
  "#....====..........#",
  "#..................#",
  "#.........KKK......#",
  "A...............G..#",
  "#..............===.#",
  "#..................#",
  "#..........====....#",
  "#.......G..........#",
  "#.....====.........#",
  "#..P...............#",
  "####################",
  "####################"]
export const QUAL_WORLD = { id: 'Q', name: 'Qualpfade', levels: ['Q-1', 'Q-2', 'Q-3'] };

export const LEVELS = [
  { id: '1-1', name: 'Moosweg', theme: 'wald', par: 40,
    map: secrets(L1, [[74, 2, 'O'], [90, 6, 'O'], [11, 8, 'H'], [20, 11, 'F', '#'], [21, 11, 'F', '#'], ...room(17, 25, 12), [24, 12, 'O', '.'], [18, 12, 'i', '.'], [22, 12, 'G', '.']]),
    signs: ['◀ ▶ LAUFEN · A SPRINGEN',
            'B = SCHAUFEL. GRAB DIE ERDHAUFEN AUS!',
            'DU HAST EINE GEHEIME KAMMER GEFUNDEN. RAPHI WAR SCHON HIER UND FLÜSTERT: KONFETTI.',
            'IN DER LUFT ▼ HALTEN = SCHAUFEL-SPRUNG. SPRING SO AUF GEGNER!',
            'STEIN? DAFÜR BRAUCHST DU EINE EISEN-SCHAUFEL. KOMM SPÄTER WIEDER!'] },
  { id: '1-2', name: 'Wurzelhöhlen', theme: 'hoehle', par: 55, secretExit: '1-G',
    map: secrets(L2, [[53, 2, 'O'], [28, 12, 'O'], [67, 9, 'O', 'D'], [46, 11, 'F', '#'], [47, 11, 'F', '#'], ...room(44, 50, 12), [49, 12, 'Y', '.'], [45, 12, 'i', '.']]),
    signs: ['ERDBLÖCKE ZERFALLEN BEIM SCHAUFEL-SPRUNG. WO LANDEST DU DANN?', 'PSST … DIE TÜR DA FÜHRT IN DIE GOLDADER.'] },
  { id: '1-3', name: 'Dornenkamm', theme: 'dornen', par: 65,
    map: secrets(L3S, [[100, 4, 'O'], [11, 18, 'O'], [55, 11, 'F', '#'], ...room(53, 58, 12), [57, 12, 'O', '.']]),
    signs: ['PILZE FEDERN DICH HOCH. MIT ▼ SCHAUFEL-SPRUNG NOCH HÖHER!',
            'ZU HOCH? SPRING, HALTE ▼ UND LANDE AUF DEM PILZ!'] },
  { id: '1-B', name: 'Bau des Rostmaulwurfs', theme: 'bau', map: secrets(LB, [[15, 6, 'O'], [25, 6, 'O'], [5, 8, 'H'], [2, 11, 'F', '#'], ...room(1, 4, 12), [3, 12, 'O', '.']]), gate: 10, boss: true, par: 80,
    signs: [] },
  { id: '2-1', name: 'Zahnradgasse', theme: 'uhrturm', par: 60,
    map: secrets(W21, [[103, 1, 'O'], [33, 7, 'O'], [50, 8, 'H'], [60, 11, 'F', '#'], [61, 11, 'F', '#'], ...room(58, 64, 12), [63, 12, 'O', '.'], [59, 12, 'i', '.']]),
    signs: ['ZAHNRITTER BLOCKEN VORNE MIT DEM SCHILD. SPRING DRAUF ODER TRIFF SIE VON HINTEN!',
            'SCHWEBEPLATTFORMEN TRAGEN DICH MIT. ▼ + A: DURCHFALLEN.',
            'HIER UNTEN STEHT NUR DIESES SCHILD. UND JETZT DU. DREH DICH UM: SPIEGELWELT.',
            'DAMPFSTÖSSE HEBEN DICH HOCH. WARTE AUF DEN NÄCHSTEN STOSS!'] },
  { id: '2-2', name: 'Dampfschacht', theme: 'uhrturm', par: 50,
    map: secrets(W22, [[4, 3, 'O'], [6, 26, 'O'], [14, 23, 'O'], [9, 33, 'H']]),
    signs: ['DER SCHACHT FÜHRT NACH OBEN. OBEN WARTET DIE TURMUHR.'] },
  { id: '2-3', name: 'Glockenstuhl', theme: 'glocke', par: 75, secretExit: '2-G', signs: [],
    map: secrets(W23, [[67, 2, 'O'], [29, 10, 'O'], [12, 7, 'O'], [104, 9, 'F', '#'], [104, 10, 'F', '#'], [100, 10, '.', '#'], [101, 10, 'Y', '#'], [102, 10, '.', '#'], [103, 10, '.', '#'], [100, 9, '.', '#'], [101, 9, '.', '#'], [102, 9, '.', '#'], [103, 9, '.', '#']]) },
  { id: '2-B', name: 'Das Pendelwerk', theme: 'pendel', map: secrets(WB, [[15, 6, 'O'], [25, 6, 'O'], [2, 11, 'F', '#'], ...room(1, 4, 12), [3, 12, 'O', '.']]), gate: 10, boss: true, par: 90, signs: [] },
  { id: '3-1', name: 'Moderpfad', theme: 'pilz', par: 60,
    map: secrets(P31, [[57, 2, 'O'], [112, 5, 'O'], [44, 8, 'H'], [70, 9, 'F', '#'], [70, 10, 'F', '#'], [71, 10, '.', '#'], [72, 10, 'O', '#']]),
    signs: ['BRÖCKELPILZE ZERFALLEN UNTER DEN FÜSSEN. NICHT STEHEN BLEIBEN!'] },
  { id: '3-2', name: 'Leuchtgrotte', theme: 'grotte', par: 65, secretExit: '3-G',
    map: secrets(P32, [[21, 3, 'O'], [57, 5, 'O'], [70, 8, 'O'], [14, 8, 'H'], [88, 11, 'F', '#'], [89, 11, 'F', '#'], ...room(86, 92, 12), [91, 12, 'Y', '.']]),
    signs: ['DUNKEL HIER. DIE LEUCHTPILZE ZEIGEN DEN WEG … MEISTENS.'] },
  { id: '3-3', name: 'Riesenstiel', theme: 'pilz', par: 70,
    map: secrets(P33, [[28, 6, 'O'], [34, 6, 'O'], [104, 10, 'F', '#'], [103, 10, '.', '#'], [102, 10, '.', '#'], [101, 10, 'O', '#']]),
    signs: ['ERINNERUNG: SPRINGEN, ▼ HALTEN, AUF DEM PILZ LANDEN = SUPERSPRUNG.'] },
  { id: '3-B', name: 'Die Morchelmutter', theme: 'moder', map: secrets(PB, [[15, 6, 'O'], [25, 6, 'O'], [11, 5, 'O']]), gate: 10, boss: true, par: 95, signs: [] },
  // Qualpfade: öffnen sich mit einem S-Rang in der jeweiligen Welt
  ...HUNT_LEVELS,
  { id: 'Q-1', name: 'Die Nadelkammer', theme: 'hoehle', map: Q1M, par: 70, qual: 1, signs: [] },
  { id: 'Q-2', name: 'Wurmgrund', theme: 'dornen', map: Q2M, par: 55, qual: 2, signs: [], chase: { kind: 'wurm', speed: 1.3, delay: 150 } },
  { id: 'Q-3', name: 'Der Glutschlund', theme: 'bau', map: Q3M, par: 80, qual: 3, signs: [], chase: { kind: 'lava', speed: 0.36, delay: 240 } },
  // Geheimlevels (nicht in der normalen Reihenfolge)
  { id: '1-G', name: 'Goldader', theme: 'hoehle', map: G1, par: 45, secret: true, from: '1-2',
    signs: ['WILLKOMMEN IN DER GOLDADER. DIE ALTEN SCHAUFLER SAGTEN: MONDSCHWERKRAFT.'] },
  { id: '2-G', name: 'Tresor der Zeit', theme: 'uhrturm', map: G2, par: 45, secret: true, from: '2-3', bigChest: true,
    signs: ['DER TRESOR DER UHRMACHER. IN DIE WAND GERITZT: MAULWURFSKOENIG.'] },
  { id: '3-G', name: 'Myzelnetz', theme: 'pilz', map: secrets(G3L, [[30, 5, 'O'], [9, 6, 'O']]), par: 45, secret: true, from: '3-2',
    signs: ['DAS MYZELNETZ. DIE PILZE WISPERN: RIESENWUCHS.'] },
  { id: 'X-0', name: 'Die Schaufelgruft', theme: 'bau', map: secrets(GX, [[47, 2, 'O'], [34, 12, 'O']]), par: 80, secret: true, coinsNeeded: 30, altar: 'spuerschaufel',
    signs: ['DIE SCHAUFELGRUFT. HIER RUHEN DIE, DIE ZU VIEL GEGRABEN HABEN. AUF DEM GRABSTEIN: DISCOGRUFT.'] },
  ...DUEL_LEVELS,
];

// Zusätzliche Laternen in Welt 1: die letzte Strecke bis zum Ziel war für Einsteiger zu lang (tools/audit.mjs)
function addLantern(id, col) {
  const L = LEVELS.find(l => l.id === id), rows = L.map.map(r => r.split(''));
  for (let x = col; x < col + 20; x++) for (let y = 2; y < rows.length - 1; y++) {
    const below = rows[y + 1][x];
    if (rows[y][x] === '.' && rows[y - 1][x] === '.' && '#=SD'.includes(below) && rows[y].slice(x - 2, x + 3).every(c => c === '.' || c === 'G')) { rows[y][x] = 'C'; L.map = rows.map(r => r.join('')); return; }
  }
}
addLantern('1-1', 100); addLantern('1-2', 92); addLantern('1-3', 40);

/* ---------- Überarbeitung (Kartenstand 2): schwieriger und spannender ---------- */
// Welt 1 bleibt einsteigerfreundlich (mehr Gegner an Schlüsselstellen, Fallstachel im Tunnel),
// Welt 2 bringt Sägen, Pfeilwerfer und Kuckucke an die Sprünge, Welt 3 fordert mit Bröckelfallen über Abgründen.
// Jede Änderung prüft, was vorher dort stand. Der alte Kartenstand bleibt erhalten (legacyMap):
// Wiederholungen und Geister von vorher laufen darauf weiter, Bestzeiten werden für den neuen Stand neu geführt.
// [x, y, Zeichen, erwartet] – erwartet ist standardmässig eine Reihe aus '.'
function remix(id, rev, par, edits) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id)), rows = L.map.map(r => r.split(''));
  for (const [x, y, str, expect] of edits) for (let i = 0; i < str.length; i++) {
    const want = expect ? expect[i] : '.', cur = rows[y] && rows[y][x + i];
    if (cur !== want) throw new Error(`Umbau ${id} bei ${x + i},${y}: erwartet '${want}', gefunden '${cur}'`);
    rows[y][x + i] = str[i];
  }
  setRev(L, rev, par, rows.map(r => r.join('')));
}
// Kartenstände je Level aufbewahren: Wiederholungen und Geister laufen auf dem Stand, mit dem sie aufgenommen wurden
function setRev(L, rev, par, map) {
  L.maps = L.maps || {}; L.pars = L.pars || {};
  L.maps[L.rev || 1] = L.map; L.pars[L.rev || 1] = L.par;
  L.map = map; L.rev = rev; L.par = par; L.legacyMap = L.maps[1]; L.legacyPar = L.pars[1];
}
// Welt 1: sanft
remix('1-1', 2, 45, [[40, 10, 'b'], [45, 6, 'v'], [58, 10, 'b'], [73, 10, 'o'], [94, 4, 'v'], [122, 10, 'b']]);
remix('1-2', 2, 60, [[30, 4, 'v'], [71, 8, 'L'], [78, 8, 'L'], [89, 6, 'v'], [103, 10, 'b'], [100, 5, 'v']]);
remix('1-3', 2, 72, [[28, 9, 'v'], [76, 10, 'b'], [100, 12, 'v'], [112, 16, 'o']]);
// Welt 2: Sägen über den Plattformen, Pfeile im Schacht, Säge auf dem Glockenweg
remix('2-1', 2, 68, [[29, 5, 'Z'], [71, 10, 'k'], [97, 0, 'u'], [112, 9, 'Z']]);
remix('2-2', 2, 56, [[0, 13, 'A', '#'], [23, 21, 'A', '#'], [10, 15, 'u'], [5, 27, 'z']]);
remix('2-3', 2, 82, [[14, 6, 'U'], [90, 4, 'Z'], [36, 4, 'u'], [76, 4, 'C'], [27, 7, 'v']]);
// Welt 3: Bröckelfallen über Abgründen, Fallstachel in der Grotte, Pfeilwerfer am Ende des Riesenstiels
remix('3-1', 2, 70, [[30, 7, 'v'], [57, 10, 's'], [76, 3, 's'], [100, 4, 'v'],
  [100, 11, 'cccc', '####'], [100, 12, '....', '####'], [100, 13, '....', '####']]);
remix('3-2', 2, 72, [[30, 6, 'v'], [51, 10, 's'], [69, 7, 'L'], [84, 7, 'L'], [96, 10, 's'], [111, 5, 'v'], [102, 10, 'C']]);
remix('3-3', 2, 78, [[27, 5, 'v'], [34, 8, 'v'], [75, 3, 's'], [87, 8, 'v'], [104, 9, 'A', '#'], [63, 10, 'C']]);
/* ---------- Verdichtung (Welten 1–3 Kartenstand 3, Geheimlevels Kartenstand 2) ---------- */
// Mehr Gegner und Fallen nach festen Regeln: Bodengegner auf freien, ebenen Strecken, Flieger über Gruben,
// in Welt 2 und 3 Bodensägen, die man überspringen muss. Nie näher als 6 Kacheln an Start, Laterne, Ziel, Schild,
// Truhe oder Altar. Danach wird die Karte statisch auf Schaffbarkeit geprüft.
function densify(id, rev, opt) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id)), map = densifyRows(L.map, opt);
  // nur prüfbar, wo die statische Prüfung schon die alte Karte versteht (manche Levels brauchen Pilz-Schaufel-Sprünge)
  if (reachable(L.map).ok && !reachable(map).ok) throw new Error('Verdichtung macht ' + id + ' unschaffbar');
  setRev(L, rev, L.par + (opt.parAdd || 0), map);
}
function densifyRows(src, { ground, air, every, saw = 0, quietR = 6 }) {
  const rows = src.map(r => r.split('')), H = rows.length, W = rows[0].length;
  const at = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? '#' : rows[y][x]);
  const solid = c => '#=SDRBc'.includes(c);
  const quiet = (x, y, r = 6) => { for (let yy = y - 3; yy <= y + 3; yy++) for (let xx = x - r; xx <= x + r; xx++) if ('PCEiTQYbokfsqvwuzZUAL'.includes(at(xx, yy))) return false; return true; };
  let lastG = -99, lastA = -99, lastS = -99, n = 0;
  for (let x = 8; x < W - 8; x++) for (let y = 1; y < H - 1; y++) {
    if (at(x, y) !== '.' || at(x, y - 1) !== '.') continue;
    const flat = [-2, -1, 0, 1, 2].every(d => '.G'.includes(at(x + d, y)) && solid(at(x + d, y + 1)) && at(x + d, y + 1) !== 'B');
    if (flat && x - lastG >= every && quiet(x, y, quietR)) { rows[y][x] = ground[n++ % ground.length]; lastG = x; continue; }
    if (flat && saw && x - lastS >= saw && x - lastG >= 4 && quiet(x, y, 4)) { rows[y][x] = 'Z'; lastS = x; continue; }
    // Grube: drei Spalten ohne Boden bis ganz unten → Flieger zwei Reihen über der Kante
    const pit = [-1, 0, 1].every(d => { for (let yy = y; yy < H; yy++) if (at(x + d, yy) !== '.' && at(x + d, yy) !== 'G') return false; return true; });
    if (pit && air.length && x - lastA >= every && y >= 3 && quiet(x, y, 5)) { rows[y - 1][x] = air[n++ % air.length]; lastA = x; }
  }
  return rows.map(r => r.join(''));
}
const W1 = { ground: ['b', 'o'], air: ['v'], every: 22, parAdd: 4 }, W2 = { ground: ['k', 'b'], air: ['u'], every: 18, saw: 45, parAdd: 6 }, W3 = { ground: ['s', 'o', 'f'], air: ['v', 'w'], every: 15, saw: 40, parAdd: 8 };
for (const id of ['1-1', '1-2', '1-3']) densify(id, 3, W1);
for (const id of ['2-1', '2-2', '2-3']) densify(id, 3, W2);
for (const id of ['3-1', '3-2', '3-3']) densify(id, 3, W3);
// Dornenkamm: der erste Sprung aufs Stachelfeld war mit Grundausrüstung (Holz) knapp zu weit → Plattformen doppelt so breit
remix('1-3', 4, 76, [[25, 15, '='], [29, 15, '='], [33, 15, '=']]);
/* ---------- Finale: jedes Level ab 1-2 endet mit einer Fluchtstrecke ---------- */
// Nach dem bisherigen Ziel (jetzt eine Laterne) folgt ein neuer Abschnitt in der Härte der Welt. Wer die Startlinie
// überquert, weckt den Verfolger: einstürzende Decke in Höhlen, sonst der Wurm. Stehenbleiben ist keine Option mehr.
const solidRow = (rows, x) => { for (let y = 0; y < rows.length; y++) if ('#^cBDS='.includes(rows[y][x])) return y; return rows.length - 1; };
function finale(id, rev, { theme, style, depth, width, kind = 'wurm', speed }) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id)), old = L.map.map(r => r.replace('E', 'C')), H = old.length, W0 = old[0].length;
  const groundOld = solidRow(old, W0 - 1);
  for (let seed = 1; seed <= 60; seed++) {
    const raw = finaleSection(seed, theme, width, style, depth);
    if (!reachable(raw).ok) continue;   // der neue Abschnitt für sich (manche alten Teile versteht die statische Prüfung nicht)
    const sec = raw.map(r => r.replace('P', '.'));
    const off = groundOld - solidRow(sec, 0);
    const blank = '.'.repeat(sec[0].length);
    const rows = Array.from({ length: H }, (_, y) => { const sy = y - off; return sy < 0 ? (sec[0].includes('#') && sec[0][0] === '#' ? sec[0].replace(/[^#]/g, '.') : blank) : sy < sec.length ? sec[sy] : sec[sec.length - 1].replace(/[^#]/g, '#'); });
    const map = old.map((r, y) => r + rows[y]);
    if (reachable(L.map).ok && !reachable(map).ok) continue;
    setRev(L, rev, L.par + Math.round(width * 0.45), map);
    L.finale = { rev, fromX: W0 + 3, chase: { kind, speed, delay: 30 } };
    return;
  }
  throw new Error('Finale ' + id + ': kein schaffbarer Abschnitt');
}
finale('1-2', 5, { theme: 'hoehle', style: 'hoehle', depth: 7, width: 70, kind: 'decke', speed: 1.05 });
finale('1-3', 5, { theme: 'dornen', style: 'lauf', depth: 9, width: 70, speed: 1.1 });
finale('2-1', 5, { theme: 'uhrturm', style: 'abgrund', depth: 15, width: 80, speed: 1.2 });
finale('2-3', 5, { theme: 'glocke', style: 'lauf', depth: 17, width: 80, speed: 1.2 });
finale('3-1', 5, { theme: 'pilz', style: 'abgrund', depth: 23, width: 90, speed: 1.3 });
finale('3-2', 5, { theme: 'grotte', style: 'hoehle', depth: 25, width: 90, kind: 'decke', speed: 1.3 });
finale('3-3', 5, { theme: 'pilz', style: 'lauf', depth: 27, width: 90, speed: 1.35 });
densify('1-G', 2, W1); densify('2-G', 2, W2); densify('3-G', 2, W3); densify('X-0', 2, { ...W3, ground: ['k', 's', 'o'] });

/* ---------- Qualpfade, Kartenstand 2: eine echte Qual ---------- */
// Das handgebaute Level bleibt der Auftakt. Danach folgt ein langer Abschnitt in Tiefe-40-Härte: Fallen und Gegner überall,
// Laternen nur alle 60+ Kacheln, ein Drittel der Gegner sind Elite (schnell, zäh oder teilend). Jeder Abschnitt wird
// statisch auf Schaffbarkeit geprüft; der erste Seed, der besteht, wird genommen (immer derselbe, deterministisch).
const QUAL_ELITE = 0.35;
function qualExtend(id, { theme, style, width, chased = false, dense }) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id)), old = L.map.map(r => r.replace('E', 'C'));
  for (let seed = 1; seed <= 60; seed++) {
    const sec = qualSection(seed, theme, width, style, chased).map(r => r.replace('P', '.'));
    const top = sec[0].replace(/[^#.]/g, '.');
    const rows = [top, ...sec.slice(0, old.length - 1)];
    const map = densifyRows(old.map((r, y) => r + rows[y]), dense);
    if (reachable(map).ok) { setRev(L, 2, L.par + Math.round(width * 0.55), map); L.elite = QUAL_ELITE; return; }
  }
  throw new Error('Qualpfad ' + id + ': kein schaffbarer Abschnitt');
}
function qualClimb(id, { theme, height }) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id)), top = L.map.findIndex(r => r.includes('E'));
  const old = L.map.slice(top).map(r => r.replace('E', 'C'));
  for (let seed = 1; seed <= 60; seed++) {
    const map = [...qualShaft(seed, theme, height), ...old];
    if (reachable(map).ok) { setRev(L, 2, L.par + Math.round(height * 1.1), map); L.elite = QUAL_ELITE; return; }
  }
  throw new Error('Qualpfad ' + id + ': kein schaffbarer Aufstieg');
}
// Kartenstand 3: Wächter-Arena vor dem Ziel und Qual-Regeln (Treffer +1 Herz, 4 Leben bis zurück zum Start, mehr Elite)
function arenaRows(w) {
  return Array.from({ length: 14 }, (_, y) => Array.from({ length: w }, (_, x) =>
    y === 0 || y >= 11 ? '#' : x === w - 1 ? '#' : '.').join(''));
}
function putRow(rows, x, y, str) { const r = rows[y].split(''); for (let i = 0; i < str.length; i++) r[x + i] = str[i]; rows[y] = r.join(''); }
function qualArena(id, hunt) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id)), x0 = L.map[0].length, A = arenaRows(30);
  putRow(A, 6, 8, '==='); putRow(A, 20, 8, '==='); putRow(A, 12, 6, '====');
  const map = L.map.map((r, y) => r.replace('E', 'C') + A[y]);
  const test = map.slice(); test[10] = test[10].slice(0, x0 + 26) + 'E' + test[10].slice(x0 + 27);
  if (!reachable(test).ok) throw new Error('Qualpfad ' + id + ': Arena nicht erreichbar');
  setRev(L, 3, L.par + 25, map);
  Object.assign(L, { gate: x0, qualBoss: { hunt, x0, x1: x0 + 29 }, qualRules: true, elite: 0.5 });
}
function qualArenaTop(id, hunt) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id)), W = 44;
  const eRow = L.map.findIndex(r => r.includes('E'));
  const body = L.map.slice(eRow + 1).map(r => r.padEnd(W, '#'));
  const A = Array.from({ length: 14 }, (_, y) => Array.from({ length: W }, (_, x) =>
    y === 0 ? '#' : x === 0 || x === W - 1 ? '#' : x <= 18 ? (y === 12 ? '=' : '.') : y >= 11 ? '#' : '.').join(''));
  putRow(A, 8, 11, 'C'); putRow(A, 26, 8, '==='); putRow(A, 35, 8, '==='); putRow(A, 30, 6, '====');
  const map = [...A, ...body];
  const test = map.slice(); test[10] = test[10].slice(0, 40) + 'E' + test[10].slice(41);
  if (!reachable(test).ok) { if (globalThis.process?.env?.DBG) console.log(test.slice(0, 24).join('\n')); throw new Error('Qualpfad ' + id + ': Arena nicht erreichbar'); }
  setRev(L, 3, L.par + 25, map);
  Object.assign(L, { gate: 20, qualBoss: { hunt, x0: 20, x1: 43 }, qualRules: true, elite: 0.5 });
}
qualExtend('Q-1', { theme: 'hoehle', style: 'hoehle', width: 190, dense: { ground: ['b', 'o', 'k', 's'], air: ['v'], every: 9, saw: 22, quietR: 4 } });
qualExtend('Q-2', { theme: 'dornen', style: 'abgrund', width: 200, chased: true, dense: { ground: ['b', 'f', 'q', 'k'], air: ['w', 'v'], every: 9, saw: 20, quietR: 4 } });
qualClimb('Q-3', { theme: 'bau', height: 80 });
qualArena('Q-1', 7); qualArena('Q-2', 8); qualArenaTop('Q-3', 9);
/* ---------- Kartenstand 6: neue Hindernisse ---------- */
// Stampfer (t) unter Decken, Pendelklingen (l) über Wegen und Gruben, Flammenschlote (p) auf ebenen Strecken.
// Jede Falle hat links und rechts sicheren Boden zum Abwarten; nie näher als 5 Kacheln an Start, Laterne, Ziel,
// Schild, Truhe, Altar oder einer anderen Falle. Alles läuft nach festem Takt: Lesen und Timing statt Glück.
export function hazardRows(src, { every, kinds = 'tlp', margin = 10 }) {
  const rows = src.map(r => r.split('')), H = rows.length, W = rows[0].length;
  const at = (x, y) => (x < 0 || x >= W || y >= H ? '#' : y < 0 ? '.' : rows[y][x]);
  const ground = c => '#SDR'.includes(c), air = c => c === '.' || c === 'G';
  const quiet = (x, y, r = 5) => { for (let yy = y - 4; yy <= y + 5; yy++) for (let xx = x - r; xx <= x + r; xx++) if ('PCEiTQYALtplZUzXmn'.includes(at(xx, yy))) return false; return true; };
  const roof = (x, y) => y === 0 || '#S'.includes(at(x, y - 1));
  const flat = (x, fy, a, b) => { for (let d = a; d <= b; d++) if (!air(at(x + d, fy - 1)) || !ground(at(x + d, fy))) return false; return true; };
  const floorBelow = (x, y) => { for (let yy = y; yy < H; yy++) { const c = at(x, yy); if (!air(c)) return ground(c) ? yy : -1; } return H; };
  const last = { t: -99, l: -99, p: -99 }; let lastAny = -99, n = 0;
  for (let x = margin; x < W - margin; x++) for (let y = 0; y < H - 1; y++) {
    if (x - lastAny < Math.ceil(every / 3) || !air(at(x, y))) continue;
    const fy = floorBelow(x, y), d = fy - y;
    if (kinds.includes('t') && x - last.t >= every && roof(x, y) && roof(x + 1, y) && fy < H && d >= 4 && d <= 8 && floorBelow(x + 1, y) === fy && flat(x, fy, -2, 3) && quiet(x, y)) {
      rows[y][x] = 't'; last.t = lastAny = x; n++; break;
    }
    if (kinds.includes('l') && x - last.l >= every && roof(x, y) && (d === 5 || fy === H) && [-3, -2, -1, 0, 1, 2, 3].every(dx => [1, 2, 3, 4].every(dy => air(at(x + dx, y + dy)))) && quiet(x, y + 3)) {
      rows[y][x] = 'l'; last.l = lastAny = x; n++; break;
    }
    if (kinds.includes('p') && x - last.p >= every && d === 1 && air(at(x, y - 1)) && air(at(x, y - 2)) && air(at(x, y - 3)) && flat(x, fy, -3, 3) && quiet(x, y)) {
      rows[y][x] = 'p'; last.p = lastAny = x; n++; break;
    }
  }
  return { map: rows.map(r => r.join('')), n };
}
function hazards(id, rev, opt) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id)), { map, n } = hazardRows(L.map, opt);
  if (reachable(L.map).ok && !reachable(map).ok) throw new Error('Hindernisse machen ' + id + ' unschaffbar');
  if (n) setRev(L, rev, L.par + Math.round(n * 1.5), map);
}
for (const id of ['2-1', '2-2', '2-3']) hazards(id, 6, { every: 26 });
for (const id of ['3-1', '3-2', '3-3']) hazards(id, 6, { every: 20 });
for (let k = 1; k <= 10; k++) hazards('4-' + k, 6, { every: 16, margin: 8 });
for (const id of ['1-G', '2-G', '3-G', 'X-0']) hazards(id, 6, { every: id === '1-G' ? 24 : 16, kinds: id === '1-G' ? 'lp' : 'tlp' });
for (const id of ['Q-1', 'Q-2', 'Q-3']) hazards(id, 6, { every: 12 });
/* ---------- Kartenstand 7: Welt 1 handgebaut ---------- */
// Ersetzt die gewachsenen Karten durch komponierte Levels. Alter Stand bleibt für Wiederholungen erhalten.
function compose(id, rev, par, map, extra = {}) {
  const L = /** @type {any} */ (LEVELS.find(l => l.id === id));
  if (!reachable(map).ok) throw new Error('Handgebaute Karte ' + id + ' ist nicht schaffbar');
  setRev(L, rev, par, map);
  delete L.finale; Object.assign(L, extra);
}
const HAND_EXTRA = {
  '1-2': { finale: { rev: 7, fromX: 125, chase: { kind: 'decke', speed: 1.05, delay: 30 } } },
  '1-3': { finale: { rev: 7, fromX: 151, chase: { kind: 'wurm', speed: 1.1, delay: 30 } } },
  '2-1': { finale: { rev: 7, fromX: 149, chase: { kind: 'wurm', speed: 1.2, delay: 30 } } },
  '2-3': { finale: { rev: 7, fromX: 133, chase: { kind: 'wurm', speed: 1.2, delay: 30 } } },
  '3-1': { finale: { rev: 7, fromX: 139, chase: { kind: 'wurm', speed: 1.3, delay: 30 } } },
  '3-2': { finale: { rev: 7, fromX: 131, chase: { kind: 'decke', speed: 1.3, delay: 30 } } },
  '3-3': { finale: { rev: 7, fromX: 119, chase: { kind: 'wurm', speed: 1.35, delay: 30 } } },
};
for (const [id, map] of Object.entries({ ...HAND_W1, ...HAND_W2, ...HAND_W3 })) compose(id, 7, { '1-1': 52, '1-2': 72, '1-3': 88, '2-1': 100, '2-2': 55, '2-3': 105, '3-1': 105, '3-2': 105, '3-3': 115 }[id], map, HAND_EXTRA[id]);
// Online-Bestenlisten und Geister gelten je Kartenstand
export const ghostKey = id => { const L = /** @type {any} */ (LEVELS.find(l => l.id === id)); return L && L.rev > 1 ? `${id}~${L.rev}` : id; };

import { generateLevel, qualSection, qualShaft, reachable, finaleSection } from './gen.js';
import { W1 as HAND_W1 } from './maps-w1.js';
import { W2 as HAND_W2 } from './maps-w2.js';
import { W3 as HAND_W3 } from './maps-w3.js';
const genCache = new Map();
// Generierte Levels haben die Kennung ∞<Tiefe>-<Seed>
import {trialRooms} from './trials.js';
export const levelById = id => {
  if (Object.hasOwn(trialRooms,id)) return trialRooms[id];
  const l = LEVELS.find(l => l.id === id); if (l) return l;
  const m = /^∞(\d+)-(\d+)$/.exec(id); if (!m) return undefined;
  if (!genCache.has(id)) {
    const depth = +m[1], seed = +m[2];
    if (depth % 10 === 0) {
      // Wächter alle 10 Tiefen: eine der Boss-Arenen, jedes Mal stärker
      const bosses = ['1-B', '2-B', '3-B'], b = LEVELS.find(l => l.id === bosses[(depth / 10 - 1 + seed) % 3]);
      genCache.set(id, { ...b, id, name: 'Wächter der Tiefe ' + depth, gen: true, seed, depth, style: 'arena', bossTier: depth / 10, biome: 'Wächterhalle', par: b.par + 20, elite: 0 });
    } else genCache.set(id, generateLevel(seed, depth));
  }
  return genCache.get(id);
};
