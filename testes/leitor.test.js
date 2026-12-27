// Prints reais do jogo, lidos por um Windows de verdade (testes/leituras), precisam virar o item certo.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const jogo = require('../src/jogos/poe2/jogo'), contexto = require('../src/nucleo/contexto');
const build = require('../src/jogos/poe2/builds/poe2-sangramento-mestre-de-armas.json');
const E = {
  'amuleto-magico': ['equipamento', 'Amuleto de Âmbar'], 'amuleto-normal': ['equipamento', 'Amuleto Lazúli', { '#% increased Mana Regeneration Rate': 26 }], 'anel-normal': ['equipamento', 'Anel de Safira', { '#% to Cold Resistance': 21 }],
  'anel-magico': ['equipamento', null, { '#% to Chaos Resistance': 9 }], 'anel-perola': ['equipamento', 'Anel de Pérola', { '#% increased Fire Damage': 18, '#% increased Cast Speed': 10, '# to Dexterity': 18 }], 'anel-raro': ['equipamento', 'Anel de Topázio', { '#% to Lightning Resistance': 22, '# to maximum Life': 11 }],
  'cinto-comparar': ['equipamento', 'Grevas Tratadas', { '# to maximum Mana': 20 }], 'cinto-unico': ['equipamento', 'Grevas de Pedra', { '# to maximum Life': 49, '#% increased Movement Speed': 20 }], 'espada-altar': ['equipamento', 'Espada Longa Ornamentada', {}, 185],
  'espada-bau': ['equipamento', 'Lâmina Serrilhada', {}, 252], 'espada-dragao': ['equipamento', 'Lâmina Serrilhada', { '# to Level of all Melee Skills': 2 }, 103], 'espada-milagre': ['equipamento', 'Lâmina Serrilhada', { '# to Accuracy Rating': 65, '# to Dexterity': 17 }, 89],
  'espada-normal': ['equipamento', 'Lâmina Serrilhada', {}, 70], 'espada-rompimento': ['equipamento', 'Lâmina Serrilhada', { '#% increased Attack Speed': 16 }, 98], 'espada-equipada': [null], jogo: [null], 'passivas-1': [null], 'passivas-2': [null], 'passivas-3': [null],
  'joia-antiguidade': ['equipamento', 'Rubi', { 'Empowered Attacks deal #% increased Damage': 15, '#% increased Global Physical Damage': 8 }], 'joia-magica': ['equipamento', 'Rubi', { '#% increased Melee Damage': 12 }],
  'gema-brutalidade': ['gema', 'Brutalidade II'], 'gema-brutalidade-bau': ['gema', 'Hemocristais'], 'gema-habilidade': ['gema', 'Proeza do Gladiador'], 'gema-bruta': ['gemaBruta', 3], 'gema-bruta-reforco': ['gemaBruta', 10],
  'misterio-1': ['moeda', 'Orbe Vaal'], 'orbe-1': ['moeda', 'Pergaminho de Sabedoria'], 'orbe-2': ['moeda', 'Orbe do Caos'], 'unico-anel': ['equipamento', 'Andvarius'], 'unico-escudo': ['equipamento', 'Roda de Arvil'], 'unico-luva': ['equipamento', 'Manto de Sangue'], 'unico-peito': ['equipamento', 'Presas de Edyrn'],
  'patua-magico': ['equipamento', 'Patuá de Prata'], 'patua-normal': ['equipamento', 'Patuá de Topázio'], frasco: ['equipamento', 'Patuá de Rubi'], 'frasco-unico': ['equipamento', 'Sopro das Montanhas'], 'comparar-aneis': ['equipamento', null, { '# to Intelligence': 13 }],
};
const D = path.join(__dirname, 'leituras'), ctx = contexto({ jogo, build, eu: { nivel: 45, equipado: {}, postas: {}, niveisGemas: {} } });
for (const idioma of fs.readdirSync(D)) for (const [n, [tipo, nome, at = {}, dps]] of Object.entries(E)) test(idioma + ' ' + n, () => {
  const o = jogo.lerTela(JSON.parse(fs.readFileSync(path.join(D, idioma, n + '.json')))).foco;
  if (!tipo) return assert.equal(o, null);
  assert.ok(o, 'não reconheceu nada'); assert.equal(o.tipo, tipo);
  if (typeof nome === 'number') assert.equal(o.nivel, nome); else if (nome) assert.ok([o.base, o.nome].includes(nome), o.nome + ' / ' + o.base);
  for (const [en, v] of Object.entries(at)) { const a = o.atributos.find(x => x.en === en); assert.ok(a, 'faltou ' + en); assert.equal(a.valores[0], v, en); }
  if (dps) assert.equal(Math.round(o.dpsFisico), dps);
  assert.ok(['usa', 'guarda', 'vender', 'vende', 'naosei'].includes(jogo.avaliar(o, ctx).veredito));
});
for (const idioma of fs.readdirSync(D)) test(idioma + ' tela de Habilidades não vira item', () => { for (const n of ['habilidades-1', 'habilidades-2']) { const r = jogo.lerTela(JSON.parse(fs.readFileSync(path.join(D, idioma, n + '.json')))); assert.equal(r.foco, null); assert.equal(r.tela, 'habilidades'); assert.ok(r.habilidades.length > 0); } });
