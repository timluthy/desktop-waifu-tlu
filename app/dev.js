// The Claude button: press it, type what should be done, and the Claude Code on this PC does it (claude.js). She wears the hoodie meanwhile, types along on her laptop, asks you before anything is changed and tells you when it is done.
// Everything that comes from Claude is shown as plain text, never as HTML.
window.makeDev = ({ S, p, D, V, HEAD, me, stage, line, act, busy, sfx, stars, dress, label, store, cop, wake, clamp, pick, rnd, now }) => {
const $ = q => document.querySelector(q), box = $('#dev'), knob = $('#claude'), log = $('#dev .log'), doing = $('#dev .doing'), may = $('#dev .may'), form = $('#dev form'), field = $('#dev textarea'), go = $('#dev .go'), dir = $('#dev .dir');
const C = { open: false, work: false, asks: [], folder: '', found: true, talk: false, used: false, own: false, wait: '', el: null, text: '', late: 0, saidAt: -99, hide: !store.get('claudeKnopf', true), offAt: 0 };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, button = (l, f, cls) => { const b = el('button', cls, l); b.type = 'button'; b.onclick = f; return b; };

// ---- the answer: a little Markdown (paragraphs, lists, code, bold)
function words(to, s) { for (const x of s.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/)) { if (/^`.+`$/.test(x)) to.append(el('code', '', x.slice(1, -1))); else if (/^\*\*.+\*\*$/.test(x)) to.append(el('b', '', x.slice(2, -2))); else if (x) to.append(x.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, b) => a === b ? a : `${a} (${b})`)); } return to; }
function paint(to, text) {
  to.replaceChildren(); text.split(/^ *```.*$/m).forEach((part, i) => {
    if (i % 2) return void to.append(el('pre', '', part.replace(/^\n|\n$/g, ''))); let par = null;
    for (const l of part.split('\n')) { const h = l.match(/^#{1,6} +(.*)/), li = l.match(/^(\s*)(?:[-*]|(\d+[.)])) +(.*)/); if (!l.trim()) par = null; else if (h) { to.append(el('b', 'h', h[1].replace(/\*\*/g, ''))); par = null; } else if (li) { const e = el('div', 'li'); e.style.marginLeft = Math.min(3, li[1].length / 2) * 12 + 'px'; e.append(el('i', '', li[2] || '•')); e.append(words(el('span'), li[3])); to.append(e); par = null; } else { if (par) par.append(' '); else to.append(par = el('p')); words(par, l.trim()); } }
  });
}
const bottom = () => { log.scrollTop = log.scrollHeight; };
function add(cls, text) { const e = el('div', cls); if (text !== undefined) e.textContent = text; log.append(e); while (log.childElementCount > 60) log.firstChild.remove(); bottom(); return e; }
function told(t) { C.text += t; if (!C.el) C.el = add('she'); if (!C.soon) C.soon = requestAnimationFrame(() => { C.soon = 0; const low = log.scrollHeight - log.scrollTop - log.clientHeight < 40; if (C.el) paint(C.el, C.text); if (low) bottom(); }); }
const done = () => { if (C.el) paint(C.el, C.text); C.el = null; C.text = ''; };

// ---- the panel
function show() {
  const q = C.asks[0]; box.classList.toggle('on', C.open); box.classList.toggle('asks', !!q); $('#bubble').classList.toggle('over', C.open); knob.hidden = C.open || C.hide && !C.work; knob.classList.toggle('work', C.work && !q); knob.classList.toggle('ask', !!q && !C.open);
  dir.lastChild.textContent = C.folder ? C.folder.split(/[\\/]/).filter(Boolean).pop() || C.folder : 'Ordner wählen'; dir.title = C.folder; $('#dev .new').hidden = !C.talk || C.work; dir.disabled = C.work; log.hidden = !log.childElementCount; doing.hidden = !C.work || !!q; go.className = 'go' + (C.work && !q && !field.value.trim() ? ' stop' : ''); go.setAttribute('aria-label', go.className === 'go' ? 'Abschicken' : 'Stopp'); go.title = go.getAttribute('aria-label');
  field.placeholder = q ? 'Was soll ich anders machen?' : C.work ? 'Ich arbeite gerade' : C.talk ? 'Und jetzt?' : 'Was soll ich machen?'; place();
}
function grow() { field.style.height = 'auto'; field.style.height = Math.min(110, field.scrollHeight) + 'px'; show(); }
/** beside her and in front of her legs, but never off the screen */
function place() {
  const q = S.place; if (!q) return; const W = me.offsetWidth, H = me.offsetHeight, l = Math.max(0, q.left), r = Math.min(W, q.right), t = Math.max(0, q.top), b = Math.min(H, q.bottom), h = stage.offsetHeight, k = q.s || 1, Y = y => HEAD + h * ((V.seat - V.y) / V.h + (y - V.seat) / V.h * k), X = x => W * .503 + (x - 515) / V.w * W * k, put = (e, x, y) => { const s = `translate(${Math.round(x)}px,${Math.round(y)}px)`; if (e.style.transform !== s) e.style.transform = s; };
  if (!knob.hidden) { const x = X(790), side = x + 44 > r ? X(240) - 40 : x; put(knob, clamp(side, l + 4, Math.max(l + 4, r - 44)), clamp(Y(560), t + 4, Math.max(t + 4, b - 44))); }
  if (C.open) { const w = Math.min(330, r - l - 8), top = Y(672), room = Math.max(C.asks.length ? 330 : 280, b - top - 6), most = Math.min(b - t - 8, room); box.style.width = w + 'px'; box.style.maxHeight = most + 'px'; const y = clamp(top, t + 4, Math.max(t + 4, b - box.offsetHeight - 4)); put(box, clamp(W * .503 - w / 2, l + 4, Math.max(l + 4, r - w - 4)), y); me.style.setProperty('--panel', Math.round(y) + 'px'); }
}
const note = (text, ...buttons) => { C.note?.remove(); C.note = null; if (!text && !buttons.length) return; const e = C.note = add('note', text); if (buttons.length) { const q = el('div', 'q'); q.append(...buttons); e.append(q); } show(); bottom(); };
function learn(i) { if (!i) return; C.found = i.found; C.folder = i.folder; C.talk = i.talk; show(); }
const dismiss = () => note('');
function none() { line('devNone'); note('Du brauchst Claude Code und ein Claude-Konto. Einmal installieren, einmal anmelden, fertig.', button('Zeig mir wie', () => D.claude('help')), button('Nochmal suchen', async () => { dismiss(); learn(await D.claude('look')); if (C.found) { sfx('bling'); ready(); } else none(); })); }
function folder() { line('devFolder'); note('In diesem Ordner darf ich lesen. Bevor ich etwas ändere, frage ich dich.', button('Ordner wählen', choose)); }
async function choose() { const was = C.folder; learn(await D.claude('folder')); D.claude('focus'); if (!C.folder) return; dismiss(); if (was && was !== C.folder) log.replaceChildren(); show(); const w = C.wait; C.wait = ''; if (w) send(w); else { ready(); } }
const ready = () => { line(C.used || log.childElementCount ? 'devAsk' : 'devOn', { feel: 'happy' }); field.focus(); };
async function open(quiet) { // quiet: she opens it herself because she has a question or an answer; then the keyboard stays where it is
  if (C.open) return; C.open = true; C.own = false; C.offAt = 0; wake(true); D.rest(false); if (S.cop && cop.C.game) cop.stop(); D.room?.(340); dress(); label(); show(); bottom(); if (quiet) return;
  D.claude('focus'); field.focus(); learn(await D.claude('look')); if (C.asks.length) return; if (C.work) return; if (!C.found) return none(); if (!C.folder) return folder(); dismiss(); ready();
}
function close() { if (!C.open) return; C.open = false; field.blur(); D.claude('leave'); show(); if (!C.work) { C.offAt = now() + (C.used ? 3.2 : .4); if (C.used) line('devOff', { feel: 'love' }); C.used = false; } }
async function send(text) {
  text = text.trim(); if (!text) return; const q = C.asks[0]; if (q) { field.value = ''; grow(); done(); add('you', text); return reply({ say: text }); } if (C.work) return line('devBusy');
  if (!C.found) learn(await D.claude('look')); if (!C.found) return none(); if (!C.folder) { C.wait = text; field.value = ''; grow(); return folder(); }
  dismiss(); done(); add('you', text); field.value = ''; C.work = C.used = true; C.late = now() + rnd(40, 70); doing.lastChild.textContent = 'Ich denke nach'; grow(); line('devGo', { feel: 'nod' }); D.claude('send', text);
}

// ---- her questions: yes or no, and always with the exact command or change
function reply(v) { const q = C.asks.shift(); if (!q) return; D.claude('answer', q.id, v); ask(); if (!C.asks.length && now() - (C.saidAt || 0) > 4) line(v && (v.yes || v.pick) ? 'devYes' : 'devNo'); show(); }
function ask() {
  const q = C.asks[0]; may.replaceChildren(); may.hidden = !q; if (!q) return show(); may.append(el('b', '', q.title)); if (q.note) may.append(el('div', 'small', q.note)); const row = el('div', 'q'); if (q.code) { const e = el('pre'); for (const l of q.code.split('\n')) e.append(el('span', l.startsWith('+ ') ? 'plus' : l.startsWith('- ') ? 'minus' : '', l + '\n')); may.append(e); }
  if (q.k === 'may') { row.append(button('Ja', () => reply({ yes: true }))); if (q.all) row.append(button('Ja, alle Dateien', () => reply({ yes: true, all: true }))); row.append(button('Nein', () => reply(null), 'no')); }
  else if (q.multi) { const on = new Set(); row.classList.add('list'); for (const o of q.options) row.append(choice(o, b => { on[on.has(o.label) ? 'delete' : 'add'](o.label); b.classList.toggle('on', on.has(o.label)); b.setAttribute('aria-pressed', on.has(o.label)); })); row.append(button('Fertig', () => { if (on.size) reply({ pick: [...on].join(', ') }); })); }
  else { row.classList.add('list'); for (const o of q.options) row.append(choice(o, () => reply({ pick: o.label }))); }
  may.append(row); show();
}
function choice(o, f) { const b = button('', () => f(b), 'pick'); b.append(el('b', '', o.label)); if (o.note) b.append(el('span', '', o.note)); return b; }

// ---- what claude.js reports
function heard(e) {
  if (e.k === 'start') C.work = true; if (e.k === 'block') { if (C.text) told('\n\n'); } if (e.k === 'text') told(e.t); if (e.k === 'do') { doing.lastChild.textContent = e.t; if (C.text) told('\n\n'); }
  if (e.k === 'may' || e.k === 'pick') { C.asks.push(e); if (C.asks.length === 1) { ask(); if (!C.open) open(true); if (!(now() - C.saidAt < 14)) { C.saidAt = now(); act(null); line(e.k === 'may' ? 'devMay' : 'devPick'); } else sfx('pop'); } }
  if (e.k === 'gone') { const first = C.asks[0]?.id === e.id; C.asks = C.asks.filter(q => q.id !== e.id); if (first) ask(); }
  if (e.k === 'end') {
    C.work = false; C.asks = []; ask(); if (e.t && e.how === 'done') told(e.t); done(); C.talk = true; if (S.act?.k === 'type') act(null); if (!C.open) open(true);
    if (e.how === 'done') { line('devDone', { feel: 'happy' }); stars(5); } if (e.how === 'stop') { line('devStop'); note('Gestoppt.'); }
    if (e.how === 'fail') { line('devFail'); note(nice(e.t)); } if (e.how === 'none') { C.found = false; none(); } if (e.how === 'folder') { C.folder = ''; folder(); }
    if (e.how === 'login') { line('devLogin'); note('Es öffnet sich ein Fenster von Claude Code und dein Browser. Danach schreibst du mir einfach nochmal.', button('Anmelden', async () => { if (!await D.claude('login')) note('Öffne ein Terminal und tippe: claude auth login'); })); }
  }
  show();
}
const nice = t => { t = (t || '').trim(); return /limit/i.test(t) && /reach|hit|reset|usage/i.test(t) ? 'Dein Claude-Limit ist gerade aufgebraucht.\n' + t : /unknown option/i.test(t) ? 'Dein Claude Code ist wohl zu alt. Öffne ein Terminal und tippe: claude update\n' + t : /ENOTFOUND|ECONN|network|fetch failed|unable to connect/i.test(t) ? 'Ich komme gerade nicht ins Internet.\n' + t : t.length > 900 ? t.slice(0, 900) + '…' : t || 'Ich weiß leider nicht, warum.'; };
D.onClaude?.(heard);

// ---- clicks and keys
knob.onclick = () => { S.lastActive = now(); C.open ? close() : open(); };
$('#dev .x').onclick = close; dir.onclick = choose; $('#dev .new').onclick = () => { D.claude('new'); log.replaceChildren(); C.note = null; C.talk = false; show(); line('devNew'); field.focus(); };
form.onsubmit = e => { e.preventDefault(); if (go.classList.contains('stop')) D.claude('stop'); else send(field.value); };
field.oninput = grow; field.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (field.value.trim()) send(field.value); } if (e.key === 'Escape') { e.stopPropagation(); close(); } };
D.claude?.('look').then(learn); show();

/** every picture: the laptop while she works, now and then a word */
function step(t, dt) {
  const can = C.work && !C.asks.length && !S.held && !S.sleep && !S.tp && /stand|sit|float/.test(S.mode); if (can && !S.act && !S.fk && !busy()) act('type'); if (!can && S.act?.k === 'type') act(null); p.laptop = clamp(p.laptop + (S.act?.k === 'type' && t - S.act.t0 > .12 ? dt / .3 : -dt / .2), 0, 1);
  if (C.work && !C.asks.length && t > C.late) { C.late = t + rnd(70, 130); if (!busy() && !S.held && !S.sleep) line('devWork'); } if (C.offAt && t > C.offAt && !busy()) { C.offAt = 0; dress(); label(); }
  place();
}
/** she is with you at the panel or at work: no strolls, no chatter, no nap */
const engaged = () => C.open || C.work, wears = () => !C.own && (engaged() || !!C.offAt);
return { C, open, close, step, engaged, wears, send, heard, toggleKnob: () => { C.hide = !C.hide; store.set('claudeKnopf', !C.hide); show(); }, over: e => !!e?.closest('#dev,#claude') };
};
