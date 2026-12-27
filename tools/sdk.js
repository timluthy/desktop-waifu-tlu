// Fetches the one file the Claude button needs from Anthropic's Claude Agent SDK (npm) into vendor/. It is not part of this repository because it belongs to Anthropic. The large program inside the kit is left out: she uses the Claude Code you have installed.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const VERSION = '0.3.358', SUM = '2ae20325f105ad00ddf77c17b51af57fcdcff5ebac2f736945bdc94173d90896', to = path.join(__dirname, '..', 'vendor', 'claude-agent-sdk'), mark = path.join(to, 'version.txt');
if (!fs.existsSync(mark) || fs.readFileSync(mark, 'utf8') !== VERSION) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdk-')), win = process.platform === 'win32'; execFileSync(win ? 'npm.cmd' : 'npm', ['pack', '--silent', '@anthropic-ai/claude-agent-sdk@' + VERSION], { cwd: tmp, stdio: ['ignore', 'ignore', 'inherit'], shell: win });
  const tgz = fs.readdirSync(tmp).find(f => f.endsWith('.tgz')); execFileSync('tar', ['-xzf', tgz, 'package/sdk.mjs', 'package/LICENSE.md', 'package/README.md'], { cwd: tmp }); const sdk = path.join(tmp, 'package', 'sdk.mjs'), sum = crypto.createHash('sha256').update(fs.readFileSync(sdk)).digest('hex'); if (sum !== SUM) throw new Error('Das Claude-Paket ist nicht das erwartete: ' + sum);
  fs.mkdirSync(to, { recursive: true }); for (const f of ['sdk.mjs', 'LICENSE.md', 'README.md']) fs.copyFileSync(path.join(tmp, 'package', f), path.join(to, f)); fs.writeFileSync(mark, VERSION); fs.rmSync(tmp, { recursive: true });
}
