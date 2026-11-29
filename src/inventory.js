import {
  SLOTS,
  SLOT_IDS,
  UNIQUES,
  SETS,
  setPieces,
  uniqueById,
  armorStats,
  tierPerk,
  effectText,
  piecePrice,
  EFFECTS,
  GRUND_CAP,
} from './armor.js';
import { PRICE, SHOVEL, TIERS, AVAILABLE, MATS, MAT_COST } from './gear.js';
import { RAR, rarName, RELICS, COSMETICS, SHARD_PRICE, relicMods } from './loot.js';
import { WEAPONS, weaponMods } from './weapons.js';
import * as S from './sprites.js';
import { itemIcon } from './treasury.js';
import { serifImg } from './ui-skin.js';

const groups = {
  all: 'Alle',
  hand: 'Waffen',
  armor: 'Rüstung',
  set: 'Sets',
  relic: 'Relikte',
  look: 'Aussehen',
};
const labels = {
  hand: 'Hand',
  ...Object.fromEntries(SLOTS.map((s) => [s.id, s.name])),
  set: 'Rüstungsset',
  relic: 'Relikt',
  farbe: 'Färbung',
  aura: 'Aura',
  spur: 'Spur',
};
const short = { hand: 'Hand', helm: 'Helm', brust: 'Brust', umhang: 'Umhang', hose: 'Hose' };
const ORDER = ['hand', 'helm', 'brust', 'hose', 'umhang'];
const defaults = () => ({
  group: 'all',
  slot: '',
  scope: 'owned',
  query: '',
  rank: '',
  sort: 'worn',
  page: 0,
});
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
const stats = (a) => [
  ['Herzen', a.hp],
  ['Standfestigkeit', Math.round((1 - a.kb) * 100), ' %'],
  ['Stachelschaden', a.spike],
  ['Schild', a.ward],
  ['Luftsprünge', a.air],
  ['Lauftempo', Math.round(a.run * 100), ' %'],
];
export function createInventory({
  D,
  save,
  show,
  esc,
  ic,
  sfx,
  isOpen,
  pieceLvl,
  weaponLvl,
  equipGear,
  portrait,
  back,
  drawPiece,
}) {
  let state = defaults(),
    panel,
    dialog,
    rows,
    byId,
    selected,
    returnTo;
  function catalog() {
    const out = [];
    for (const slot of ['hand', ...SLOT_IDS]) {
      const hand = slot === 'hand',
        max = hand ? D.gearUnlocked.shovel : D[slot];
      for (let t = 0; t <= max; t++)
        out.push({
          id: `base-${slot}-${t}`,
          slot,
          g: hand ? 'hand' : 'armor',
          base: true,
          owned: true,
          name: `${TIERS[t].name}-${hand ? 'Schaufel' : labels[slot]}`,
          lvl: t,
          cap: Math.max(GRUND_CAP, max),
          worn: hand ? !D.weapon && D.shovel === t : D.equip[slot] === t,
          desc: hand ? SHOVEL[t].perk : tierPerk(slot, t),
        });
    }
    for (const w of WEAPONS)
      out.push({
        id: w.id,
        name: w.name,
        g: 'hand',
        slot: 'hand',
        rar: RAR.findIndex((r) => r.id === w.rar),
        lvl: weaponLvl(w.id),
        cap: w.cap,
        owned: !!D.weapons[w.id],
        worn: D.weapon === w.id,
        desc: w.perk,
        hint: w.hint,
        secret: w.secret,
      });
    for (const u of UNIQUES)
      out.push({
        id: u.id,
        name: u.name,
        g: 'armor',
        slot: u.slot,
        rar: u.rar,
        lvl: pieceLvl(u.id),
        cap: u.cap,
        owned: !!D.pieces[u.id],
        worn: D.equip[u.slot] === u.id,
        desc: effectText(u.fx),
        set: u.set,
      });
    for (const [family, set] of Object.entries(SETS)) {
      const parts = setPieces(family),
        found = parts.filter((id) => D.pieces[id]).length;
      out.push({
        id: 'set-' + family,
        name: set.name,
        g: 'set',
        slot: 'set',
        parts,
        found,
        rar: uniqueById(parts[0]).rar,
        owned: found > 0,
        worn: parts.every((id) => D.equip[uniqueById(id).slot] === id),
        desc: set.txt,
      });
    }
    for (const r of RELICS)
      out.push({
        id: r.id,
        name: r.name,
        g: 'relic',
        slot: 'relic',
        rar: r.rar,
        lvl: D.relics[r.id] || 0,
        owned: !!D.relics[r.id],
        worn: D.relicSlots.includes(r.id),
        desc: r.desc(D.relics[r.id] || 1),
      });
    for (const c of COSMETICS)
      out.push({
        id: c.id,
        name: c.name,
        g: 'look',
        slot: c.kind,
        rar: c.rar,
        owned: !!D.cosmetics[c.id],
        worn: D.look[c.kind] === c.id,
        desc: `${labels[c.kind]} für deinen Helden.`,
      });
    return out;
  }
  const name = (i) => (i.owned ? i.name : 'Unentdeckt');
  const rank = (i) =>
    i.base ? 'Grundausrüstung' : i.secret && !i.owned ? 'Geheim' : rarName(i.rar, D.a11y.symbols);
  const color = (i) => RAR[i.rar]?.col || TIERS[i.lvl]?.light || '#c8ae7a';
  const tag = (i) =>
    i.parts
      ? `${i.found}/4 Teile`
      : i.lvl != null && i.owned
        ? i.g === 'relic'
          ? `Stufe ${i.lvl}/3`
          : TIERS[i.lvl].name
        : rank(i);
  const art = (i) =>
    `<canvas data-art="${i.id}" aria-hidden="true" class="${i.owned ? '' : 'unfound'}"></canvas>`;
  function paint(root) {
    for (const cv of root.querySelectorAll('[data-art]')) {
      const i = byId.get(cv.dataset.art);
      if (i.g === 'armor') {
        drawPiece(cv, i.slot, i.base ? i.lvl : i.id, 2);
        const box = cv.closest('.bag-cell') ? 44 : cv.closest('.bag-dslot') ? 36 : 0;
        if (box) { const k = Math.max(1, Math.floor(box / Math.max(cv.width, cv.height)) || 1); cv.style.width = cv.width * k + 'px'; cv.style.height = cv.height * k + 'px'; }
        continue;
      }
      const src = i.parts
        ? S.pieceIcon(
            'brust',
            i.parts.find((k) => uniqueById(k).slot === 'brust')
          )
        : i.g === 'hand'
          ? i.base
            ? S.shovelIcon(i.lvl)
            : S.weaponIcon(i.id)
          : itemIcon(i.id, 1);
      fit(cv, src, cv.closest('.bag-cell') ? 44 : cv.closest('.bag-dslot') ? 36 : 0);
    }
  }
  // Pixelbild in ganzzahliger Vergrösserung: scharf statt verschwommen
  function fit(cv, src, box) {
    cv.width = src.width;
    cv.height = src.height;
    cv.getContext('2d').drawImage(src, 0, 0);
    if (!box) return;
    const k = Math.max(1, Math.floor(box / Math.max(src.width, src.height)));
    cv.style.width = src.width * k + 'px';
    cv.style.height = src.height * k + 'px';
  }
  function armor(gear) {
    const a = armorStats(gear);
    a.hp += relicMods(D).herz || 0;
    return a;
  }
  const dl = (entries) =>
    `<dl>${entries.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  function slotBtn(i) {
    return `<button class="acard bag-dslot r${i.rar ?? 'b'}" data-slot="${i.slot}" style="--rar:${color(i)}" aria-label="${esc(labels[i.slot] + ': ' + i.name)}"><span class="bag-dicon">${art(i)}</span><small>${short[i.slot]}</small></button>`;
  }
  function side() {
    const a = armor(equipGear()),
      worn = Object.fromEntries(rows.filter((i) => i.worn && ['hand', 'armor'].includes(i.g)).map((i) => [i.slot, i]));
    const col = (ids) => ids.map((k) => (worn[k] ? slotBtn(worn[k]) : '')).join('');
    return `<div class="bag-doll"><div class="bag-dcol">${col(['helm', 'brust', 'hose'])}</div>
    <div class="bag-dstage"><canvas id="bag-hero" width="200" height="180" aria-label="Dein ausgerüsteter Held"></canvas></div>
    <div class="bag-dcol">${col(['hand', 'umhang'])}<button class="acard bag-dslot bag-dstats" data-stats aria-label="Werte und Materialien"><span class="bag-dicon"><span class="bag-heart">♥</span><b>${a.hp}</b></span><small>Werte</small></button></div></div>
    <p class="bag-vitals">${esc(a.set ? SETS[a.set].name : 'Kein Set aktiv')}</p>
    <div class="bag-values" hidden><small class="bag-vh">Werte</small>${dl(stats(a).map(([n, v, u]) => [n, v + (u || '')]))}
    ${Object.keys(a.fx).length ? `<ul class="bag-fx">${Object.keys(a.fx).map((k) => `<li>${esc(EFFECTS[k].txt(a.fx[k]))}</li>`).join('')}</ul>` : ''}<small class="bag-vh">Materialien</small>${dl(Object.entries(MATS).map(([k, m]) => [m.name, D.mats[k] || 0]))}</div>`;
  }
  const categories = () =>
    Object.entries(groups).filter(([k]) => !['relic', 'look'].includes(k) || isOpen('chests'));
  const chips = (key, title, list) =>
    `<div class="bag-fgroup"><small>${title}</small><div>${list.map(([v, n]) => `<button class="wtab bag-chip" data-f="${key}" data-v="${v}" aria-pressed="${state[key] === v}">${esc(n)}</button>`).join('')}</div></div>`;
  function open(group = 'all', from = back()) {
    state = { ...defaults(), group };
    returnTo = from;
    mount();
  }
  function mount() {
    rows = catalog();
    byId = new Map(rows.map((i) => [i.id, i]));
    show(`<section class="panel bag" aria-label="Inventar und Ausrüstung"><header class="top bag-head"><button class="back" data-inv-back data-a="${returnTo}" aria-label="Zurück">‹</button><h2>Inventar</h2>
    <div class="gems bag-wallet"><span title="Edelsteine">${ic('gem')} ${String(Math.round(D.gems)).replace(/\B(?=(\d{3})+(?!\d))/g, "'")}</span><span title="Splitter">${ic('dia')} ${String(Math.round(D.shards)).replace(/\B(?=(\d{3})+(?!\d))/g, "'")}</span></div></header>
    <div class="bag-layout"><aside class="bag-side">${side()}</aside><main class="bag-main">
    <div class="bag-bar"><div class="bag-tabrow"><nav aria-label="Gegenstandstyp">${categories()
      .map(([k, n]) => `<button class="acard bag-tab" data-group="${k}" aria-label="${n}" title="${n}">${k === 'all' ? '<span class="bag-allglyph" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' : `<canvas data-tab="${k}" aria-hidden="true"></canvas>`}</button>`)
      .join('')}</nav><span class="bag-tabname" id="bag-count"></span></div><div class="bag-sub"></div>
    <div class="bag-tools"><label class="bag-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Suchen" aria-label="Gegenstand suchen" id="bag-query" value="${esc(state.query)}" autocomplete="off" enterkeyhint="search"></label>
    <details class="bag-filters"><summary aria-label="Filter und Sortierung">Filter</summary><div class="bag-fpanel">
    ${chips('scope', 'Anzeigen', [['owned', 'Im Besitz'], ['worn', 'Angelegt'], ['all', 'Alle Funde']])}
    ${chips('rank', 'Seltenheit', [['', 'Alle'], ['base', 'Grund'], ...RAR.map((r, i) => [String(i), r.name])])}
    ${chips('sort', 'Sortieren', [['worn', 'Angelegt'], ['rank', 'Seltenheit'], ['level', 'Stufe'], ['name', 'A–Z']])}
    </div></details></div></div>
    <p class="bag-feedback" role="status"></p><div class="bag-grid" role="listbox" aria-label="Gegenstände"></div><div class="bag-pages"></div>
    <footer><button data-a="wardrobe">Garderobe ›</button>${isOpen('chests') ? '<button data-a="treasury">Schatzkammer ›</button>' : ''}${isOpen('weapons') ? '<button data-a="trials-menu">Verbotene Rüstkammer ›</button>' : ''}</footer>
    </main></div><section class="bag-info" aria-live="polite"></section><dialog class="bag-dialog" aria-labelledby="bag-item-name"></dialog></section>`);
    panel = document.querySelector('.bag');
    dialog = panel.querySelector('dialog');
    selected = null;
    panel.onclick = click;
    panel.oninput = (e) => {
      if (e.target.id === 'bag-query') {
        state.query = e.target.value;
        state.page = 0;
        list();
      }
    };
    const sheet = dialog;
    dialog.onclick = (e) => {
      if (e.target === sheet) sheet.close();
    };
    dialog.onclose = () => {
      if (sheet === dialog) selected = null;
    };
    if (matchMedia('(min-width:721px)').matches) panel.querySelector('aside').append(panel.querySelector('.bag-info'));
    paint(panel.querySelector('aside'));
    for (const cv of panel.querySelectorAll('[data-tab]')) {
      const k = cv.dataset.tab,
        src = k === 'hand' ? S.shovelIcon(D.shovel || 0) : k === 'armor' ? S.pieceIcon('helm', D.helm || 0) : k === 'set' ? S.pieceIcon('brust', 6) : itemIcon((k === 'relic' ? RELICS : COSMETICS)[0].id, 1);
      fit(cv, src, 30);
    }
    portrait(panel.querySelector('#bag-hero'), null, { doll: true });
    filters();
    list();
  }
  function filters() {
    for (const b of panel.querySelectorAll('[data-group]')) {
      b.setAttribute('aria-pressed', String(state.group === b.dataset.group));
      b.classList.toggle('on', state.group === b.dataset.group);
    }
    for (const b of panel.querySelectorAll('[data-slot]'))
      b.setAttribute(
        'aria-pressed',
        String(state.slot === b.dataset.slot || (state.group === 'hand' && b.dataset.slot === 'hand'))
      );
    panel.querySelector('.bag-sub').innerHTML =
      state.group === 'armor'
        ? ['', ...SLOT_IDS]
            .map(
              (k) =>
                `<button class="wtab${state.slot === k ? ' on' : ''}" data-sub="${k}" aria-pressed="${state.slot === k}">${short[k] || 'Alle'}</button>`
            )
            .join('')
        : '';
  }
  function list() {
    const q = norm(state.query.trim()),
      cats = categories().map(([k]) => k);
    const found = rows.filter(
      (i) =>
        cats.includes(i.g) &&
        (state.scope === 'all' || (state.scope === 'worn' ? i.worn : i.owned)) &&
        (state.group === 'all' || state.group === i.g) &&
        (!state.slot || state.slot === i.slot) &&
        (!state.rank || (i.base ? state.rank === 'base' : state.rank === String(i.rar))) &&
        (!q ||
          norm(
            [
              name(i),
              labels[i.slot],
              i.owned && i.set ? SETS[i.set].name : '',
              i.owned ? i.desc : i.hint || '',
            ].join(' ')
          ).includes(q))
    );
    found.sort(
      (a, b) =>
        (state.sort === 'worn'
          ? Number(b.worn) - Number(a.worn)
          : state.sort === 'rank'
            ? (b.rar ?? -1) - (a.rar ?? -1)
            : state.sort === 'level'
              ? (b.lvl ?? -1) - (a.lvl ?? -1)
              : 0) || name(a).localeCompare(name(b), 'de')
    );
    panel.querySelector('#bag-count').innerHTML = `${esc(state.slot ? labels[state.slot] : groups[state.group])} <i>${found.length}</i>`;
    if (!selected || !found.some((i) => i.id === selected)) selected = (found.find((i) => i.worn) || found[0])?.id || null;
    const active = (state.rank ? 1 : 0) + (state.sort !== 'worn' ? 1 : 0) + (state.scope !== 'owned' ? 1 : 0);
    panel.querySelector('.bag-filters summary').innerHTML = active ? `Filter <i class="bag-badge">${active}</i>` : 'Filter';
    for (const c of panel.querySelectorAll('[data-f]')) c.setAttribute('aria-pressed', String(state[c.dataset.f] === c.dataset.v));
    const grid = panel.querySelector('.bag-grid');
    const pageSize = 60,
      pages = Math.ceil(found.length / pageSize);
    state.page = Math.min(state.page, Math.max(0, pages - 1));
    panel.querySelector('.bag-pages').innerHTML =
      pages > 1
        ? `<button class="back" data-page="-1" ${state.page === 0 ? 'disabled' : ''} aria-label="Vorherige Seite">‹</button><span>Seite ${state.page + 1} / ${pages}</span><button class="back" data-page="1" ${state.page + 1 === pages ? 'disabled' : ''} aria-label="Nächste Seite">›</button>`
        : '';
    grid.innerHTML = found.length
      ? found
          .slice(state.page * pageSize, (state.page + 1) * pageSize)
          .map(
            (
              i
            ) => `<button class="acard bag-cell${i.worn ? ' on' : ''}${i.rar != null && i.owned ? ' r' + i.rar : ' rb'}${i.owned ? '' : ' locked'}${i.id === selected ? ' sel' : ''}" role="option" aria-selected="${i.id === selected}" data-item="${i.id}" style="--rar:${color(i)}" aria-label="${esc(name(i) + ', ' + labels[i.slot] + (i.worn ? ', angelegt' : ''))}">${art(i)}${i.worn ? '<i class="bag-mark" aria-hidden="true"></i>' : ''}</button>`
          )
          .join('')
      : '<div class="bag-empty"><b>Keine passenden Gegenstände</b><button data-reset>Alle Funde anzeigen</button></div>';
    paint(grid);
    info();
  }
  function compare(i) {
    if (!i.owned || i.worn) return '';
    const current = rows.find((r) => r.worn && r.slot === i.slot);
    const title = current ? `<p class="bag-current">Angelegt · ${esc(current.name)}</p>` : '';
    if (i.g === 'hand' && current) {
      const reach = (item) => SHOVEL[item.lvl].reach + weaponMods(item.base ? null : item.id).reach;
      return (
        title +
        '<p>' +
        esc(current.desc) +
        '</p>' +
        dl([
          ['Grundschaden', SHOVEL[current.lvl].dmg + ' → ' + SHOVEL[i.lvl].dmg],
          ['Reichweite', reach(current) + ' → ' + reach(i) + ' px'],
        ])
      );
    }
    if (i.g !== 'armor' && !(i.parts && i.found === 4)) return '';
    const gear = equipGear(),
      a = armor(gear);
    if (i.parts) {
      for (const id of i.parts) gear[uniqueById(id).slot] = id + '@' + pieceLvl(id);
    } else gear[i.slot] = i.base ? i.lvl : i.id + '@' + i.lvl;
    const b = armor(gear),
      old = stats(a),
      changes = stats(b).flatMap(([n, v, u], idx) =>
        v === old[idx][1] ? [] : [[n, `${old[idx][1]}${u || ''} → ${v}${u || ''}`]]
      );
    const fx = [...new Set([...Object.keys(a.fx), ...Object.keys(b.fx)])]
      .filter((k) => a.fx[k] !== b.fx[k])
      .map((k) => `${a.fx[k] ? EFFECTS[k].txt(a.fx[k]) : '–'} → ${b.fx[k] ? EFFECTS[k].txt(b.fx[k]) : '–'}`);
    if (a.set !== b.set)
      fx.push(`Set: ${a.set ? SETS[a.set].name : '–'} → ${b.set ? SETS[b.set].name : '–'}`);
    return title + (changes.length ? dl(changes) : '') + fx.map((line) => `<p>${esc(line)}</p>`).join('');
  }
  // Knapper Vergleich mit dem angelegten Teil: nur Zahlen, besser grün, schlechter rot
  function diff(i) {
    if (!i.owned || i.worn) return '';
    let lines = [];
    const current = rows.find((r) => r.worn && r.slot === i.slot);
    if (i.g === 'hand' && current) {
      const reach = (item) => SHOVEL[item.lvl].reach + weaponMods(item.base ? null : item.id).reach;
      lines = [['Schaden', SHOVEL[current.lvl].dmg, SHOVEL[i.lvl].dmg, ''], ['Reichweite', reach(current), reach(i), '']];
    } else if (i.g === 'armor' || (i.parts && i.found === 4)) {
      const gear = equipGear(), a = armor(gear);
      if (i.parts) for (const id of i.parts) gear[uniqueById(id).slot] = id + '@' + pieceLvl(id);
      else gear[i.slot] = i.base ? i.lvl : i.id + '@' + i.lvl;
      const old = stats(a);
      lines = stats(armor(gear)).map(([n, v, u], k) => [n, old[k][1], v, u || '']);
    }
    const chips = lines.filter(([, o, v]) => o !== v).map(([n, o, v, u]) => `<span class="${v > o ? 'up' : 'down'}"><small>${esc(n)}</small>${v > o ? '▲' : '▼'} ${esc(String(v))}${esc(u)}</span>`);
    return chips.length ? `<div class="bag-diff">${chips.join('')}</div>` : '';
  }
  function info() {
    const box = panel.querySelector('.bag-info'),
      i = selected && byId.get(selected);
    for (const c of panel.querySelectorAll('.bag-cell')) { const on = c.dataset.item === selected; c.classList.toggle('sel', on); c.setAttribute('aria-selected', String(on)); }
    if (!i) { box.innerHTML = ''; return; }
    const removable = ['look', 'relic'].includes(i.g),
      can = i.owned && !(i.parts && i.found < 4) && !(i.worn && !removable),
      label = !i.owned ? 'Unentdeckt' : i.parts && i.found < 4 ? `${i.found}/4 Teile` : i.worn ? (removable ? 'Ablegen' : 'Angelegt') : i.parts ? 'Set anlegen' : 'Anlegen';
    box.style.setProperty('--rar', color(i));
    box.innerHTML = `<div class="bag-ihead"><small>${esc(labels[i.slot])}<i>${esc(rank(i))}</i></small><h3>${serifImg(name(i), 10, i.owned ? 'gold' : 'pale')}</h3>
      ${i.owned && i.lvl != null && !i.parts ? `<p>${esc(tag(i))}${i.cap != null ? ' · bis ' + esc(TIERS[i.cap].name) : ''}</p>` : ''}</div>
      <p class="bag-idesc">${esc(i.owned ? i.desc : i.hint || 'Noch nicht gefunden.')}</p>${diff(i)}
      <div class="bag-ibtns"><button class="bag-go" data-apply ${can ? '' : 'disabled'}>${label}</button><button class="bag-more" data-more>Details</button></div>`;
    const cv = panel.querySelector('#bag-hero');
    if (i.owned && (['armor', 'hand'].includes(i.g) || (i.parts && i.found === 4)) && !i.worn) {
      const gear = equipGear(), current = rows.find((r) => r.g === 'hand' && r.worn);
      if (i.g === 'armor') gear[i.slot] = i.base ? i.lvl : i.id + '@' + i.lvl;
      if (i.parts) for (const id of i.parts) gear[uniqueById(id).slot] = id + '@' + pieceLvl(id);
      const hand = i.g === 'hand' ? i : current;
      portrait(cv, { gear, tier: hand.lvl, weapon: hand.base ? null : hand.id, attack: i.g === 'hand' }, { doll: true });
      cv.parentElement.classList.add('try');
    } else if (cv.parentElement.classList.contains('try')) {
      cv.parentElement.classList.remove('try');
      portrait(cv, null, { doll: true });
    }
  }
  function upgrade(i) {
    if (!i.owned || !isOpen('forge') || !['hand', 'armor'].includes(i.g)) return '';
    const hand = i.slot === 'hand',
      n = 1 + (i.base ? (hand ? D.gearUnlocked.shovel : D[i.slot]) : i.lvl);
    if (n > i.cap || n >= AVAILABLE) return '<small>Höchste Schmiedestufe erreicht</small>';
    const key = hand ? (i.base ? 'shovel' : 'hand') : i.slot,
      price = hand ? PRICE[n] : piecePrice(n),
      sp = hand ? SHARD_PRICE[n] || 0 : Math.ceil((SHARD_PRICE[n] || 0) / 3),
      mat = MAT_COST[n];
    const costs = [
      `${price} Edelsteine`,
      ...(sp ? [`${sp} Splitter`] : []),
      ...(mat ? [`${mat[1]} ${MATS[mat[0]].name}`] : []),
    ];
    const missing = [];
    if (D.gems < price) missing.push((price - D.gems) + ' Edelsteine');
    if (D.shards < sp) missing.push((sp - D.shards) + ' Splitter');
    if (mat && (D.mats[mat[0]] || 0) < mat[1]) {
      missing.push((mat[1] - (D.mats[mat[0]] || 0)) + ' ' + MATS[mat[0]].name + ' · ' + MATS[mat[0]].txt);
    }
    return `<section class="bag-forge"><div><b>${esc(TIERS[n].name)} schmieden</b><small>${costs.join(' · ')}</small>
      ${missing.length ? `<small class="bag-shortfall">Noch nötig: ${esc(missing.join(', '))}</small>` : ''}
      </div><button data-a="buy" data-k="${key}" data-id="${i.base ? '' : i.id}" ${missing.length ? 'disabled' : ''}>Aufwerten</button></section>`;
  }
  function inspect(i) {
    selected = i.id;
    let action = '';
    if (i.owned) {
      if (i.g === 'relic' && !i.worn && !D.relicSlots.includes(null))
        action = `<b>Relikt ersetzen</b><div class="bag-replace">${D.relicSlots.map((id, p) => `<button data-replace="${p}">${esc(byId.get(id).name)}</button>`).join('')}</div>`;
      else if (i.parts && i.found < 4) action = `<p>${i.found} von 4 Teilen gefunden</p>`;
      else {
        const removable = ['look', 'relic'].includes(i.g);
        action = `<button class="big bag-primary" data-apply ${i.worn && !removable ? 'disabled' : ''}>${i.worn ? (removable ? 'Ablegen' : 'Angelegt') : i.parts ? 'Ganzes Set anlegen' : 'Anlegen'}</button>`;
      }
    }
    const preview = i.owned && (['armor', 'hand'].includes(i.g) || (i.parts && i.found === 4));
    dialog.innerHTML = `<article class="bag-sheet" style="--rar:${color(i)};--rc:${color(i)}"><i class="bag-grip" aria-hidden="true"></i><header class="top"><span>${labels[i.slot]}${i.worn ? ' · <b class="bag-worn">Angelegt</b>' : ''}</span><button class="back" data-close aria-label="Schliessen">×</button></header>
    <div class="bag-item-title" style="--rar:${color(i)}"><div class="bag-emblem">${art(i)}</div><div><small>${esc(rank(i))}</small><h2 id="bag-item-name">${serifImg(name(i), 11, 'gold')}</h2>
    ${i.owned ? `<p>${esc(tag(i))}${i.cap != null ? ' · bis ' + esc(TIERS[i.cap].name) : ''}</p>` : ''}</div>${preview ? '<canvas class="bag-try" width="144" height="96" aria-label="Tragevorschau"></canvas>' : ''}</div><p>${esc(i.owned ? i.desc : i.hint || 'Noch nicht gefunden.')}</p>
    ${i.owned && i.g === 'armor' && !i.base ? `<p>${esc(tierPerk(i.slot, i.lvl))}</p>` : ''}${i.owned && i.set ? `<p>Set · ${esc(SETS[i.set].name)}</p>` : ''}
    ${i.parts && i.owned ? `<ul>${i.parts.map((id) => `<li>${D.pieces[id] ? '✓ ' + esc(uniqueById(id).name) : '◇ ' + labels[uniqueById(id).slot]}</li>`).join('')}</ul>` : ''}
    ${compare(i)}<div class="bag-dock">${upgrade(i)}<div class="bag-actions">${action}</div></div></article>`;
    paint(dialog);
    if (preview) {
      const gear = equipGear(),
        current = rows.find((r) => r.g === 'hand' && r.worn);
      if (i.g === 'armor') gear[i.slot] = i.base ? i.lvl : i.id + '@' + i.lvl;
      if (i.parts) for (const id of i.parts) gear[uniqueById(id).slot] = id + '@' + pieceLvl(id);
      const hand = i.g === 'hand' ? i : current;
      portrait(dialog.querySelector('.bag-try'), {
        gear,
        tier: hand.lvl,
        weapon: hand.base ? null : hand.id,
        attack: i.g === 'hand',
      });
    }
    if (!dialog.open) dialog.showModal();
  }
  function refresh(msg = '', keep = false) {
    const id = selected,
      root = document.querySelector('#ui'),
      scroll = root.scrollTop,
      expanded = 0;
    const filtersOpen = panel?.querySelector('.bag-filters')?.open;
    if (dialog?.open) dialog.close();
    mount();
    if (id && byId.has(id)) { selected = id; list(); }

    panel.querySelector('.bag-filters').open = !!filtersOpen;
    panel.querySelector('.bag-feedback').textContent = msg;
    if (id && keep && byId.has(id)) {
      inspect(byId.get(id));
      if (msg)
        dialog
          .querySelector('.bag-actions')
          .insertAdjacentHTML('beforebegin', `<p role="status">${esc(msg)}</p>`);
    } else if (id) panel.querySelector(`[data-item="${id}"]`)?.focus({ preventScroll: true });
    root.scrollTop = scroll;
  }
  function apply(i, replace) {
    if (!i?.owned) return;
    switch (i.g) {
      case 'hand':
        D.weapon = i.base ? null : i.id;
        if (i.base) D.shovel = i.lvl;
        break;
      case 'armor':
        D.equip[i.slot] = i.base ? i.lvl : i.id;
        break;
      case 'set':
        if (i.found !== 4) return;
        for (const id of i.parts) D.equip[uniqueById(id).slot] = id;
        break;
      case 'relic': {
        const pos = i.worn ? D.relicSlots.indexOf(i.id) : (replace ?? D.relicSlots.indexOf(null));
        if (!Number.isInteger(pos) || pos < 0 || pos >= D.relicSlots.length) return;
        D.relicSlots[pos] = i.worn ? null : i.id;
        break;
      }
      case 'look':
        D.look[i.slot] = i.worn ? null : i.id;
        break;
    }
    save.write();
    sfx('buy');
    refresh(`${i.name} ${i.worn ? 'abgelegt' : 'angelegt'}.`);
  }
  function click(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close')) return dialog.close();
    if (b.hasAttribute('data-apply') && !dialog.open) {
      const i = byId.get(selected);
      if (i?.g === 'relic' && !i.worn && !D.relicSlots.includes(null)) return inspect(i);
    }
    if (b.hasAttribute('data-apply') || b.hasAttribute('data-replace'))
      return apply(
        byId.get(selected),
        b.hasAttribute('data-replace') ? Number(b.dataset.replace) : undefined
      );
    if (b.dataset.page) {
      state.page += Number(b.dataset.page);
      list();
      panel.querySelector('.bag-main')?.scrollTo?.({ top: 0 }); void ({ block: 'start' });
      panel.querySelector('.bag-card')?.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.item) {
      if (b.dataset.item === selected && !matchMedia('(pointer:fine)').matches) return inspect(byId.get(b.dataset.item));
      selected = b.dataset.item;
      sfx('click');
      return info();
    }
    if (b.hasAttribute('data-more')) return selected && inspect(byId.get(selected));
    if (b.hasAttribute('data-stats')) { const v = panel.querySelector('.bag-values'); v.hidden = !v.hidden; b.setAttribute('aria-pressed', String(!v.hidden)); return; }
    if (b.dataset.f) {
      state[b.dataset.f] = b.dataset.v;
      state.page = 0;
      sfx('click');
      list();
      return;
    }
    if (b.hasAttribute('data-reset')) {
      state = { ...defaults(), scope: 'all' };
      mount();
      return;
    }
    if (!b.hasAttribute('data-group') && !b.hasAttribute('data-slot') && !b.hasAttribute('data-sub')) return;
    state.page = 0;
    state.group = b.dataset.group || (b.dataset.slot === 'hand' ? 'hand' : 'armor');
    state.slot = b.dataset.slot || b.dataset.sub || '';
    if (b.dataset.slot) {
      state.scope = 'owned';
      state.rank = '';
      state.query = '';
      panel.querySelector('#bag-query').value = '';
    }
    filters();
    list();
    if (b.dataset.slot && matchMedia('(max-width:720px)').matches)
      panel.querySelector('.bag-main')?.scrollTo?.({ top: 0 }); void ({ block: 'start' });
  }
  return { open, refresh };
}
