// Without Electron (browser preview): a small pretend desktop with the same interface as preload.js.
window.makePreview = () => {
  document.body.classList.add('preview'); const me = document.querySelector('#me'), cb = {}, small = innerWidth < 700, add = (html, to = document.body) => { const d = document.createElement('div'); d.innerHTML = html; const e = d.firstElementChild; to.insertBefore(e, me); return e; };
  const bar = add('<div id="bar"><button>Neues Fenster</button><button data-m="song">Musik an</button><button data-m="clip">Video an</button><span>Setz sie oben oder unten auf ein Fenster. ' + (matchMedia('(pointer: coarse)').matches ? 'Lange drücken' : 'Rechtsklick') + ' öffnet ihr Menü.</span></div>'), wins = []; let id = 1, z = 1;
  let pct = 100; const size = () => Math.min(620, innerHeight * .74, innerWidth * 1.35) / 1640 * pct / 100, area = () => [{ x: 0, y: 0, width: innerWidth, height: innerHeight - 44 }], world = new World(size(), area()); let mouse = [0, 0], drag = null, seen = '';
  function open(x, y, w, h, title, text) {
    const e = add(`<div class="win"><div><span>${title}</span><button aria-label="Schließen">✕</button></div><p>${text}</p></div>`), o = { id: id++, x, y, width: w, height: h, e, z: ++z }; wins.push(o);
    const put = () => { e.style.cssText = `left:${o.x}px;top:${o.y}px;width:${o.width}px;height:${o.height}px;z-index:0`; wins.sort((a, b) => a.z - b.z).forEach(q => { q.e.parentNode.insertBefore(q.e, bar); }); }; put();
    const t = e.firstChild; t.onpointerdown = ev => { if (ev.target.tagName === 'BUTTON') return; const sx = ev.clientX - o.x, sy = ev.clientY - o.y; o.z = ++z; put(); t.setPointerCapture(ev.pointerId); t.onpointermove = m => { o.x = m.clientX - sx; o.y = Math.max(0, m.clientY - sy); e.style.left = o.x + 'px'; e.style.top = o.y + 'px'; }; }; t.onpointerup = () => { t.onpointermove = null; };
    t.querySelector('button').onclick = () => { e.remove(); wins.splice(wins.indexOf(o), 1); };
  }
  if (small) open(innerWidth * .08, innerHeight * .56, innerWidth * .84, innerHeight * .24, 'Ein Fenster', 'Verschieb mich oder schließ mich.');
  else { open(innerWidth * .07, innerHeight * .56, 400, innerHeight * .28, 'Notizen', 'Verschieb mich, wenn sie auf mir sitzt.'); open(innerWidth * .58, innerHeight * .47, 440, innerHeight * .34, 'Musik', 'Schließ mich mal, während sie hier sitzt.'); }
  bar.querySelector('button').onclick = () => open(60 + Math.random() * innerWidth * .4, innerHeight * (.42 + Math.random() * .2), small ? innerWidth * .7 : 360, 190, 'Neues Fenster', 'Hallo!');
  const DEMO = { song: [{ title: 'Sommerregen', artist: 'Die Testband', app: 'Spotify.exe', type: 1 }, { title: 'Lofi Nacht', artist: 'Die Testband', app: 'Spotify.exe', type: 1 }], clip: [{ title: 'Die lustigsten Katzen', artist: 'Tierkanal', app: 'Chrome', type: 1 }, { title: 'Reise ans Meer', artist: 'Fernweh', app: 'Chrome', type: 1 }] }, rounds = { song: 0, clip: 0 }; let on = null;
  bar.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { const k = b.dataset.m; on = on === k ? null : k; bar.querySelectorAll('[data-m]').forEach(q => { q.textContent = (q.dataset.m === 'song' ? 'Musik ' : 'Video ') + (on === q.dataset.m ? 'aus' : 'an'); }); cb.media?.(on ? DEMO[on][rounds[on]++ % 2] : null); }; });
  world.x = innerWidth / 2 - world.cx; world.y = -world.h * .7;
  addEventListener('resize', () => { world.areas = area(); world.resize(size()); }); addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; });
  const hang = document.createElement('canvas'), paint = new Dangle(hang), tie = new Tie(e => cb.tie?.(e)); let had = null; hang.id = 'hang'; document.body.append(hang);
  function dangle(dt) { // the handcuffs on the mouse pointer
    tie.step(dt, mouse); const s = tie.look; if (s.mode === 'off' && hang.style.display === 'none') return; const w = Dangle.size(tie.k || 1); paint.frame(dt, { ...s, k: tie.k || 1, dpr: devicePixelRatio || 1, state: had }); had = null; hang.style.cssText = s.mode === 'off' ? 'display:none' : `display:block;width:${w}px;height:${w}px;transform:translate(${s.at[0] - w / 2}px,${s.at[1] - w / 2}px)`;
  }
  let press; for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => clearTimeout(press), true);
  addEventListener('pointerdown', e => { // a first tap comes without any movement before it, so she could not know yet that it is meant for her
    const c = document.querySelector('#c'), at = mouse = [e.clientX, e.clientY]; clearTimeout(press); if (e.pointerType === 'touch') press = setTimeout(() => { if (Math.hypot(mouse[0] - at[0], mouse[1] - at[1]) < 6 && document.querySelector('#menu').style.display !== 'block') c.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: at[0], clientY: at[1] })); }, 600); // a finger pressed for longer is the right click
    if (!e.isTrusted || e.target === c || e.target.closest('#menu,#bubble,#dev,#claude')) return; cb.cursor?.(...mouse); if (c.style.pointerEvents !== '' || document.elementFromPoint(...mouse) !== c) return; e.stopImmediatePropagation(); c.dispatchEvent(new PointerEvent('pointerdown', e));
  }, true);
  function tick(dt) {
    world.wins = [...wins].sort((a, b) => b.z - a.z);
    if (drag) { const [mx, my] = mouse; if (world.mode !== 'hold' && Math.hypot(mx - drag.sx, my - drag.sy) > 6) world.grab(); if (world.mode === 'hold') world.carry(mx - drag.dx, my - drag.dy); drag.path = [...drag.path.filter(p => performance.now() - p[0] < 110), [performance.now(), mx, my]]; } if (world.mode !== 'hold') for (let r = dt; r > 1e-6; r -= .035) world.step(Math.min(r, .035));
    me.style.transform = `translate(${world.x}px,${world.y}px)`; cb.place?.(world.place(), world.take()); dangle(dt); const m = mouse.join(); if (m !== seen) { seen = m; cb.cursor?.(...mouse); }
  }
  // a pretend Claude: it shows how a task goes, but does nothing
  const jam = { id: 0, wait: null, folder: '', stop: false }, tell = e => cb.claude?.(e), nap = ms => new Promise(r => setTimeout(r, ms)), type = async s => { tell({ k: 'block' }); for (const w of s.split(/(?<= )/)) { if (jam.stop) return; tell({ k: 'text', t: w }); await nap(28); } };
  async function pretend() {
    jam.stop = false; const end = o => { tell({ k: 'end', ...o }); }; tell({ k: 'start' }); await nap(900); await type('Okay, ich schaue mir den Ordner an.'); for (const t of ['Ich suche **/*.html', 'Ich lese index.html']) { if (jam.stop) return end({ how: 'stop' }); tell({ k: 'do', t }); await nap(1500); }
    if (jam.stop) return end({ how: 'stop' }); const v = await new Promise(r => { jam.wait = r; tell({ k: 'may', id: ++jam.id, title: 'Darf ich diese Datei ändern?', note: 'index.html', code: '- <h1>Hallo</h1>\n+ <h1>Hallo Welt!</h1>', all: true }); }); if (jam.stop) return end({ how: 'stop' });
    if (v?.yes) { tell({ k: 'do', t: 'Ich schreibe index.html' }); await nap(1700); } await type((v?.yes ? 'Fertig! Ich habe die Überschrift geändert.' : 'Okay, ich habe nichts geändert.') + '\n\nDas hier ist nur die **Vorschau** im Browser: Dein Text wurde nirgendwohin geschickt. In der Windows-App macht das Claude Code auf deinem PC wirklich.'); end({ how: jam.stop ? 'stop' : 'done' });
  }
  const claude = async (what, a, b) => { if (what === 'send') pretend(); if (what === 'answer') { jam.wait?.(b); jam.wait = null; } if (what === 'stop') { jam.stop = true; jam.wait?.(null); jam.wait = null; } if (what === 'folder') jam.folder = 'Meine Webseite'; return { found: true, folder: jam.folder, busy: false, talk: false }; };
  let prev = performance.now();
  return { claude, onClaude: f => { cb.claude = f; }, world, wins, tie: (what, o = {}) => { if (o.k) tie.k = o.k; if (o.state) had = o.state; if (what === 'end') tie.do('drop'); else if (what !== 'ready') tie.do(what, o); }, onTie: f => { cb.tie = f; }, hung: tie, dangle: paint, setMouse: (x, y) => { mouse = [x, y]; }, tick, frame: now => { tick(Math.min(.15, Math.max(0, now - prev) / 1000)); prev = now; }, open, box: () => [world.w, world.h], onCursor: f => { cb.cursor = f; }, onPlace: f => { cb.place = f; }, interactive: on => { document.querySelector('#c').style.pointerEvents = on ? '' : 'none'; },
    pass: e => { const c = e.target; c.style.pointerEvents = 'none'; const t = document.elementFromPoint(e.clientX, e.clientY); c.style.pointerEvents = ''; if (t?.closest('.win,#bar')) { t.dispatchEvent(new PointerEvent('pointerdown', e)); if (t.tagName === 'BUTTON') t.click(); } },
    onMedia: f => { cb.media = f; }, gravity: g => { world.gravity = g; },
    dragStart: e => { mouse = [e.clientX, e.clientY]; drag = { sx: mouse[0], sy: mouse[1], dx: mouse[0] - world.x, dy: mouse[1] - world.y, path: [] }; },
    dragEnd: async () => { const d = drag, p = d?.path[0]; drag = null; if (world.mode !== 'hold') return false; const s = p ? (performance.now() - p[0]) / 1000 : 0; world.release(s > .03 ? (mouse[0] - p[1]) / s : 0, s > .03 ? (mouse[1] - p[2]) / s : 0); return world.mode === 'fall'; },
    walk: (d, fast) => world.walk(d * world.k / .45, fast), jump: () => world.jump(), hopOff: () => world.hopOff(), rest: on => world.rest(on), pct: () => pct, size: v => { pct = v; world.resize(size()); dispatchEvent(new Event('resize')); } };
};
