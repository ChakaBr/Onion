// Entende uma foto do Path of Exile 2 em português: item, gema, lista de Habilidades ou árvore de Passivas.
const { linhas, quadros } = require('../../nucleo/quadros');
const { chave, parecido, semelhanca, Indice, numero } = require('../../nucleo/texto');
const EN = require('./encaixes'), MER = require('./mercado'), P = require('./paineis'), DIG = require('../../nucleo/algarismos'), GR = require('./gravar');
const ITENS = require('./dados/itens.json'), ATRIB = require('./dados/atributos.json');

const CLASSES = { // como o jogo escreve a classe na janelinha -> categoria
  'espada de duas maos': 'Two Hand Sword', 'espada de uma mao': 'One Hand Sword', 'machado de duas maos': 'Two Hand Axe', 'machado de uma mao': 'One Hand Axe',
  'maca de duas maos': 'Two Hand Mace', 'maca de uma mao': 'One Hand Mace', arco: 'Bow', besta: 'Crossbow', lanca: 'Spear', bastao: 'Warstaff', cajado: 'Staff', varinha: 'Wand', cetro: 'Sceptre',
  adaga: 'Dagger', mangual: 'Flail', talisma: 'Talisman', foco: 'Focus', escudo: 'Shield', broquel: 'Buckler', tarja: 'Targe', aljava: 'Quiver', elmo: 'Helmet', luvas: 'Gloves', botas: 'Boots',
  peitoral: 'Body Armour', 'armadura corporal': 'Body Armour', 'armadura de corpo': 'Body Armour', anel: 'Ring', amuleto: 'Amulet', cinto: 'Belt', patua: 'Charm', frasco: 'Flask', 'frasco de vida': 'Flask', 'frasco de mana': 'Flask', joia: 'Jewel',
};
const LUGAR = { 'Two Hand Sword': 'arma', 'One Hand Sword': 'arma', 'Two Hand Axe': 'arma', 'One Hand Axe': 'arma', 'Two Hand Mace': 'arma', 'One Hand Mace': 'arma', Bow: 'arma', Crossbow: 'arma', Spear: 'arma', Warstaff: 'arma', Staff: 'arma', Wand: 'arma', Sceptre: 'arma', Dagger: 'arma', Flail: 'arma', Talisman: 'arma',
  Focus: 'escudo', Shield: 'escudo', Buckler: 'escudo', Targe: 'escudo', CrestShield: 'escudo', Quiver: 'escudo', Helmet: 'elmo', Gloves: 'luvas', Boots: 'botas', 'Body Armour': 'peitoral', Ring: 'anel', Amulet: 'amuleto', Belt: 'cinto', Charm: 'patua', Flask: 'frasco', Jewel: 'joia' };
const BOTOES = /^(equipar|equipado|desequipar|resgatar do bau|bau|usar|comprar item|inspecionar|comparar|vender|largar|mostrar missao|gravar gema.*|desvincular.*|selecao de gemas|pegar)$/;

const MIUDAS = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'a', 'o', 'em', 'com']);
const bonito = t => t.replace(/(^|\s)[^\p{L}\s]+(?=\s|$)/gu, ' ').trim().toLocaleLowerCase('pt-BR').replace(/å/g, 'ã').replace(/ä/g, 'ã').replace(/ö/g, 'õ').split(/\s+/).map((p, i) => (i && MIUDAS.has(p) ? p : p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1))).join(' ');
const semGrau = s => s.replace(/\s+[IVX1l|]+$/, '');
const idx = {
  base: new Indice(ITENS.filter(i => i[2] === 'ITEM'), i => i[0]), unico: new Indice(ITENS.filter(i => i[2] === 'UNIQUE'), i => i[0]), gema: new Indice(ITENS.filter(i => i[2] === 'GEM'), i => i[0]),
  atrib: new Indice(ATRIB, a => a[0].replace(/#/g, '')), classe: new Indice(Object.keys(CLASSES)),
};
const COR = (c) => { // raridade pela cor do nome
  const [r, g, b] = c, m = Math.max(r, g, b), n = Math.min(r, g, b); if (m - n < 34) return 'normal';
  if (b === m && b - r > 22) return g - r > 40 && b - g < 40 ? 'gema' : 'magico';
  if (g === m && g - r > 40) return b > r + 30 ? 'gema' : 'missao';
  if (r === m && r - g > 48 && g - b > 10) return 'unico';
  if (r >= g - 14 && g - b > 40) return 'raro';
  return 'moeda';
};

// tira "(20-30)" e devolve o modelo com # e os números
function modelo(t) {
  const faixa1 = (t.match(/[({\[]\s*(-?\d+(?:[.,]\d+)?)\s*[—–-]\s*(-?\d+(?:[.,]\d+)?)\s*[)}\]]/) || []).slice(1).map(numero);
  const lim = t.replace(/[({\[][\d.,\s—–-]+[)}\]]/g, '').replace(/[—–]/g, '-').replace(/(\d)\s*(?:[oO0°]\s*\/\s*[oO0]|Wo|°\/|0\/0)(?!\d)/g, '$1%').replace(/(\d)[oO](?=[\d%])/g, '$10');
  // só vale número solto: o "0" de "FfSlC0" é letra mal lida
  const n = []; const m = lim.replace(/(?<![\p{L}\d])[+-]?\d+(?:[.,]\d+)*(?![\p{L}])/gu, (v, i, tudo) => { n.push({ v: numero(v), cru: v.replace(/^[+-]/, ''), pc: tudo[i + v.length] === '%' || tudo.slice(i + v.length, i + v.length + 2) === ' %' }); return '#'; });
  return { m, n, faixa1, semSinal: /^\W{0,2}4\d/.test(lim) && !/^\W{0,2}[+-]/.test(lim) };
}
// a mesma linha é consultada várias vezes na mesma leitura: guarda a resposta
const guarda = f => { const m = new Map(); return t => { let r = m.get(t); if (r === undefined) { if (m.size > 4000) m.clear(); m.set(t, r = f(t)); } return r && !Array.isArray(r) ? { ...r, valores: r.valores.slice() } : r; }; };
const atributo = guarda(t => atributoNovo(t)), qualquerAtributo = guarda(t => qualquerNovo(t));
function atributoNovo(t) {
  const { m, n, faixa1, semSinal } = modelo(t); if (parecido(m.replace(/#/g, '')).length < 5) return null;
  const r = idx.atrib.acha(m.replace(/#/g, ''), .84); if (!r) return null;
  const [pt, en, melhor, nega] = r.item; const q = (pt.match(/#/g) || []).length;
  if (q > n.length) return null;
  // "10%" lido como "1096": o sinal de porcento virou 96
  const pcs = [...pt.matchAll(/#(%?)/g)].map(x => x[1] === '%');
  const valores = n.slice(0, Math.max(1, q)).map((x, i) => { let v = x.v; if (pcs[i] && !x.pc && /\d9[6G]$/.test(x.cru)) v = numero(x.cru.slice(0, -2)); return nega ? -v : v; }); if (valores[0] === 0) return null;
  // "+22%" lido como "422%": o jogo sempre põe sinal nestes atributos, então um 4 na frente, sem sinal, é o +
  if (semSinal && /^#%? to /.test(en) && valores.length === 1) { const c = String(Math.abs(valores[0])), menor = parseFloat(c.slice(1)); if (c.length > 1 && (!faixa1.length || (menor >= faixa1[0] && menor <= faixa1[1]))) valores[0] = menor; }
  const x = Math.abs(valores[0]), torto = /\d\)|\(\d|\d-\d/.test(t.replace(/[({\[]\s*-?[\d.,]+\s*[—–-]\s*-?[\d.,]+\s*[)}\]]/g, '')), cabe = !torto && (!faixa1.length || (x >= Math.min(...faixa1.map(Math.abs)) && x <= Math.max(...faixa1.map(Math.abs))) || q > 1);
  return { pt, en, melhor, valores, nota: r.nota, ...(faixa1.length ? { faixa: faixa1 } : {}), ...(cabe ? {} : { duvida: true }) };
}
// tenta a linha sozinha e, se não der, junto com a de baixo (atributo quebrado em duas linhas)
function atributos(ls) {
  const out = [], sobra = [];
  for (let i = 0; i < ls.length; i++) {
    const a = atributo(ls[i].t); let j = null;
    if (ls[i + 1]) { j = atributo(ls[i].t + ' ' + ls[i + 1].t); }
    if (j && (!a || j.nota > a.nota + .02) && j.pt.length > ls[i].t.length * .9) { out.push({ ...j, y: ls[i].y, y2: ls[i + 1].y }); i++; } else if (a) out.push({ ...a, y: ls[i].y }); else sobra.push(ls[i]);
  }
  return { out, sobra };
}

const val = (ls, re) => { for (const l of ls) { const m = chave2(l.t).match(re); if (m) return m; } return null; };
// "Dano Físico: 62-92" -> { fisico: '62-92' }, aceitando letra trocada no rótulo
const ROTULOS = { fisico: 'dano fisico', elemental: 'dano elemental', fogo: 'dano de fogo', frio: 'dano de frio', eletrico: 'dano eletrico', caos: 'dano de caos', aps: 'ataques por segundo', critico: 'chance de golpe critico', requer: 'requer', armadura: 'armadura', evasao: 'evasao', escudo: 'escudo de energia', qualidade: 'qualidade', nivelItem: 'nivel do item' };
const RK = Object.entries(ROTULOS).map(([k, v]) => [k, parecido(v)]);
function campos(ls) {
  const o = {};
  for (const l of ls) {
    const m = l.t.match(/^(.{4,28}?)\s*[:;.]\s*(.*\d.*)$/); if (!m) continue; const p = parecido(m[1]);
    const r = RK.map(([k, v]) => [k, semelhanca(p, v)]).sort((a, b) => b[1] - a[1])[0]; if (r[1] > .72 && !(r[0] in o)) o[r[0]] = m[2];
  }
  return o;
}
const faixa = s => { const m = String(s || '').replace(/[—–~]/g, '-').replace(/[lI|]/g, '1').match(/(\d+)\s*-\s*(\d+)/); return m ? [+m[1], +m[2]] : null; };
const faixas = s => [...String(s || '').replace(/[—–~]/g, '-').matchAll(/(\d+)\s*-\s*(\d+)/g)].map(m => [+m[1], +m[2]]);
const chave2 = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[—–]/g, '-').replace(/\s*([:.,-])\s*/g, '$1');

// item mágico traz a base no começo do nome ("Rubi Impactante do Arremesso"): procura do maior pedaço para o menor
function acheBase(t, classe) {
  const ps = t.replace(/ de qualidade superior$/i, '').split(/\s+/).filter(p => /[\p{L}\d]/u.test(p)); let m = null;
  for (let n = Math.min(ps.length, 6); n >= 1; n--) { const s = ps.slice(0, n).join(' '); if (parecido(s).length < 4) break; let r = idx.base.acha(s, n === ps.length || classe ? .8 : .88); if (r && classe && r.nota < .88 && r.item[3] !== classe) r = null; if (r && (!m || r.nota > m.nota + .06)) m = r; if (m && n === ps.length) break; }
  return m;
}
const BRUTAS = { 'gema de habilidade bruta': 'habilidade', 'gema de reforco bruta': 'reforco', 'gema de espirito bruta': 'espirito', 'gema espiritual bruta': 'espirito' }, ehBruta = t => { const p = parecido(t.replace(/\(.*$/, '')), l = Object.keys(BRUTAS).map(g => [semelhanca(p, parecido(g)), g]).sort((a, b) => b[0] - a[0])[0]; return l[0] > .8 ? l[1] : undefined; };

function item(q) {
  const ls = q.linhas, tx = ls.map(l => chave(l.t)); let ic = -1, classe = null;
  for (let i = 0; i < Math.min(ls.length, 7); i++) {
    const s = tx[i].replace(/\s*n\S{1,4}[li1] ?d\S{0,2} ?\S{1,3}em\b.*$/, '').trim(); if (s.length > 24) continue;
    const c = idx.classe.acha(s, s.length < 7 ? .74 : .8); if (c) { ic = i; classe = CLASSES[c.item]; break; }
  }
  const pilha = ls.findIndex((l, i) => i < 5 && semelhanca(parecido('tamanho da pilha'), parecido(l.t).slice(0, 14)) > .72);
  const cab = ls.findIndex((l, i) => i > 0 && (/[:;]\s*\S/.test(l.t) || P.ehNivel(l.t) || /\bitem \d+$/.test(tx[i]))), topo = ls.slice(0, ic > 0 ? ic : pilha > 0 ? pilha : cab > 0 && cab < 4 ? cab : Math.min(3, ls.length));
  const corpo = ls.slice(ic >= 0 ? ic + 1 : pilha >= 0 ? pilha + 1 : topo.length);
  const equipado = tx.some(t => /^equ[il]pad[oa0]\b/.test(t) || (semelhanca(t, 'equipado') > .85 && !/^equipar/.test(t)));
  const base = topo.map(l => acheBase(l.t, classe)).filter(Boolean).sort((a, b) => b.nota - a.nota)[0];
  const cor = topo.length ? COR(topo[0].c) : 'normal';
  // moeda, runa, núcleo, gema bruta
  const bruta = ls.slice(0, 3).map(l => [ehBruta(l.t), l]).find(b => b[0]);
  if (pilha >= 0 || bruta) {
    const nome = bruta ? bruta[1].t : topo.map(l => l.t).join(' ').trim(), nv = bruta ? nome.match(/v[eao]l\s*[:.]?\s*([\dIlOo]+)/i) || [0, 0] : null, b = nv ? null : base || idx.base.acha(nome, .74);
    const p = pilha >= 0 ? chave2(ls[pilha].t).match(/(\d[\d.]*)\s*\/\s*(\d+)/) : null;
    return { tipo: nv ? 'gemaBruta' : 'moeda', nome: b ? b.item[0] : bruta ? ({ habilidade: 'Gema de Habilidade Bruta', reforco: 'Gema de Reforço Bruta', espirito: 'Gema Espiritual Bruta' })[BRUTAS[bruta[0]]] : nome.replace(/\s*\(.*$/, ''), en: b && b.item[1], categoria: b ? b.item[3] : nv ? 'UncutSkillGem' : '', nivel: nv ? +String(nv[1]).replace(/[Il]/g, '1').replace(/[Oo]/g, '0') : null, especie: bruta ? BRUTAS[bruta[0]] : null, quantidade: p ? +p[1].replace('.', '') : 1, quadro: q, seguro: !!(b || nv) };
  }
  if (tx.slice(0, 5).some(t => /item de missao/.test(t))) return { tipo: 'missao', nome: topo.map(l => l.t).join(' '), quadro: q, seguro: true };
  const unico = topo.map(l => idx.unico.acha(l.t, cor === 'unico' ? .7 : .8)).filter(u => u && (u.nota >= .8 || (base && u.item[4] === base.item[1]))).sort((a, b) => b.nota - a.nota)[0], uBase = unico && cor === 'unico' ? ITENS.find(i => i[2] === 'ITEM' && i[1] === unico.item[4]) : null;
  if (ic < 0 && !base && !uBase) return null;
  const cat = classe || (base && base.item[3]) || (uBase && uBase[3]) || ''; const { out } = atributos(corpo.filter(l => !BOTOES.test(chave(l.t))));
  if (ic < 0 && out.length < 1) return null;
  // lista de tipos do Mercado de Trocas ("Tarja, Foco, Broquel, Anel…") não é item: um item tem nível, exigência ou atributo
  if (tx.filter(t => t.length < 25 && !!idx.classe.acha(t.replace(/^qualquer /, ''), .86)).length > 2) return null; const prova = ls.some(l => P.ehRequer(l.t) || P.ehNivel(l.t)) || /\d/.test(corpo.map(l => l.t).join('')) && (out.length > 0 || corpo.some(l => /[:;]\s*\+?\d/.test(l.t))); if (!prova && !equipado && !tx.some(t => semelhanca(t, 'sem identificacao') > .75) && !base && !uBase) return null;
  const rl = corpo.find(l => P.ehRequer(l.t)); if (rl) for (let i = out.length - 1; i >= 0; i--) if (out[i].y < rl.y) out.splice(i, 1); // acima de "Requer" são dados da peça, não atributos
  const cp = campos(corpo), f = faixa(cp.fisico), el = ['elemental', 'fogo', 'frio', 'eletrico', 'caos'].flatMap(k => faixas(cp[k])), am = String(cp.aps || '').match(/(\d)\s*[.,]\s*(\d+)/), sem = String(cp.aps || '').match(/^\D*(\d)(\d\d)\D*$/), aps = am ? +(am[1] + '.' + am[2]) : sem ? +(sem[1] + '.' + sem[2]) : null;
  const rq = String(cp.requer || '').match(/v[eao]l\s*:?\s*(\d+)/i) || (rl ? chave2(rl.t).match(/:?\D{0,8}(\d{1,2})\b/) : val(corpo, /nivel (\d+)/));
  const it = { tipo: 'equipamento', lugar: LUGAR[cat] || '', categoria: cat, raridade: cor === 'moeda' ? 'raro' : cor, nome: bonito((topo[0] || { t: '' }).t), base: base ? base.item[0] : bonito((topo[1] || { t: '' }).t), equipado, classeLida: !!classe, atributos: out, quadro: q, seguro: !!(classe || base || uBase) };
  if (uBase && !base) it.base = uBase[0];
  const u = unico; if (u && (it.raridade === 'unico' || u.nota > .95)) { it.raridade = 'unico'; it.nome = u.item[0]; it.en = u.item[1]; }
  if (rq) it.nivel = +rq[1];
  if (f || el.length) { it.fisico = f || [0, 0]; it.aps = aps; if (aps) { it.dpsFisico = (it.fisico[0] + it.fisico[1]) / 2 * aps; it.dpsTotal = it.dpsFisico + el.reduce((s, m) => s + (m[0] + m[1]) / 2, 0) * aps; } }
  for (const k of ['armadura', 'evasao', 'escudo']) { const m = String(cp[k] || '').match(/\d+/); if (m) it[k] = +m[0]; }
  const azul = corpo.filter(l => { const [r, g, b] = l.c; return b - r > 14 && l.t.length > 9 && !BOTOES.test(chave(l.t)); }); it.perdidas = azul.filter(l => !out.some(a => Math.abs(a.y - l.y) < 4 || (a.y2 && l.y >= a.y - 3 && l.y <= a.y2 + 3))).length;
  it.corrompido = tx.some(t => t === 'corrompido'); if (cp.qualidade) { const m = cp.qualidade.match(/\d+/); if (m) it.qualidade = Math.min(+m[0], 50); }
  if (tx.some(t => semelhanca(t, 'sem identificacao') > .75)) it.semIdentificar = true;
  if (cat === 'Flask') { const m = tx.map(t => t.match(/recupera (\d[\d ]*) de (vida|mana)/)).find(Boolean); if (m) it.recupera = { n: +m[1].replace(/ /g, ''), de: m[2] }; }
  if (rl && (rl.ws || []).some(w => w.c[0] > 150 && w.c[0] - w.c[1] > 80 && w.c[0] - w.c[2] > 80)) it.naoPode = true; // o jogo pinta de vermelho o que falta
  const eq = ls.map(l => l.t.match(/equ\S{4,6}\s*[:;.]?\s*con\S{4,6}\s+de\s+ar\S{2,3}\s+([IVl1|]{1,3})\s*$/i)).find(Boolean); if (eq) it.conjunto = Math.min(3, eq[1].length);
  return it;
}

// "ÁREA AMPLIFICADA I" -> o item certo, com o grau conferido à parte (a leitura confunde II com Il)
function comGrau(t, corte = .8) {
  const g = idx.gema.acha(t, corte); if (!g) return null; let it = g.item; const gr = t.trim().match(/\s([IVXl1|]{1,4})$/), nome = semGrau(it[0]);
  if (gr) { const grau = gr[1].replace(/[l1|]/g, 'I'); it = ITENS.find(x => x[2] === 'GEM' && x[0] === nome + ' ' + grau) || it; } else if (/ I{1,3}$/.test(it[0])) it = ITENS.find(x => x[2] === 'GEM' && x[0] === nome) || it; return { it, nota: g.nota, grau: !!gr };
}
// O nome da gema às vezes some na leitura da tela inteira. Relê só a faixa do nome, ampliada, na mesma foto: leva uns 10 ms.
async function tituloDaGema(ls, r, pede) {
  const e = r.H / 819, meio = ls.filter(l => l.x > r.W * .28 && l.y > r.H * .06 && l.y < r.H * .9), cat = meio.find(l => /[:;]/.test(l.t) && semelhanca(parecido(l.t.split(/[:;]/)[0]), 'categoria') > .75), nv = !cat && meio.find(l => /^n\S{2,4} \d{1,2}$/.test(chave(l.t)) && meio.some(o => o.y > l.y && o.y < l.y + 90 * e && Math.abs(o.x - l.x) < 12 * e && /^(custo|reserva|requer|dano de ataque|tempo de)/.test(chave(o.t)))), a = cat || nv; if (!a) return null;
  for (const sobe of [71, 90]) { const y = Math.round(a.y - sobe * e); if (y < 0) continue; const z = await pede({ cmd: 'reler', x: Math.max(0, Math.round(a.x - 6 * e)), y, w: Math.round(300 * e), h: Math.round(24 * e), escala: Math.max(1.5, 3 / (e > 1.3 ? 1.5 : 1)) }); r.ms += z.ms || 0; if (z.erro) return null;
    for (const l of linhas(z.linhas || [])) { const t = l.t.replace(/^[^\p{L}]+/u, ''), g = t.length > 3 && comGrau(t, .82); if (g && g.it[3].startsWith('Support') === !!cat) return { ...g, sup: !!cat, y, x: a.x, nivel: nv ? +chave(nv.t).match(/(\d+)$/)[1] : null }; } } return null;
}
// a gema tem o nome no topo (com ícone ao lado) e o corpo alinhado à esquerda: procura pelo que vem logo abaixo do nome
function gemas(ls) {
  const out = [], soltas = [];
  for (const l of ls) {
    const corpo = ls.filter(o => o.y > l.y + l.h * .5 && o.y < l.y + l.h * 15 && o.x > l.x - l.h * 5 && o.x < l.x + l.h * 24).slice(0, 14), t = corpo.map(o => chave(o.t));
    if (corpo.length < 3) continue; const cat = corpo.slice(0, 8).find(o => semelhanca(parecido(o.t).slice(0, 9), 'categoria') > .76), req = corpo.slice(0, 8).some(o => semelhanca(parecido(o.t).slice(0, 18), parecido('requisitos do reforço')) > .7);
    const sup = !!(semelhanca(parecido(corpo[0].t), parecido('reforço')) > .7 || (cat && req)), hab = !sup && t.slice(0, 7).some(x => /^n\S{2,4} \d{1,2}$/.test(x)) && t.slice(0, 9).some(x => /^(custo|requer|tempo de|dano de ataque|reserva)/.test(x));
    if (!sup && !hab) continue;
    const g = idx.gema.acha(l.t, .8); if (!g) { // habilidade que vem da arma, de um item ou da ascendência não está na lista de gemas: vale o nome escrito, na cor de gema e com o tipo logo abaixo
      const nome = l.t.replace(/^[^\p{L}]+|[^\p{L}IVX]+$/gu, '').replace(/^\S{1,2} (?=\p{L}{3})/u, ''), tipo = corpo[0] && Math.abs(corpo[0].y - l.y - l.h) < l.h * 1.4 && chave(corpo[0].t).length < 26 && !/^n\S{2,4} \d{1,2}$/.test(t[0]) /* nível logo abaixo: a linha é das categorias, não o nome */; if (nome.length < 4 || !tipo || /[:;]/.test(l.t) || !(l.c[2] > l.c[0] + 24 && l.c[1] > l.c[0] + 24)) continue;
      const nv0 = t.slice(0, 8).map(x => x.match(/^n\S{2,4} (\d{1,2})$/)).find(Boolean); soltas.push({ tipo: 'gema', nome: bonito(nome), en: null, suporte: sup, nivel: nv0 ? +nv0[1] : null, quadro: caixa([l, ...corpo]), seguro: true, solta: true }); continue; }
    const { it } = comGrau(l.t, .8);
    if (sup !== it[3].startsWith('Support')) continue;
    const nv = t.slice(0, 8).map(x => x.match(/^n\S{2,4} (\d{1,2})$/)).find(Boolean);
    out.push({ tipo: 'gema', nome: it[0], en: it[1], suporte: sup, nivel: nv ? +nv[1] : null, quadro: caixa([l, ...corpo]), seguro: g.nota > .84 });
  }
  if (out.length) return out;
  // o nome não foi lido na tela inteira: "Categoria: Hemocristais" já diz a família, e a releitura ampliada acha o nome
  const c = ls.find(o => semelhanca(parecido(o.t.split(/[:;]/)[0]), 'categoria') > .8 && /[:;]/.test(o.t)); if (!c) return soltas;
  const fam = idx.gema.acha(c.t.split(/[:;]/)[1], .8); if (!fam) return soltas.length ? soltas : [{ tipo: 'gema', nome: bonito(c.t.split(/[:;]/)[1].trim()), en: null, suporte: true, nivel: null, quadro: caixa(ls.filter(o => o.y > c.y - c.h * 6 && o.y < c.y + c.h * 12 && o.x > c.x - c.h * 3 && o.x < c.x + c.h * 22)), seguro: true, solta: true }];
  const irmas = ITENS.filter(x => x[2] === 'GEM' && semGrau(x[0]) === semGrau(fam.item[0])), corpo = ls.filter(o => o.y > c.y - c.h * 6 && o.y < c.y + c.h * 12 && o.x > c.x - c.h * 3 && o.x < c.x + c.h * 22);
  return [{ tipo: 'gema', nome: irmas[0][0], en: irmas[0][1], suporte: true, nivel: null, quadro: caixa(corpo), seguro: irmas.length === 1 }];
}
const caixa = l => { const x = Math.min(...l.map(q => q.x)), y = Math.min(...l.map(q => q.y)); return { linhas: l, x, y, w: Math.max(...l.map(q => q.x + q.w)) - x, h: Math.max(...l.map(q => q.y + q.h)) - y }; };

function habilidades(ls) {
  const out = [];
  for (const l of ls) {
    const m = l.t.match(/^\W*N[VUYJ][.:;,\s]*([\dIlOo]{1,3})\s*i?\s*[|Il!\[\]1i]?\s*(\D.+)$/i); if (!m) continue;
    const g = idx.gema.acha(m[2].replace(/\s*(dps|dano)\b.*$/i, '').replace(/^[^\p{L}]+/u, ''), .72); if (!g) continue;
    let n = parseInt(m[1].replace(/i$/, '').replace(/[Ili]/g, '1').replace(/[Oo]/g, '0'), 10); if (n > 45) n = Math.floor(n / 10); // a barra "|" lida como 1
    out.push({ nome: g.item[0], en: g.item[1], nivel: n, x: l.x, y: l.y, w: l.w, h: l.h });
  }
  return out;
}

// ---------- comparação: vários quadros abertos ao mesmo tempo ----------
const ouro = c => c[0] - c[2] > 24 && Math.abs(c[0] - c[1]) < 26, historia = c => c[0] - c[1] > 40 && c[1] - c[2] > 10, colorida = l => !historia(l.c) && (l.c[2] - l.c[0] > 7 || ouro(l.c));
const zona = ls => { const i = ls.findIndex(l => P.ehRequer(l.t)); let j = ls.findIndex((l, k) => k > i && P.ehPe(l.t)); if (j < 0) j = ls.length; return i < 0 ? [] : ls.slice(i + 1, j); }; // entre "Requer" e o rodapé ficam os atributos
function peso(l) { // de duas leituras da mesma linha, qual presta mais
  const a = atributo(l.t); if (a) return 3 + a.nota + (a.duvida ? -1.5 : a.faixa ? .5 : 0); if (Object.keys(campos([l])).length) return 2.6;
  const b = l.t.length < 60 && !/[:;]/.test(l.t) ? Math.max(...[idx.base.acha(l.t, .72), idx.unico.acha(l.t, .72)].map(x => (x ? x.nota : 0))) : 0; return b ? 1 + b : P.ehPe(l.t) || P.ehNivel(l.t) || P.ehRequer(l.t) ? 1.5 : Math.min(.9, l.t.length / 100);
}
function funde(a, b, h) { const out = b.map(l => ({ l, p: peso(l) })); for (const l of a) { const q = out.find(o => Math.abs(o.l.y + o.l.h / 2 - l.y - l.h / 2) < h * .6), p = peso(l); if (!q) out.push({ l, p }); else if (p > q.p + .01) { q.l = l; q.p = p; } } return out.map(o => o.l).sort((x, y) => x.y - y.y); }
const quadro = (ls, p, borda = []) => { // a moldura do quadro é simétrica: uma beirada conhecida dá a outra
  const e = borda[0] != null && borda[0] > p.x0 - p.h * 2 ? p.cf - borda[0] : 0, d = borda[1] != null && borda[1] < p.x1 + p.h * 4 ? borda[1] - p.cf : 0, m = Math.max(p.hw, e || d); return { linhas: ls, x: p.cf - m, y: p.topo, w: m * 2, h: p.fim - p.topo };
};
// a linha perdeu o começo, o fim ou o número: ainda dá para saber qual é o atributo
const PT = ATRIB.map(a => parecido(a[0].replace(/^[^\p{L}#\d+-]+/u, '').replace(/#/g, '')).replace(/%/g, ''));
const PISTA = [[/^a?for[cg]a$/, '# to Strength', 1], [/^a?destre[zs]a$/, '# to Dexterity', 1], [/^a?inte[il]igen[cg]ia$/, '# to Intelligence', 1], [/encontrad|raridad/, '#% increased Rarity of Items found'], [/vidama/, '# to maximum Life'], [/manama/, '# to maximum Mana'], [/movimen/, '#% increased Movement Speed'], [/danodefog/, '#% to Fire Resistance'], [/danodefri/, '#% to Cold Resistance'], [/danodecao/, '#% to Chaos Resistance'], [/adanoel/, '#% to Lightning Resistance'], [/ementais$/, '#% to all Elemental Resistances']]; // última pista: um pedaço que só existe nesse atributo
function qualAtributo(t) { // "Vinculado: ..." só vale quando a palavra está escrita
  const a = qualquerAtributo(t); if (!a || !/^Vinculado: /.test(a[0]) || /vinc|culad/.test(chave(t))) return a; const s = parecido(a[0].slice(11)); return ATRIB.find(x => parecido(x[0].replace(/^[^\p{L}#\d+-]+/u, '')) === s) || a;
}
function qualquerNovo(t) {
  const m = modelo(t).m.replace(/#/g, ''), k = parecido(m).replace(/[%+-]/g, ''); const curto = PISTA.find(([re, , c]) => c && re.test(k)); if (curto && k.length < 16) return ATRIB.find(a => a[1] === curto[1]); if (k.length < 8) return null; const f = idx.atrib.acha(m, .8); if (f) return f.item;
  const proprio = k.replace(/aumentad[ao]s?|reduzid[ao]s?|em$|^d[ae]/g, ''); // "aumentada em" sozinho não diz nada
  let c = null; if (k.length > 11 && proprio.length > 5) for (let i = 0; i < PT.length; i++) { const q = PT[i]; if (q.length <= k.length || q.length > k.length * 2.2) continue; const n = Math.max(semelhanca(q.slice(-k.length), k), semelhanca(q.slice(0, k.length), k)) - (q.length - k.length) / 400; if (n > .86 && (!c || n > c.n)) c = { n, a: ATRIB[i] }; }
  if (c) return c.a; const g = proprio.length > 5 ? idx.atrib.acha(m, .7) : null; if (g) return g.item; const f2 = PISTA.find(([re]) => re.test(k)); return f2 ? ATRIB.find(a => a[1] === f2[1]) : null;
}
function falhas(it, ls) { // linhas de atributo que não viraram número: guarda qual é o atributo, para saber quanto a dúvida pesa
  return zona(ls).filter(l => colorida(l) && l.t.length > 9 && !it.atributos.some(a => Math.abs(a.y - l.y) < 4 || (a.y2 && l.y >= a.y - 3 && l.y <= a.y2 + 3))).map(l => { const a = qualAtributo(l.t); return { texto: l.t, en: a ? a[1] : null, pt: a ? a[0] : null, y: l.y }; });
}
function montaItem(ls, p, borda) { const it = item(quadro(ls, p, borda)); if (it && it.tipo === 'equipamento') { it.falhas = falhas(it, ls); it.atributos = it.atributos.filter(a => { if (a.duvida) it.falhas.push({ texto: a.pt, en: a.en, pt: a.pt, y: a.y }); return !a.duvida; }); it.perdidas = it.falhas.length; it.painel = p; } return it; }
const vale = i => (i ? 10 + (i.seguro ? 5 : 0) + (i.atributos || []).length * 2 - (i.falhas || []).length + (i.dpsFisico ? 3 : 0) : 0);

const temTinta = (g, w, h) => { let c = 0; const n = g.length / w | 0; for (let x = 0; x < w; x++) { let m = 0; for (let y = 0; y < n; y++) m = Math.max(m, g[y * w + x]); if (m > 135) c++; } return c > h * 3; };
// relê cada quadro ampliado, na mesma foto, e busca nos moldes os números que o leitor do Windows deixou passar
async function refina(s, r, pede) {
  const itens = []; let ms = 0;
  for (const p of s.geo.slice(0, 6)) {
    const a = P.fileiras(r.linhas, p), g = P.regiao(p, r.W, r.H), q = await pede({ cmd: 'reler', ...g }); ms += q.ms || 0;
    const b = q.erro ? { ls: [], borda: [] } : P.fileiras(q.linhas, p, 3), borda = [a.borda[0] ?? b.borda[0], a.borda[1] ?? b.borda[1]]; let ls = funde(a.ls, b.ls, p.h); const fora = ls.reduce((m, l, i) => (l.y < p.y - p.h * .5 && P.ehPe(l.t) ? i : m), -1); ls = ls.slice(fora + 1).filter(l => l.y > p.topo - p.h * 3 && (l.y > p.y || l.t.replace(/[^\p{L}]/gu, '').length > 2));
    // linha que sumiu inteira: relê só aquela faixa. Se tem tinta e não dá para ler, fica registrado como dúvida
    const cegas = []; for (const v of P.buracos(ls, p)) {
      if (!colorida(v.a) && !P.ehRequer(v.a.t) && !colorida(v.b)) continue;
      // atributo comprido quebra e deixa só o número na linha de baixo: "… aumentada em / 49(30-50)%"
      const at = colorida(v.a) && !atributo(v.a.t) ? qualAtributo(v.a.t) : null; if (at && /#%?$/.test(at[0])) { const n = await soNumero(p, r, pede, p.cx - p.h * 5, p.cx + p.h * 5, P.alt(v.a) + v.passo); if (n) { v.a.t += ' ' + n; continue; } } const x = Math.max(0, Math.floor(p.t0 || p.cx - p.hw - p.h * 2)), f = { x, y: Math.max(0, Math.floor(v.y0 - p.h * .55)), w: Math.ceil(Math.min(r.W, p.x1)) - x, h: Math.ceil(v.y1 - v.y0 + p.h * 1.1) }; let achou = 0;
      for (const e of [42, 60, 30]) { const z = await pede({ cmd: 'reler', ...f, escala: Math.max(1, Math.min(5, e / p.h)) }); ms += z.ms || 0; const n = z.erro ? [] : P.fileiras(z.linhas, p, 3).ls.filter(l => l.y + l.h / 2 > v.y0 - p.h * .2 && l.y + l.h / 2 < v.y1 + p.h * .2 && l.t.length > 5); if (n.length) { ls.push(...n); achou = n.length; break; } }
      if (!achou) { const t = await pede({ cmd: 'pedaco', x: f.x, y: Math.ceil(v.y0 - p.h * .3), w: f.w, h: Math.max(6, Math.floor(v.y1 - v.y0 + p.h * .6)) }); if (t.cinza && temTinta(Buffer.from(t.cinza, 'base64'), t.w, p.h)) cegas.push(v); }
    }
    ls.sort((a, b) => a.y - b.y);
    for (const l of zona(ls)) { const at = atributo(l.t); if ((at && !at.duvida) || l.t.length < 5 || historia(l.c)) continue; if (!at && !qualAtributo(l.t)) ms += await palavraNaCaixa(l, p, r, pede); const n = await numero2(l, at, p, r, pede); ms += n.ms; if (n.t) l.t = n.t; }
    const it = montaItem(ls, p, borda); if (it && it.falhas) { for (const v of cegas) it.falhas.push({ texto: '', en: null, pt: null, cega: true, y: v.y0 }); it.perdidas = it.falhas.length; } if (it) itens.push(it);
  }
  return { itens, ms };
}
async function soNumero(p, r, pede, x0, x1, yc) {
  const h = p.h, c = { x: Math.max(0, Math.floor(x0)), y: Math.max(0, Math.floor(yc - h * 1.05)) }; c.w = Math.min(r.W, Math.ceil(x1)) - c.x; c.h = Math.min(r.H, Math.ceil(yc + h * 1.05)) - c.y; if (c.w < h || c.h < h) return null; const f = await pede({ cmd: 'pedaco', ...c }); if (f.erro || !f.cinza) return null;
  for (const d of DIG.le({ w: c.w, h: c.h, g: new Uint8Array(Buffer.from(f.cinza, 'base64')) }, yc - c.y - h / 2, h)) { const k = DIG.confere(d.texto); if (k) return k.texto.replace(/^[+-]/, ''); } return null;
}
// a palavra em que o cursor está fica dentro de uma caixinha, e o leitor às vezes a pula: lê só o miolo da caixa
async function palavraNaCaixa(l, p, r, pede) {
  const e = 2 * p.cx - l.x - l.w, h = p.h; if (l.x - e < h * 2.5) return 0; const x = Math.max(0, Math.floor(e - h * .3)), y = Math.max(0, Math.floor(l.y - h * .12)), z = await pede({ cmd: 'reler', x, y, w: Math.ceil(l.x - h * .1) - x, h: Math.ceil(l.h + h * .24), escala: Math.min(5, 60 / h) }); if (z.erro) return 0;
  const t = z.linhas.flat().map(w => w[0]).join(' ').replace(/[^\p{L} ]/gu, '').trim(); if (t.length > 3) { const novo = t + ' ' + l.t; if (atributo(novo) || idx.atrib.acha(modelo(novo).m.replace(/#/g, ''), .84)) { l.t = novo; l.w = l.x + l.w - e; l.x = e; } } return z.ms || 0;
}
// a linha é centralizada: o que falta de um lado aparece como espaço vazio daquele lado
async function numero2(l, at, p, r, pede) {
  const m = at ? [at.pt, at.en] : qualAtributo(l.t); if (!m) return { ms: 0 }; const pt = m[0].replace(/^[^\p{L}#\d+-]+/u, ''), lados = [], dir = l.x + l.w, esq2 = 2 * p.cx - dir, dir2 = 2 * p.cx - l.x, h = p.h, tem = l.t.match(/^#/.test(pt.replace(/^[+-]/, '')) ? /^\W{0,2}\d+(?:[.,]\d+)?(?:\(-?\d[\d.,]*-\d[\d.,]*\))?%?(?=\s)/ : /(?<=\s)\d+(?:[.,]\d+)?(?:\(-?\d[\d.,]*-\d[\d.,]*\))?%?$/), inteira = semelhanca(parecido(modelo(l.t).m.replace(/#/g, '')).replace(/[%+-]/g, ''), parecido(pt.replace(/#/g, '')).replace(/[%+-]/g, '')) > .8;
  if (!at && tem && pt.split('#').length === 2) { const t = pt.replace(/[+-]?#%?/, tem[0].replace(/^[^\d+-]+/, '')), a = atributo(t); if (a && !a.duvida) return { t, ms: 0 }; } // o número foi lido, faltou o começo do nome
  // número lido pela metade ("+1 10-19", "20-2)"): relê só o pedaço dos algarismos
  const num = w => { const d = w.t.replace(/[^\d()%+-]/g, '').length; return d && d >= w.t.length * .5; };
  if (/^[+-]?#/.test(pt) && !num(l.ws[0]) && (esq2 < l.x - h || !inteira)) lados.push(['e', Math.max(p.t0 || p.x0, Math.min(esq2, l.x - h * 5) - h * 2.2), l.x + h * .1]); if (/#%?$/.test(pt) && !num(l.ws.at(-1)) && (dir2 > dir + h || !inteira)) lados.push(['d', dir + h * .12, Math.min(p.x1, Math.max(dir2, dir + h * 5) + h * 3)]);
  if ((at && at.duvida) || (!at && l.ws.some(num))) { for (let i = 0; i < l.ws.length; i++) if (num(l.ws[i])) { let j = i; while (j + 1 < l.ws.length && num(l.ws[j + 1]) && l.ws[j + 1].x - l.ws[j].x - l.ws[j].w < h * 3) j++; const de = l.ws[i - 1], ate = l.ws[j + 1]; lados.push(['s', de ? de.x + de.w + h * .1 : l.ws[i].x - h * 2, ate ? ate.x + h * .1 : l.ws[j].x + l.ws[j].w + h * 2.5, [i, j]]); i = j; } }
  if (!lados.length) for (let i = 1; i < l.ws.length; i++) { const a = l.ws[i - 1], b = l.ws[i]; if (b.x - a.x - a.w > h * 1.6) lados.push(['m', a.x + a.w - h * .1, b.x + h * .1, i]); }
  let ms = 0; for (const [lado, x0, x1, i] of lados) {
    const c = { x: Math.max(0, Math.floor(x0)), y: Math.max(0, Math.floor(l.y + l.h / 2 - h * 1.05)) }; c.w = Math.min(r.W, Math.ceil(x1)) - c.x; c.h = Math.min(r.H, Math.ceil(l.y + l.h / 2 + h * 1.05)) - c.y; if (c.w < h || c.h < h) continue;
    const f = await pede({ cmd: 'pedaco', ...c }); if (f.erro || !f.cinza) continue; ms += f.ms || 0; const im = { w: c.w, h: c.h, g: new Uint8Array(Buffer.from(f.cinza, 'base64')) }, ds = DIG.le(im, l.y + l.h / 2 - c.y - h / 2, h);
    for (const d of ds) {
      const k = DIG.confere(d.texto) || (d === ds[0] && ds.every(o => !DIG.confere(o.texto)) ? DIG.conserta(d) : null), puro = d === ds[0] && d.nota > .9 && d.texto.replace(/ /g, '').match(/^(?:[+-]\d{1,3}%?|\d{1,3}(?:[.,]\d{1,2})?%|\d[.,]\d{1,2})$/); if ((lado === 'e' && d.x + d.w < c.w - h * 2) || (lado === 'd' && d.x > h * 2)) continue; let n = k ? k.texto : puro ? puro[0] : null; if (!n) continue; if (lado === 'd') n = n.replace(/^[+-]/, '');
      const base = inteira || lado === 's' ? l.t : pt.replace(/#%?/, ' ').trim(), t = lado === 'e' ? n + ' ' + base : lado === 'd' ? base + ' ' + n : lado === 's' ? l.ws.map((w, j) => (j === i[0] ? n : j > i[0] && j <= i[1] ? '' : w.t)).filter(Boolean).join(' ') : l.ws.map((w, j) => (j === i ? n + ' ' : '') + w.t).join(' '), a = atributo(t); if (a && !a.duvida) return { t, ms };
    }
  }
  return { ms };
}

function lerTela(r, prontos) {
  const ls = linhas(r.linhas), W = r.W, H = r.H;
  const titulo = ls.filter(l => l.y < H * .13 && Math.abs(l.x + l.w / 2 - W / 2) < W * .06).map(l => chave(l.t));
  const tela = titulo.some(t => semelhanca(t, 'habilidades') > .8) ? 'habilidades' : titulo.some(t => semelhanca(t, 'passivas') > .8) ? 'passivas' : titulo.some(t => semelhanca(t, 'inventario') > .8) ? 'inventario' : r.mercado || MER.onde(ls, W, H) ? 'mercado' : '';
  if (GR.ehGravar(ls, W, H)) return { tela: 'gravar', nivel: null, personagem: null, W, H, linhas: ls.length, foco: null, equipados: [], itens: [], geo: [], buracos: 0, inspecao: false, lista: null, opcoes: GR.opcoes(ls, W, H, idx) };
  const nv = ls.find(l => l.y < H * .08 && l.x < W * .2 && /^n[vuy]/i.test(l.t)), nivel = nv ? +(nv.t.match(/(\d+)\s*$/) || [])[1] || null : null;
  // o nome do personagem fica logo acima do nível
  const nm = nv && ls.find(l => l !== nv && l.y < nv.y && l.y + l.h > nv.y - nv.h * 3 && Math.abs(l.x - nv.x) < nv.h * 4 && /^[\p{L}\d_]{3,24}$/u.test(l.t.replace(/^\W+|\W+$/gu, ''))), personagem = nm ? nm.t.replace(/^\W+|\W+$/gu, '') : null;
  if (tela === 'mercado' && !r.mercado) return { tela, nivel, personagem, W, H, linhas: ls.length, foco: null, equipados: [], itens: [], geo: [], buracos: 0, inspecao: false, lista: null, mercadoLista: MER.onde(ls, W, H) === 'lista' };
  const util = ls.filter(l => l.y > H * .005 && l.y < H * .965), achados = gemas(util).slice(0, 1);
  const NV = /^\W*N[VUY][.:;,]/i, listaNv = ls.filter(l => NV.test(l.t) && l.x < W * .4 && l.y > H * .1), naLista = tela === 'habilidades' || listaNv.length > 2;
  // na tela de Habilidades, as linhas "NV.: 10 | PERFURAR" são a lista, não um item
  const geo = achados.length || naLista || tela === 'passivas' ? [] : P.geometria(util), dentro = q => geo.some(p => { const x = q.x + q.w / 2, y = q.y + q.h / 2; return x > p.x0 && x < p.x1 && y > p.topo - p.h * 2 && y < p.fim + p.h * 2; });
  if (prontos) achados.push(...prontos); else if (geo.length > 1) for (const p of geo) { const f = P.fileiras(r.linhas, p), i = montaItem(f.ls, p, f.borda); if (i) achados.push(i); }
  if (!achados.length || (!prontos && geo.length > 1) || prontos) for (const q of achados[0] && achados[0].tipo === 'gema' ? [] : quadros(naLista ? util.filter(l => !NV.test(l.t) && !(l.x < W * .39 && listaNv.length && l.x >= Math.min(...listaNv.map(n => n.x)) - 90)) : util)) { if (q.linhas.length < 2 || (geo.length > 1 && dentro(q)) || q.linhas.some(l => /^(custo \d+ de mana|dano de ataque \d+$|tempo de conjuracao)/.test(chave(l.t).replace(/ ?%$/, '')))) continue; /* custo de mana é de gema, não de equipamento */ const i = item(q); if (i) achados.push(i); }
  const lista = habilidades(ls), saida = { tela: tela || (listaNv.length > 2 ? 'habilidades' : ''), nivel, W, H, linhas: ls.length, personagem };
  if (saida.tela === 'habilidades') { const es = ls.filter(l => l.y < H * .25).map(l => chave(l.t).match(/(?:^| )(\d{1,3}|o) de esp.?r[il1]/)).find(Boolean); if (es) saida.espirito = es[1] === 'o' ? 0 : +es[1]; const cp = capacidade(ls, W, H); if (cp) saida.capacidade = cp; saida.habilidades = lista; saida.releitura = [{ x: Math.round(W * .125), y: Math.round(H * .15), w: Math.round(W * .26), h: Math.round(H * .66), escala: Math.min(4, 4400 / W) }]; }
  if (achados[0] && achados[0].tipo === 'gema' && saida.tela === 'habilidades') achados[0].encaixada = ls.some(l => l.y > H * .93 && /selecao de gemas|desequipar gemas|gerenciar encaixes/.test(chave(l.t)));
  // o item em foco é o que não está equipado; os equipados servem de comparação
  const itens = achados.filter(a => a.quadro.linhas.length > 1).sort((a, b) => b.seguro - a.seguro || b.quadro.linhas.length - a.quadro.linhas.length);
  saida.foco = itens.find(i => !i.equipado) || itens[0] || null; saida.equipados = itens.filter(i => i.equipado);
  const eqs = itens.filter(i => i.tipo === 'equipamento'); saida.geo = geo; saida.buracos = geo.length === 1 ? P.buracos(P.fileiras(r.linhas, geo[0]).ls, geo[0]).length : 0; saida.itens = eqs.sort((a, b) => (Math.abs(a.quadro.x - b.quadro.x) > W * .04 ? a.quadro.x - b.quadro.x : a.quadro.y - b.quadro.y));
  saida.inspecao = ls.some(l => l.y > H * .9 && /expandir/.test(chave(l.t)) && /fechar|navegar/.test(chave(l.t))) || ls.some(l => l.y > H * .85 && semelhanca(chave(l.t), 'modo de inspecao') > .75);
  return saida;
}
// "Capacidade de Gema de Reforço: For (12/25), Des (12/17), Int (5/4)", no pé da lista
function capacidade(ls, W, H) { const l = ls.filter(l => l.y > H * .8 && l.y < H * .87 && l.x < W * .4).map(l => l.t).join(' '), p = [...l.matchAll(/\(\s*([\dOolI]{1,2})\s*[\/|]\s*([\dOolI]{1,2})\s*\)?/g)].map(m => [m[1], m[2]].map(x => +x.replace(/[Oo]/g, '0').replace(/[lI]/g, '1'))); return p.length === 3 && p.every(x => x[1] > 0 && x[1] < 80 && x[0] < 80) ? { s: p[0], d: p[1], i: p[2] } : null; }
// habilidades que não vêm de gema: o ataque de cada arma, a ascendência e algumas peças únicas
const SEM_GEMA = ['Aparar', 'Golpe com Espada', 'Golpe com Espadas', 'Caminhante das Chamas', 'Sangue da Arena', 'Golpe com Maça', 'Golpe com Machado', 'Golpe com Lança', 'Golpe com Mangual', 'Golpe com Bordão', 'Disparo de Arco', 'Disparo de Besta', 'Soco', 'Erguer Escudo'], semGema = SEM_GEMA.map(n => [n, parecido(n)]);
const nomeia = t => { if (!t) return null; const g = idx.gema.acha(t, .76), p = parecido(t), o = semGema.map(([n, k]) => ({ n, nota: semelhanca(p, k) })).sort((a, b) => b.nota - a.nota)[0]; if (o.nota > .78 && (!g || o.nota >= g.nota)) return { nome: o.n, en: null, nota: o.nota }; return g && !g.item[3].startsWith('Support') ? { nome: g.item[0], en: g.item[1], nota: g.nota } : null; };
// Mercado de Trocas: fica só com as palavras do item escolhido e lê de novo, como se só ele estivesse na tela
async function mercado(s, r, pede) {
  const ls = linhas(r.linhas); let q = await MER.moldura(ls, r, pede);
  if (!q) { // no Modo de Inspeção não há moldura dourada: o escolhido fica aceso e os outros, apagados
    const luz = p => { const c = ls.filter(l => l.x + l.w / 2 > p.x0 && l.x + l.w / 2 < p.x1 && l.y > p.topo - p.h && l.y < p.fim + p.h).flatMap(l => l.ws.map(w => Math.max(...w.c))).sort((a, b) => a - b); return c[Math.floor(c.length * .6)] || 0; }, g = P.geometria(ls.filter(l => l.x > r.W * .4)).map(p => ({ p, l: luz(p) })).sort((a, b) => b.l - a.l); if (!s.insp && !MER.inspecao(ls, r.H)) return s; if (!g.length || (g[1] && g[0].l < g[1].l + 18)) return s; const p = g[0].p; q = { x0: p.x0 - p.h * 2, x1: p.x1 + p.h * 2, y0: p.topo - p.h * 3.4, y1: p.fim + p.h * 2.2 }; r.linhas = MER.dentro(r.linhas, q, q.x0); r.mercado = q; return lerTela(r);
  }
  const coluna = (q.x0 + q.x1) / 2 - r.H * .17, lado = linhas(MER.dentro(r.linhas, { ...q, x1: coluna }, q.x0)), preco = MER.custo(lado); if (preco.preco) { const n = await MER.quantidade(lado, r.H, pede); preco.preco.n = n ? n.n : 0; } r.linhas = MER.dentro(r.linhas, q, coluna); r.mercado = { ...preco, ...q }; return lerTela(r);
}
// tela de Habilidades: junta a lista, os encaixes e a gema em que o cursor está
async function encaixes(s, r, pede) {
  const ls = linhas(r.linhas).filter(l => l.y > r.H * .005 && l.y < r.H * .965), rs = await EN.ver(ls, r, pede); if (!rs.length) return s; for (const h of rs) h.lido = nomeia(h.nome);
  if (rs.some(h => !h.lido || h.lido.nota < .9)) { // nome que faltou ou veio torto: relê só a lista, ampliada, na mesma foto
    const { W, H } = r, z = await pede({ cmd: 'reler', x: Math.round(W * .125), y: Math.round(H * .15), w: Math.round(W * .18), h: Math.round(H * .66), escala: Math.max(1, Math.min(4, 5600 / W)) }); r.ms += z.ms || 0;
    if (!z.erro) for (const l of linhas(z.linhas)) { const t = EN.linhaDe(l.t), h = rs.find(q => Math.abs(q.y - l.y - l.h / 2) < 10 * H / 819), n = t && h ? nomeia(t) : null; if (!h || !t) continue; if (n && (!h.lido || n.nota > h.lido.nota)) h.lido = n; if (!h.nome) h.nome = t; }
  }
  for (const h of rs) { if (h.lido) { h.nome = h.lido.nome; h.en = h.lido.en; } else h.nome = bonito(h.nome); delete h.lido; }
  s.lista = rs; const dono = rs.find(h => h.encaixes.some(e => e.aqui)), T = await tituloDaGema(ls, r, pede);
  if (T) { const velho = s.foco && s.foco.tipo === 'gema' ? s.foco : null, e = r.H / 819; if (!velho || velho.en !== T.it[1]) s.foco = { ...(velho || {}), tipo: 'gema', nome: T.it[0], en: T.it[1], suporte: T.sup, nivel: velho && velho.nivel || T.nivel, solta: false, seguro: true, quadro: velho ? velho.quadro : { x: T.x - 14 * e, y: T.y - 6 * e, w: 430 * e, h: 300 * e, linhas: [] } }; else velho.seguro = true; }
  const f = s.foco;
  if (!f) { // o quadro da direita não foi reconhecido, mas a linha escolhida diz qual é a habilidade
    const h = rs.find(h => h.escolhida && h.nome); if (h) { const e = r.H / 819; s.foco = { tipo: 'gema', nome: h.nome, en: h.en || null, suporte: false, encaixada: true, seguro: true, linha: h, quadro: { x: h.x - 82 * e, y: h.y - 12 * e, w: 430 * e, h: 66 * e, linhas: [] } }; } return s;
  }
  if (f.tipo !== 'gema') return s;
  if (f.suporte) { f.encaixada = !!dono; if (dono) { f.linhaDela = dono; if (dono.nome) f.em = { nome: dono.nome, en: dono.en || null, i: dono.encaixes.findIndex(e => e.aqui) }; } return s; }
  const iguais = rs.filter(h => (f.en ? h.en === f.en : semelhanca(parecido(h.nome), parecido(f.nome)) > .8)); f.linha = iguais.find(h => h.escolhida) || iguais[0] || rs.find(h => h.escolhida && !h.nome) || null; if (f.linha && !f.linha.nome) { f.linha.nome = f.nome; f.linha.en = f.en || null; } if (f.linha) f.encaixada = true; return s;
}
module.exports = { encaixes, mercado, lerTela, refina, vale, atributo, item, gemas, LUGAR, ITENS, ATRIB, idx };
