const { app, BrowserWindow, dialog, ipcMain, screen, shell, utilityProcess } = require('electron');
const fs = require('fs'), path = require('path'), World = require('./app/world.js'), Tie = require('./app/tie.js'), windows = require('./windows.js'), { Claude } = require('./claude.js');
const file = () => path.join(app.getPath('userData'), 'position.json');
let playing = null; // what Spotify, the browser, ... play right now
function listen(tries = 0) { const p = utilityProcess.fork(path.join(__dirname, 'media.js'), [], { serviceName: 'Musik' }); p.on('message', m => { playing = m; if (!win.isDestroyed()) win.webContents.send('media', m); }); p.on('exit', code => { if (code && tries < 3) setTimeout(listen, 20000, tries + 1); }); }
let win, world, state = { pct: 100 }, drag = null, cuffs = null, had = null, at = { x: 0, y: 0 }; // cuffs: a small window for the handcuffs on the mouse pointer, it lets every click through. at: where her window is
const tie = new Tie(e => { if (!win.isDestroyed()) win.webContents.send('tie', e); });
const page = { preload: path.join(__dirname, 'app', 'preload.js'), backgroundThrottling: false, spellcheck: false }, clear = { frame: false, transparent: true, resizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, hasShadow: false, show: false };
if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND'); // she never goes online: without this the browser part fetches a spelling dictionary
const areas = () => screen.getAllDisplays().map(d => d.workArea), scale = () => 740 * state.pct / 100 / 1640;
const save = () => { state.x = Math.round(world.x); state.y = Math.round(world.y); try { fs.writeFileSync(file(), JSON.stringify(state)); } catch { /* position is only a convenience */ } };
app.whenReady().then(() => {
  try { const old = JSON.parse(fs.readFileSync(file(), 'utf8')); state = { pct: [75, 100, 125][old.size], x: old.x, y: old.y, ...old }; delete state.size; /* before 1.8 there were three sizes */ } catch { /* first start */ }
  if (!(state.pct >= 70 && state.pct <= 130)) state.pct = 100;
  world = new World(scale(), areas()); const wa = screen.getPrimaryDisplay().workArea;
  world.x = Number.isFinite(state.x) ? state.x : wa.x + wa.width * .78 - world.cx; world.y = Number.isFinite(state.y) ? state.y : wa.y - world.h * .6;
  const a = world.area(); world.x = Math.min(Math.max(world.x, a.x - world.w * .2), a.x + a.width - world.w * .8); world.y = Math.min(world.y, a.y + a.height - world.feet); // a screen may be gone since last time
  win = new BrowserWindow({ x: Math.round(world.x), y: Math.round(world.y), width: world.w, height: world.h, ...clear, webPreferences: { ...page, autoplayPolicy: 'no-user-gesture-required' } });
  win.setAlwaysOnTop(true, 'screen-saver'); win.setIgnoreMouseEvents(true); win.webContents.on('will-navigate', e => e.preventDefault()); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); // a file dropped on her must not replace the page
  win.loadFile(path.join(__dirname, 'app', 'index.html')); let ready = false; ipcMain.on('gravity', (_e, on) => { world.gravity = on; ready = true; }); win.once('ready-to-show', () => win.showInactive()); listen();
  for (const e of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(e, () => { world.areas = areas(); });
  let listAt = 0, shown = '', last = '', stamp = 0, beat = 0, ahead = null;
  // The page decides from the cursor position whether she or the program behind gets the click.
  const step = dt => {
    if (win.isDestroyed() || !ready) return; const c = screen.getCursorScreenPoint(), now = Date.now();
    if (now > listAt) { listAt = now + (world.mode === 'sit' || world.mode === 'fall' || world.mode === 'jump' ? 90 : 220); world.wins = windows.list(); }
    else if (world.mode === 'sit' && world.on?.id) { const w = windows.one(world.on.id), i = world.wins.findIndex(q => q.id === world.on.id); if (w && i >= 0) world.wins[i] = w; } // follow her window without a delay
    if (drag) { drag.path = [...drag.path.filter(q => now - q.t < 110), { t: now, x: c.x, y: c.y }]; if (world.mode !== 'hold' && Math.hypot(c.x - drag.x, c.y - drag.y) > 6) world.grab(); if (world.mode === 'hold') world.carry(c.x - drag.dx, c.y - drag.dy); }
    if (world.mode !== 'hold') for (let r = dt; r > 1e-6; r -= .035) world.step(Math.min(r, .035)); // slow pictures must not make her slow
    // The picture that belongs to this step is painted one frame later. While she moves on her own the window waits for it, so her feet stay where she puts them.
    const here = { x: Math.round(world.x), y: Math.round(world.y), width: world.w, height: world.h }, own = ['walk', 'jump', 'fall'].includes(world.mode), b = own && ahead ? ahead : here, k = JSON.stringify(b); ahead = own ? here : null; if (k !== shown) { shown = k; win.setBounds(b); } at = b;
    const events = world.take(), place = world.place(), pk = JSON.stringify(place); if (events.length || pk !== last) { last = pk; win.webContents.send('place', place, events); if (events.some(e => e === 'sit' || e === 'stand' || e === 'arrived' || e === 'tight' || e === 'peek')) save(); }
    win.webContents.send('cursor', c.x - b.x, c.y - b.y); dangle(dt, c);
  };
  // She moves in step with the pictures the page paints. If none come (screen locked, page busy), a timer takes over.
  ipcMain.on('tick', (_e, now) => { const dt = stamp ? Math.min(.15, Math.max(0, now - stamp) / 1000) : 0; stamp = now; beat = Date.now(); step(dt); });
  const spare = setInterval(() => { if (win.isDestroyed()) return clearInterval(spare); if (Date.now() - beat > 90) { stamp = 0; step(.016); } }, 16);
  win.on('focus', () => { if (cuffs?.isVisible()) cuffs.moveTop(); }); win.on('closed', () => app.quit());
});
// ---- the handcuffs on the mouse pointer: tie.js knows where they are, their window follows
const SIDE = k => Math.ceil(245 * k) * 2; // as in mouse.js
function dangle(dt, c) {
  tie.step(dt, [c.x, c.y]); if (!cuffs || cuffs.isDestroyed()) return; const s = tie.look;
  if (s.mode === 'off') { if (cuffs.isVisible()) { if (++tie.idle < 6) return cuffs.webContents.send('mouse', dt, { ...s, k: tie.k }); cuffs.hide(); } if (tie.over) { cuffs.destroy(); cuffs = null; } return; } tie.idle = 0; // wiped clean first, then hidden
  const w = SIDE(tie.k), b = { x: Math.round(s.at[0] - w / 2), y: Math.round(s.at[1] - w / 2), width: w, height: w }, k = Object.values(b).join(); if (k !== tie.put) { tie.put = k; cuffs.setBounds(b); } cuffs.webContents.send('mouse', dt, { ...s, k: tie.k, state: had }); had = null; if (!cuffs.isVisible()) { cuffs.showInactive(); cuffs.moveTop(); }
}
ipcMain.on('tie', (_e, what, o = {}) => {
  tie.k = o.k || tie.k || scale(); tie.over = what === 'end'; if (o.state) had = o.state; if (o.at) o.at = [o.at[0] + at.x, o.at[1] + at.y];
  if (what === 'ready') { if (cuffs && !cuffs.isDestroyed()) return; tie.put = ''; tie.idle = 0; const w = SIDE(tie.k); cuffs = new BrowserWindow({ x: at.x, y: at.y, width: w, height: w, ...clear, focusable: false, webPreferences: page }); cuffs.setAlwaysOnTop(true, 'screen-saver'); cuffs.setIgnoreMouseEvents(true); const own = cuffs; own.loadFile(path.join(__dirname, 'app', 'mouse.html')).then(() => { if (!own.isDestroyed()) own.webContents.send('mouse', 0, { warm: 1, k: tie.k }); }, () => { /* closed again already */ }); }
  else tie.do(what === 'end' ? 'drop' : what, o);
});
ipcMain.on('box', e => { e.returnValue = [world.w, world.h]; });
ipcMain.on('interactive', (_e, on) => win.setIgnoreMouseEvents(!on));
ipcMain.on('drag', () => { const c = screen.getCursorScreenPoint(); drag = { x: c.x, y: c.y, dx: c.x - world.x, dy: c.y - world.y, path: [] }; });
ipcMain.handle('drop', () => {
  if (!drag) return false; const c = screen.getCursorScreenPoint(), q = drag.path[0], dt = q ? (Date.now() - q.t) / 1000 : 0; drag = null; if (world.mode !== 'hold') return false;
  world.wins = windows.list(); world.release(dt > .03 ? (c.x - q.x) / dt : 0, dt > .03 ? (c.y - q.y) / dt : 0); save(); return world.mode === 'fall';
});
ipcMain.on('do', (_e, what, v, fast) => { if (what === 'walk') world.walk(v * world.k / .45, fast); if (what === 'rest') world.rest(v); if (what === 'room') world.room(v); });
ipcMain.on('try', (e, what) => { e.returnValue = what === 'jump' ? world.jump() : what === 'hopOff' ? world.hopOff() : false; });
ipcMain.on('size', (_e, pct) => { if (!(pct >= 70 && pct <= 130)) return; state.pct = pct; world.resize(scale()); win.webContents.send('box', [world.w, world.h]); save(); });
ipcMain.handle('autostart', (_e, toggle) => { if (process.platform !== 'win32') return false; const on = app.getLoginItemSettings().openAtLogin; if (toggle) app.setLoginItemSettings({ openAtLogin: !on }); return app.getLoginItemSettings().openAtLogin; });
ipcMain.handle('media', () => playing);
ipcMain.on('quit', () => app.quit());
// ---- the Claude button: what you type goes to the Claude Code on this PC, see claude.js
let claude = null; const bridge = () => claude ??= new Claude(e => { if (!win.isDestroyed()) win.webContents.send('claude', e); }, path.join(app.getPath('userData'), 'claude.json'));
ipcMain.handle('claude', async (_e, what, a, b) => {
  const c = bridge(); if (what === 'look') return c.look(); if (what === 'send') { c.send(a); return; } if (what === 'answer') return c.answer(a, b); if (what === 'stop') return c.stop(); if (what === 'new') return c.fresh(); if (what === 'login') return c.login();
  if (what === 'focus') return win.focus(); if (what === 'leave') return win.blur(); if (what === 'help') return shell.openExternal('https://code.claude.com/docs/en/quickstart');
  if (what === 'folder') { const r = await dialog.showOpenDialog(win, { title: 'In welchem Ordner soll sie arbeiten?', buttonLabel: 'Diesen Ordner', defaultPath: c.look().folder || app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? c.look() : c.use(r.filePaths[0]); }
});
app.on('before-quit', () => claude?.stop());
app.on('window-all-closed', () => app.quit());
