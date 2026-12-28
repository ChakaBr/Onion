// Lê números pequenos desenho por desenho. O leitor do Windows joga fora pedaços como "+27(20-30)%";
// aqui a tira de imagem é comparada com moldes dos algarismos do próprio jogo, e vence a sequência que melhor cobre a tinta.
const ALT = 24, TOPO = .22, TOTAL = 1.47; // linhas da grade; quanto da grade fica acima da letra; altura total em alturas de letra
function claro(g) { const s = Uint8Array.from(g).sort(), lo = s[Math.floor(s.length * .5)], hi = Math.max(s[Math.floor(s.length * .985)], lo + 40), o = new Float32Array(g.length); for (let i = 0; i < g.length; i++) o[i] = Math.max(0, Math.min(1, (g[i] - lo) / (hi - lo))); return o; }
// im: { w, h, g } em cinza; y0 e h: topo e altura da letra dentro do recorte. Devolve a tira em células quadradas, coluna por coluna
function tira(im, y0, h) {
  const a = im.n || (im.n = claro(im.g)), c = h * TOTAL / ALT, cols = Math.max(1, Math.floor(im.w / c)), o = new Float32Array(cols * ALT), n = c > 1.4 ? 2 : 1;
  const P = (x, y) => { x = Math.max(0, Math.min(im.w - 1.001, x)); if (y < 0 || y > im.h - 1) return 0; y = Math.min(im.h - 1.001, y); const i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * im.w + i; return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + im.w] * (1 - fx) + a[k + im.w + 1] * fx) * fy; };
  for (let i = 0; i < cols; i++) for (let j = 0; j < ALT; j++) { let v = 0; for (let u = 0; u < n; u++) for (let z = 0; z < n; z++) v += P((i + (u + .5) / n) * c - .5, y0 - h * TOPO + (j + (z + .5) / n) * c - .5); o[i * ALT + j] = v / n / n; }
  return { cols, o, c };
}
const ganho = (t, m, x) => { let s = 0; const k = x * ALT; for (let i = 0; i < m.v.length; i++) s += m.v[i] * (2 * t.o[k + i] - m.v[i]); return s; };
// a melhor sequência de moldes; so: obriga um texto (usado para ensinar)
function sequencia(t, M, so) {
  const N = t.cols, S = so ? so.length : 0, est = S + 1, B = new Float64Array((N + 1) * est).fill(-1e9), de = new Array((N + 1) * est); B[0] = 0; const G = new Map(), g = (m, x) => { const k = m.c + x; let v = G.get(k); if (v === undefined) G.set(k, v = ganho(t, m, x)); return v; };
  let tinta = null; if (!so) { tinta = new Float32Array(N); for (let x = 0; x < N; x++) { let s = 0; for (let j = 0; j < ALT; j++) s += t.o[x * ALT + j] ** 2; tinta[x] = s; } }
  for (let x = 0; x < N; x++) for (let e = 0; e < est; e++) { const k = x * est + e, b = B[k]; if (b < -1e8) continue; if (b > B[k + est]) { B[k + est] = b; de[k + est] = [k, null]; } for (const m of so ? (e < S ? [M[so[e]]] : []) : Object.values(M)) { if (!m || x + m.w > N) continue; const q = (x + m.w) * est + (so ? e + 1 : 0), v = b + g(m, x) - (so ? 0 : m.p); if (v > B[q]) { B[q] = v; de[q] = [k, m.c]; } } }
  let k = N * est + S; if (B[k] < -1e8) return null; const out = []; const fim = B[k]; while (de[k]) { const [a, c] = de[k]; if (c) out.unshift({ c, x: Math.floor(a / est) }); k = a; } return { nota: fim, letras: out };
}
let moldes = null; const pega = () => moldes || (moldes = abre(require('./algarismos.json')));
const abre = j => Object.fromEntries(Object.entries(j).map(([c, m]) => [c, molde(c, m.w, Float32Array.from(m.v, x => x.charCodeAt(0) / 25 - 65 / 25))]));
const molde = (c, w, v) => ({ c, w, v, p: v.reduce((s, x) => s + x * x, 0) * .16 + .5 }); // custo de usar cada molde: evita ver número em sujeira
// devolve as leituras possíveis, da que melhor explica a tinta para a pior
function le(im, y0, h, M = pega()) {
  const out = []; for (const d of [-.14, -.07, 0, .07, .14]) for (const f of [1, .95, 1.05]) {
    const t = tira(im, y0 + d * h, h * f), s = sequencia(t, M); if (!s || !s.letras.length) continue; let txt = '', ant = null; for (const l of s.letras) { if (ant && l.x - ant.x - M[ant.c].w > ALT * .26) txt += ' '; txt += l.c; ant = l; }
    const a = s.letras[0].x, b = ant.x + M[ant.c].w; let tinta = 0; for (let i = a * ALT; i < b * ALT; i++) tinta += t.o[i] ** 2; out.push({ texto: txt, soma: s.nota / f, nota: tinta ? (s.nota + s.letras.reduce((q, l) => q + M[l.c].p, 0)) / tinta : 0, x: a * t.c, w: (b - a) * t.c });
  }
  return out.sort((a, b) => b.soma - a.soma).filter((o, i, l) => o.soma > l[0].soma * .85 && l.findIndex(q => q.texto === o.texto) === i);
}
// "+27(20-30)%" -> só confia quando o número cabe na faixa que o jogo mostra ao lado
function confere(txt) {
  const l = String(txt || '').replace(/ /g, ''), m = l.match(/([+-]?)(\d{1,4}(?:[.,]\d+)?)\((-?\d{1,4}(?:[.,]\d+)?)-(\d{1,4}(?:[.,]\d+)?)\)(%?)/); if (!m) return null; const n = s => parseFloat(s.replace(',', '.')), v = n(m[2]), a = n(m[3]), b = n(m[4]);
  return v >= Math.min(a, b) && v <= Math.max(a, b) ? { texto: m[0], valor: v, faixa: [a, b], pc: !!m[5] } : null;
}
module.exports = { molde, le, confere, tira, sequencia, abre, ALT };
