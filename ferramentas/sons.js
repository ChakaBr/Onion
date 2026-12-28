// Gera os sons do filtro (src/tela/sons/onion-*.mp3). Som próprio do Onion, feito por conta, sem usar áudio de ninguém. Precisa do ffmpeg.
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), FS = 44100, D = path.join(__dirname, '../src/tela/sons'); fs.mkdirSync(D, { recursive: true });
const nota = (b, t0, f, dur, g, parciais, ataque = .003) => { const i0 = Math.floor(t0 * FS), n = Math.floor(dur * FS); for (let i = 0; i < n && i0 + i < b.length; i++) { const t = i / FS; let s = 0; for (const [m, a, d] of parciais) s += a * Math.sin(2 * Math.PI * f * m * t) * Math.exp(-t * d); b[i0 + i] += g * s * Math.min(1, t / ataque) * Math.min(1, (n - i) / (FS * .02)); } };
const SINO = [[1, 1, 3], [2, .6, 4], [2.76, .5, 5], [5.4, .25, 8]], CORDA = [[1, 1, 4], [2, .5, 6], [3, .25, 8], [4, .12, 10]], METAL = [[1, .8, 2], [3, .5, 3], [5, .35, 4], [7, .2, 6]], VIDRO = [[1, 1, 5], [3.98, .5, 9], [8.2, .2, 14]], GONGO = [[1, 1, 2.2], [1.48, .7, 2.6], [2.13, .6, 3], [2.91, .4, 4], [4.2, .25, 6]];
const S = {
  sino: [1.3, b => { nota(b, 0, 880, 1.3, .7, SINO); nota(b, .16, 1318.5, 1.1, .6, SINO); }],
  fanfarra: [1.5, b => { [[0, 523.25], [.13, 659.25], [.26, 783.99], [.39, 1046.5]].forEach(([t, f], i) => { nota(b, t, f, i === 3 ? 1.1 : .22, .5, METAL, .012); nota(b, t, f / 2, i === 3 ? 1.1 : .22, .3, METAL, .012); }); }],
  cristal: [1.1, b => { [1568, 2093, 2637, 3136].forEach((f, i) => nota(b, i * .07, f, .8, .4, VIDRO)); }],
  moeda: [.7, b => { nota(b, 0, 1975.5, .09, .7, VIDRO); nota(b, .08, 2637, .6, .8, VIDRO); }],
  harpa: [1.4, b => { [392, 493.9, 587.3, 740, 880].forEach((f, i) => nota(b, i * .075, f, 1, .45, CORDA)); }],
  gongo: [1.8, b => { nota(b, 0, 196, 1.8, .9, GONGO, .006); nota(b, 0, 98, 1.6, .4, GONGO, .006); }],
  alarme: [.95, b => { for (let i = 0; i < 3; i++) { nota(b, i * .3, 1174.7, .13, .6, METAL, .005); nota(b, i * .3 + .14, 880, .13, .6, METAL, .005); } }],
  gota: [.5, b => { let fase = 0; for (let i = 0; i < b.length; i++) { const t = i / FS, f = 520 + 900 * Math.min(1, t / .11); fase += 2 * Math.PI * f / FS; b[i] += .9 * Math.sin(fase) * Math.exp(-t * 11) * Math.min(1, t / .004); } }],
  tambor: [.8, b => { for (const [t0, g] of [[0, .9], [.2, 1]]) { let fase = 0; const i0 = Math.floor(t0 * FS); for (let i = 0; i0 + i < b.length; i++) { const t = i / FS, f = 95 + 130 * Math.exp(-t * 26); fase += 2 * Math.PI * f / FS; b[i0 + i] += g * (Math.sin(fase) + .3 * Math.sin(2 * fase)) * Math.exp(-t * 9) * Math.min(1, t / .002); } } }]
};
for (const [k, [dur, f]] of Object.entries(S)) {
  const b = new Float64Array(Math.floor(dur * FS)); f(b); let p = 0; for (const x of b) p = Math.max(p, Math.abs(x)); const w = Buffer.alloc(44 + b.length * 2); w.write('RIFF', 0); w.writeUInt32LE(36 + b.length * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(FS, 24); w.writeUInt32LE(FS * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(b.length * 2, 40); b.forEach((x, i) => w.writeInt16LE(Math.round(x / p * 30000), 44 + i * 2));
  const tmp = path.join(os.tmpdir(), `onion-${k}.wav`); fs.writeFileSync(tmp, w); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5', '-ar', '44100', '-b:a', '128k', path.join(D, `onion-${k}.mp3`)]); fs.unlinkSync(tmp);
}
