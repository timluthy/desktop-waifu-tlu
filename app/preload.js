const { contextBridge, ipcRenderer: ipc } = require('electron');
let box = ipc.sendSync('box'); ipc.on('box', (_e, b) => { box = b; });
contextBridge.exposeInMainWorld('desktop', {
  box: () => box, onCursor: cb => ipc.on('cursor', (_e, x, y) => cb(x, y)), onPlace: cb => ipc.on('place', (_e, q, events) => cb(q, events)),
  frame: now => ipc.send('tick', now), interactive: on => ipc.send('interactive', on), dragStart: () => ipc.send('drag'), dragEnd: () => ipc.invoke('drop'),
  walk: (d, fast) => ipc.send('do', 'walk', d, !!fast), jump: () => ipc.sendSync('try', 'jump'), hopOff: () => ipc.sendSync('try', 'hopOff'), rest: on => ipc.send('do', 'rest', on), gravity: on => ipc.send('gravity', on),
  tie: (what, o) => ipc.send('tie', what, o), onTie: cb => ipc.on('tie', (_e, e) => cb(e)), onMouse: cb => ipc.on('mouse', (_e, dt, s) => cb(dt, s)),
  claude: (what, ...v) => ipc.invoke('claude', what, ...v), onClaude: cb => ipc.on('claude', (_e, e) => cb(e)),
  onMedia: cb => { ipc.on('media', (_e, m) => cb(m)); ipc.invoke('media').then(m => m && cb(m)); },
  room: px => ipc.send('do', 'room', px), size: pct => ipc.send('size', pct), pct: () => box[0] / 1104 * 1640 / 740 * 100, quit: () => ipc.send('quit'), autostart: toggle => ipc.invoke('autostart', toggle),
});
