// Tela de Habilidades e Mercado de Trocas, com leituras gravadas em um Windows de verdade (testes/colher.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { ler } = require('../src/nucleo/leitura'), jogo = require('../src/jogos/poe2/jogo'), { buscar } = require('../src/jogos/poe2/buscar'), contexto = require('../src/nucleo/contexto'), R = require('./repete'), build = require('../src/jogos/poe2/builds/poe2-sangramento-mestre-de-armas.json'), D = path.join(__dirname, 'leituras');
const novo = () => ({ nivel: 46, equipado: {}, postas: {}, niveisGemas: {} }), ctx = eu => contexto({ jogo, build, eu, limite: 5 }), le = async (idioma, n) => { const p = R.abre(R.acha(path.join(D, idioma), n)), cmds = []; const s = await ler({ pede: async o => { cmds.push(o.cmd); return R.responde(p, o); } }, jogo, { escala: 2 }); assert.equal(cmds.filter(c => c === 'ler').length, 1, 'uma foto só'); return s; };
const A = (en, ...v) => ({ en, pt: jogo.pt(en), valores: v }), item = (lugar, categoria, nivel, atributos, x = {}) => ({ tipo: 'equipamento', lugar, categoria, nivel, atributos, raridade: 'raro', nome: 'Meu', base: 'Base', equipado: true, seguro: true, quadro: { x: 0, y: 0, w: 1, h: 1, linhas: [] }, ...x });
// print: [palavra, trecho do motivo, linha da lista onde o cursor está, gemas esperadas na habilidade]
const H = {
  'h-brutalidade': ['CERTO', /Certa em Impulso Dilacerante/, ['Impulso Dilacerante', 1], { 'Brutalidade II': 'tem', 'Aprisionamento': 'tem', 'Atordoamento II': 'falta', 'Área Concentrada': 'fora' }],
  'h-perfurar-2': ['USA', /Faltam 4 de 5/, null, { 'Aflição Rápida II': 'falta', 'Brutalidade II': 'talvez', 'Robustez': 'falta', 'Crescimento Ancestral': 'falta', 'Fúria III': 'falta', 'Crescente': 'fora' }],
  'h-proeza-sel': ['USA', /Conjunto 1/, null, { Hemocristais: 'falta', 'Carga Perpétua': 'falta', 'Ataques Rápidos II': 'falta', 'Postura Defensiva': 'falta' }],
  'h-ataques-rapidos': ['NÃO É DA BUILD', /Golpe com Espada, que é o ataque comum/, ['Golpe com Espada', 0], {}],
  'h-crescente': ['TROCA', /Em Perfurar, tire esta e ponha Aflição Rápida II/, ['Perfurar', 0], { 'Crescente I': 'fora' }],
  'h-profusao-1-g': ['CERTO', /Certa em Engajar/, ['Engajar', 1], { 'Profusão de Cargas I': 'tem', 'Lâmina Empaladora I': 'talvez' }],
  'h-sangue-arena': ['DEIXE ASSIM', /ascendência Mestre de Armas/, null, {}],
  'h-caminhante': ['DEIXE ASSIM', /botas Nascimento da Fúria/, null, {}],
};
for (const idioma of fs.readdirSync(D)) for (const [n, [palavra, motivo, cursor, gemas]] of Object.entries(H)) if (R.acha(path.join(D, idioma), n)) test(`${idioma} ${n}`, async () => {
  const s = await le(idioma, n), eu = novo(); jogo.sincroniza(s, eu, [], build); assert.ok(s.foco, 'achou a gema'); const v = jogo.avaliar(s.foco, ctx(eu)); assert.equal(v.palavra, palavra); assert.match(v.motivo, motivo); assert.ok(!/botão|\bRB\b|\bLB\b/i.test(v.motivo), 'não fala de botão');
  if (cursor) { assert.equal(s.foco.em.nome, cursor[0]); assert.equal(s.foco.em.i, cursor[1]); } for (const [g, e] of Object.entries(gemas)) { const x = v.gemas.find(q => q.pt === g); assert.ok(x, 'faltou ' + g); assert.equal(x.s, e, g); }
});
test('a gema encaixada marca sozinha, e desmarca quando sai', async () => {
  const eu = novo(), ic = [], k = 'Rending Dash|Brutality II'; let s = await le('en-US', 'h-brutalidade'); jogo.sincroniza(s, eu, ic, build); assert.equal(eu.postas[k], 1); assert.equal(eu.postas['Rending Dash|Pin'], 1); assert.equal(eu.postas['Rending Dash|Stun II'], undefined);
  s = await le('en-US', 'h-perfurar-2'); eu.postas['Perforate|Ferocity'] = 1; const antes = Object.keys(eu.postas).length; jogo.sincroniza(s, eu, ic, build); assert.ok(eu.postas[k], 'outra habilidade não mexe nesta'); assert.ok(Object.keys(eu.postas).length <= antes);
});
test('depois de passar pela gema uma vez, o grau fica guardado', async () => { const eu = novo(), ic = []; jogo.sincroniza(await le('en-US', 'h-brutalidade'), eu, ic, build); const s = await le('en-US', 'h-crescente'); jogo.sincroniza(s, eu, ic, build); assert.ok(eu.encaixes['Rending Dash'].some(g => g.en === 'Brutality II')); });
for (const idioma of fs.readdirSync(D)) for (const n of ['m-mercado-1', 'm-mercado-1-g']) if (R.acha(path.join(D, idioma), n)) test(`${idioma} ${n}: só o item da moldura dourada`, async () => {
  const s = await le(idioma, n), f = s.foco; assert.equal(s.tela, 'mercado'); assert.equal(s.itens.length, 0); assert.equal(f.nome, 'Resina Reverenciada'); assert.equal(f.atributos.find(a => a.en === '# to maximum Life').valores[0], 53);
  let v = jogo.avaliar(f, ctx({ ...novo(), equipado: { amuleto: [item('amuleto', 'Amulet', 20, [A('# to maximum Life', 22), A('# to Strength', 12)])] } })); assert.equal(v.palavra, 'COMPRE'); assert.ok(v.comparar.dif > 3); assert.deepEqual(v.troca.map(t => [t.pt, t.s]), [['+31 de vida', 'tem'], ['+3 de força', 'tem']]);
  v = jogo.avaliar(f, ctx({ ...novo(), equipado: { amuleto: [item('amuleto', 'Amulet', 40, [A('# to maximum Life', 82), A('#% to Fire Resistance', 30)])] } })); assert.equal(v.palavra, 'NÃO COMPRE'); assert.ok(v.troca.some(t => /−29 de vida/.test(t.pt) && t.s === 'fora')); assert.equal(jogo.avaliar(f, ctx(novo())).veredito, 'naosei');
});
for (const idioma of fs.readdirSync(D)) if (R.acha(path.join(D, idioma), 'c-loja')) test(`${idioma} mercado no Modo de Inspeção: só o que está aceso`, async () => { const s = await le(idioma, 'c-loja'); assert.equal(s.tela, 'mercado'); assert.equal(s.foco.nome, 'Torno de Ryslatha'); assert.equal(s.foco.atributos.find(a => a.en === '# to maximum Life').valores[0], 82); });
test('filtros do mercado não são item', () => {
  const W = 1456, H = 819, l = (t, x, y, w) => t.split(' ').map((p, i, a) => [p, x + i * w / a.length, y, w / a.length - 5, 12, 230, 225, 210, 20]), lista = ['Qualquer', 'Qualquer Escudo', 'Escudo Torreão', 'Tarja', 'Escudo-brasão', 'Foco', 'Broquel', 'Qualquer Acessório', 'Amuleto', 'Cinto', 'Anel'].map((t, i) => l(t, 800, 320 + i * 22, t.length * 8));
  let r = jogo.lerTela({ W, H, linhas: [l('MERCADO DE TROCAS', 640, 150, 180), l('PROCURAR', 500, 185, 90), l('FAVORITOS', 620, 185, 90), l('FILTROS DE TIPO', 660, 255, 160), ...lista] }); assert.equal(r.tela, 'mercado'); assert.equal(r.foco, null);
  r = jogo.lerTela({ W, H, linhas: lista }); assert.equal(r.foco, null, 'nem quando o título não é lido');
});
test('item em uso: diz se serve e o que buscar no próximo, com valor para o filtro', () => {
  const eu = novo(), v = i => jogo.avaliar(i, ctx(eu)); let r = v(item('amuleto', 'Amulet', 8, [A('# to maximum Life', 22), A('# to Strength', 12)])); assert.equal(r.palavra, 'TROCA'); assert.match(r.motivo, /nível 8 e você já é 46/); assert.equal(r.busca[0].pt, '+80 de vida máxima'); assert.equal(r.busca[0].s, 'grau'); assert.match(r.busca[0].nota, /22/); assert.ok(r.salvar);
  r = v(item('amuleto', 'Amulet', 40, [A('# to maximum Life', 82), A('# to Level of all Melee Skills', 1), A('#% to Fire Resistance', 30)])); assert.equal(r.palavra, 'USA'); assert.equal(r.busca.find(b => /vida máxima$/.test(b.pt)).s, 'tem');
  r = v(item('amuleto', 'Amulet', 8, [A('# to maximum Life', 53), A('# to Strength', 15)], { raridade: 'unico', nome: 'Resina Reverenciada' })); assert.equal(r.palavra, 'USA'); assert.match(r.motivo, /único/);
  r = v(item('arma', 'Two Hand Sword', 45, [], { dpsFisico: 271 })); assert.equal(r.palavra, 'USA'); assert.match(r.busca[0].pt, /Dano Físico por Segundo: 315 ou mais/); for (const [l, c] of [['anel', 'Ring'], ['cinto', 'Belt'], ['botas', 'Boots'], ['luvas', 'Gloves'], ['elmo', 'Helmet'], ['peitoral', 'Body Armour'], ['escudo', 'Shield']]) { r = v(item(l, c, 40, [A('# to maximum Life', 60)])); assert.ok(r.busca.length > 1, l); assert.ok(r.busca.every(b => !/#|undefined|NaN/.test(b.pt)), l); assert.ok(!/Guardei/.test(r.motivo)); }
  const baixo = buscar({ atributos: [] }, 'amuleto', build.equipamento.amuleto, 10, e => jogo.pt(e), a => a.valores[0]).lista[0].pt, alto = buscar({ atributos: [] }, 'amuleto', build.equipamento.amuleto, 70, e => jogo.pt(e), a => a.valores[0]).lista[0].pt; assert.notEqual(baixo, alto, 'o valor sobe com o nível');
});
test('gema fora da tela Habilidades: diz onde vai, ou que não é da build', () => {
  const g = (nome, en) => jogo.avaliar({ tipo: 'gema', suporte: true, nome, en }, ctx(novo())); assert.equal(g('Velocidade de Recarga I', 'Cooldown Recovery I').palavra, 'USA POR ENQUANTO'); assert.match(g('Velocidade de Recarga I', 'Cooldown Recovery I').motivo, /Fúria Sangrenta até você achar a Velocidade de Recarga II/); assert.equal(g('Profusão de Cargas I', 'Charge Profusion I').palavra, 'USA'); assert.equal(g('Gema Inventada', null).palavra, 'NÃO É DA BUILD');
});
test('cada gema da lista traz o nível da gema bruta em romano', async () => {
  const s = await le('pt-BR', 'h-perfurar-2'), eu = novo(); jogo.sincroniza(s, eu, [], build); const v = jogo.avaliar(s.foco, ctx(eu)), n = Object.fromEntries(v.gemas.map(g => [g.pt, g.n])); assert.equal(n['Aflição Rápida II'], 'III'); assert.equal(n['Brutalidade II'], 'II'); assert.equal(n['Robustez'], 'V'); assert.equal(n['Crescimento Ancestral'], 'V'); assert.equal(n['Fúria III'], 'V');
  for (const h of build.habilidades) for (const g of h.suportes) assert.ok(jogo.corte(g.en), g.pt); const b = nivel => jogo.avaliar({ tipo: 'gemaBruta', especie: 'reforco', nivel, categoria: 'UncutSupportGem' }, ctx(novo())); assert.deepEqual(b(4).gemas.map(g => g.pt), ['Ataques Rápidos II', 'Atordoamento II', 'Velocidade de Recarga II']); assert.ok(b(4).gemas.every(g => g.n === 'IV' && g.nota));
});
