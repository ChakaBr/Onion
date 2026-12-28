// Tela de Habilidades: olha os encaixes de cada habilidade da lista. O jogo só escreve o nome da gema quando se passa por ela,
// então o Onion aprende o desenho junto com o nome e, da próxima vez, reconhece a gema sem ninguém passar por ela.
const { chave } = require('../../nucleo/texto');
const N = 40, LADO = 56, MAX = 6, M = 14, F = 2, PASSO = 77.75, POR = MAX + 2; // grade pedida ao leitor; medidas em pontos numa tela de 819 de altura; encaixes por habilidade; molde do desenho e folga para alinhar; distância entre linhas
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
// um quadradinho: tem encaixe? está vazio? e o desenho da gema
function olha(g, o) {
  const L = lupa(g, o), { P, anel } = L; let m = [0]; for (let dx = -4; dx <= 4; dx += 1) for (let dy = -4; dy <= 4; dy += 1) { const a = anel(dx, dy, 16)[0]; if (a > m[0]) m = [a, dx, dy]; } if (m[0] < 80) return null; const [, cx, cy] = m;
  const cel = LADO / N, L2 = M + 2 * F, ox = Math.round(cx / cel) + (N - L2) / 2, oy = Math.round(cy / cel) + (N - L2) / 2, sig = new Uint8Array(L2 * L2 * 3); let q = 0, soma = 0; // recorte um pouco maior do que o molde
  for (let j = 0; j < L2; j++) for (let i = 0; i < L2; i++) { const k = o + ((oy + j) * N + ox + i) * 3; for (let c = 0; c < 3; c++) sig[q++] = g[k + c]; if (i > 2 && i < L2 - 3 && j > 2 && j < L2 - 3) soma += Math.max(g[k], g[k + 1], g[k + 2]); }
  return { vazio: soma / (L2 - 6) ** 2 < 52, aqui: false, halo: brilho(L), sig };
}
const borda = (g, o) => { const { P } = lupa(g, o); let m = 0; for (let x = -14; x <= 14; x += 1) { let s = 0; for (let y = -20; y <= 20; y += 2) { const c = P(x, y); s += c[0] - c[2] * .5; } m = Math.max(m, s / 21); } return m; };
// 0 = mesmo desenho. Compara a forma e a cor, sem ligar para o brilho (a gema pulsa quando o cursor passa) nem para 1 ou 2 pontos de lado
const parte = (sig, x, y, L2 = M + 2 * F) => { const v = new Float32Array(M * M * 3); let q = 0, s = 0; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = ((y + j) * L2 + x + i) * 3; for (let c = 0; c < 3; c++) s += v[q++] = sig[k + c]; } s /= v.length; let e = 0; for (let i = 0; i < v.length; i++) { v[i] -= s; e += v[i] * v[i]; } e = Math.sqrt(e) || 1; for (let i = 0; i < v.length; i++) v[i] /= e; return v; };
const moldes = sig => { if (sig.moldes) return sig.moldes; const l = []; for (let y = 0; y <= 2 * F; y++) for (let x = 0; x <= 2 * F; x++) l.push(parte(sig, x, y)); Object.defineProperty(sig, 'moldes', { value: l, enumerable: false }); return l; };
const centro = sig => { if (!sig.centro) Object.defineProperty(sig, 'centro', { value: sig.length === M * M * 3 ? parte(sig, 0, 0, M) : parte(sig, F, F), enumerable: false }); return sig.centro; };
const difere = (a, b) => { const u = centro(a); let m = 2; for (const v of moldes(b)) { let s = 0; for (let i = 0; i < u.length; i++) s += u[i] * v[i]; if (1 - s < m) m = 1 - s; } return m; };
const miolo = s => { const L2 = M + 2 * F, v = new Uint8Array(M * M * 3); let q = 0; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = ((j + F) * L2 + i + F) * 3; v[q++] = s[k]; v[q++] = s[k + 1]; v[q++] = s[k + 2]; } return v; };
const guarda = s => Buffer.from(miolo(s)).toString('base64'), abre = t => new Uint8Array(Buffer.from(t, 'base64'));
async function ver(ls, r, pede) {
  const rs = linhasDaLista(ls, r.W, r.H); if (!rs.length) return []; const z = await pede({ cmd: 'grades', n: N, lado: LADO * r.H / 819, pontos: pontos(rs, r.H).map(p => p.map(v => Math.round(v * 10) / 10)) }); if (z.erro || !z.g) return [];
  const g = Buffer.from(z.g, 'base64'), T = N * N * 3; rs.forEach((h, i) => { const o = k => (i * POR + k) * T; h.encaixes = []; for (let k = 0; k < MAX; k++) { const e = olha(g, o(k)); if (!e) break; h.encaixes.push(e); } h.halo = brilho(lupa(g, o(MAX))); h.borda = borda(g, o(MAX + 1)); });
  const todos = rs.flatMap(h => h.encaixes), m = todos.sort((a, b) => b.halo - a.halo)[0]; if (m && m.halo > 29) m.aqui = true; const h1 = [...rs].sort((a, b) => b.halo - a.halo)[0], h2 = [...rs].sort((a, b) => b.borda - a.borda); if (h1.halo > 45) h1.escolhida = true; else if (h2[0].borda > 86 && (!h2[1] || h2[0].borda > h2[1].borda + 15)) h2[0].escolhida = true; return rs;
}
module.exports = { ver, linhasDaLista, linhaDe, pontos, olha, difere, guarda, abre, N, LADO, MAX, POR };
