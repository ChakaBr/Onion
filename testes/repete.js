// Repete, sem Windows, tudo o que o leitor respondeu para um print (arquivos .passos gravados por testes/colher.js).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const abre = arq => JSON.parse(arq.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(arq)) : fs.readFileSync(arq, 'utf8'));
const area = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
function responde(passos, o) {
  if (o.cmd === 'ler') return JSON.parse(JSON.stringify(passos.find(([c]) => c.cmd === 'ler')[1]));
  if (o.cmd === 'grades') { const g = passos.find(([c]) => c.cmd === 'grades' && c.pontos.length === o.pontos.length && c.pontos.every((p, i) => Math.abs(p[0] - o.pontos[i][0]) < 1.5 && Math.abs(p[1] - o.pontos[i][1]) < 1.5)); return g ? g[1] : { erro: 'grade não gravada' }; }
  let m = null; for (const [c, r] of passos) { if (c.cmd !== o.cmd || r.erro) continue; const n = area(c, o) / Math.max(c.w * c.h, o.w * o.h); if (!m || n > m.n) m = { n, c, r }; } if (!m || m.n < .5) return { erro: 'pedaço não gravado' };
  if (o.cmd !== 'pedaco' || (m.c.x === o.x && m.c.y === o.y && m.c.w === o.w && m.c.h === o.h)) return JSON.parse(JSON.stringify(m.r));
  const f = Buffer.from(m.r.cinza, 'base64'), g = Buffer.alloc(o.w * o.h); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = o.x + x - m.c.x, j = o.y + y - m.c.y; if (i >= 0 && j >= 0 && i < m.r.w && j < m.r.h) g[y * o.w + x] = f[j * m.r.w + i]; } return { cinza: g.toString('base64'), w: o.w, h: o.h, ms: 0 };
}
const acha = (dir, n) => [path.join(dir, n + '.passos.gz'), path.join(dir, n + '.passos')].find(fs.existsSync);
module.exports = { abre, responde, acha };
