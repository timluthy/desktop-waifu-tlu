// The feeling of every line. The voice was recorded with it (tools/voice), and her face shows it while she speaks (girl.js)
const MOOD = (({ LINES, ASK, MEMORY, ALL_LINES }) => {
/** in the order of lines.js */
const BY_KEY = {
  first: 'happy', morning: 'yawn cheer happy sleepy happy', day: 'happy thrill happy happy happy', evening: 'warm warm happy happy', night: 'wow warm whisper', back: 'happy happy pout',
  poke: 'shriek shriek nervous tease tease confused giggle curious shriek happy pout happy tease happy tease scold', poke2: 'tsun tease pout pout giggle giggle scold', sulk: 'tsun pout pout pout', sulking: 'pout pout scold scold pout', forgive: 'warm giggle warm',
  pat: 'giggle cat shy tsun touched pout giggle touched happy touched touched happy tease tease', lift: 'shriek happy nervous tease scream wow curious thrill nervous nervous scream', fast: 'shriek nervous nervous thrill', dizzy: 'dizzy dizzy dizzy', hold: 'tsun pout nervous tease',
  bump: 'shriek ouch thrill thrill ouch', drop: 'relief wow happy calm proud wow', wake: 'confused sleepy pout happy yawn sleepy', sleep: 'sleepy sleepy sleepy yawn',
  idle: 'proud tease calm shy proud cheer calm tease crushed wonder wow crushed tease whisper warm cheer curious happy warm sing wonder wow tease bored giggle wonder proud warm warm wow', late: 'warm sleepy yawn',
  chat: 'thrill happy proud whisper calm warm happy shy tease giggle curious fact fact fact fact fact whisper love pout happy tease proud warm proud confused fact fact fact', joke: 'joke', nice: 'love love whisper cheer love proud love cheer warm warm',
  timerSet: 'cheer happy', timerDone: 'cheer cheer', game: 'thrill happy thrill', win: 'proud giggle proud proud', lose: 'pout crushed crushed cheer', draw: 'giggle giggle', ignored: 'sad sad', quiet: 'whisper', loud: 'happy',
  sit: 'calm curious wow happy proud shy happy', stand: 'relief happy proud happy relief happy', fall: 'scream shriek thrill scream', gone: 'scold confused crushed shriek', ride: 'thrill thrill confused thrill', tight: 'nervous nervous', peek: 'giggle whisper giggle whisper', found: 'crushed shriek',
  walk: 'happy sing curious happy', wave: 'happy happy happy happy', stretch: 'yawn relief', sneeze: 'shy giggle', hum: 'sing sing hum', dance: 'thrill happy sing', cat: 'cat cat cat', shy: 'shy shy shy', tsun: 'tsun tsun tsun',
  monday: 'cheer', friday: 'thrill', weekend: 'thrill', xmas: 'love curious wow', advent: 'thrill', newyear: 'cheer', silvester: 'thrill', halloween: 'spooky', valentine: 'love', lunch: 'happy pout',
  musicOn: 'thrill happy cheer happy wow thrill curious curious', musicNext: 'happy happy wow thrill wonder giggle happy', musicOff: 'pout crushed relief crushed sad', musicMid: 'thrill sing giggle warm cheer love relief proud',
  videoOn: 'curious tease thrill whisper happy curious', videoNext: 'thrill tease wow happy', videoOff: 'pout tease curious sad', videoMid: 'giggle confused proud wow tease warm',
  songAnime: 'thrill thrill thrill', songSad: 'warm sad sad', songXmas: 'happy calm love', songCalm: 'calm warm calm', songLoud: 'wow cheer thrill', songTrick: 'scold crushed', clipCat: 'love happy', clipGame: 'curious scream proud', clipScary: 'nervous nervous', clipLearn: 'curious wonder', clipFood: 'wow crushed', clipAnime: 'thrill thrill',
  flirt: 'flirt shy flirt flirt flirt flirt flirt giggle flirt tease tease flirt tease', kiss: 'love happy', onHead: 'happy touched love', onHair: 'scold proud tease', onCheek: 'shy shy tsun', onNose: 'giggle shy tease', onEye: 'ouch scold', onMouth: 'scold pout', onHand: 'love warm happy shy', onArm: 'giggle curious giggle',
  onBow: 'tsun scold scold', onBelly: 'giggle giggle shy', onSkirt: 'tsun tsun scold', onLegs: 'scold tsun', onShoes: 'nervous proud giggle', onLove: 'love love love', onAgain: 'scold scold warm',
  muteOff: 'ouch relief pout',
  copOn: 'cop cop cop', copOff: 'warm copFlirt', copFun: 'cop copFlirt tease proud mean shy cop cop cop flirt copFlirt boss boss mean mean boss copFlirt', copGood: 'copFlirt copFlirt copFlirt', copTwirl: 'mean proud giggle whisper mean mean mean', copChase: 'cop cop', copCatch: 'mean cop copFlirt', copUp: 'cop', copLost: 'cop', copLift: 'scold copFlirt', copPat: 'copFlirt happy', copPoke: 'cop tease cop',
  copSilent: 'cop', copNice: 'cop', copYou: 'copFlirt', copNone: 'cop', copBoss: 'cop', copBossYes: 'copFlirt', copBossNo: 'cop', copMiss1: 'copFlirt', copMissYes: 'shy', copMissNo: 'cop', copCount: 'cop', copHalf: 'tease', copOne: 'mean', copCame: 'copFlirt proud', bye: 'happy love',
  copThrone: 'cop proud boss', copReign: 'mean boss copFlirt', copRise: 'cop', copShades: 'proud boss', copRules: 'proud mean boss', copStill: 'cop', copWait: 'copFlirt', copEyes: 'cop', copHead: 'tsun', copSay: 'boss', copSayYes: 'copFlirt', copDone: 'copFlirt proud copFlirt', copYellow: 'cop cop', copRed: 'mean cop', copFive: 'thrill',
  look: 'proud wow happy', lookBack: 'warm giggle', copLook: 'copFlirt proud',
  copSnap: 'mean mean copFlirt', copSelf: 'mean mean', copKey: 'tease copFlirt', copKeyYes: 'pout copFlirt', copKeyNo: 'mean giggle', copMercy: 'warm copFlirt', copPetFree: 'giggle giggle', copShake: 'proud mean', copEscape: 'scold confused', copThrow: 'thrill mean', copHit: 'proud cop', copMiss: 'tsun scold pout', copBait: 'tease tease', copTrap: 'mean mean', copSmart: 'copFlirt tease',
  copTrick: 'thrill thrill', copTada: 'proud proud', copOops: 'confused nervous', copFound: 'shy happy', copHypno: 'whisper whisper', copWho: 'tease', copWhoYes: 'thrill', copWhoNo: 'pout', copDizzy: 'dizzy dizzy', copCuddle: 'love touched', copSteal: 'scold scold scold', copBack: 'relief mean', copGift: 'touched copFlirt', copKeep: 'tsun',
  copDemo: 'proud proud', copUps: 'nervous confused tsun', copHelp: 'shy nervous', copThanks: 'shy relief', copSlip: 'relief proud', copBonk: 'ouch',
};
const BY_FEEL = { happy: 'happy', nod: 'warm', sad: 'sad', wow: 'wow', love: 'love' };
/** single lines that differ from their group */
const BY_LINE = {
  'Wie geht es dir heute?': 'warm', 'Magst du mich?': 'shy', 'Findest du mein Kleid hübsch?': 'shy', 'Bist du müde?': 'warm', 'Soll ich dir was Nettes sagen?': 'flirt', 'Glaubst du an Geister?': 'spooky', 'Wollen wir kurz zusammen durchatmen?': 'calm', 'Spielen wir eine Runde Schere, Stein, Papier?': 'thrill', 'Darf ich dir einen Witz erzählen?': 'giggle', 'Soll ich mal für dich tanzen?': 'flirt',
  'Oh nein. Ich bin bei dir, okay? Es wird bestimmt wieder besser.': 'warm', 'Miau! Gute Wahl! Katzen sind so flauschig!': 'cat', 'Hey! Dann hol dir was! Ich warte hier auf dich!': 'scold', 'Oh. Ich mag dich trotzdem!': 'sad', 'Vielleicht? Na warte, dich überzeuge ich noch!': 'pout', 'Menno! Er war so gut!': 'crushed', 'Du schaffst das! Du bist der Hammer! Los, los, los!': 'cheer', 'Dann los! Ein großes Glas Wasser, bitte!': 'cheer',
  'Nur okay? Schau dir mal die Schleife an!': 'pout', 'Iiih! Dann lassen wir heute Nacht das Licht an!': 'nervous', 'Puh! Dann bin ich beruhigt!': 'relief', 'Nimmst du mich mit? Bitte, bitte!': 'crushed', 'Das ändern wir! Kitzel, kitzel!': 'giggle', 'Yatta! Dann verstehst du mich ja richtig!': 'thrill', 'Einatmen! Und ganz langsam ausatmen. Gut gemacht!': 'calm', 'Kevin? Kevin, der Hase! Okay, das ist zu gut!': 'giggle', 'Yo, yo! Ich bin die Rosa auf dem Beat!': 'proud', 'Da kann ich immer mitsingen! La, la, la!': 'sing',
  'Kuschelige Decken und heißer Kakao! Mmh!': 'calm', 'Hihi, danke! Die Schleife ist mein Liebling!': 'giggle', 'Wie romantisch! Hihi!': 'giggle', 'Hihi! Dann findet dich ja nicht mal dein Wecker!': 'giggle', 'Kevin, der Hase, hat heute meine Karotte geklaut!': 'pout', 'Na, meine kleine Nachteule? Schuhu!': 'tease', 'Du, hast du noch was Süßes da? Du magst das doch auch!': 'tease', 'Du magst doch keine Anime. Aber mich magst du, oder?': 'tease', 'Kakao wäre jetzt schön, oder? Du magst doch den Winter!': 'calm', 'Ich träume gerade vom Sommer. Den magst du doch auch so!': 'calm', 'Yo, yo! Läuft bei dir heute wieder Rap?': 'proud',
};

const mood = {}, put = (t, m) => { mood[t] ??= m; };
for (const [t, m] of Object.entries(BY_LINE)) { if (!ALL_LINES.includes(t)) throw new Error('Spruch gibt es nicht: ' + t); put(t, m); }
for (const [k, lines] of Object.entries(LINES)) { const m = (BY_KEY[k] || '').split(' '); if (m.length > 1 && m.length !== lines.length) throw new Error(`${k}: ${lines.length} Sprüche, ${m.length} Gefühle`); lines.forEach((t, i) => put(t, m.length > 1 ? m[i] : m[0])); }
for (const q of ASK) { put(q.q, 'curious'); for (const [, t, f] of q.a) if (!t.startsWith('@')) put(t, BY_FEEL[f] || 'happy'); }
for (const o of Object.values(MEMORY)) for (const t of Object.values(o)) put(t, 'happy');
return mood;
})(typeof module === 'undefined' ? { LINES, ASK, MEMORY, ALL_LINES } : require('./lines.js'));
if (typeof module !== 'undefined') module.exports = { MOOD };
