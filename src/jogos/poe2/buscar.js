// O que procurar no próximo item de cada peça: os atributos que mais ajudam a build, com o valor que já dá para achar no nível do jogador.
const F = require('./dados/faixas.json');
const ONDE = { anel: ['ring'], amuleto: ['amulet'], cinto: ['belt'], botas: ['boots', 'armour'], luvas: ['gloves', 'armour'], elmo: ['helmet', 'armour'], peitoral: ['body_armour', 'armour'], escudo: ['shield', 'armour'], aljava: ['quiver'], foco: ['focus'] };
const TIPO = { Sword: 'sword', Axe: 'axe', Mace: 'mace', Bow: 'bow', Crossbow: 'crossbow', Spear: 'spear', Flail: 'flail', Quarterstaff: 'warstaff', Warstaff: 'warstaff', Staff: 'staff', Wand: 'wand', Sceptre: 'sceptre', Dagger: 'dagger', Claw: 'claw', Talisman: 'talisman' };
const tags = (lugar, cat) => { if (ONDE[lugar]) return ONDE[lugar]; if (lugar !== 'arma') return []; const t = Object.keys(TIPO).find(k => new RegExp('\\b' + k + '$').test(cat || '')); return [TIPO[t], /Two Hand|Bow|staff|Staff|Talisman/.test(cat) ? 'two_hand_weapon' : 'one_hand_weapon', 'weapon'].filter(Boolean); };
// faixas de um atributo naquela peça, até o nível pedido
function faixas(en, lugar, cat, nivel) {
  const T = tags(lugar, cat), f = F[en]; if (!f || !T.length) return null; const l = []; let pre = 'p'; for (const [k, x] of Object.entries(f)) { const [p, g] = k.split('|'), m = g.split(' ').find(t => T.includes(t.replace('-', ''))); if (m && m[0] !== '-') { l.push(...x); pre = p; } }
  l.sort((a, b) => a[0] - b[0]); const da = l.filter(x => x[0] <= Math.max(1, nivel || 1)); return da.length ? { pre, da, tudo: l } : null;
}
const dois = en => /# to #/.test(en), meio = (x, en) => (dois(en) ? x[1] / 2 : x[1]); // "Adiciona de # a #": a tabela guarda a soma, e o filtro da compra usa a média
// um degrau abaixo do melhor que o nível já permite: bom, e ainda fácil de achar à venda
const alvo = (en, lugar, cat, nivel) => { const f = faixas(en, lugar, cat, nivel); if (!f) return null; const x = f.da[Math.max(0, f.da.length - 2)]; return { pre: f.pre, x, valor: meio(x, en) }; };
const num = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
const poe = (pt, n, en) => (dois(en) ? pt.replace(/^\D*# a # (?:de )?(.*)$/, `$1: ${num(n)} de média`) : pt.replace(/^#/, '+#').replace(/#/g, () => num(n))).replace(/^\p{Ll}/u, c => c.toUpperCase());
const RES = { '#% to Fire Resistance': 'de fogo', '#% to Cold Resistance': 'de frio', '#% to Lightning Resistance': 'elétrico' };
const LOCAL = { dps_fisico: { '#% increased Physical Damage': 1.6, 'Adds # to # Physical Damage': 3, '#% increased Attack Speed': 2.2 }, dps_total: { '#% increased Physical Damage': 1.6, 'Adds # to # Physical Damage': 3, '#% increased Attack Speed': 2.2, 'Adds # to # Fire Damage': 1, 'Adds # to # Cold Damage': 1, 'Adds # to # Lightning Damage': 1 } };
// regra: o que a build pede da peça. pt: nome do atributo como o jogo escreve. media: valor que o item em uso tem
function buscar(it, lugar, regra, nivel, pt, media) {
  const arma = LOCAL[regra.principal], pesos = arma || regra.pesos || {}, tem = en => { const a = (it.atributos || []).find(x => x.en === en); return a ? media(a) : 0; }; let l = [];
  for (const [en, p] of Object.entries(pesos)) { if (p <= 0) continue; const a = alvo(en, lugar, it.categoria, nivel); if (!a) continue; l.push({ en, pre: a.pre, x: a.x, valor: a.valor, pontos: a.valor * p, atual: tem(en) }); }
  const r = l.filter(o => RES[o.en]); if (r.length > 1 && new Set(r.map(o => o.pontos)).size === 1) { const m = r.reduce((a, b) => (b.atual > a.atual ? b : a)); m.junto = r.map(o => RES[o.en]); l = l.filter(o => !r.includes(o) || o === m); }
  l.sort((a, b) => b.pontos - a.pontos); const cabe = { p: 3, s: 3 }, topo = l.length ? l[0].pontos : 0; l = l.filter(o => o.pontos > topo * .16 && cabe[o.pre]-- > 0).slice(0, 5);
  const ideal = l.reduce((s, o) => s + o.pontos, 0) * .75, lista = l.map(o => { const t = o.junto ? pt(o.en).replace(/(a dano) .*/i, '$1') : pt(o.en), nome = poe(t, o.valor, o.en) + (o.junto ? ' ' + o.junto.slice(0, -1).join(', ') + ' ou ' + o.junto.at(-1) : ''); return { pt: nome, en: o.en, s: o.atual >= o.valor ? 'tem' : o.atual > 0 ? 'grau' : 'falta', nota: o.atual > 0 && o.atual < o.valor ? `o seu tem ${num(o.atual)}` : '' }; });
  return { lista, ideal };
}
module.exports = { buscar, alvo, faixas, tags };
