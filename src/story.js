// Roter Faden: kurze Kapitel an den Wendepunkten. Antippen zeigt die nächste Zeile, "Überspringen" schliesst.
// Gezeigt wird jedes Kapitel einmal (D.story); im Erfolge-Bildschirm lassen sie sich wieder lesen.

export const STORY = {
  prolog: { title: 'Prolog', eye: 0.15, lines: [
    'Tief unter Wurzelgrund frisst etwas an der Welt.',
    'Erst versiegten die Brunnen. Dann die Stollen. Dann die Gräber.',
    'Die Alten nennen es den Weltenfresser.',
    'Du hast eine Schaufel. Das muss reichen.',
  ] },
  '1-B': { title: 'Kapitel I · Rost', eye: 0.35, lines: [
    'Der Rostmaulwurf zerfällt. In seinem Bauch: ein Splitter, der von innen glüht.',
    'Er war nicht böse. Er war hungrig. Mit einem fremden Hunger.',
    'Ganz unten öffnet sich ein Auge.',
  ] },
  '2-B': { title: 'Kapitel II · Takt', eye: 0.55, lines: [
    'Das Pendelwerk steht still. Zum ersten Mal seit hundert Jahren schweigt Zahnfels.',
    'Auch hier ein Splitter. Er pocht im Takt eines fernen Herzens.',
    'Es weiss jetzt, dass du kommst.',
  ] },
  '3-B': { title: 'Kapitel III · Brut', eye: 0.75, lines: [
    'Die Morchelmutter haucht ihre letzten Sporen aus. Sie flüstern deinen Namen.',
    'Der Splitter in ihrem Hut ist warm wie ein Atemzug.',
    'Unter dem Pilzwald beginnen die Jagdreviere. Seine Jäger warten schon.',
  ] },
  jagd: { title: 'Kapitel IV · Die Jagd', eye: 0.9, lines: [
    'Zehn Reviere. Zehn Anführer. Jeder trägt einen Splitter.',
    'Wer sie alle bricht, findet den Weg zum Nullpunkt.',
    'Dort wartet er. Und er ist hungrig.',
  ] },
  '4-10': { title: 'Epilog', eye: 0, lines: [
    'Der Weltenfresser fällt in sich zusammen wie ein ausgebrannter Stern.',
    'Die Splitter erlöschen. Oben laufen die Brunnen wieder voll.',
    'Doch unter dem Nullpunkt geht es weiter. Tiefer, als je einer gegraben hat.',
  ] },
};
export const STORY_ORDER = ['prolog', '1-B', '2-B', '3-B', 'jagd', '4-10'];

// Das Auge in der Tiefe: wächst mit jedem Kapitel, blinzelt, folgt langsam dem Finger
function drawEye(cv, open, t) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2, cy = H * 0.55;
  x.clearRect(0, 0, W, H);
  const glow = x.createRadialGradient(cx, cy, 2, cx, cy, Math.min(cx, H - cy) * 0.98);
  glow.addColorStop(0, `rgba(255,90,40,${0.10 + open * 0.25})`); glow.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = glow; x.fillRect(0, 0, W, H);
  if (open <= 0) {
    // Epilog: erloschen, nur noch Glut
    x.fillStyle = '#3a1a10'; x.fillRect(cx - 22, cy, 44, 2);
    return;
  }
  const blink = (t % 260) > 250 ? 0.1 : 1, rw = 18 + open * 26, rh = (4 + open * 12) * blink;
  x.fillStyle = '#1a0806';
  for (let yy = -rh; yy <= rh; yy++) { const w = Math.round(rw * Math.sqrt(1 - (yy / (rh + 0.01)) ** 2)); x.fillRect(Math.round(cx - w), Math.round(cy + yy), w * 2, 1); }
  if (blink > 0.5) {
    const px = cx + Math.sin(t / 70) * rw * 0.35, pr = 3 + open * 5;
    x.fillStyle = '#ff7a2a'; for (let yy = -pr; yy <= pr; yy++) { const w = Math.round(pr * 0.45 * Math.sqrt(1 - (yy / pr) ** 2)) + 1; x.fillRect(Math.round(px - w), Math.round(cy + yy), w * 2, 1); }
    x.fillStyle = '#ffe0a0'; x.fillRect(Math.round(px - 1), Math.round(cy - pr * 0.5), 2, 2);
  }
}

// Kapitel zeigen. onDone wird nach dem Schliessen aufgerufen.
export function showStory(key, onDone = () => {}, sfx = () => {}) {
  const ch = STORY[key]; if (!ch) { onDone(); return; }
  const el = document.createElement('div'); el.className = 'story';
  el.innerHTML = `<canvas width="160" height="70"></canvas><p class="st-title">${ch.title}</p><div class="st-lines"></div>
    <div class="st-foot"><span class="st-hint">Antippen</span><button class="st-skip" type="button">Überspringen</button></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), box = el.querySelector('.st-lines');
  let i = 0, t = 0, alive = true, typing = null;
  const loop = () => { if (!alive) return; drawEye(cv, ch.eye, t++); requestAnimationFrame(loop); };
  loop();
  const close = () => { if (!alive) return; alive = false; clearInterval(typing); el.classList.add('out'); setTimeout(() => el.remove(), 350); onDone(); };
  const next = () => {
    if (typing) { clearInterval(typing); typing = null; box.lastChild.textContent = ch.lines[i - 1]; return; }
    if (i >= ch.lines.length) return close();
    const p = document.createElement('p'), txt = ch.lines[i++]; box.appendChild(p); sfx('tick');
    let k = 0; typing = setInterval(() => { p.textContent = txt.slice(0, ++k); if (k >= txt.length) { clearInterval(typing); typing = null; } }, 18);
    if (i >= ch.lines.length) el.querySelector('.st-hint').textContent = 'Antippen zum Schliessen';
  };
  el.addEventListener('click', e => { if (e.target.closest('.st-skip')) return close(); next(); });
  setTimeout(next, 450);
}

// Signatur-Sätze der Bosse: beim Kampfbeginn, bei "Zornig" (50 %) und "Rasend" (25 %)
const HUNT_LINES = [
  ['Dieses Revier gehört meinem Geweih.', 'Du hast Wurzeln geschlagen. Ich reisse sie aus!', 'Der Splitter brennt … ich höre ihn rufen!'],
  ['Blubb. Noch ein Grabender für den Sumpf.', 'Der Schlamm hat dich schon fast!', 'Versinke mit mir!'],
  ['Kriech nur näher. Die Glut wartet.', 'Mehr Hitze! Mehr Zahnräder!', 'Ich schmelze dich mit mir ein!'],
  ['Ich habe dich kommen sehen. In jedem Licht.', 'Alle deine Wege enden hier.', 'Das Prisma zerbricht – und du mit!'],
  ['Asche zu Asche, Schaufler.', 'Spürst du die Schlacke in der Luft?', 'Dann brennen wir beide!'],
  ['Hörst du die Glocke? Sie läutet für dich.', 'Dong. Noch ein Schlag weniger.', 'Die letzte Stunde schlägt!'],
  ['Schlag mir einen Kopf ab. Ich habe genug.', 'Wir wachsen. Du nicht.', 'Alle Köpfe – auf dich!'],
  ['Kälte ist geduldig. Ich auch.', 'Das Eis knackt unter dir.', 'Erfriere im Licht des Splitters!'],
  ['Die Sterne erzählen dein Ende.', 'Siehst du sie fallen?', 'Der ganze Himmel stürzt!'],
  ['Endlich. Der Letzte, der noch gräbt.', 'Ich habe Welten gegessen. Du bist ein Krümel.', 'NULLPUNKT. NICHTS. BLEIBT.'],
];
const WORLD_LINES = {
  mole: ['Mein Bau! Meine Edelsteine!', 'Rost frisst Eisen – und dich!', 'Der Hunger … er ist nicht meiner …'],
  golem: ['Tick. Tack. Dein Takt ist vorbei.', 'Pendel schneller! SCHNELLER!', 'Das Uhrwerk … dreht … durch!'],
  morchel: ['Meine Kinder. Fresst ihn.', 'Sporen in jede Ritze!', 'Ich gebäre die Tiefe selbst!'],
};
export function bossLine(level, boss, phase) {
  const set = level && level.hunt != null ? HUNT_LINES[level.hunt] : boss ? WORLD_LINES[boss.type] : null;
  return set ? set[phase] : '';
}
