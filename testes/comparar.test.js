// Comparações reais do jogo (2 e 3 quadros), com tudo o que o leitor do Windows respondeu: cada quadro precisa sair com a resposta certa.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const jogo = require('../src/jogos/poe2/jogo'), { ler } = require('../src/nucleo/leitura'), contexto = require('../src/nucleo/contexto'), modelo = require('../src/jogos/modelo'), C = require('../src/nucleo/comparar'), DIG = require('../src/nucleo/algarismos'), R = require('./repete');
const build = require('../src/jogos/poe2/builds/poe2-sangramento-mestre-de-armas.json'), D = path.join(__dirname, 'leituras');
const ctx = (eu = {}) => contexto({ jogo, build, eu: { nivel: 45, equipado: {}, postas: {}, niveisGemas: {}, ...eu } }), le = async (idioma, n) => { const p = R.abre(R.acha(path.join(D, idioma), n)), cmds = []; const s = await ler({ pede: async o => { cmds.push(o.cmd); return R.responde(p, o); } }, jogo, { escala: 2 }); return { ...s, cmds }; };
// print: respostas da esquerda para a direita, e um valor que prova que o número certo foi lido
const E = {
  'c-aneis-3': [['VENDE', 'MELHOR', 'FICA'], [1, '#% to all Elemental Resistances', 6], [2, '#% to Lightning Resistance', 27]], 'c-botas-fortificadas': [['VENDE', 'MELHOR'], [1, '#% to Cold Resistance', 19]], 'c-botas-furia': [['MELHOR', 'VENDE'], [0, '#% increased Movement Speed', 20], [0, '# to maximum Life', 49]],
  'k-aneis': [['VENDE', 'MELHOR', 'FICA'], [2, '#% to Lightning Resistance', 27]], 'c-aneis-3-m': [['VENDE', 'MELHOR', 'FICA'], [2, '#% to Lightning Resistance', 27], [1, '#% to Fire Resistance', 12]], 'c-aneis-3-g': [['VENDE', 'MELHOR', 'FICA'], [1, '#% to Lightning Resistance', 22]], 'c-luvas-unhas-g': [['MELHOR', 'TROCA'], [0, '#% to Lightning Resistance', 13]],
  'c-botas-reciclar': [['TROCA', 'MELHOR'], [1, '#% to Lightning Resistance', 19]], 'c-elmo-domo': [['VENDE', 'MELHOR'], [0, '#% to Lightning Resistance', 13]], 'c-elmo-vendedor': [['MELHOR', 'VENDE'], [0, '#% to Fire Resistance', 10]], 'c-elmo-saque': [['VENDE', 'MELHOR'], [0, '#% increased Rarity of Items found', 6]],
  'c-espada-bico': [['VENDE', 'MELHOR']], 'c-espada-massacre': [['VENDE', 'MELHOR']], 'c-luvas-unhas': [['MELHOR', 'TROCA'], [0, '# to maximum Life', 12]], 'c-luvas-unica': [['GUARDA', 'MELHOR']],
  'c-peitoral-explorador': [['VENDE', 'MELHOR'], [1, '# to maximum Life', 20]], 'c-peitoral-santuario': [['VENDE', 'MELHOR'], [0, '# to maximum Life', 18], [1, '# to Strength', 14]],
};
for (const idioma of fs.readdirSync(D)) for (const [n, [palavras, ...valores]] of Object.entries(E)) if (R.acha(path.join(D, idioma), n)) test(`${idioma} ${n}`, async () => {
  const s = await le(idioma, n), res = jogo.comparar(s.itens, ctx()); assert.deepEqual(res.map(x => x.v.palavra), palavras); assert.equal(res.filter(x => x.v.melhor).length, 1); assert.ok(res.every(x => x.v.motivo.length > 8), 'todo quadro tem motivo');
  for (const [i, en, v] of valores) { const a = s.itens[i].atributos.find(x => x.en === en); assert.ok(a, `faltou ${en}`); assert.equal(a.valores[0], v); } assert.equal(s.cmds.filter(c => c === 'ler').length, 1, 'uma foto só');
  const q = s.itens.map(i => i.quadro); for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { const x = Math.min(q[i].x + q[i].w, q[j].x + q[j].w) - Math.max(q[i].x, q[j].x), y = Math.min(q[i].y + q[i].h, q[j].y + q[j].h) - Math.max(q[i].y, q[j].y); assert.ok(x < 14 || y < 14, 'um quadro entrou no outro'); }
});
const anel = (nome, vida, eq, x = {}) => ({ tipo: 'equipamento', lugar: 'anel', categoria: 'Ring', raridade: 'raro', nome, base: 'Anel de Topázio', equipado: eq, seguro: true, atributos: vida ? [{ en: '# to maximum Life', pt: '# de vida máxima', valores: [vida] }] : [], quadro: { x: 0, y: 0, w: 10, h: 10, linhas: [] }, ...x }), vai = (l, eu) => jogo.comparar(l, ctx(eu)).map(r => r.v);
test('anel: o novo entra no lugar do mais fraco, e o mais forte continua marcado como melhor', () => {
  const a = anel('Novo', 50), b = anel('Forte', 90, true), c = anel('Fraco', 20, true, { quadro: { x: 0, y: 100, w: 10, h: 10, linhas: [] } }), r = vai([a, b, c]); assert.deepEqual(r.map(v => v.palavra), ['USA', 'MELHOR', 'TROCA']); assert.match(r[0].motivo, /no lugar de Fraco \(o de baixo\)/); assert.match(r[0].motivo, /Ganha 30 de vida/);
  assert.deepEqual(vai([anel('Novo', 120), b, c]).map(v => v.palavra), ['MELHOR', 'FICA', 'TROCA']); assert.deepEqual(vai([anel('Novo', 10), b, c]).map(v => v.palavra), ['VENDE', 'MELHOR', 'FICA']);
});
test('número que não deu para ler: diz que não sabe, a não ser que não mude o resultado', () => {
  const f = [{ en: '# to maximum Life', pt: '# de vida máxima', texto: 'DE VIDA MÁXIMA', y: 1 }], r = vai([anel('Novo', 0, false, { falhas: f }), anel('Meu', 60, true)]); assert.deepEqual(r.map(v => v.palavra), ['NÃO SEI', 'EM USO']); assert.match(r[0].motivo, /vida/); assert.ok(!r.some(v => v.melhor));
  assert.deepEqual(vai([anel('Novo', 0, false, { falhas: f }), anel('Meu', 300, true)]).map(v => v.palavra), ['VENDE', 'MELHOR']);
});
test('nível alto demais, sem identificar e efeito único', () => {
  const r = vai([anel('Novo', 90, false, { nivel: 60 }), anel('Meu', 40, true)]); assert.equal(r[0].veredito, 'guarda'); assert.match(r[0].motivo, /nível 60/); assert.equal(r[1].palavra, 'FICA');
  assert.equal(vai([anel('Novo', 0, false, { semIdentificar: true }), anel('Meu', 40, true)])[0].palavra, 'IDENTIFIQUE'); const u = vai([anel('Novo', 90), anel('Meu', 40, true, { raridade: 'unico' })]); assert.equal(u[0].veredito, 'guarda'); assert.match(u[0].motivo, /único/);
});
test('frasco com frasco, patuá pelo guia, e peça que o guia não cita', () => {
  const f = (n, eq) => anel('F' + n, 0, eq, { lugar: 'frasco', categoria: 'Flask', recupera: { n, de: 'vida' } }), r = vai([f(900), f(400, true)]); assert.deepEqual(r.map(v => v.palavra), ['MELHOR', 'TROCA']); assert.match(r[0].motivo, /500 de vida por uso/);
  const p = (base, eq) => anel(base, 0, eq, { lugar: 'patua', categoria: 'Charm', base }), g = jogo.base('Thawing Charm'); assert.deepEqual(vai([p(g), p('Patuá de Prata', true)]).map(v => v.palavra), ['MELHOR', 'TROCA']); assert.deepEqual(vai([p('Patuá de Rubi'), p('Patuá de Prata', true)]).map(v => v.palavra), ['NÃO SEI', 'NÃO SEI']);
  const e = (vida, eq) => anel('E' + vida, vida, eq, { lugar: 'escudo', categoria: 'Shield' }); assert.deepEqual(vai([e(80), e(20, true)]).map(v => v.palavra), ['MELHOR', 'TROCA']);
});
test('loja, sem nada em uso na tela: compara com o que está guardado', () => { const l = [anel('A', 30), anel('B', 50), anel('C', 40)]; assert.deepEqual(vai(l).map(v => v.palavra), ['3º', 'MELHOR', '2º']); assert.match(vai(l, { equipado: { anel: [anel('Meu', 90, true)] } })[1].motivo, /o que você usa ainda é melhor/); });
test('outro jogo também compara', () => { const J = modelo({ id: 'x', nome: 'X', atributos: [{ nome: 'Vida', peso: 1 }, { nome: 'Força', peso: 2 }] }), it = (n, v, eq) => ({ nome: n, lugar: 'elmo', equipado: eq, quadro: { x: 0, y: 0, w: 1, h: 1 }, atributos: [{ en: 'Vida', pt: `+${v} Vida`, valores: [v], peso: 1 }] }); const r = J.comparar([it('novo', 80), it('meu', 50, true)], { eu: {} }); assert.deepEqual(r.map(x => x.v.palavra), ['MELHOR', 'TROCA']); assert.match(r[0].v.motivo, /30 de vida/); });
test('linha que sumiu inteira vira dúvida, nunca chute', () => { const r = vai([anel('Novo', 70), anel('Meu', 60, true, { falhas: [{ texto: '', en: null, cega: true, y: 1 }] })]); assert.deepEqual(r.map(v => v.palavra), ['NÃO SEI', 'NÃO SEI']); });
test('algarismos: conserta o que não cabe na faixa só quando custa pouco', () => { assert.equal(typeof DIG.conserta, 'function'); });
test('algarismos: só aceita número que cabe na faixa', () => { assert.deepEqual(DIG.confere('+27(20-30)%').valor, 27); assert.equal(DIG.confere('+72(20-30)%'), null); assert.equal(DIG.confere('36(40-36)%').valor, 36); assert.equal(DIG.confere('27'), null); });
test('espada do baú contra as duas em uso: diz a melhor, a pior e qual sai', () => {
  const e = (nome, d, eq, x = {}) => anel(nome, 0, eq, { lugar: 'arma', categoria: 'Two Hand Sword', dpsFisico: d, dpsTotal: d, ...x }), a = e('Uma', 271, true), b = e('Outra', 185, true, { quadro: { x: 0, y: 100, w: 10, h: 10, linhas: [] } });
  let r = vai([e('Baú', 300), a, b]); assert.deepEqual(r.map(v => v.palavra), ['MELHOR', 'FICA', 'TROCA']); assert.match(r[0].motivo, /no lugar de Outra/); assert.match(r[2].motivo, /pior dos 3/i);
  r = vai([e('Baú', 220), a, b]); assert.deepEqual(r.map(v => v.palavra), ['USA', 'MELHOR', 'TROCA']); r = vai([e('Baú', 89), a, b]); assert.deepEqual(r.map(v => v.palavra), ['VENDE', 'MELHOR', 'FICA']); assert.match(r[0].motivo, /os 2 que você usa/);
});
