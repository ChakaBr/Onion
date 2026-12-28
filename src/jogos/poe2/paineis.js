// Comparação: dois ou mais quadros de item na tela. Cada quadro tem a linha "ANEL: NÍVEL DO ITEM 28" e o texto todo centralizado,
// então essa linha e o eixo dela separam um quadro do outro, mesmo quando eles ficam colados.
const { linhas } = require('../../nucleo/quadros'), { chave, parecido, semelhanca } = require('../../nucleo/texto');
const meio = l => l.x + l.w / 2, letras = t => chave(t).replace(/[\d ]+/g, '');
const ehNivel = t => { const p = letras(t); return p.length >= 9 && semelhanca(p.slice(-11), 'niveldoitem') > .7; };
const ehRequer = t => /[:;]/.test(t) && semelhanca(letras(t).slice(0, 6), 'requer') > .8;
const PE = /^(\W*\S{0,3}\s)?(equ[il]pad[oa0]\b|equ[il]pa\S{0,2}$|.*(resgatar|desequ[il]par|vender [il]t|rec[il]clar|[il]dent[il]f[il]car \d|comprar [il]t|pegar|largar|adicionar ao))/;
const ehPe = t => { const c = chave(t); return c.length < 60 && (PE.test(c) || /^(\S{1,3} )?equ[il]par\b/.test(c) || semelhanca(c, 'equipado') > .8); };
const LADO = ['prefixo', 'sufixo', 'implicito', 'unico', 'encantamento', 'criado', 'fraturado'], TIER = /^(t[\dilo]{1,2}|[ui1l]|cow?|tio)$/;
const rotu = t => chave(t).replace(/0/g, 'o').replace(/1/g, 'i').replace(/[^a-z]+/g, '');
const quaseLado = t => { const c = rotu(t); return !c.length || (c.length < 13 && LADO.some(l => semelhanca(c, l.slice(-Math.max(3, c.length))) > .49 || semelhanca(c, l.slice(0, Math.max(3, c.length))) > .49)); }; // rótulo cortado pela metade
const ehLado = t => { const c = rotu(t); return c.length >= 3 && LADO.some(l => semelhanca(c, l) > .7 || (c.length < l.length && l.endsWith(c))); };

// tira "Prefixo", "Sufixo" e "T6" das beiradas: são rótulos do modo de informações avançadas
function semRotulos(l, cx, h) {
  let ws = l.ws.slice(), a = null, b = null; const vao = (p, q) => q.x - p.x - p.w;
  // sobra na beirada, longe do texto: rótulo cortado, enfeite da moldura ou rótulo do vizinho
  for (let i = 0; i < 2 && ws.length > 1; i++) if (meio(ws[0]) < cx - h * 5 && vao(ws[0], ws[1]) > h * 1.6 && !/\d.*\d/.test(ws[0].t) && quaseLado(ws[0].t)) { const w = ws.shift(); if (ehLado(w.t)) a = a || w; }
  for (let i = 0; i < 3 && ws.length > 1; i++) { const w = ws.at(-1); if (meio(w) > cx + h * 5 && vao(ws.at(-2), w) > h * 1.1 && (ehLado(w.t) || (TIER.test(chave(w.t)) && i < 2 && ws.length > 2 && ehLado(l.ws.at(-1).t)) || /^t[\dilo]\S{0,3}$/.test(chave(w.t)))) ws.pop(); }
  while (ws.length && meio(ws[0]) < cx - h * 3 && ehLado(ws[0].t) && (ws.length === 1 || vao(ws[0], ws[1]) > h * .9 || ehLado(ws[1].t))) { const w = ws.shift(); a = a || w; }
  if (ws.length && meio(ws.at(-1)) > cx + h * 3 && TIER.test(chave(ws.at(-1).t)) && (ws.length === 1 || vao(ws.at(-2), ws.at(-1)) > h * 1.1)) b = ws.pop();
  return { ws, a, b };
}
const junta = ws => { const x = Math.min(...ws.map(w => w.x)), y = Math.min(...ws.map(w => w.y)), g = ws.reduce((a, w) => (w.w > a.w ? w : a), ws[0]); return { t: ws.map(w => w.t).join(' '), x, y, w: Math.max(...ws.map(w => w.x + w.w)) - x, h: Math.max(...ws.map(w => w.y + w.h)) - y, c: g.c, f: Math.min(...ws.map(w => w.f)), ws }; };

// o centro do quadro é onde a maioria das linhas em volta da âncora se alinha
function eixo(a, ls) {
  const perto = ls.filter(l => l.y > a.y - a.h * 4.5 && l.y < a.y + a.h * 11 && Math.min(l.x + l.w, a.x + a.w) - Math.max(l.x, a.x) > 0 && l.w > a.h * 3); let m = { c: meio(a), n: 0 };
  for (const l of perto) { const c = meio(l), v = perto.filter(o => Math.abs(meio(o) - c) < a.h * .75), n = v.length - Math.abs(c - meio(a)) / (a.h * 40); if (n > m.n) m = { c: v.map(meio).sort((x, y) => x - y)[v.length >> 1], n }; }
  return m.c;
}
function geometria(ls) {
  let an = ls.filter(l => ehNivel(l.t)).map(l => ({ ...l, tipo: 'nivel' })); const abaixo = (r, a) => r.y > a.y && r.y < a.y + a.h * 13 && Math.min(r.x + r.w, a.x + a.w) - Math.max(r.x, a.x) > 0;
  for (const r of ls.filter(l => ehRequer(l.t))) if (!an.some(a => abaixo(r, a))) an.push({ ...r, tipo: 'requer' });
  const ps = an.map(a => ({ a, h: a.h, cx: eixo(a, ls), y: a.y })).sort((p, q) => p.y - q.y);
  // duas âncoras no mesmo lugar são o mesmo quadro lido em pedaços
  const u = ps.filter((p, i) => !ps.slice(0, i).some(q => Math.abs(q.cx - p.cx) < p.h * 2 && Math.abs(q.y - p.y) < p.h * 3));
  for (const p of u) { p.topo = sobe(p, ls); } for (const p of u) { const prox = u.filter(q => q !== p && q.y > p.y && Math.abs(q.cx - p.cx) < p.h * 16).map(q => q.topo); p.fim = desce(p, ls, Math.min(...prox, 1e9)); }
  // os atributos ficam um pouco fora do centro por causa dos rótulos; o cabeçalho (até "Requer") fica no centro da moldura
  for (const p of u) { const den = ls.filter(l => l.y >= p.topo - 2 && l.y < p.fim && Math.abs(meio(l) - p.cx) < p.h * 1.6), rq = den.find(l => ehRequer(l.t)), c = den.filter(l => l.y <= (rq ? rq.y + 2 : p.y + p.h)).map(meio).sort((a, b) => a - b); p.cf = c.length ? c[c.length >> 1] : p.cx; }
  for (const p of u) { let hw = p.h * 5; const den = ls.filter(l => l.y >= p.topo - 2 && l.y < p.fim); for (const l of den) if (Math.abs(meio(l) - p.cx) < p.h * 1.3) hw = Math.max(hw, l.w / 2); p.hw = hw; }
  for (const p of u) { // até onde vai a casa de cada um: metade do caminho até o vizinho do lado
    p.x0 = p.cx - p.hw - p.h * 8; p.x1 = p.cx + p.hw + p.h * 8;
    for (const q of u) { if (q === p || q.topo > p.fim || q.fim < p.topo) continue; if (q.cx > p.cx + p.h * 4) p.x1 = Math.min(p.x1, Math.max(p.cx + p.hw, (p.cx + p.hw + q.cx - q.hw) / 2)); else if (q.cx < p.cx - p.h * 4) p.x0 = Math.max(p.x0, Math.min(p.cx - p.hw, (q.cx + q.hw + p.cx - p.hw) / 2)); }
  }
  // os rótulos "Prefixo", "Sufixo" ficam na beirada esquerda do quadro: marcam onde ele começa e onde o vizinho acaba
  const rot = ls.flatMap(l => l.ws).filter(w => { const c = rotu(w.t); return c.length > 4 && LADO.some(k => semelhanca(c, k) > .7); });
  for (const p of u) {
    const m = rot.filter(w => w.y > p.topo && w.y < p.fim && w.x + w.w < p.cx - p.h * 3 && w.x > p.cx - p.hw - p.h * 14 && !u.some(q => q !== p && w.x < q.cx && w.x > q.cx - q.hw && w.y > q.topo && w.y < q.fim)), perto = m.filter(w => !u.some(q => q !== p && q.cx < p.cx && q.cx > w.x && w.y > q.topo && w.y < q.fim)); if (!perto.length) continue;
    const e = Math.min(...perto.map(w => w.x)), d = Math.max(...perto.map(w => w.x + w.w)); p.x0 = e - p.h * .6; p.t0 = Math.min(d + p.h * .3, p.cx - p.hw); for (const q of u) if (q !== p && q.cx < p.cx - p.h * 4 && q.topo < p.fim && q.fim > p.topo) q.x1 = Math.max(q.cx + q.hw, e - p.h * .5);
  }
  return u;
}
const noEixo = (l, p, f = 1) => l.x < p.cx + p.h * f && l.x + l.w > p.cx - p.h * f;
function sobe(p, ls) { const nv = p.a.tipo === 'nivel'; let y = p.y, n = nv ? 3 : 11; for (const l of ls.filter(l => l.y + l.h / 2 < p.y && noEixo(l, p, nv ? 1 : 7)).sort((a, b) => b.y - a.y)) { if (y - l.y - l.h > p.h * 2.1 || ehPe(l.t) || !n--) break; y = Math.min(y, l.y); } return y; }
function desce(p, ls, limite) { let y = p.y + p.h, pe = false; for (const l of ls.filter(l => l.y > p.y + p.h * .5 && l.y + l.h * .6 < limite && noEixo(l, p, 9)).sort((a, b) => a.y - b.y)) { if (l.y - y > p.h * 5) break; y = Math.max(y, l.y + l.h); if (ehPe(l.t) && noEixo(l, p, 2)) { pe = true; break; } } p.pe = pe; return y; }

// junta as palavras da casa em linhas inteiras, sem partir quando falta um pedaço no meio
function fileiras(brutas, p, folga = 0) {
  const dentro = brutas.map(l => l.filter(w => { const x = w[1] + w[3] / 2, y = w[2] + w[4] / 2; return x > p.x0 && x < p.x1 && y > p.topo - p.h * (.3 + folga) && y < p.fim + p.h * (.3 + folga * .4); })).filter(l => l.length), out = [], a = [], b = [];
  for (const l of linhas(dentro, true)) { const r = semRotulos(l, p.cx, p.h); if (r.a) a.push(r.a.x); if (r.b) b.push(r.b.x + r.b.w); if (r.ws.length) { const j = junta(r.ws); if (j.w > p.h * 3 || Math.abs(meio(j) - p.cx) < p.h * 5) out.push(j); } } // sujeira solta na beirada não é linha
  return { ls: out, borda: [a.length ? Math.min(...a) : null, b.length ? Math.max(...b) : null] };
}
function regiao(p, W, H) { const x = Math.max(0, Math.floor(p.x0)), y = Math.max(0, Math.floor(p.topo - p.h * 3.2)); return { x, y, w: Math.min(W, Math.ceil(p.x1)) - x, h: Math.min(H, Math.ceil(p.fim + p.h * 1.6)) - y, escala: Math.max(1, Math.min(4, 42 / p.h)) }; }
// linhas de um quadro têm distância certinha: um vão de duas linhas quer dizer que uma não foi lida
const alt = l => l.y + l.h / 2;
function buracos(ls, p) {
  const ds = []; for (let i = 1; i < ls.length; i++) { const d = alt(ls[i]) - alt(ls[i - 1]); if (d > p.h * .9 && d < p.h * 1.7) ds.push(d); } if (ds.length < 3) return []; const passo = ds.sort((a, b) => a - b)[ds.length >> 1], out = [], rq = ls.findIndex(l => ehRequer(l.t)); if (rq < 0) return [];
  for (let i = rq + 1; i < ls.length; i++) { const a = ls[i - 1], b = ls[i], d = alt(b) - alt(a); if (d > passo * 1.82) out.push({ a, b, y0: alt(a) + passo * .55, y1: alt(b) - passo * .55, passo }); if (ehPe(b.t)) break; } return out;
}
module.exports = { alt, buracos, geometria, fileiras, regiao, ehPe, ehNivel, ehRequer, junta, meio };
