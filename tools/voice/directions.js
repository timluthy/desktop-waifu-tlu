// How the voice says every line: its stage direction in script.txt and, where needed, a different spelling.
const fs = require('fs'), path = require('path'), { LINES, ALL_LINES } = require('../../app/lines.js'), { MOOD } = require('../../app/moods.js');
const WHO = 'A young adult woman with a bright, cute anime heroine voice, pronouncing German clearly. ';
const SCRIPT = Object.fromEntries(fs.readFileSync(path.join(__dirname, 'script.txt'), 'utf8').split('\n').filter(Boolean).map(l => l.split(' => ')));

/** spelling for the voice: Japanese cries in Japanese letters, so that they are cried out and not read; Baka the way a German would write it */
const SAY = [[/Baka!/g, 'Backa!'], [/Juhu([,!])/g, 'Juhuu$1'], [/Huhu!/g, 'Hu-huuu!'], [/Kyaa!/g, 'きゃあっ！'], [/Ehehe!/g, 'えへへ！'], [/Yatta!/g, 'やったー！'], [/Ganbatte!/g, 'がんばって！'], [/Nya, nya!/g, 'にゃー、にゃー！'], [/Nya!/g, 'にゃー！'], [/Hihi/g, 'Hihihi'], [/Baddie/g, 'Bäddi'], [/^(Uaah!|Uaah,|Huaa,)/, 'ふぁああ…'], [/Waaah/g, 'Waaaaah'], [/Boop!/, 'Buup!'], [/Mommy/g, 'Mommi']];
const say = t => SAY.reduce((s, [a, b]) => s.replace(a, b), t);
for (const t of ALL_LINES) if (!SCRIPT[t]) throw new Error('Regie fehlt: ' + t);
/** lines that are heard often: they get two recordings, so that she does not always sound the same */
const OFTEN = Object.keys(LINES).filter(k => /^(on[A-Z]|mute|cop[A-Z]|poke|pat|lift|fast|dizzy|hold|bump|drop|sulk|forgive|sit|stand|fall|gone|ride|tight|peek|found|wake)/.test(k)).flatMap(k => LINES[k]);
module.exports = { MOOD, say, OFTEN, ALL_LINES };
// node directions.js [speaker]: the jobs for speak.py, long lines first
if (require.main === module) console.log(JSON.stringify(ALL_LINES.map(t => ({ text: t, say: say(t), mood: MOOD[t], how: WHO + SCRIPT[t], speaker: process.argv[2] || 'ono_anna' })).sort((a, b) => b.say.length - a.say.length)));
