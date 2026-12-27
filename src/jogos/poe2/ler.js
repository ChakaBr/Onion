// Entende uma foto do Path of Exile 2 em português: item, gema, lista de Habilidades ou árvore de Passivas.
const { linhas, quadros } = require('../../nucleo/quadros');
const { chave, parecido, semelhanca, Indice, numero } = require('../../nucleo/texto');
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
const bonito = t => t.toLocaleLowerCase('pt-BR').replace(/å/g, 'ã').replace(/ä/g, 'ã').replace(/ö/g, 'õ').split(/\s+/).map((p, i) => (i && MIUDAS.has(p) ? p : p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1))).join(' ');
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
function atributo(t) {
  const { m, n, faixa1, semSinal } = modelo(t); if (parecido(m.replace(/#/g, '')).length < 5) return null;
  const r = idx.atrib.acha(m.replace(/#/g, ''), .84); if (!r) return null;
  const [pt, en, melhor, nega] = r.item; const q = (pt.match(/#/g) || []).length;
  if (q > n.length) return null;
  // "10%" lido como "1096": o sinal de porcento virou 96
  const pcs = [...pt.matchAll(/#(%?)/g)].map(x => x[1] === '%');
  const valores = n.slice(0, Math.max(1, q)).map((x, i) => { let v = x.v; if (pcs[i] && !x.pc && /\d9[6G]$/.test(x.cru)) v = numero(x.cru.slice(0, -2)); return nega ? -v : v; });
  // "+22%" lido como "422%": o jogo sempre põe sinal nestes atributos, então um 4 na frente, sem sinal, é o +
  if (semSinal && /^#%? to /.test(en) && valores.length === 1) { const c = String(Math.abs(valores[0])), menor = parseFloat(c.slice(1)); if (c.length > 1 && (!faixa1.length || (menor >= faixa1[0] && menor <= faixa1[1]))) valores[0] = menor; }
  return { pt, en, melhor, valores, nota: r.nota };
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
function acheBase(t) {
  const ps = t.replace(/ de qualidade superior$/i, '').split(/\s+/).filter(p => /[\p{L}\d]/u.test(p)); let m = null;
  for (let n = Math.min(ps.length, 6); n >= 1; n--) { const s = ps.slice(0, n).join(' '); if (parecido(s).length < 4) break; const r = idx.base.acha(s, n === ps.length ? .8 : .88); if (r && (!m || r.nota > m.nota + .06)) m = r; if (m && n === ps.length) break; }
  return m;
}
const ehBruta = t => ['gema de habilidade bruta', 'gema de reforco bruta', 'gema de espirito bruta'].find(g => semelhanca(parecido(t.replace(/\(.*$/, '')), parecido(g)) > .8);

function item(q) {
  const ls = q.linhas, tx = ls.map(l => chave(l.t)); let ic = -1, classe = null;
  for (let i = 0; i < Math.min(ls.length, 7); i++) {
    const s = tx[i].replace(/\s*nivel do item.*$/, '').trim(); if (s.length > 24) continue;
    const c = idx.classe.acha(s, s.length < 7 ? .74 : .8); if (c) { ic = i; classe = CLASSES[c.item]; break; }
  }
  const pilha = ls.findIndex((l, i) => i < 5 && semelhanca(parecido('tamanho da pilha'), parecido(l.t).slice(0, 14)) > .72);
  const topo = ls.slice(0, ic > 0 ? ic : pilha > 0 ? pilha : Math.min(3, ls.length));
  const corpo = ls.slice(ic >= 0 ? ic + 1 : pilha >= 0 ? pilha + 1 : topo.length);
  const equipado = tx.some(t => /^equ[il]pad[oa0]\b/.test(t) || (semelhanca(t, 'equipado') > .85 && !/^equipar/.test(t)));
  const base = topo.map(l => acheBase(l.t)).filter(Boolean).sort((a, b) => b.nota - a.nota)[0];
  const cor = topo.length ? COR(topo[0].c) : 'normal';
  // moeda, runa, núcleo, gema bruta
  const bruta = ls.slice(0, 3).map(l => [ehBruta(l.t), l]).find(b => b[0]);
  if (pilha >= 0 || bruta) {
    const nome = bruta ? bruta[1].t : topo.map(l => l.t).join(' ').trim(), nv = bruta ? nome.match(/v[eao]l\s*[:.]?\s*([\dIlOo]+)/i) || [0, 0] : null, b = nv ? null : base || idx.base.acha(nome, .74);
    const p = pilha >= 0 ? chave2(ls[pilha].t).match(/(\d[\d.]*)\s*\/\s*(\d+)/) : null;
    return { tipo: nv ? 'gemaBruta' : 'moeda', nome: b ? b.item[0] : bruta ? 'Gema de ' + ({ habilidade: 'Habilidade', reforco: 'Reforço', espirito: 'Espírito' })[bruta[0].split(' ')[2]] + ' Bruta' : nome.replace(/\s*\(.*$/, ''), en: b && b.item[1], categoria: b ? b.item[3] : nv ? 'UncutSkillGem' : '', nivel: nv ? +String(nv[1]).replace(/[Il]/g, '1').replace(/[Oo]/g, '0') : null, especie: bruta ? bruta[0].split(' ')[2] : null, quantidade: p ? +p[1].replace('.', '') : 1, quadro: q, seguro: !!(b || nv) };
  }
  if (tx.slice(0, 5).some(t => /item de missao/.test(t))) return { tipo: 'missao', nome: topo.map(l => l.t).join(' '), quadro: q, seguro: true };
  const unico = topo.map(l => idx.unico.acha(l.t, cor === 'unico' ? .7 : .8)).filter(u => u && (u.nota >= .8 || (base && u.item[4] === base.item[1]))).sort((a, b) => b.nota - a.nota)[0], uBase = unico && cor === 'unico' ? ITENS.find(i => i[2] === 'ITEM' && i[1] === unico.item[4]) : null;
  if (ic < 0 && !base && !uBase) return null;
  const cat = classe || (base && base.item[3]) || (uBase && uBase[3]) || ''; const { out } = atributos(corpo.filter(l => !BOTOES.test(chave(l.t))));
  if (ic < 0 && out.length < 1) return null;
  const cp = campos(corpo), f = faixa(cp.fisico), el = ['elemental', 'fogo', 'frio', 'eletrico', 'caos'].flatMap(k => faixas(cp[k])), am = String(cp.aps || '').match(/(\d)\s*[.,]\s*(\d+)/), aps = am ? +(am[1] + '.' + am[2]) : null;
  const rq = String(cp.requer || '').match(/v[eao]l\s*:?\s*(\d+)/i) || val(corpo, /nivel (\d+)/);
  const it = { tipo: 'equipamento', lugar: LUGAR[cat] || '', categoria: cat, raridade: cor === 'moeda' ? 'raro' : cor, nome: bonito((topo[0] || { t: '' }).t), base: base ? base.item[0] : bonito((topo[1] || { t: '' }).t), equipado, classeLida: !!classe, atributos: out, quadro: q, seguro: !!(classe || base || uBase) };
  if (uBase && !base) it.base = uBase[0];
  const u = unico; if (u && (it.raridade === 'unico' || u.nota > .95)) { it.raridade = 'unico'; it.nome = u.item[0]; it.en = u.item[1]; }
  if (rq) it.nivel = +rq[1];
  if (f || el.length) { it.fisico = f || [0, 0]; it.aps = aps; if (aps) { it.dpsFisico = (it.fisico[0] + it.fisico[1]) / 2 * aps; it.dpsTotal = it.dpsFisico + el.reduce((s, m) => s + (m[0] + m[1]) / 2, 0) * aps; } }
  for (const k of ['armadura', 'evasao', 'escudo']) { const m = String(cp[k] || '').match(/\d+/); if (m) it[k] = +m[0]; }
  const azul = corpo.filter(l => { const [r, g, b] = l.c; return b - r > 14 && l.t.length > 9 && !BOTOES.test(chave(l.t)); }); it.perdidas = azul.filter(l => !out.some(a => Math.abs(a.y - l.y) < 4 || (a.y2 && l.y >= a.y - 3 && l.y <= a.y2 + 3))).length;
  it.corrompido = tx.some(t => t === 'corrompido');
  return it;
}

// a gema tem o nome no topo (com ícone ao lado) e o corpo alinhado à esquerda: procura pelo que vem logo abaixo do nome
function gemas(ls) {
  const out = [];
  for (const l of ls) {
    const corpo = ls.filter(o => o.y > l.y + l.h * .5 && o.y < l.y + l.h * 15 && o.x > l.x - l.h * 5 && o.x < l.x + l.h * 24).slice(0, 14), t = corpo.map(o => chave(o.t));
    if (corpo.length < 3) continue; const cat = corpo.slice(0, 8).find(o => semelhanca(parecido(o.t).slice(0, 9), 'categoria') > .76), req = corpo.slice(0, 8).some(o => semelhanca(parecido(o.t).slice(0, 18), parecido('requisitos do reforço')) > .7);
    const sup = !!(semelhanca(parecido(corpo[0].t), parecido('reforço')) > .7 || (cat && req)), hab = !sup && t.slice(0, 7).some(x => /^n\S{2,4} \d{1,2}$/.test(x)) && t.slice(0, 9).some(x => /^(custo|requer|tempo de|dano de ataque|reserva)/.test(x));
    if (!sup && !hab) continue;
    const g = idx.gema.acha(l.t, .8); if (!g) continue;
    // I, II e III mudam a gema: confere o grau à parte, porque a leitura confunde II com Il
    let it = g.item; const gr = l.t.trim().match(/\s([IVXl1|]{1,4})$/), nome = semGrau(it[0]);
    if (gr) { const grau = gr[1].replace(/[l1|]/g, 'I'); it = ITENS.find(x => x[2] === 'GEM' && x[0] === nome + ' ' + grau) || it; } else if (/ I{1,3}$/.test(it[0])) it = ITENS.find(x => x[2] === 'GEM' && x[0] === nome) || it;
    if (sup !== it[3].startsWith('Support')) continue;
    const nv = t.slice(0, 8).map(x => x.match(/^n\S{2,4} (\d{1,2})$/)).find(Boolean);
    out.push({ tipo: 'gema', nome: it[0], en: it[1], suporte: sup, nivel: nv ? +nv[1] : null, quadro: caixa([l, ...corpo]), seguro: g.nota > .84 });
  }
  if (out.length) return out;
  // o nome não foi lido na tela inteira: "Categoria: Hemocristais" já diz a família, e a releitura ampliada acha o nome
  const c = ls.find(o => semelhanca(parecido(o.t.split(/[:;]/)[0]), 'categoria') > .8 && /[:;]/.test(o.t)); if (!c) return out;
  const fam = idx.gema.acha(c.t.split(/[:;]/)[1], .8); if (!fam) return out;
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

function lerTela(r) {
  const ls = linhas(r.linhas), W = r.W, H = r.H;
  const titulo = ls.filter(l => l.y < H * .13 && Math.abs(l.x + l.w / 2 - W / 2) < W * .06).map(l => chave(l.t));
  const tela = titulo.some(t => semelhanca(t, 'habilidades') > .8) ? 'habilidades' : titulo.some(t => semelhanca(t, 'passivas') > .8) ? 'passivas' : titulo.some(t => semelhanca(t, 'inventario') > .8) ? 'inventario' : '';
  const nv = ls.find(l => l.y < H * .08 && l.x < W * .2 && /^n[vuy]/i.test(l.t)), nivel = nv ? +(nv.t.match(/(\d+)\s*$/) || [])[1] || null : null;
  const util = ls.filter(l => l.y > H * .005 && l.y < H * .965), achados = gemas(util).slice(0, 1);
  const NV = /^\W*N[VUY][.:;,]/i, listaNv = ls.filter(l => NV.test(l.t) && l.x < W * .4 && l.y > H * .1), naLista = tela === 'habilidades' || listaNv.length > 2;
  // na tela de Habilidades, as linhas "NV.: 10 | PERFURAR" são a lista, não um item
  if (!achados.length) for (const q of quadros(naLista ? util.filter(l => !NV.test(l.t) && !(l.x < W * .39 && listaNv.length && l.x >= Math.min(...listaNv.map(n => n.x)) - 90)) : util)) { if (q.linhas.length < 2) continue; const i = item(q); if (i) achados.push(i); }
  const lista = habilidades(ls), saida = { tela: tela || (listaNv.length > 2 ? 'habilidades' : ''), nivel, W, H, linhas: ls.length };
  if (saida.tela === 'habilidades') { saida.habilidades = lista; saida.releitura = [{ x: Math.round(W * .125), y: Math.round(H * .15), w: Math.round(W * .26), h: Math.round(H * .66), escala: Math.min(4, 4400 / W) }]; }
  if (achados[0] && achados[0].tipo === 'gema' && saida.tela === 'habilidades') achados[0].encaixada = ls.some(l => l.y > H * .93 && /selecao de gemas|desequipar gemas|gerenciar encaixes/.test(chave(l.t)));
  // o item em foco é o que não está equipado; os equipados servem de comparação
  const itens = achados.filter(a => a.quadro.linhas.length > 1).sort((a, b) => b.seguro - a.seguro || b.quadro.linhas.length - a.quadro.linhas.length);
  saida.foco = itens.find(i => !i.equipado) || itens[0] || null; saida.equipados = itens.filter(i => i.equipado);
  return saida;
}
module.exports = { lerTela, atributo, item, gemas, LUGAR, ITENS, idx };
