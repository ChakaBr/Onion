// Tela de Habilidades: olha os encaixes de cada habilidade da lista. O jogo só escreve o nome da gema quando se passa por ela,
// então o Onion aprende o desenho junto com o nome e, da próxima vez, reconhece a gema sem ninguém passar por ela.
const { chave, semelhanca } = require('../../nucleo/texto');
const N = 28, LADO = 56, MAX = 6, K = 9; // grade pedida ao leitor; tamanho em pontos numa tela de 819 de altura; encaixes por habilidade; assinatura
const linhaDe = l => l.t.match(/^\W*N[VUYJ][.:;,\s]*([\dIlOo]{1,3})\s*i?\s*[|Il!\[\]1i]?\s*(\D.+)$/i);
// linhas "NV.: 10 | ENGAJAR" da lista, com o nome como está escrito, mesmo que não seja uma gema conhecida
function linhasDaLista(ls, W, H) {
  const s = H / 819, out = []; for (const l of ls) { const m = linhaDe(l); if (!m || l.x > W * .3 || l.y < H * .16 || l.y > H * .81) continue; out.push({ nome: m[2].replace(/\s*\b(dps|dano)\b.*$/i, '').replace(/^[^\p{L}]+|[^\p{L}IVX]+$/gu, '').trim(), x: l.x, y: l.y + l.h / 2, w: l.w, h: l.h }); }
  if (out.length > 2) { const xs = out.map(o => o.x).sort((a, b) => a - b), m = xs[xs.length >> 1]; for (const o of out) o.x = Math.abs(o.x - m) < 12 * s ? o.x : m; for (const o of out) o.x = m; } return out;
}
const pontos = (rs, H) => { const s = H / 819, p = []; for (const r of rs) for (let i = 0; i < MAX; i++) p.push([r.x + (95.5 + 46.4 * i) * s, r.y + 31 * s]); return p; };
// um quadradinho: tem encaixe? está vazio? o cursor está nele? e o desenho da gema
function olha(g, o) {
  const cel = LADO / N, P = (x, y) => { const i = Math.max(0, Math.min(N - 1, Math.floor((x + LADO / 2) / cel))), j = Math.max(0, Math.min(N - 1, Math.floor((y + LADO / 2) / cel))), k = o + (j * N + i) * 3; return [g[k], g[k + 1], g[k + 2]]; }, anel = (cx, cy, r) => { let l = 0, c = 0; for (let a = 0; a < 40; a++) { const t = a / 40 * 6.2832, [R, G, B] = P(cx + r * Math.cos(t), cy + r * Math.sin(t)); l += Math.max(R, G, B); c += R - B; } return [l / 40, c / 40]; };
  let m = [0]; for (let dx = -4; dx <= 4; dx += 1) for (let dy = -4; dy <= 4; dy += 1) { const a = anel(dx, dy, 16)[0]; if (a > m[0]) m = [a, dx, dy]; } if (m[0] < 80) return null; const [, cx, cy] = m, fora = anel(cx, cy, 21);
  const sig = new Uint8Array(K * K * 3); let q = 0, soma = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const x = (i - (K - 1) / 2) * 2, y = (j - (K - 1) / 2) * 2; let R = 0, G = 0, B = 0; for (const [u, v] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) { const c = P(cx + x + u, cy + y + v); R += c[0]; G += c[1]; B += c[2]; } sig[q++] = R / 4; sig[q++] = G / 4; sig[q++] = B / 4; soma += Math.max(R, G, B) / 4; }
  return { vazio: soma / K / K < 52, aqui: fora[0] > 45 && fora[1] > 22, sig };
}
const difere = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
const guarda = s => Buffer.from(s).toString('base64'), abre = t => new Uint8Array(Buffer.from(t, 'base64'));
async function ver(ls, r, pede) {
  const rs = linhasDaLista(ls, r.W, r.H); if (!rs.length) return []; const z = await pede({ cmd: 'grades', n: N, lado: LADO * r.H / 819, pontos: pontos(rs, r.H).map(p => p.map(v => Math.round(v * 10) / 10)) }); if (z.erro || !z.g) return [];
  const g = Buffer.from(z.g, 'base64'), T = N * N * 3; rs.forEach((h, i) => { h.encaixes = []; for (let k = 0; k < MAX; k++) { const e = olha(g, (i * MAX + k) * T); if (!e) break; h.encaixes.push(e); } }); return rs;
}
module.exports = { ver, linhasDaLista, pontos, olha, difere, guarda, abre, N, LADO, MAX, K };
