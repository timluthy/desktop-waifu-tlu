// What is playing right now (Spotify, YouTube in the browser, ...). Asks Windows itself: the same list the small player next to the volume control shows.
// Runs as a background part of the app, so a slow answer never makes her stutter. Sends { title, artist, album, app, type } or null. Nothing is stored or sent anywhere.
const send = m => process.parentPort?.postMessage(m), wait = ms => new Promise(r => setTimeout(r, ms));
function connect() {
  const koffi = require('koffi'), c = koffi.load('combase.dll'); koffi.struct('GUID', { a: 'uint32_t', b: 'uint16_t', c: 'uint16_t', d: koffi.array('uint8_t', 8) });
  const init = c.func('int32_t __stdcall RoInitialize(int t)'), factory = c.func('int32_t __stdcall RoGetActivationFactory(void *name, GUID *id, _Out_ void **out)'), make = c.func('int32_t __stdcall WindowsCreateString(str16 s, uint32_t n, _Out_ void **out)'), raw = c.func('str16 __stdcall WindowsGetStringRawBuffer(void *s, void *len)'), drop = c.func('int32_t __stdcall WindowsDeleteString(void *s)');
  const OUT = koffi.proto('int32_t __stdcall MediaOut(void *self, _Out_ void **out)'), INT = koffi.proto('int32_t __stdcall MediaInt(void *self, _Out_ int32_t *out)'), AT = koffi.proto('int32_t __stdcall MediaAt(void *self, uint32_t i, _Out_ void **out)'), QUERY = koffi.proto('int32_t __stdcall MediaQuery(void *self, GUID *id, _Out_ void **out)'), FREE = koffi.proto('uint32_t __stdcall MediaFree(void *self)');
  const guid = s => { const h = s.replace(/-/g, ''); return { a: parseInt(h.slice(0, 8), 16), b: parseInt(h.slice(8, 12), 16), c: parseInt(h.slice(12, 16), 16), d: h.slice(16).match(/../g).map(x => parseInt(x, 16)) }; };
  const method = (o, i) => koffi.decode(koffi.decode(o, 'void *'), i * 8, 'void *'); // every Windows object starts with the list of its functions
  const call = (o, i, type, ...a) => { const out = [null], hr = koffi.call(method(o, i), type, o, ...a, out); if (hr < 0) throw new Error('Windows 0x' + (hr >>> 0).toString(16)); return out[0]; };
  const get = (o, i) => call(o, i, OUT), num = (o, i) => call(o, i, INT), free = o => { if (o) koffi.call(method(o, 2), FREE, o); };
  const text = (o, i) => { const s = get(o, i); if (!s) return ''; try { return raw(s, null) || ''; } finally { drop(s); } };
  const ref = (o, i) => { const r = get(o, i); if (!r) return 0; try { return num(r, 6); } finally { free(r); } };
  const ASYNC = guid('00000036-0000-0000-c000-000000000046');
  async function done(op) { // wait for a Windows answer, at most three seconds
    let info; try { info = call(op, 0, QUERY, ASYNC); for (let i = 0; i < 100; i++) { const s = num(info, 7); if (s === 1) return get(op, 8); if (s > 1) throw new Error('Windows antwortet nicht'); await wait(30); } throw new Error('Windows antwortet zu langsam'); } finally { free(info); free(op); }
  }
  let manager;
  return async () => {
    if (!manager) {
      init(1); const name = 'Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager', h = [null], f = [null]; if (make(name, name.length, h) < 0) throw new Error('combase');
      const hr = factory(h[0], guid('2050c4ee-11a0-57de-aed7-c97c70338245'), f); drop(h[0]); if (hr < 0 || !f[0]) throw Object.assign(new Error('Medienanzeige fehlt in diesem Windows'), { final: true });
      try { manager = await done(get(f[0], 6)); } finally { free(f[0]); } if (!manager) throw new Error('kein Zugriff');
    }
    const list = get(manager, 7); let best = null;
    try {
      const n = num(list, 7);
      for (let i = 0; i < n && !best; i++) {
        let s, info, m; try {
          s = call(list, 6, AT, i); info = get(s, 9); if (!info || num(info, 7) !== 4) continue; // 4 = playing
          const app = text(s, 6); if (/desktopgirl/i.test(app)) continue; m = await done(get(s, 7)); const title = m ? text(m, 6) : ''; if (title) best = { title, artist: text(m, 9) || text(m, 8), album: text(m, 10), app, type: ref(info, 8) || ref(m, 14) };
        } catch { /* a player closed meanwhile */ } finally { free(m); free(info); free(s); }
      }
    } finally { free(list); } return best;
  };
}
async function run() {
  const fake = process.env.GIRL_MEDIA; let ask, bad = 0, last; if (!fake && process.platform !== 'win32') return; // tests hand in a pretend player
  for (;;) {
    try { ask ||= fake ? async () => JSON.parse(require('fs').readFileSync(fake, 'utf8')) : connect(); const m = await ask(), k = JSON.stringify(m); bad = 0; if (k !== last) { last = k; send(m); } }
    catch (e) { if (e.final || ++bad > 20) { console.error('Musik-Erkennung nicht verfügbar:', e.message); return; } }
    await wait(1000);
  }
}
if (process.parentPort) run(); else module.exports = { connect };
