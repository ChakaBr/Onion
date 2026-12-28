// Cria o filtro da build em cima do filtro do NeverSink (licença MIT). Por padrão nada some do chão.
// O jogador escolhe o que procurar e como cada grupo aparece (cor, tamanho, som, feixe de luz e ícone no mapa).
const fs = require('fs'), path = require('path'), BASES = require('./dados/bases.json'), AFIXOS = require('./dados/afixos.json');
// só classes que o jogo conhece: um nome errado derruba o filtro inteiro
const CLASSES = { 'Two Hand Swords': 'Espada de duas mãos', 'One Hand Swords': 'Espada de uma mão', 'Two Hand Maces': 'Maça de duas mãos', 'One Hand Maces': 'Maça de uma mão', Quarterstaves: 'Bastão', Spears: 'Lança', Bows: 'Arco', Crossbows: 'Besta', Wands: 'Varinha', Staves: 'Cajado', Sceptres: 'Cetro', Daggers: 'Adaga', Talismans: 'Talismã', Traps: 'Armadilha' };
const PECAS = { elmo: 'Elmo', peitoral: 'Peitoral', luvas: 'Luvas', botas: 'Botas', escudo: 'Escudo ou foco', aljava: 'Aljava', cinto: 'Cinto', anel: 'Anel', amuleto: 'Amuleto' };
const CLASSE_DA = { elmo: 'Helmets', peitoral: 'Body Armours', luvas: 'Gloves', botas: 'Boots', aljava: 'Quivers', cinto: 'Belts', anel: 'Rings', amuleto: 'Amulets' }, DEFENDE = ['elmo', 'peitoral', 'luvas', 'botas'];
const DEFESAS = { A: 'Só armadura', E: 'Só evasão', S: 'Só escudo de energia', AE: 'Armadura e evasão', AS: 'Armadura e escudo de energia', ES: 'Evasão e escudo de energia' }, ESCUDO = { A: 'Tower Shields', E: 'Bucklers', S: 'Foci', AE: 'Targes', AS: 'Crest Shields', ES: 'Bucklers' };
const ATRIBUTOS = { fisico: 'Dano físico', elemental: 'Dano elemental', feitico: 'Dano de feitiço', velocidade: 'Velocidade de ataque', conjurar: 'Velocidade de conjuração', critico: 'Crítico', precisao: 'Precisão', corpo: 'Nível de habilidades corpo a corpo', projetil: 'Nível de habilidades de projétil', magias: 'Nível de feitiços', lacaios: 'Nível de lacaios', vida: 'Vida', defesa: 'Armadura, evasão ou escudo', fogo: 'Resistência a fogo', frio: 'Resistência a frio', raio: 'Resistência a raio', caosres: 'Resistência a caos', todasres: 'Todas as resistências', forca: 'Força', destreza: 'Destreza', inteligencia: 'Inteligência', movimento: 'Velocidade de movimento', mana: 'Mana', espirito: 'Espírito', raridade: 'Raridade de itens' };
const CORES = { dourado: ['Dourado', 255, 205, 50, 'Yellow'], laranja: ['Laranja', 255, 125, 0, 'Orange'], vermelho: ['Vermelho', 225, 25, 30, 'Red'], rosa: ['Rosa', 255, 80, 185, 'Pink'], roxo: ['Roxo', 150, 60, 245, 'Purple'], azul: ['Azul', 45, 105, 255, 'Blue'], ciano: ['Ciano', 0, 210, 235, 'Cyan'], verde: ['Verde', 35, 185, 65, 'Green'], branco: ['Branco', 250, 250, 250, 'White'] };
// sons gravados pelo Onion (ficam ao lado do filtro) e os 16 que já vêm no jogo
const SONS = { sino: 'Sino', fanfarra: 'Fanfarra', cristal: 'Cristal', moeda: 'Moeda', harpa: 'Harpa', gongo: 'Gongo', alarme: 'Alarme', gota: 'Gota', tambor: 'Tambor' };
const GRUPOS = {
  unico: { nome: 'Item único', cor: 'laranja', tam: 45, cheio: true, som: 'fanfarra', feixe: true, forma: 'Star' },
  bom: { nome: 'Item bom da build', cor: 'vermelho', tam: 45, cheio: true, som: 'sino', feixe: true, forma: 'Kite' },
  arma: { nome: 'Arma da build', cor: 'dourado', tam: 45, cheio: true, som: 'gongo', feixe: true, forma: 'Diamond' },
  armadura: { nome: 'Armadura da build', cor: 'verde', tam: 42, cheio: true, som: 'tambor', feixe: true, forma: 'Diamond' },
  acessorio: { nome: 'Anel, amuleto e cinto', cor: 'rosa', tam: 42, cheio: false, som: 'harpa', feixe: true, forma: 'Diamond' },
  gema: { nome: 'Gema bruta', cor: 'ciano', tam: 45, cheio: true, som: 'cristal', feixe: true, forma: 'Triangle' },
  joia: { nome: 'Joia e patuá', cor: 'roxo', tam: 42, cheio: false, som: 'gota', feixe: true, forma: 'Hexagon' }
};
// o que a build não usa: por padrão transparente, como o filtro já deixa os frascos velhos
const OUTRO = { modo: 'apaga', fundo: 'transparente', letra: 'cinza', forca: 2, tam: 26, claros: true, fracas: false }, FORCA = { 1: 110, 2: 170, 3: 240 };
const DEFESA_DA_CLASSE = { Guerreiro: ['A'], Duelista: ['A', 'AE'], Mercenário: ['A', 'AE'], Patrulheira: ['E'], Caçadora: ['E'], Druida: ['A', 'AS'], Bruxa: ['S'], Feiticeira: ['S'], Sombra: ['E', 'ES'], Monge: ['E', 'ES'] };
const DO_PESO = { 'Physical Damage': 'fisico', 'Spell Damage': 'feitico', 'Attack Speed': 'velocidade', 'Cast Speed': 'conjurar', 'all Melee Skills': 'corpo', 'maximum Life': 'vida', 'Fire Resistance': 'fogo', 'Cold Resistance': 'frio', 'Lightning Resistance': 'raio', 'Chaos Resistance': 'caosres', 'all Elemental Resistances': 'todasres', 'Movement Speed': 'movimento', 'to Spirit': 'espirito', 'maximum Energy Shield': 'defesa', 'Spell Skills': 'magias', 'Minion Skills': 'lacaios', 'Projectile Skills': 'projetil', 'Fire damage to Attacks': 'elemental', 'Cold damage to Attacks': 'elemental', 'Lightning damage to Attacks': 'elemental' }, FDI = { Strength: 'forca', Dexterity: 'destreza', Intelligence: 'inteligencia' };

const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k), limpa = (l, o) => [...new Set((Array.isArray(l) ? l : []).filter(x => tem(o, x)))], num = (v, d, a, b) => Math.max(a, Math.min(b, Math.round(+v) || d));

// o ponto de partida de cada build: arma, defesa e atributos que ela usa
function padrao(build = {}, eu = {}) {
  const f = build.filtro || {}, eq = build.equipamento || {}, at = new Set(); for (const [lugar, r] of Object.entries(eq)) if (lugar !== 'joia') for (const [k, p] of Object.entries((r && r.pesos) || {})) if (p > 0) { for (const t in DO_PESO) if (k.includes(t)) at.add(DO_PESO[t]); if (p >= .9) for (const t in FDI) if (k === '# to ' + t) at.add(FDI[t]); }
  const fis = eq.arma && eq.arma.principal === 'dps_fisico'; if (fis) at.add('fisico'); const armas = limpa(f.armas, CLASSES), esc = armas.length && !armas.some(a => /^(Two Hand|Quarterstaves|Bows|Crossbows|Staves|Talismans)/.test(a));
  return { armas, pecas: ['elmo', 'peitoral', 'luvas', 'botas', 'cinto', 'anel', 'amuleto', ...(esc ? ['escudo'] : []), ...(armas.includes('Bows') ? ['aljava'] : [])], defesa: limpa(f.defesa, DEFESAS).length ? limpa(f.defesa, DEFESAS) : DEFESA_DA_CLASSE[build.classe] || Object.keys(DEFESAS), forte: true, atributos: limpa(f.atributos, ATRIBUTOS).length ? limpa(f.atributos, ATRIBUTOS) : [...at], quantos: 2, gemas: 'falta', gemaHabilidade: num(f.gemaHabilidade, 9, 1, 20), gemaEspirito: num(f.gemaEspirito, 8, 1, 20), gemaReforco: num(f.gemaReforco, 3, 1, 5), outro: { ...OUTRO }, esconder: false, volume: 300, nivel: eu.nivel || build.apartirDoNivel || 1, grupos: Object.fromEntries(Object.entries(GRUPOS).map(([k, g]) => [k, { ligado: true, cor: g.cor, tam: g.tam, cheio: g.cheio, som: g.som, feixe: g.feixe }])), joias: f.joias || [], patuas: f.patuas || [] };
}
const completaOutro = (a, antigo) => { a = a || {}; const um = (v, l, d) => (l.includes(v) ? v : d); return { modo: um(a.modo || antigo, ['apaga', 'normal', 'esconde'], OUTRO.modo), fundo: um(a.fundo, ['transparente', 'escuro'], OUTRO.fundo), letra: um(a.letra, ['cinza', 'item'], OUTRO.letra), forca: num(a.forca, OUTRO.forca, 1, 3), tam: num(a.tam, OUTRO.tam, 18, 45), claros: a.claros !== false, fracas: !!a.fracas }; };
// as linhas de aparência dos itens apagados. A letra "do item" fica com a cor que o jogo dá para a raridade
const apagado = (x, tam = x.tam) => [`\tSetFontSize ${tam}`, x.letra === 'cinza' && `\tSetTextColor 150 150 140 ${FORCA[x.forca]}`, '\tSetBorderColor 0 0 0 0', `\tSetBackgroundColor ${x.fundo === 'escuro' ? '15 15 15 150' : '0 0 0 0'}`, '\tDisableDropSound True'].filter(Boolean).join('\n');
// junta o que o jogador escolheu com o ponto de partida, e só aceita valores conhecidos
function completa(o, build, eu) {
  const p = padrao(build, eu); o = o || {}; const g = {}; for (const k in GRUPOS) { const a = (o.grupos || {})[k] || {}, d = p.grupos[k]; g[k] = { ligado: a.ligado !== false, cor: tem(CORES, a.cor) ? a.cor : d.cor, tam: num(a.tam, d.tam, 30, 45), cheio: typeof a.cheio === 'boolean' ? a.cheio : d.cheio, som: a.som === '' || tem(SONS, a.som) || /^jogo([1-9]|1[0-6])$/.test(a.som) ? a.som : o.som === false ? '' : d.som, feixe: typeof a.feixe === 'boolean' ? a.feixe : d.feixe }; }
  return { ...p, armas: o.armas ? limpa(o.armas, CLASSES) : p.armas, pecas: o.pecas ? limpa(o.pecas, PECAS) : p.pecas, defesa: o.defesa ? limpa(o.defesa, DEFESAS) : p.defesa, atributos: o.atributos ? limpa(o.atributos, ATRIBUTOS) : p.atributos, forte: o.forte !== false, quantos: num(o.quantos, p.quantos, 1, 3), gemas: o.gemas === 'nivel' ? 'nivel' : 'falta', gemaHabilidade: num(o.gemaHabilidade, p.gemaHabilidade, 1, 20), gemaEspirito: num(o.gemaEspirito, p.gemaEspirito, 1, 20), gemaReforco: num(o.gemaReforco, p.gemaReforco, 1, 5), outro: completaOutro(o.outro, o.outros), esconder: !!o.esconder, volume: num(o.volume, 300, 50, 300), grupos: g };
}

const rgb = (c, k = 1) => CORES[c].slice(1, 4).map(x => Math.round(x * k)), claro = c => { const [r, g, b] = rgb(c); return r * .3 + g * .59 + b * .11 > 130; };
// as cores finais de um grupo; a tela do Onion usa a mesma conta para mostrar como fica no chão
function pintura(g) { const c = rgb(g.cor); return g.cheio ? { txt: claro(g.cor) ? [10, 8, 6] : [255, 255, 255], borda: claro(g.cor) ? [255, 255, 255] : [255, 235, 190], fundo: c } : { txt: c.map(x => Math.round(x + (255 - x) * .35)), borda: c, fundo: rgb(g.cor, .16) }; }
const q = l => l.map(x => `"${String(x).replace(/["\r\n]/g, '')}"`).join(' ');
const toca = (g, vol) => (!g.som ? '' : /^jogo/.test(g.som) ? `PlayAlertSound ${g.som.slice(4)} ${vol}` : `CustomAlertSound "onion-${g.som}.mp3" ${vol}`);
function bloco(nome, cond, g, o, x = {}) { // x.fraco: o mesmo grupo em tom menor, sem som nem feixe
  const p = pintura(x.fraco ? { ...g, cheio: false } : g), l = v => v.join(' ') + ' 255', cor = CORES[g.cor][4], som = !x.fraco && toca(g, o.volume);
  return [`Show # Onion: ${nome}`, ...cond.map(c => '\t' + c), `\tSetFontSize ${x.fraco ? Math.max(30, g.tam - 8) : g.tam}`, `\tSetTextColor ${l(p.txt)}`, `\tSetBorderColor ${l(p.borda)}`, `\tSetBackgroundColor ${l(p.fundo)}`, som && '\t' + som, g.feixe && !x.fraco && `\tPlayEffect ${cor}`, `\tMinimapIcon ${x.fraco ? 2 : 0} ${cor} ${x.forma || 'Diamond'}`].filter(Boolean).join('\n') + '\n';
}

// quanto uma base precisa ter para contar como forte no nível do personagem: 80% da melhor que ele já pode usar
function corteDefesa(classe, tipo, nv) { const l = ((BASES.defesa[classe] || {})[tipo] || []).filter(b => b[0] <= Math.max(nv, 1)); return [1, 2, 3].map(i => Math.floor(Math.max(0, ...l.map(b => b[i])) * .8)); }
function armasFortes(classe, nv, fisico) { const i = fisico ? 2 : 3, l = BASES.armas[classe] || [], m = Math.max(0, ...l.filter(b => b[1] <= nv).map(b => b[i])); return [...new Set(l.filter(b => b[i] >= m * .8 && b[i] > 0).map(b => b[0]))]; }
const DEF = ['BaseArmour', 'BaseEvasion', 'BaseEnergyShield'], condDefesa = (tipo, corte) => ['A', 'E', 'S'].map((k, i) => (tipo.includes(k) ? (corte ? `${DEF[i]} >= ${Math.max(1, corte[i])}` : `${DEF[i]} > 0`) : `${DEF[i]} 0`));
// nomes que o jogo dá aos atributos escolhidos, nos degraus altos para o nível
const TAG = { 'Two Hand Swords': 'sword two_hand_weapon weapon', 'One Hand Swords': 'sword one_hand_weapon weapon', 'Two Hand Maces': 'mace two_hand_weapon weapon', 'One Hand Maces': 'mace one_hand_weapon weapon', Quarterstaves: 'warstaff two_hand_weapon weapon', Spears: 'spear one_hand_weapon weapon', Bows: 'bow weapon', Crossbows: 'crossbow two_hand_weapon weapon', Wands: 'wand', Staves: 'staff', Sceptres: 'sceptre', Daggers: 'dagger one_hand_weapon weapon', Talismans: 'talisman two_hand_weapon weapon', Traps: 'trap', Helmets: 'helmet armour', 'Body Armours': 'body_armour armour', Gloves: 'gloves armour', Boots: 'boots armour', Quivers: 'quiver', Belts: 'belt', Rings: 'ring', Amulets: 'amulet', 'Tower Shields': 'shield armour str_shield', Bucklers: 'shield armour dex_shield', 'Crest Shields': 'shield armour str_int_shield', Targes: 'shield armour str_dex_shield', Foci: 'focus armour' };
const TIPO = { A: 'str_armour', E: 'dex_armour', S: 'int_armour', AE: 'str_dex_armour', AS: 'str_int_armour', ES: 'dex_int_armour' };
function nomes(classe, atributos, nv, defesa = []) { const t = new Set([...(TAG[classe] || '').split(' '), ...defesa.map(d => TIPO[d])]), s = new Set(); for (const a of atributos) { const l = (AFIXOS[a] || []).filter(x => x[2].split(' ').some(k => t.has(k))), alcance = l.filter(x => x[1] <= Math.max(nv, 1)).map(x => x[1]), piso = Math.min(nv * .5, Math.max(0, ...alcance)); for (const x of l) if (x[1] >= piso) s.add(x[0]); } return [...s]; }

function criar(op, build = {}, eu = {}, faltam = []) {
  const o = completa(op, build, eu), nv = o.nivel, G = o.grupos, R = [], X = o.outro, some = X.modo === 'esconde', ap = (nome, cond) => `${some ? 'Hide' : 'Show'} # Onion: ${nome}\n${cond.map(c => '\t' + c).join('\n')}\n${apagado(X, some ? 18 : X.tam)}\n`, junta = o.forte && o.outro.fracas && o.outro.modo !== 'normal', fraca = (nome, cond, g, x) => R.push(junta ? ap(nome + ', fraca', cond) : bloco(nome, cond, g, o, x)), fis = !((build.equipamento || {}).arma) || build.equipamento.arma.principal !== 'dps_total', pecas = o.pecas, armad = pecas.filter(p => DEFENDE.includes(p)), acess = pecas.filter(p => ['cinto', 'anel', 'amuleto', 'aljava'].includes(p)).map(p => CLASSE_DA[p]), escudos = pecas.includes('escudo') ? [...new Set(o.defesa.map(d => ESCUDO[d]))] : [];
  if (G.unico.ligado) R.push(bloco('item único', ['Rarity Unique'], G.unico, o, { forma: 'Star' }));
  // item bom: já caiu identificado com os atributos pedidos, ou caiu fechado em um degrau alto
  if (G.bom.ligado) {
    const alvo = [...o.armas.map(c => [c, []]), ...armad.map(p => [CLASSE_DA[p], o.defesa]), ...escudos.map(c => [c, []]), ...acess.map(c => [c, []])];
    for (const [c, d] of alvo) for (const t of d.length ? d : ['']) { const n = nomes(c, o.atributos, nv, t ? [t] : []), pede = Math.min(o.quantos, Math.max(1, n.length)); if (n.length) R.push(bloco(`bom da build, identificado: ${c}${t ? ' ' + t : ''}`, ['Identified True', 'Rarity Magic Rare', `Class == ${q([c])}`, ...(t ? condDefesa(t) : []), `HasExplicitMod >=${pede} ${q(n)}`], G.bom, o, { forma: 'Kite' })); }
    if (o.armas.length) R.push(bloco('arma da build, degrau alto', ['UnidentifiedItemTier >= 3', 'Rarity Magic Rare', `Class == ${q(o.armas)}`], G.bom, o, { forma: 'Kite' }));
    for (const t of armad.length ? o.defesa : []) R.push(bloco(`armadura da build, degrau alto ${t}`, ['UnidentifiedItemTier >= 3', 'Rarity Magic Rare', `Class == ${q(armad.map(p => CLASSE_DA[p]))}`, ...condDefesa(t)], G.bom, o, { forma: 'Kite' }));
    if (acess.length) R.push(bloco('acessório, degrau alto', ['UnidentifiedItemTier >= 3', 'Rarity Magic Rare', `Class == ${q(acess)}`], G.bom, o, { forma: 'Kite' }));
  }
  if (G.arma.ligado) for (const c of o.armas) {
    const f = o.forte ? armasFortes(c, nv, fis) : []; if (f.length) R.push(bloco(`arma forte para o nível ${nv}, amarela: ${c}`, ['Rarity Rare', `Class == ${q([c])}`, `BaseType == ${q(f)}`], G.arma, o), bloco(`arma forte para o nível ${nv}, azul: ${c}`, ['Rarity Magic', `Class == ${q([c])}`, `BaseType == ${q(f)}`], G.arma, o, { fraco: true }));
    if (f.length) fraca(`arma, amarela: ${c}`, ['Rarity Rare', `Class == ${q([c])}`], G.arma, { fraco: true }); else R.push(bloco(`arma, amarela: ${c}`, ['Rarity Rare', `Class == ${q([c])}`], G.arma, o)); if (!f.length) R.push(bloco(`arma, azul: ${c}`, ['Rarity Magic', `Class == ${q([c])}`], G.arma, o, { fraco: true }));
  }
  if (G.armadura.ligado) {
    for (const p of armad) for (const t of o.defesa) { const c = CLASSE_DA[p]; if (o.forte && ((BASES.defesa[c] || {})[t] || []).length) R.push(bloco(`${p} forte para o nível ${nv}: ${t}`, ['Rarity Rare', `Class == ${q([c])}`, ...condDefesa(t, corteDefesa(c, t, nv))], G.armadura, o)); fraca(`${p}: ${t}`, ['Rarity Rare', `Class == ${q([c])}`, ...condDefesa(t)], G.armadura, { fraco: o.forte }); }
    if (escudos.length) R.push(bloco('escudo da build', ['Rarity Rare', `Class == ${q(escudos)}`], G.armadura, o));
  }
  if (G.acessorio.ligado && acess.length) R.push(bloco('acessório amarelo', ['Rarity Rare', `Class == ${q(acess)}`], G.acessorio, o));
  if (G.gema.ligado) {
    const B = { habilidade: ['Uncut Skill Gem', o.gemaHabilidade], espirito: ['Uncut Spirit Gem', o.gemaEspirito], reforco: ['Uncut Support Gem', o.gemaReforco] };
    if (o.gemas === 'falta') for (const k in B) { const l = [...new Set(faltam.filter(f => f.especie === k && f.nivel > 0).map(f => f.nivel))].sort((a, b) => a - b); if (l.length) R.push(bloco(`gema bruta que falta na build: ${k}`, [`GemLevel >= ${l[0]}`, `BaseType "${B[k][0]}"`], G.gema, o, { forma: 'Triangle' })); }
    for (const k in B) R.push(bloco(`gema bruta: ${k}`, [`GemLevel >= ${B[k][1]}`, `BaseType "${B[k][0]}"`], G.gema, o, { forma: 'Triangle', fraco: o.gemas === 'falta' && faltam.some(f => f.especie === k) }));
  }
  if (G.joia.ligado) { if (o.joias.length) R.push(bloco('joia da build', ['Rarity Magic Rare', `BaseType == ${q(o.joias)}`], G.joia, o, { forma: 'Hexagon' })); if (o.patuas.length) R.push(bloco('patuá da build', ['Rarity Normal Magic', `BaseType == ${q(o.patuas)}`], G.joia, o, { forma: 'Hexagon', fraco: true })); }
  // o que a build não usa: fica no chão, quase sem destaque (ou some, se o jogador pedir)
  const claros = [];
  if (X.modo !== 'normal') {
    const outras = o.armas.length ? Object.keys(CLASSES).filter(c => !o.armas.includes(c)) : [], semEscudo = o.armas.length ? [...new Set(Object.values(ESCUDO))].filter(c => !escudos.includes(c)) : [], semPeca = Object.keys(CLASSE_DA).filter(p => !pecas.includes(p)).map(p => CLASSE_DA[p]), raro = ['UnidentifiedItemTier <= 2', X.claros ? 'Rarity Rare' : 'Rarity Magic Rare'];
    if (outras.length) R.push(ap('arma de outra build', [...raro, `Class == ${q(outras)}`])); if (semEscudo.length) R.push(ap('escudo de outra build', [...raro, `Class == ${q(semEscudo)}`])); if (semPeca.length) R.push(ap('peça que você não marcou', [...raro, `Class == ${q(semPeca)}`]));
    if (armad.length && o.defesa.length) for (const d of Object.keys(DEFESAS).filter(d => !o.defesa.includes(d))) R.push(ap(`armadura de outro tipo: ${d}`, [...raro, `Class == ${q(armad.map(p => CLASSE_DA[p]))}`, ...condDefesa(d)]));
    // brancos e azuis entram depois das regras de item especial, qualidade e soquete, que continuam marcando
    if (X.claros) { const todas = [...new Set([...Object.keys(CLASSES), ...DEFENDE.map(p => CLASSE_DA[p]), ...Object.values(ESCUDO), 'Quivers', ...semPeca])], c = ['UnidentifiedItemTier <= 2', 'Rarity Normal Magic', `Class == ${q(todas)}`]; claros.push(['1200', ap('equipamento branco ou azul, fim de jogo', [...c, 'AreaLevel >= 65'])], ['3600', ap('equipamento branco ou azul', c)]); }
  }
  let t = fs.readFileSync(path.join(__dirname, 'filtro', 'base.filter'), 'utf8').replace(/^\uFEFF/, '');
  // só o equipamento comum fica transparente: orbe, runa, gema e pedra-guia que o filtro base esconderia continuam legíveis
  const piso = X.modo === 'normal' ? 30 : Math.min(30, X.tam);
  if (!o.esconder) t = t.split(/^(?=(?:Show|Hide)\b)/m).map(p => { if (!p.startsWith('Hide')) return p; p = 'Show' + p.slice(4); if (X.modo === 'normal' || !/\$type->hidelayer/.test(p)) return p.replace(/^\tSetFontSize \d+/m, '\tSetFontSize 32').replace(/^\tSetBackgroundColor .*/m, '\tSetBackgroundColor 20 20 0 180'); return p.replace(/^\t(SetTextColor|SetBorderColor|SetBackgroundColor|DisableDropSound) .*\r?\n/gm, '').replace(/^\tSetFontSize \d+/m, apagado(X)); }).join('').replace(/^\tSetFontSize (\d+)/gm, (_, x) => '\tSetFontSize ' + Math.max(piso, +x));
  for (const [n, b] of claros) { const i = t.lastIndexOf(`# [[${n}]]`), k = i < 0 ? -1 : t.lastIndexOf('#====', i); if (k >= 0) t = t.slice(0, k) + b + '\n' + t.slice(k); }
  return `# Onion: ${String(build.nome || 'filtro da build').replace(/[\r\n]/g, ' ')}\n# Destaques da build em cima, para o nível ${nv}.${o.esconder || some ? '' : ' NADA fica escondido.'}\n# Base: NeverSink's filter 2 (0-SOFT), licença MIT, Copyright (c) NeverSink\n# https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2\n\n` + R.join('\n') + '\n' + t;
}
const usaSom = o => [...new Set(Object.values(o.grupos).filter(g => g.ligado && tem(SONS, g.som)).map(g => g.som))];
module.exports = { criar, completa, padrao, pintura, usaSom, corteDefesa, armasFortes, nomes, CLASSES, PECAS, DEFESAS, ATRIBUTOS, CORES, SONS, GRUPOS };
