// The open windows, front to back, in Electron's screen coordinates. Only Windows; elsewhere the list stays empty and she stands.
const { screen } = require('electron');
let api = null;
if (process.platform === 'win32') try {
  const koffi = require('koffi'), u = koffi.load('user32.dll'), d = koffi.load('dwmapi.dll'); koffi.struct('RECT', { left: 'int32', top: 'int32', right: 'int32', bottom: 'int32' });
  api = {
    top: u.func('intptr_t __stdcall GetTopWindow(intptr_t h)'), next: u.func('intptr_t __stdcall GetWindow(intptr_t h, uint32_t cmd)'), visible: u.func('int __stdcall IsWindowVisible(intptr_t h)'), iconic: u.func('int __stdcall IsIconic(intptr_t h)'),
    ex: u.func('int32_t __stdcall GetWindowLongW(intptr_t h, int i)'), pid: u.func('uint32_t __stdcall GetWindowThreadProcessId(intptr_t h, _Out_ uint32_t *pid)'), rect: u.func('int __stdcall GetWindowRect(intptr_t h, _Out_ RECT *r)'),
    cls: u.func('int __stdcall GetClassNameW(intptr_t h, _Out_ uint16_t *s, int n)'), frame: d.func('int32_t __stdcall DwmGetWindowAttribute(intptr_t h, uint32_t a, _Out_ RECT *r, uint32_t n)'), cloak: d.func('DwmGetWindowAttribute', 'int32_t', ['intptr_t', 'uint32_t', koffi.out(koffi.pointer('uint32_t')), 'uint32_t']),
  };
} catch (e) { console.error('Fenster-Erkennung nicht verfügbar:', e.message); }
const DESKTOP = new Set(['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd']), known = new Map();
function bounds(h) { // without the invisible border Windows adds around a frame
  const r = {}; if (api.frame(h, 9, r, 16) !== 0 && !api.rect(h, r)) return null; const b = screen.screenToDipRect(null, { x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top }); return { id: Number(h), ...b };
}
function usable(h) {
  if (!api.visible(h) || api.iconic(h)) return false; const ex = api.ex(h, -20); if (ex & 0x80 || ex & 0x20) return false; // tool windows and overlays that let clicks through
  const c = [0]; if (api.cloak(h, 14, c, 4) === 0 && c[0]) return false; // hidden store apps, other virtual desktops
  let k = known.get(Number(h)); if (!k) { const p = [0], b = new Uint16Array(64); api.pid(h, p); const n = api.cls(h, b, 64); k = { own: p[0] === process.pid, shell: DESKTOP.has(String.fromCharCode(...b.slice(0, n))) }; if (known.size > 500) known.clear(); known.set(Number(h), k); } return !k.own && !k.shell;
}
function list() { if (!api) return []; const out = []; try { for (let h = api.top(0), i = 0; h && i < 2000; h = api.next(h, 2), i++) if (usable(h)) { const b = bounds(h); if (b && b.width > 60 && b.height > 40) out.push(b); } } catch { /* a window closed meanwhile */ } return out; }
/** fresh position of one window, cheap enough for every frame */
function one(id) { if (!api) return null; try { return usable(id) ? bounds(id) : null; } catch { return null; } }
// tests on other systems hand in a list of pretend windows
const fake = process.env.GIRL_WINDOWS, read = () => { try { return JSON.parse(require('fs').readFileSync(fake, 'utf8')); } catch { return []; } };
module.exports = fake ? { list: read, one: id => read().find(w => w.id === id) || null, ready: () => true } : { list, one, ready: () => !!api };
