// Tela de escolher a gema (depois de apertar "Gravar Gema"): acha os nomes, diz quais podem ser escolhidos e em que ordem a build pede.
const GEMAS = require('./dados/gemas.json'), CORTE = require('./dados/cortes.json'), { chave } = require('../../nucleo/texto');
const RODAPE = /selecionar ?arqu|procurar ?[/ ]? ?selecionar/;
const ehGravar = (ls, W, H) => { if (ls.some(l => l.y > H * .93 && RODAPE.test(chave(l.t)))) return true; // ou a caixa de busca no meio da janela, com os níveis em cima
  const no = (l, a, b) => { const c = l.x + l.w / 2; return c > W * a && c < W * b; }; return ls.some(l => l.y > H * .88 && l.y < H * .94 && no(l, .39, .48) && /busque/.test(chave(l.t))) && ls.filter(l => l.y > H * .2 && l.y < H * .88 && no(l, .33, .67) && /^\W*(\d{1,2} )?n.{0,3}[vy]/i.test(l.t)).length > 2; };
// três ou quatro nomes ficam na mesma fileira: separa onde o vão é maior que o espaço entre duas palavras
function pedacos(l) { const out = [[]]; for (const w of [...l.ws].sort((a, b) => a.x - b.x)) { const u = out.at(-1).at(-1); if (u && w.x - u.x - u.w > Math.max(w.h, u.h) * .95) out.push([]); out.at(-1).push(w); } return out; }
const caixa = ws => { const x = Math.min(...ws.map(w => w.x)), y = Math.min(...ws.map(w => w.y)); return { x, y, w: Math.max(...ws.map(w => w.x + w.w)) - x, h: Math.max(...ws.map(w => w.y + w.h)) - y }; };
function opcoes(ls, W, H, idx) {
  const meio = ls.filter(l => l.x + l.w > W * .325 && l.x < W * .675 && l.y > H * .14 && l.y < H * .885), out = [];
  for (const l of meio) for (const p of pedacos(l)) {
    // o vão às vezes some: tenta também partir o pedaço em dois nomes
    const tenta = ws => { const t = ws.map(w => w.t).join(' '); if (t.replace(/[^\p{L}]/gu, '').length < 4) return null; const g = idx.gema.acha(t, .74); return g && { ws, g }; }, um = tenta(p); let achados = um ? [um] : [];
    if (!um || um.g.nota < .86) for (let i = 1; i < p.length; i++) { const a = tenta(p.slice(0, i)), b = tenta(p.slice(i)); if (a && b && (a.g.nota + b.g.nota) / 2 > (um ? um.g.nota : 0) + .04) achados = [a, b]; }
    for (const { ws, g } of achados) { const luz = Math.max(...ws.map(w => Math.max(...w.c))), q = caixa(ws); if (!out.some(o => o.en === g.item[1])) out.push({ nome: g.item[0], en: g.item[1], nota: g.nota, luz, ...q }); }
  }
  // embaixo do nome vem "Nível 10 › Nível 11" (sobe) ou "Nível 11" (cria, ou já está nele)
  const nv = /n.{0,3}[vy].{0,3}[ec1!:.]?/i; for (const o of out) {
    const ws = meio.flatMap(l => l.ws).filter(w => { const c = w.x + w.w / 2, d = w.y - o.y; return d > o.h * .6 && d < o.h * 2.4 && Math.abs(c - o.x - o.w / 2) < H * .062; }).sort((a, b) => a.x - b.x); if (!ws.length) continue;
    const q = caixa(ws); o.sobe = ws.filter(w => w.w > H * .02 && nv.test(w.t)).length > 1 || q.w > H * .055; const n = ws.map(w => w.t.replace(/[Oo]/g, '0').match(/^\d{1,2}$/)).filter(Boolean).map(m => +m[0]).filter(x => x > 0 && x <= 21); if (n.length) o.niveis = n;
  }
  return out;
}
// marcas numeradas na ordem da build. bruta: a gema que ele acabou de escolher, com o nível
function conselho(r, c, { faltam, ativa, cheio }, bruta) {
  const b = c.build, op = r.opcoes, por = new Map(op.map(o => [o.en, o])), tipoDe = en => (GEMAS[en] || [])[1], conta = t => op.filter(o => tipoDe(o.en) === t).length, nvs = c.eu.niveisGemas || {}, tipo = bruta ? { habilidade: 'skill', espirito: 'spirit', reforco: 'support' }[bruta.especie] : ['support', 'spirit', 'skill'].sort((x, y) => conta(y) - conta(x))[0];
  const n = (bruta && bruta.nivel) || null, claras = op.map(o => o.luz).sort((x, y) => y - x), topo = claras[Math.floor(claras.length * .1)] || 255, viva = o => !o || o.luz > topo - 18, // o nome da gema que não pode ser escolhida fica apagado
    vale = h => ativa(h, c.eu) || !!nvs[h.en] && !h.antes, pos = o => (o ? { x: o.x, y: o.y, w: o.w, h: o.h } : null), marca = [];
  if (tipo === 'support') { const v = new Set(); for (const s of faltam(c)) { if (v.has(s.en) || (n && CORTE[s.en] && CORTE[s.en] > n)) continue; v.add(s.en); marca.push({ pt: s.pt, en: s.en, faz: 'liberar', nota: `vai em ${s.em}${cheio && cheio(s.en, c.eu) ? `, mas falta ${cheio(s.en, c.eu)}` : ''}`, corte: CORTE[s.en] || 0, onde: pos(por.get(s.en)) }); } if (n) marca.sort((x, y) => y.corte - x.corte); }
  else {
    const minhas = b.habilidades.filter(h => tipoDe(h.en) === tipo && vale(h)), novas = [], sobem = [];
    for (const h of minhas) { const o = por.get(h.en), t = nvs[h.en]; if (t ? (n && t >= n) || (o && !o.sobe && !viva(o)) : (n && CORTE[h.en] && CORTE[h.en] > n) || (o && !viva(o))) continue; if (o && o.sobe) sobem.push({ h, o, t: t || (o.niveis || [])[0] }); else if (t) { if (o || n) sobem.push({ h, o, t }); } else if (Object.keys(nvs).length) novas.push({ h, o }); }
    for (const { h, o } of novas) marca.push({ pt: h.pt, en: h.en, faz: 'liberar', nota: 'você ainda não tem', onde: pos(o) }); for (const { h, o, t } of sobem) marca.push({ pt: h.pt, en: h.en, faz: 'subir', nota: t && n ? `do nível ${t} para o ${n}` : 'sobe de nível', onde: pos(o) });
    for (const h of b.habilidades.filter(h => tipoDe(h.en) === tipo && h.quando && !h.antes && !vale(h))) { const o = por.get(h.en); if (o && viva(o)) marca.push({ pt: h.pt, en: h.en, faz: 'depois', nota: h.quando.charAt(0).toLowerCase() + h.quando.slice(1), onde: pos(o) }); }
  }
  let i = 0; for (const m of marca) m.n = m.faz === 'depois' ? 0 : ++i; return { tipoGema: tipo, nivel: n, visto: Object.keys(nvs).length > 0, marcas: marca.slice(0, 10) };
}
module.exports = { ehGravar, opcoes, conselho };
