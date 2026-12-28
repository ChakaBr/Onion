// Mercado de Trocas. A lista mostra vários itens de vendedores; o escolhido é o que está dentro da moldura dourada.
const { chave, semelhanca } = require('../../nucleo/texto'), DIG = require('../../nucleo/algarismos');
const titulo = ls => ls.find(l => /mostra\S{1,4} \d+ re\S{4,8}/.test(chave(l.t)) || semelhanca(chave(l.t).replace(/[\d().+]/g, '').trim(), 'mostrando resultados coincidem') > .78);
// 'lista' (resultados), 'filtros' (a busca) ou ''
function onde(ls, W, H) { if (titulo(ls.filter(l => l.y < H * .14))) return 'lista'; const t = ls.map(l => chave(l.t)), tem = (q, n = .82) => t.some(x => semelhanca(x, q) > n); return tem('mercado de trocas') || (tem('busca ativa') && tem('tipo de vendedor')) || (tem('filtros de tipo') && (tem('procurar') || tem('redefinir'))) ? 'filtros' : ''; }
async function faixa(pede, x, w, y, h) { const f = await pede({ cmd: 'pedaco', x: Math.round(x), y: Math.round(y), w: Math.max(3, Math.round(w)), h: Math.round(h) }); return f.erro || !f.cinza ? null : { w: f.w, h: f.h, g: Buffer.from(f.cinza, 'base64') }; }
// acha a moldura: duas linhas claras que cruzam a lista de lado a lado, medidas no vão entre o preço e o item
async function moldura(ls, r, pede) {
  const { W, H } = r, t = titulo(ls); if (!t) return null; const cx = t.x + t.w / 2, y0 = H * .098, alt = H * .8, f = await faixa(pede, cx - H * .238, H * .055, y0, alt); if (!f) return null;
  const claro = []; for (let y = 0; y < f.h; y++) { let s = 0, m = 255; for (let x = 0; x < f.w; x++) { const v = f.g[y * f.w + x]; s += v; if (v < m) m = v; } claro.push([s / f.w, m]); }
  const ys = []; for (let y = 3; y < f.h - 3; y++) if (claro[y][0] > 78 && claro[y][1] > 55 && claro[y][0] >= claro[y - 1][0] && claro[y][0] > claro[y + 1][0] && Math.min(claro[y - 3][0], claro[y + 3][0]) < claro[y][0] - 30) ys.push(y0 + y);
  const q = { x0: cx - H * .55, x1: cx + H * .55 }; if (ys.length >= 2) { const p = ys.slice(1).map((y, i) => [ys[i], y]).filter(([a, b]) => b - a > H * .07).sort((a, b) => b[1] - b[0] - a[1] + a[0])[0]; return p ? { ...q, y0: p[0], y1: p[1] } : null; }
  if (ys.length === 1) { // metade fora da tela: a borda do lado mostra se a moldura está para cima ou para baixo da linha
    const y = ys[0], b = await faixa(pede, cx - H * .549, H * .007, y0, alt); if (!b) return null; const v = (a, z) => { let s = 0, n = 0; for (let k = Math.max(0, Math.round(a)); k < Math.min(b.h, Math.round(z)); k++, n++) { let m = 0; for (let x = 0; x < b.w; x++) m = Math.max(m, b.g[k * b.w + x]); s += m; } return n ? s / n : 0; }, c = v(y - y0 - H * .08, y - y0 - 4), d = v(y - y0 + 4, y - y0 + H * .08); return c > d ? { ...q, y0, y1: y } : { ...q, y0: y, y1: y0 + alt };
  } return null;
}
const dentro = (brutas, q, x0) => brutas.map(l => l.filter(w => { const x = w[1] + w[3] / 2, y = w[2] + w[4] / 2; return x > x0 && x < q.x1 && y > q.y0 && y < q.y1; })).filter(l => l.length);
// "1x Orbe Exaltado": a moeda sai do texto; a quantidade é conferida depois, no desenho (0 = não sei)
const MOEDAS = [['exaltado', 'Exaltado'], ['divino', 'Divino'], ['caos', 'do Caos']];
function custo(ls) { for (const l of ls) { const t = chave(l.t), m = t.split(' ').map(p => MOEDAS.find(([k]) => semelhanca(p, k) > .7)).find(Boolean); if (!m || !/orb|0rb/.test(t)) continue; const n = t.match(/^(\d{1,5}) ?x? /); return { preco: { n: n ? +n[1] : 0, moeda: 'Orbe ' + m[1] } }; } return {}; }
// a quantidade fica antes do desenho do orbe ("1x (desenho) Orbe Divino"), e o leitor do Windows não lê bem ali: vê algarismo por algarismo
async function quantidade(ls, H, pede) {
  const e = H / 819, l = ls.find(l => l.ws && custo([l]).preco); if (!l) return null; const w = (n, k = .7) => l.ws.find(w => semelhanca(chave(w.t), n) > k), orbe = w('orbe', .99), fim = w('exaltado') || w('divino'), x = orbe ? orbe.x : fim ? fim.x - 35.5 * e : null; if (x == null) return null;
  const h = l.h, c = { x: Math.round(x - 78 * e), y: Math.round(l.y - h * .45), h: Math.round(h * 1.9) }; c.w = Math.round(x - 25.6 * e) - c.x; const f = await pede({ cmd: 'pedaco', ...c }); if (f.erro || !f.cinza) return null; const g = new Uint8Array(Buffer.from(f.cinza, 'base64')), W = f.w, y0 = Math.round(h * .45), y1 = Math.min(f.h, Math.round(h * 1.45));
  const cor = []; for (let i = 0; i < W; i++) { let m = 0; for (let y = y0; y < y1; y++) m = Math.max(m, g[y * W + i]); cor.push(m); } const topo = Math.max(...cor); if (topo < 120) return null;
  const letras = []; for (let i = 0; i < W; i++) if (cor[i] > topo * .5) { const u = letras.at(-1); if (u && i - u[1] <= 1) u[1] = i; else letras.push([i, i]); }
  const xis = letras.pop(); if (!xis || xis[1] < W - 5 * e || xis[1] - xis[0] < 3 * e || xis[1] - xis[0] > 8 * e) return null; const num = []; let borda = xis[0]; for (const q of letras.reverse()) { if (borda - q[1] > 4.5 * e) break; num.unshift(q); borda = q[0]; } if (!num.length || num.length > 4) return null;
  const a = Math.max(0, Math.floor(num[0][0] - 3 * e)), b = Math.min(W, xis[0]), im = { w: b - a, h: f.h, g: new Uint8Array((b - a) * f.h) }; for (let y = 0; y < f.h; y++) for (let i = a; i < b; i++) im.g[y * im.w + i - a] = i < num[0][0] - 1 ? 0 : g[y * W + i];
  let t0 = 0, t1 = 0; for (let y = y0; y < y1; y++) { let m = 0; for (let i = num[0][0]; i <= num.at(-1)[1]; i++) m = Math.max(m, g[y * W + i]); if (m > topo * .5) { t0 = t0 || y; t1 = y + 1; } } const alt = (t1 - t0) / .674; // os algarismos ocupam 67% da altura do molde
  const alto = t1 - t0, tinta = (i, y) => g[y * W + i] > topo * .42, haste = (u, v) => { // só o 1 tem um traço de cima a baixo e nada ao lado dele na metade de baixo
    const xs = Array.from({ length: v - u + 1 }, (_, i) => u + i), ys = Array.from({ length: alto }, (_, y) => t0 + y); return xs.some(i => ys.filter(y => tinta(i, y)).length >= alto * .87) && ys.slice(Math.floor(alto * .5), Math.floor(alto * .85)).every(y => xs.filter(i => tinta(i, y)).length <= alto * .42); };
  const vale = num.flatMap(q => (q[1] - q[0] + 1 > alto * 1.1 ? [null, null] : [q])); // dois algarismos colados viram um traço largo
  const ds = DIG.le(im, t0 - alt * .1475, alt).map(o => ({ t: o.texto.replace(/ /g, ''), s: o.soma })).filter(o => /^[1-9]\d*$/.test(o.t) && o.t.length === vale.length && vale.every((q, i) => !q || (o.t[i] === '1') === haste(...q))); return ds.length && !(ds[1] && ds[1].s > ds[0].s * .97) ? { n: +ds[0].t } : null; // dois números quase empatados: não arrisca
}
const inspecao = (ls, H) => ls.some(l => l.y > H * .85 && (semelhanca(chave(l.t), 'modo de inspecao') > .72 || /expandir|informacoes avancadas/.test(chave(l.t))));
module.exports = { quantidade, inspecao, onde, moldura, dentro, custo, titulo };
