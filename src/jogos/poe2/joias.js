// Qual joia pôr em um encaixe da árvore: soma, por cor, os melhores atributos que a build aproveita.
// Os guias quase nunca dizem isto, então a conta sai dos pesos da build e da tabela do que cada cor pode ter.
const T = require('./dados/joias.json'), GE = require('./dados/gemas.json'), CORES = { s: ['Ruby', 'Rubi', 'vermelha'], d: ['Emerald', 'Esmeralda', 'verde'], i: ['Sapphire', 'Safira', 'azul'] };
const ARMA = { 'Two Hand Sword': 'Swords', 'One Hand Sword': 'Swords', 'Two Hand Mace': 'Maces', 'One Hand Mace': 'Maces', Spear: 'Spears', Warstaff: 'Quarterstaves', Bow: 'Bows', Crossbow: 'Crossbows', Dagger: 'Daggers' };
// builds importadas não trazem peso de joia: monta pela arma, pelo tipo de dano e pela defesa
function regra(b, x = {}) {
  const eq = b.equipamento || {}, f = b.filtro || {}, w = eq.arma || {}, cl = w.classes || [], p = {}, todos = Object.assign({}, ...Object.entries(eq).filter(([k]) => k !== 'joia').map(([, r]) => (r && r.pesos) || {})), magia = !!todos['#% increased Spell Damage'], ataque = !magia && !!(w.principal || cl.length), lac = Object.keys(todos).some(k => /Minion/.test(k)), nomes = (b.habilidades || []).flatMap(h => [h, ...(h.suportes || [])]).map(g => g.en || '').join(' '), elem = ['Fire', 'Cold', 'Lightning', 'Chaos'].filter(e => todos[`Adds # to # ${e} damage to Attacks`] || todos[`#% increased ${e} Damage`] || todos[`# to Level of all ${e} Spell Skills`]);
  const sangra = x.sangra != null ? x.sangra : /Bleed|Blood|Haemo|Lacerat|Open Wound/.test(nomes), veneno = x.veneno != null ? x.veneno : /Poison|Toxic|Venom/.test(nomes);
  if (ataque) { Object.assign(p, { '#% increased Attack Damage': 1.6, '#% increased Attack Speed': 4 }); if (cl.every(c => /Bow|Crossbow/.test(c))) p['#% increased Projectile Damage'] = 1.6; else if (!cl.some(c => /Bow|Crossbow|Spear/.test(c))) p['#% increased Melee Damage'] = 1.6; for (const c of cl) if (ARMA[c]) p[`#% increased Damage with ${ARMA[c]}`] = 1.6; if (w.principal === 'dps_fisico') p['#% increased Global Physical Damage'] = 1.8; }
  if (magia) Object.assign(p, { '#% increased Spell Damage': 1.6, '#% increased Cast Speed': 4 });
  for (const e of elem) { p[`#% increased ${e} Damage`] = 1.6; p[`Damage Penetrates #% ${e} Resistance`] = 2.6; } if (elem.some(e => e !== 'Chaos')) p['#% increased Elemental Damage'] = 1.5;
  if (sangra && ataque && !elem.length) Object.assign(p, { '#% increased Magnitude of Bleeding you inflict': 3, '#% increased Magnitude of Ailments you inflict': 3, 'Damaging Ailments deal damage #% faster': 3 }); if (veneno) Object.assign(p, { '#% increased Magnitude of Poison you inflict': 3, '#% increased Magnitude of Ailments you inflict': 3, 'Damaging Ailments deal damage #% faster': 3 });
  if (lac) Object.assign(p, { 'Minions deal #% increased Damage': 2.6, 'Minions have #% increased Attack and Cast Speed': 5, 'Minions have #% increased maximum Life': 1 });
  if ((f.defesa || []).some(d => /S/.test(d))) p['#% increased maximum Energy Shield'] = .8; return { titulo: 'Joia', classes: ['Jewel'], minimo: 30, propria: true, pesos: p };
}
const daBuild = b => { const j = (b.equipamento || {}).joia; return j && j.pesos && (!b.minha || j.propria) ? j : regra(b); };
const faixa = (pt, a, z) => pt.replace('#', a === z ? String(z) : `${a} a ${z}`);
function melhor(b) { // [{ base, nome, soma, atributos }], da melhor cor para a pior
  const P = daBuild(b).pesos, L = T.map(([en, tipo, a, z, cores, pt]) => ({ en, tipo, cores, pt: faixa(pt, a, z), nota: (P[en] || 0) * z })).filter(x => x.nota > 0).sort((x, y) => y.nota - x.nota);
  const monta = l => { const at = ['P', 'S'].flatMap(t => l.filter(x => x.tipo === t).slice(0, 2)).sort((x, y) => y.nota - x.nota); return { soma: Math.round(at.reduce((s, x) => s + x.nota, 0) * 10) / 10, atributos: at.map(({ en, pt, nota, tipo }) => ({ en, pt, nota, tipo })) }; };
  return Object.entries(CORES).map(([c, [base, nome, cor]]) => ({ base, nome, cor, ...monta(L.filter(x => x.cores.includes(c))) })).filter(x => x.soma > 0).sort((x, y) => y.soma - x.soma);
}
// o conselho para um encaixe: a melhor cor, e a segunda quando ela chega perto
function conselho(b, minhas = []) {
  const [a, z] = melhor(b); if (!a) return null; const tem = minhas.filter(j => j.build === b.id && j.nota > 0).sort((x, y) => y.nota - x.nota)[0];
  return { nome: a.nome, cor: a.cor, base: a.base, atributos: a.atributos.map(x => x.pt), outra: z && z.soma >= a.soma * .5 ? { nome: z.nome, cor: z.cor, base: z.base, atributos: z.atributos.slice(0, 2).map(x => x.pt) } : null, tenho: tem ? tem.nome + (tem.base && tem.base !== tem.nome ? ` (${tem.base})` : '') : '' };
}
const bases = b => { const m = melhor(b), l = m.filter(x => x.soma >= m[0].soma * .65).map(x => x.base); return l.length ? [...l, 'Diamond'] : []; }; // o Diamante pode ter os atributos das três cores
module.exports = { melhor, conselho, regra, bases };
