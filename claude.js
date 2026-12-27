// The bridge to Claude Code: starts the program that is installed on this PC, in a folder you chose, and tells the page what happens. It uses Anthropic's own kit (vendor/claude-agent-sdk, fetched by tools/sdk.js).
// She never sees or stores a login: that is a matter between you and Claude Code. Nothing here runs before you send the first text.
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const WIN = process.platform === 'win32', HOME = os.homedir(), is = (p, k = 'isFile') => { try { return fs.statSync(p)[k](); } catch { return false; } };
const HOUSE = 'Your answers appear in a small speech panel next to an anime figure on the desktop. Write in the language the person uses, short, friendly and in plain words, without tables. At the end say in one to three sentences what you did or found out.';

/** the program itself. npm only puts a claude.cmd into the path, the real one lies next to it */
function find() {
  const env = process.env; if (env.GIRL_CLAUDE) return is(env.GIRL_CLAUDE) ? env.GIRL_CLAUDE : null;
  const dirs = [path.join(HOME, '.local', 'bin'), ...(env.PATH || '').split(path.delimiter).filter(d => path.isAbsolute(d)), ...(WIN ? [env.APPDATA && path.join(env.APPDATA, 'npm'), env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links')] : ['/opt/homebrew/bin', '/usr/local/bin'])].filter(Boolean);
  for (const d of dirs) {
    const f = path.join(d, WIN ? 'claude.exe' : 'claude'); if (is(f)) { const r = fs.realpathSync(f); return /\.[cm]?js$/.test(r) ? r : f; }
    if (WIN && is(path.join(d, 'claude.cmd'))) try { const at = path.join(d, 'node_modules', '@anthropic-ai', 'claude-code'), b = JSON.parse(fs.readFileSync(path.join(at, 'package.json'), 'utf8')).bin, n = path.join(at, typeof b === 'string' ? b : b.claude); if (is(n)) return n; } catch { /* half removed */ }
  }
  return null;
}
/** settings in the folder or above it that can start programs without a question */
function strange(folder) {
  const out = []; for (let d = path.resolve(folder), up; ; d = up) { if (d !== HOME) for (const n of ['.claude/settings.json', '.claude/settings.local.json', '.mcp.json']) if (is(path.join(d, n))) out.push(path.join(d, n)); up = path.dirname(d); if (up === d) return out; }
}
const short = (s, n = 70) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const lines = (s, sign) => String(s ?? '').split('\n').map(l => sign + l).join('\n');

class Claude {
  constructor(tell, keep = null) { this.tell = tell; this.keep = keep; this.folder = ''; this.trusted = []; this.session = null; this.job = null; this.n = 0; if (keep) try { const s = JSON.parse(fs.readFileSync(keep, 'utf8')); this.folder = s.folder || ''; this.trusted = s.trusted || []; } catch { /* first time */ } }
  save() { if (this.keep) try { fs.writeFileSync(this.keep, JSON.stringify({ folder: this.folder, trusted: this.trusted })); } catch { /* then she asks again next time */ } }
  look() { return { found: !!find(), folder: is(this.folder, 'isDirectory') ? this.folder : '', busy: !!this.job, talk: !!this.session }; }
  use(folder) { if (folder !== this.folder) { this.folder = folder; this.session = null; this.save(); } return this.look(); }
  fresh() { if (!this.job) this.session = null; }
  stop() { const j = this.job; if (!j) return; j.stopped = true; for (const f of [...j.asks.values()]) f(null); j.stop.abort(); }

  // ---- questions to you: nothing happens until you have clicked
  ask(job, what, signal) {
    if (job.stopped || signal?.aborted) return Promise.resolve(null); const id = ++this.n;
    return new Promise(done => { const end = v => { if (!job.asks.delete(id)) return; signal?.removeEventListener('abort', gone); done(v); }, gone = () => { this.tell({ k: 'gone', id }); end(null); }; job.asks.set(id, end); signal?.addEventListener('abort', gone); this.tell({ ...what, id }); });
  }
  /** v: { yes, all, say, pick } */
  answer(id, v) { this.job?.asks.get(id)?.(v && typeof v === 'object' ? v : null); }
  async may(job, tool, input, o) {
    const no = v => ({ behavior: 'deny', message: v?.say ? 'The person did not allow this and says: ' + v.say : 'The person said no. Do not try it another way, ask what to do instead.' });
    if (tool === 'AskUserQuestion' && Array.isArray(input.questions)) {
      const answers = {}; for (const q of input.questions) { const v = await this.ask(job, { k: 'pick', title: q.question, options: (q.options || []).map(a => ({ label: a.label, note: a.description || '' })), multi: !!q.multiSelect }, o.signal); if (!v || !v.pick && !v.say) return no(v); answers[q.question] = v.pick || v.say; }
      return { behavior: 'allow', updatedInput: { ...input, answers } };
    }
    const all = /^(Write|Edit|NotebookEdit)$/.test(tool) && o.suggestions?.find(s => s.type === 'setMode' && s.mode === 'acceptEdits'), v = await this.ask(job, { k: 'may', ...this.about(tool, input, o), all: !!all }, o.signal);
    return v?.yes ? { behavior: 'allow', updatedInput: input, ...(v.all && all ? { updatedPermissions: [{ ...all, destination: 'session' }] } : {}) } : no(v);
  }
  name(f) { const r = path.relative(this.folder, path.resolve(this.folder, String(f ?? ''))); return !r ? '.' : r.startsWith('..') || path.isAbsolute(r) ? String(f) : r; }
  /** what exactly she wants to do. The whole command and the whole change are shown, never only a summary */
  about(tool, i, o = {}) {
    const q = { title: 'Darf ich das machen?', note: tool, code: JSON.stringify(i, null, 1) }, f = i.file_path || i.notebook_path;
    if (tool === 'Bash' || tool === 'PowerShell') Object.assign(q, { title: 'Darf ich diesen Befehl ausführen?', note: i.description || '', code: i.command });
    else if (tool === 'Write') Object.assign(q, { title: is(path.resolve(this.folder, f)) ? 'Darf ich diese Datei überschreiben?' : 'Darf ich diese Datei anlegen?', note: this.name(f), code: i.content });
    else if (tool === 'Edit') Object.assign(q, { title: 'Darf ich diese Datei ändern?', note: this.name(f) + (i.replace_all ? ' (alle Stellen)' : ''), code: lines(i.old_string, '- ') + '\n' + lines(i.new_string, '+ ') });
    else if (tool === 'NotebookEdit') Object.assign(q, { title: 'Darf ich diese Datei ändern?', note: this.name(f) });
    else if (tool === 'Read' || tool === 'Glob' || tool === 'Grep') Object.assign(q, { title: 'Darf ich hier nachsehen?', note: '', code: f || [i.pattern, i.path].filter(Boolean).join('\n') });
    else if (tool === 'WebFetch') Object.assign(q, { title: 'Darf ich diese Internetseite lesen?', note: '', code: i.url }); else if (tool === 'WebSearch') Object.assign(q, { title: 'Darf ich das im Internet suchen?', note: '', code: i.query });
    else if (tool === 'ExitPlanMode' && i.plan) Object.assign(q, { title: 'Das ist mein Plan. Soll ich loslegen?', note: '', code: i.plan });
    if (o.blockedPath) q.note = [q.note, 'Achtung, das liegt außerhalb von deinem Ordner: ' + o.blockedPath].filter(Boolean).join('\n'); q.code = String(q.code ?? ''); return q;
  }
  doing(tool, i = {}) {
    const f = this.name(i.file_path || i.notebook_path); if (tool === 'Bash' || tool === 'PowerShell') return 'Ich führe aus: ' + short(i.description || i.command); if (tool === 'Read') return 'Ich lese ' + short(f, 50); if (/^(Write|Edit|MultiEdit|NotebookEdit)$/.test(tool)) return 'Ich schreibe ' + short(f, 50);
    if (tool === 'Glob' || tool === 'Grep') return 'Ich suche ' + short(i.pattern, 50); if (tool === 'WebSearch') return 'Ich suche im Internet: ' + short(i.query, 50); if (tool === 'WebFetch') return 'Ich lese ' + short(i.url, 50); if (tool === 'Task' || tool === 'Agent') return 'Ich hole mir Hilfe: ' + short(i.description, 50); if (/^(Todo|Task)/.test(tool)) return 'Ich plane'; return tool === 'AskUserQuestion' || tool === 'ExitPlanMode' ? '' : 'Ich benutze ' + short(tool.replace(/^mcp__/, '').replace(/__/g, ': '), 50);
  }

  // ---- one task, from the text to the answer
  async send(text) {
    if (this.job || !String(text).trim()) return; const exe = find(), end = o => { this.job = null; this.tell({ k: 'end', ...o }); };
    if (!exe) return end({ how: 'none' }); if (!is(this.folder, 'isDirectory')) return end({ how: 'folder' });
    const job = this.job = { stop: new AbortController(), asks: new Map(), err: '', words: false }; this.tell({ k: 'start' }); let out = null;
    try {
      const odd = strange(this.folder), known = JSON.stringify([this.folder, ...odd]); let settings = ['user', 'project', 'local'];
      if (odd.length && !this.trusted.includes(known)) { const v = await this.ask(job, { k: 'may', title: 'Vertraust du diesem Ordner?', note: 'Hier liegen eigene Claude-Einstellungen. Die können Programme starten, ohne zu fragen. Bei „Nein“ arbeite ich ohne sie.', code: odd.join('\n') }); if (v?.yes) { this.trusted.push(known); this.save(); } else settings = ['user']; }
      if (job.stopped) return end({ how: 'stop' });
      const { query } = await import(pathToFileURL(path.join(__dirname, 'vendor', 'claude-agent-sdk', 'sdk.mjs')).href);
      const run = query({ prompt: String(text), options: { cwd: this.folder, pathToClaudeCodeExecutable: exe, ...(this.session ? { resume: this.session } : {}), permissionMode: 'default', settingSources: settings, includePartialMessages: true, abortController: job.stop, systemPrompt: { type: 'preset', preset: 'claude_code', append: HOUSE }, canUseTool: (t, i, o) => this.may(job, t, i, o), stderr: d => { job.err = (job.err + d).slice(-1500); } } });
      for await (const m of run) {
        if (m.type === 'stream_event' && !m.parent_tool_use_id) { const e = m.event; if (e.type === 'content_block_start' && e.content_block.type === 'text') this.tell({ k: 'block' }); if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') { job.words = true; this.tell({ k: 'text', t: e.delta.text }); } }
        if (m.type === 'system' && m.subtype === 'api_retry') { if (m.error === 'authentication_failed' && m.attempt > 1) { out = { how: 'login' }; job.stop.abort(); break; } this.tell({ k: 'do', t: `Claude antwortet gerade nicht, ich versuche es nochmal (${m.attempt} von ${m.max_retries})` }); }
        if (m.type === 'assistant') { if (m.error) job.error = m.error; for (const b of m.message.content) if (b.type === 'tool_use') { const t = this.doing(b.name, b.input); if (t) this.tell({ k: 'do', t }); } }
        if (m.type === 'result') { this.session = m.session_id || this.session; const bad = m.is_error || m.subtype !== 'success'; out = { how: bad ? 'fail' : 'done', t: bad ? m.result || (m.errors || []).join('\n') : job.words ? '' : m.result }; if (bad && (/^(authentication_failed|oauth_org_not_allowed)$/.test(job.error) || /\/login|not logged in/i.test(out.t))) out = { how: 'login' }; }
      }
      out ??= { how: 'fail', t: job.err || 'Claude Code hat aufgehört, ohne zu antworten.' };
    } catch (e) { if (!out) { const t = e.message.includes(job.err.trim()) ? e.message : e.message + '\n' + job.err.trim(); if (/no conversation found/i.test(t)) this.session = null; out = /\/login|not logged in/i.test(t) ? { how: 'login' } : { how: 'fail', t }; } }
    for (const f of [...job.asks.values()]) f(null); end(job.stopped ? { how: 'stop' } : out);
  }
  /** a terminal in which Claude Code itself does the login, in your own browser */
  login() {
    const exe = find(); if (!exe || !WIN) return false; const n = path.basename(exe); // started from its own folder, so blanks and signs in the path do not matter
    spawn('cmd.exe', ['/d', '/s', '/c', `"start "Claude" cmd /d /k ${/\.[cm]?js$/.test(n) ? 'node ' : ''}.\\${n} auth login"`], { windowsVerbatimArguments: true, detached: true, stdio: 'ignore', cwd: path.dirname(exe) }).unref(); return true;
  }
}
module.exports = { Claude, find, strange };
