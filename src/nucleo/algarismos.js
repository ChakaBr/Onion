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
// a melhor sequência de moldes. Sem texto obrigado, segue o jeito que o jogo escreve: sinal, número, (menor-maior), %
const D = '0123456789', PASSO = [ // estado -> [letras, próximo estado]
  [['+-', 1], [D, 2]], [[D, 2]], [[D, 2], ['.,', 2], ['(', 3], ['%', 8]], [[D, 4], ['-', 3]], [[D, 4], ['.,', 4], ['-', 5]], [[D, 6]], [[D, 6], ['.,', 6], [')', 7]], [['%', 8]], []], FIM = [2, 7, 8];
function sequencia(t, M, so) { // so: obriga um texto (usado para ensinar)
  const N = t.cols, S = so ? so.length : 0, est = so ? S + 1 : PASSO.length, B = new Float64Array((N + 1) * est).fill(-1e9), de = new Array((N + 1) * est), G = new Map(), g = (m, x) => { const k = m.c + x; let v = G.get(k); if (v === undefined) G.set(k, v = ganho(t, m, x)); return v; }; B[0] = 0;
  const saidas = so ? so.map((c, i) => (M[c] ? [[M[c], i + 1]] : [])).concat([[]]) : PASSO.map(l => l.flatMap(([cs, q]) => [...cs].filter(c => M[c]).map(c => [M[c], q])));
  for (let x = 0; x < N; x++) for (let e = 0; e < est; e++) { const k = x * est + e, b = B[k]; if (b < -1e8) continue; if (b > B[k + est]) { B[k + est] = b; de[k + est] = [k, null]; } for (const [m, e2] of saidas[e]) { if (x + m.w > N) continue; const q = (x + m.w) * est + e2, v = b + g(m, x) - (so ? 0 : m.p); if (v > B[q]) { B[q] = v; de[q] = [k, m.c]; } } }
  let k = -1; for (const e of so ? [S] : FIM) { const q = N * est + e; if (B[q] > -1e8 && (k < 0 || B[q] > B[k])) k = q; } if (k < 0) return null; const out = [], fim = B[k]; while (de[k]) { const [a, c] = de[k]; if (c) out.unshift({ c, x: Math.floor(a / est) }); k = a; } return { nota: fim, letras: out };
}
let moldes = null; const pega = () => moldes || (moldes = abre(require('./algarismos.json')));
const abre = j => Object.fromEntries(Object.entries(j).map(([c, m]) => [c, molde(c, m.w, Float32Array.from(m.v, x => x.charCodeAt(0) / 25 - 65 / 25))]));
const molde = (c, w, v) => ({ c, w, v, p: v.reduce((s, x) => s + x * x, 0) * .16 + .5 }); // custo de usar cada molde: evita ver número em sujeira
const ORDEM = [0, .07, -.07, .14, -.14].flatMap(d => [[d, 1], [d, .95], [d, 1.05]]);
// devolve as leituras possíveis, da que melhor explica a tinta para a pior
function le(im, y0, h, M = pega()) {
  const out = []; for (const [d, f] of ORDEM) {
    if (out.length > 2 && out.filter(o => o.nota > .9 && confere(o.texto) && o.texto === out[0].texto).length > 2) break; // três ajustes deram o mesmo número, que cabe na faixa
    const t = tira(im, y0 + d * h, h * f), s = sequencia(t, M); if (!s || !s.letras.length) continue; let txt = '', ant = null; for (const l of s.letras) { if (ant && l.x - ant.x - M[ant.c].w > ALT * .26) txt += ' '; txt += l.c; ant = l; }
    const a = s.letras[0].x, b = ant.x + M[ant.c].w; let tinta = 0, toda = 1; for (let i = 0; i < t.o.length; i++) { const q = t.o[i] ** 2; toda += q; if (i >= a * ALT && i < b * ALT) tinta += q; } out.push({ texto: txt, soma: s.nota / toda, nota: tinta ? (s.nota + s.letras.reduce((q, l) => q + M[l.c].p, 0)) / tinta : 0, x: a * t.c, w: (b - a) * t.c, t, letras: s.letras, M });
  }
  return out.sort((a, b) => b.soma - a.soma).filter((o, i, l) => o.soma > l[0].soma * .85 && l.findIndex(q => q.texto === o.texto) === i);
}
// leitura que não cabe na faixa ("+12(13-15)%"): troca o algarismo mais duvidoso, se a troca custar pouco
function conserta(c) {
  const { t, letras, M } = c, G = (m, x) => (x < 0 || x + m.w > t.cols ? -1e9 : ganho(t, m, x) - m.p), tot = letras.reduce((s, l) => s + G(M[l.c], l.x), 0), abre = letras.findIndex(l => l.c === '('); if (abre < 0) return null;
  const op = letras.flatMap((l, i) => (/\d/.test(l.c) ? [...D].filter(d => d !== l.c && M[d]).map(d => ({ i, d, custo: (G(M[l.c], l.x) - G(M[d], l.x + Math.round((M[l.c].w - M[d].w) / 2))) * (i < abre ? 2 : 1) })) : [])).filter(o => o.custo < tot * .09).sort((a, b) => a.custo - b.custo).slice(0, 14);
  let m = null; const tenta = l => { const custo = l.reduce((s, o) => s + o.custo, 0); if (custo > tot * .1 || (m && custo >= m.custo)) return; const x = letras.map(q => q.c); for (const o of l) x[o.i] = o.d; const k = confere(x.join('')); if (k) m = { ...k, custo }; };
  for (let i = 0; i < op.length; i++) { tenta([op[i]]); for (let j = i + 1; j < op.length; j++) if (op[j].i !== op[i].i) tenta([op[i], op[j]]); } return m;
}
// "+27(20-30)%" -> só confia quando o número cabe na faixa que o jogo mostra ao lado
function confere(txt) {
  const l = String(txt || '').replace(/ /g, ''), m = l.match(/([+-]?)(\d{1,4}(?:[.,]\d+)?)\((-?\d{1,4}(?:[.,]\d+)?)-(\d{1,4}(?:[.,]\d+)?)\)(%?)/); if (!m) return null; const n = s => parseFloat(s.replace(',', '.')), v = n(m[2]), a = n(m[3]), b = n(m[4]);
  return v >= Math.min(a, b) && v <= Math.max(a, b) ? { texto: m[0], valor: v, faixa: [a, b], pc: !!m[5] } : null;
}
module.exports = { molde, le, conserta, confere, tira, sequencia, abre, ALT };
