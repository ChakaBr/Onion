// Monta os dados do PoE 2 a partir de projetos de licença MIT:
//   Exiled Exchange 2 (nomes e atributos em português) e POE2 AutoBuild (árvore e gemas).
// Uso: node ferramentas/dados.js <pasta com os dois repositórios>
const fs = require('fs'), path = require('path');
const R = process.argv[2], EE = R + '/Kvan7_Exiled-Exchange-2/renderer/public/data/', AB = R + '/Sinoffate_POE2-AutoBuild/core/data/';
const S = path.join(__dirname, '..', 'src', 'jogos', 'poe2', 'dados'); fs.mkdirSync(S, { recursive: true });
const nd = f => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const grava = (n, o) => { fs.writeFileSync(path.join(S, n), JSON.stringify(o)); console.log(n, (fs.statSync(path.join(S, n)).size / 1024 | 0) + ' KB'); };
// itens: [nome em português, nome em inglês, tipo, categoria, base do único]
const vistos = new Set(), itens = [];
for (const x of nd(EE + 'pt/items.ndjson')) {
  const c = (x.craftable || {}).category || '', k = x.name + '|' + x.namespace; if (vistos.has(k)) continue; vistos.add(k);
  itens.push([x.name, x.refName, x.namespace, c, x.unique ? x.unique.base : '']);
}
grava('itens.json', itens);
// atributos: [modelo em português, referência em inglês, 1 = maior é melhor]
const at = [], va = new Map(), en2pt = {};
for (const x of nd(EE + 'pt/stats.ndjson').flatMap(l => l.stats || [l])) for (const m of x.matchers || []) {
  const s = m.string.trim(); if (!s) continue; if (va.has(s)) { const o = at[va.get(s)]; if (x.ref.length < o[1].length) { o[1] = x.ref; o[2] = x.better; o[3] = m.negate ? 1 : 0; } continue; } va.set(s, at.length); at.push([s, x.ref, x.better, m.negate ? 1 : 0]);
  if (!m.negate && !(x.ref in en2pt)) en2pt[x.ref] = s;
}
grava('atributos.json', at);
// gemas em inglês -> código do jogo, tipo e atributos pedidos
const g = {}; for (const x of JSON.parse(fs.readFileSync(AB + 'gems.json'))) if (!g[x.n]) g[x.n] = [x.i, x.k, x.a || [0, 0, 0], x.w || ''];
grava('gemas.json', g);
// árvore: bolinhas [x, y, tipo, nome, código, textos] e ligações
const t = JSON.parse(fs.readFileSync(AB + 'tree.json')), nos = {}, lig = [];
// textos da árvore que o dicionário não traz
const EXTRA = {
  '#% increased Damage with Two Handed Weapons': 'Dano com armas de duas mãos aumentado em #%', '#% increased Damage with Two Handed Melee Weapons': 'Dano com armas corpo a corpo de duas mãos aumentado em #%',
  '+# to Maximum Rage': '+# de fúria máxima', '#% increased Stun Buildup against enemies within # metres': 'Acúmulo de atordoamento contra inimigos a até # metros aumentado em #%',
  '+# to Strength and Dexterity': '+# à Força e à Destreza', '#% increased Attack Area Damage': 'Dano de ataques em área aumentado em #%', '#% increased effect of Intimidate': 'Efeito de intimidar aumentado em #%',
  "#% increased Attack Speed if you've been Hit Recently": 'Velocidade de ataque aumentada em #%, se você foi atingido recentemente', 'Skills used while Readied have #% increased Bleeding Magnitude': 'Habilidades usadas em postura preparada têm intensidade de sangramento aumentada em #%',
  '#% increased Attack Damage while moving': 'Dano de ataque em movimento aumentado em #%', '#% chance to Avoid being Stunned while Channelling': '#% de chance de evitar atordoamento ao canalizar',
  '#% increased Attack Damage against Maimed Enemies': 'Dano de ataque contra inimigos mutilados aumentado em #%', '#% increased Magnitude of Bleeding for each time you have Hit an Enemy Recently, up to #%': 'Intensidade do sangramento aumentada em #% por acerto recente, até #%',
  '#% reduced Movement Speed Penalty from using Skills while moving': 'Penalidade de movimento ao usar habilidades andando reduzida em #%', 'Immune to Hinder': 'Imune a lentidão', 'Boosted Skills deal #% increased Damage': 'Habilidades impulsionadas causam #% a mais de dano',
  'Boosted Skills have #% increased Area of Effect': 'Habilidades impulsionadas têm área aumentada em #%', '#% increased Armour': 'Armadura aumentada em #%', '+#% of Armour also applies to Elemental Damage': '+#% da armadura também vale para dano elemental',
  'Gain Onslaught for # seconds on Killing Blow with Boosted Skills': 'Recebe Investida por # segundos ao matar com habilidades impulsionadas', 'Gain additional Stun Threshold equal to #% of Item Armour on Equipped Armour Items': 'Limiar de atordoamento extra igual a #% da armadura equipada',
  'Boosted Skills have a #% chance to Intimidate on hit': 'Habilidades impulsionadas têm #% de chance de intimidar', '#% increased Frenzy Charge Duration': 'Duração de cargas de frenesi aumentada em #%',
  "#% increased Skill Speed if you've consumed a Frenzy Charge in the past # seconds": 'Velocidade de habilidade aumentada em #%, se consumiu carga de frenesi nos últimos # segundos', '#% increased Attack Damage against Bleeding Enemies': 'Dano de ataque contra inimigos sangrando aumentado em #%',
  '#% chance for Attacks to Maim on Hit against Bleeding Enemies': '#% de chance de mutilar inimigos sangrando', 'Buffs on you expire #% slower': 'Bônus em você duram #% mais', '#% increased Stun Buildup with Melee Damage': 'Acúmulo de atordoamento corpo a corpo aumentado em #%',
  'Choose +# Strength, Dexterity or Intelligence': 'Escolha +# de Força, Destreza ou Inteligência' };
const TROCA = { '#% increased Stun Buildup against enemies within # metres': 1 };
const pt = s => { const n = []; const m = s.replace(/\d+(?:\.\d+)?/g, v => { n.push(v); return '#'; }); const q = EXTRA[m] || en2pt[m] || en2pt[m.replace(/^\+/, '')]; if (TROCA[m]) n.reverse(); return q ? (/^\+#/.test(m) && !/^\+/.test(q) ? '+' : '') + q.replace(/#/g, () => n.shift()) : s; };
let trad = 0, tot = 0;
for (const x of t) {
  if (x.kind === 'n') { const s = (x.s || []).map(l => { const p = pt(l); tot++; if (p !== l) trad++; return p; }); nos[x.id] = [Math.round(x.x), Math.round(x.y), x.t, x.n, x.k, s]; }
  else if (x.kind === 'e') lig.push(x.e);
}
const inicios = {}; for (const x of t) if (x.kind === 'c') inicios[x.n] = { id: x.s, asc: x.a, cod: x.i };
grava('arvore.json', { nos, lig, inicios }); console.log('textos da árvore em português:', trad, 'de', tot);
