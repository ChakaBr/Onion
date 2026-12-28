// Tela de Habilidades: olha os encaixes de cada habilidade da lista. O jogo só escreve o nome da gema quando se passa por ela,
// então o Onion aprende o desenho junto com o nome e, da próxima vez, reconhece a gema sem ninguém passar por ela.
const { chave } = require('../../nucleo/texto');
const N = 40, LADO = 56, MAX = 6, M = 14, F = 5, PASSO = 77.75, POR = MAX + 2; // grade pedida ao leitor; medidas em pontos numa tela de 819 de altura; encaixes por habilidade; molde do desenho e folga para alinhar; distância entre linhas
const linhaDe = t => { const m = t.match(/^\W*N[VUYJ]?[.:;,\s]*([\dIlOo]{1,3})\s*[iIl1|!\[\]'"]{0,2}\s*(\D.*)$/i); if (!m) return null; const n = m[2].replace(/\s*\b(dps|dano)\b.*$/i, '').replace(/^[^\p{L}]+|[^\p{L}IVX]+$/gu, '').replace(/^\p{L}\s+(?=\p{L}{3})/u, '').trim(); return n.replace(/[^\p{L}]/gu, '').length > 3 ? n : ''; };
// linhas "NV.: 10 | ENGAJAR" da lista. Elas têm sempre a mesma distância: a que o leitor pulou entra na conta mesmo sem nome
function linhasDaLista(ls, W, H) {
  const s = H / 819, P = PASSO * s, v = []; for (const l of ls) { if (l.x > W * .3 || l.y < H * .16 || l.y > H * .81 || !/^\W*N[VUYJ]/i.test(l.t)) continue; const nome = linhaDe(l.t); v.push({ nome: nome || '', x: l.x, y: l.y + l.h / 2, h: l.h }); } if (!v.length) return [];
  const xs = v.map(o => o.x).sort((a, b) => a - b), x = xs[xs.length >> 1], certos = v.filter(o => Math.abs(o.x - x) < 14 * s); let fase = null; for (const a of certos) { const d = certos.map(b => { const r = (b.y - a.y) / P; return (r - Math.round(r)) * P; }).filter(r => Math.abs(r) < 7 * s); if (!fase || d.length > fase.n) fase = { n: d.length, y: a.y + d.reduce((q, r) => q + r, 0) / d.length }; }
  const out = []; for (let k = -8; k < 9; k++) { const y = fase.y + k * P; if (y < H * .185 || y > H * .742) continue; const a = certos.find(o => Math.abs(o.y - y) < 9 * s); out.push({ nome: a ? a.nome : '', x, y, h: a ? a.h : 11 * s }); } return out;
}
// de cada linha: os 6 encaixes, a gema da habilidade e a borda direita (fica dourada na habilidade escolhida)
const pontos = (rs, H) => { const s = H / 819, p = []; for (const r of rs) { for (let i = 0; i < MAX; i++) p.push([r.x + (95.5 + 46.4 * i) * s, r.y + 31 * s]); p.push([r.x + 41 * s, r.y + 31 * s], [r.x + 348 * s, r.y + 21 * s]); } return p; };
const lupa = (g, o) => { const cel = LADO / N, P = (x, y) => { const i = Math.max(0, Math.min(N - 1, Math.floor((x + LADO / 2) / cel))), j = Math.max(0, Math.min(N - 1, Math.floor((y + LADO / 2) / cel))), k = o + (j * N + i) * 3; return [g[k], g[k + 1], g[k + 2]]; }; return { P, anel: (cx, cy, r) => { let l = 0, c = 0; for (let a = 0; a < 40; a++) { const t = a / 40 * 6.2832, [R, G, B] = P(cx + r * Math.cos(t), cy + r * Math.sin(t)); l += Math.max(R, G, B); c += R - B; } return [l / 40, c / 40]; } }; };
const brilho = L => L.anel(0, 0, 19)[1] + L.anel(0, 0, 21)[1]; // o cursor põe um halo amarelado em volta da gema
// onde está o meio do aro: brilho do aro em cada posição possível
const aros = (g, o) => { const { anel } = lupa(g, o), v = []; for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) v.push(anel(dx, dy, 16)[0]); return v; };
// um quadradinho: tem encaixe? está vazio? e o desenho da gema. centro: o desvio que todos os encaixes da tela têm em comum
function olha(g, o, centro, a = aros(g, o)) {
  const L = lupa(g, o); let m = [0], q0 = 0; for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) { const b = a[q0++]; if (centro && (Math.abs(dx - centro[0]) > 1 || Math.abs(dy - centro[1]) > 1)) continue; if (b > m[0]) m = [b, dx, dy]; } if (Math.max(...a) < 80 || !m[0]) return null; const [, cx, cy] = m;
  const cel = LADO / N, L2 = M + 2 * F, ox = Math.round(cx / cel) + (N - L2) / 2, oy = Math.round(cy / cel) + (N - L2) / 2, sig = new Uint8Array(L2 * L2 * 3); let q = 0, soma = 0; // recorte um pouco maior do que o molde
  for (let j = 0; j < L2; j++) for (let i = 0; i < L2; i++) { const k = o + ((oy + j) * N + ox + i) * 3; for (let c = 0; c < 3; c++) sig[q++] = g[k + c]; if (i > F && i < L2 - F - 1 && j > F && j < L2 - F - 1) soma += Math.max(g[k], g[k + 1], g[k + 2]); }
  return { vazio: soma / (L2 - 2 * F - 2) ** 2 < 52, aqui: false, halo: brilho(L), sig };
}
const borda = (g, o) => { const { P } = lupa(g, o); let m = 0; for (let x = -14; x <= 14; x += 1) { let s = 0; for (let y = -20; y <= 20; y += 2) { const c = P(x, y); s += c[0] - c[2] * .5; } m = Math.max(m, s / 21); } return m; };
// 0 = mesmo desenho. Compara a forma e a cor dentro da gema, sem ligar para o brilho (ela pulsa quando o cursor passa) nem para alguns pontos de lado
const DISCO = []; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) if (Math.hypot(i - 6.5, j - 6.5) <= 6.6) DISCO.push([i, j]);
const parte = (sig, x, y, L2) => { const v = new Float32Array(DISCO.length * 3); let q = 0, s = 0; for (const [i, j] of DISCO) { const k = ((y + j) * L2 + x + i) * 3; for (let c = 0; c < 3; c++) s += v[q++] = sig[k + c]; } s /= v.length; let e = 0; for (let i = 0; i < v.length; i++) { v[i] -= s; e += v[i] * v[i]; } e = Math.sqrt(e) || 1; for (let i = 0; i < v.length; i++) v[i] /= e; return v; };
const lado = sig => Math.round(Math.sqrt(sig.length / 3)), T1 = 2 * F + 1;
const molde = (sig, x, y) => { if (!sig.moldes) Object.defineProperty(sig, 'moldes', { value: [], enumerable: false }); const k = y * T1 + x; return sig.moldes[k] || (sig.moldes[k] = parte(sig, x, y, lado(sig))); };
const centro = sig => { if (!sig.centro) Object.defineProperty(sig, 'centro', { value: sig.length === M * M * 3 ? parte(sig, 0, 0, M) : parte(sig, F, F, M + 2 * F), enumerable: false }); return sig.centro; };
// a: desenho guardado; b: recorte da tela, com folga. Procura o melhor encaixe de 2 em 2 pontos e depois afina
function difere(a, b) {
  const u = centro(a), n = u.length, em = (x, y) => { const v = molde(b, x, y); let s = 0; for (let i = 0; i < n; i++) s += u[i] * v[i]; return 1 - s; }; if (b.length === M * M * 3) { const v = centro(b); let s = 0; for (let i = 0; i < n; i++) s += u[i] * v[i]; return 1 - s; }
  let m = [9, F, F]; for (let y = 1; y < T1; y += 2) for (let x = 1; x < T1; x += 2) { const d = em(x, y); if (d < m[0]) m = [d, x, y]; } const [, mx, my] = m; for (let y = Math.max(0, my - 1); y <= Math.min(T1 - 1, my + 1); y++) for (let x = Math.max(0, mx - 1); x <= Math.min(T1 - 1, mx + 1); x++) { const d = em(x, y); if (d < m[0]) m = [d, x, y]; } return m[0];
}
const miolo = s => { const L2 = M + 2 * F, v = new Uint8Array(M * M * 3); let q = 0; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = ((j + F) * L2 + i + F) * 3; v[q++] = s[k]; v[q++] = s[k + 1]; v[q++] = s[k + 2]; } return v; };
const guarda = s => Buffer.from(miolo(s)).toString('base64'), abre = t => new Uint8Array(Buffer.from(t, 'base64'));
async function ver(ls, r, pede) {
  const rs = linhasDaLista(ls, r.W, r.H); if (!rs.length) return []; const z = await pede({ cmd: 'grades', n: N, lado: LADO * r.H / 819, pontos: pontos(rs, r.H).map(p => p.map(v => Math.round(v * 10) / 10)) }); if (z.erro || !z.g) return [];
  const g = Buffer.from(z.g, 'base64'), T = N * N * 3, mapa = rs.map((_, i) => { const l = []; for (let k = 0; k < MAX; k++) { const a = aros(g, (i * POR + k) * T); if (Math.max(...a) < 80) break; l.push(a); } return l; }), junto = new Float64Array(81); for (const a of mapa.flat()) { const m = Math.max(...a); a.forEach((v, i) => (junto[i] += v / m)); }
  const j = junto.indexOf(Math.max(...junto)), c = mapa.flat().length > 2 ? [Math.floor(j / 9) - 4, j % 9 - 4] : null; // na mesma tela, todos os aros saem do lugar por igual
  rs.forEach((h, i) => { const o = k => (i * POR + k) * T; h.encaixes = []; for (let k = 0; k < mapa[i].length; k++) { const e = olha(g, o(k), c, mapa[i][k]); if (!e) break; h.encaixes.push(e); } h.halo = brilho(lupa(g, o(MAX))); h.borda = borda(g, o(MAX + 1)); });
  const todos = rs.flatMap(h => h.encaixes), m = todos.sort((a, b) => b.halo - a.halo)[0]; if (m && m.halo > 29) m.aqui = true; const h1 = [...rs].sort((a, b) => b.halo - a.halo)[0], h2 = [...rs].sort((a, b) => b.borda - a.borda); if (h1.halo > 45) h1.escolhida = true; else if (h2[0].borda > 86 && (!h2[1] || h2[0].borda > h2[1].borda + 15)) h2[0].escolhida = true; return rs;
}
module.exports = { ver, linhasDaLista, linhaDe, pontos, olha, difere, guarda, abre, N, LADO, MAX, POR };
