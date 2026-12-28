// Decide USA, GUARDA, ANUNCIA (vale orbes), VENDE (para o vendedor) ou NÃO SEI. A build manda primeiro; o preço vem depois.
const { chave } = require('../../nucleo/texto'), C = require('../../nucleo/comparar'), { buscar } = require('./buscar'), CORTE = require('./dados/cortes.json'), GEMAS = require('./dados/gemas.json');
const COR_R = require('./dados/cor-reforco.json'), ITF = new Map(); for (const i of require('./dados/itens.json')) if (i[2] === 'GEM') { const k = i[0].replace(/ (I{1,3}|IV|V)$/, ''); if (!ITF.has(k)) ITF.set(k, i[1]); } const porFamilia = n => ITF.get(String(n || '').replace(/ (I{1,3}|IV|V)$/, ''));
const ROMANO = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'], corte = en => ROMANO[CORTE[en] || 0] || ''; // nível da gema bruta que libera a gema, em romano como no jogo
const LINHAGEM = new Set(require('./dados/linhagem.json')), origem = en => (CORTE[en] ? '' : LINHAGEM.has(en) ? 'linhagem' : 'fora'); // gema sem nível: de linhagem, ou fora das gemas brutas
const NOME = { usa: 'USA', guarda: 'GUARDA', vender: 'ANUNCIA', vende: 'VENDE', naosei: 'NÃO SEI' };
const v = (veredito, motivo, x = {}) => ({ veredito, palavra: NOME[veredito], motivo, ...x });
const num = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
const media = a => a.valores.length > 1 && /Adds # to #/.test(a.en) ? (a.valores[0] + a.valores[1]) / 2 : a.valores[0];
const GRAU = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
const grau = n => { const m = n.match(/^(.*?)\s+(I{1,3}|IV|V)$/); return m ? [m[1], GRAU[m[2]]] : [n, 0]; };

// como cada atributo aparece nas frases: [é porcentagem, texto]
const ROT = { '# to maximum Life': [0, 'de vida'], '#% increased maximum Life': [1, 'de vida máxima'], '#% to Fire Resistance': [1, 'de resistência a fogo'], '#% to Cold Resistance': [1, 'de resistência a frio'], '#% to Lightning Resistance': [1, 'de resistência a dano elétrico'], '#% to Chaos Resistance': [1, 'de resistência a caos'], '#% to all Elemental Resistances': [1, 'em todas as resistências'], '# to Strength': [0, 'de força'], '# to Dexterity': [0, 'de destreza'], '# to Intelligence': [0, 'de inteligência'], '# to all Attributes': [0, 'em todos os atributos'], '# to Accuracy Rating': [0, 'de precisão'], '# to maximum Mana': [0, 'de mana'], '#% increased Rarity of Items found': [1, 'de raridade de itens'], 'Gain # Mana per enemy killed': [0, 'de mana por inimigo morto'], '#% increased Movement Speed': [1, 'de velocidade de movimento'], '#% increased Attack Speed': [1, 'de velocidade de ataque'], 'Adds # to # Physical Damage to Attacks': [0, 'de dano físico nos ataques'], '# to Spirit': [0, 'de espírito'], '# to Level of all Melee Skills': [0, 'no nível das habilidades corpo a corpo'], '# to Armour': [0, 'de armadura'], '#% increased Critical Hit Chance': [1, 'de chance de golpe crítico'], '#% increased Flask Charges gained': [1, 'de cargas de frasco'], '#% increased Life Recovery from Flasks': [1, 'de vida recuperada de frascos'], '#% increased Charges gained': [1, 'de cargas recebidas'], '#% increased Charges per use': [1, 'de cargas gastas por uso'], '#% increased Duration': [1, 'de duração'], 'Gains # Charges per Second': [0, 'cargas por segundo'], '#% increased Amount Recovered': [1, 'de quantidade recuperada'], '#% increased Recovery rate': [1, 'de velocidade de recuperação'], '#% of Recovery applied Instantly': [1, 'de recuperação na hora'], '#% Chance to gain a charge when you kill an enemy': [1, 'de chance de ganhar carga ao matar'] };
const rotulo = (en, pt) => ROT[en] || [/#%/.test(pt), 'de ' + pt.replace(/^[^\p{L}#]+/u, '').replace(/[+-]?#%?/g, '').replace(/\s+/g, ' ').replace(/^ ?(de|à|a) /, '').replace(/ (aumentad|reduzid)[oa]s? em ?$/, '').trim().toLowerCase()];
// quanto um atributo costuma dar, do menor ao maior: mede o tamanho da dúvida quando o número não foi lido
const LIMITE = { '# to maximum Life': [5, 120], '#% to all Elemental Resistances': [3, 18], '#% to Fire Resistance': [5, 45], '#% to Cold Resistance': [5, 45], '#% to Lightning Resistance': [5, 45], '#% to Chaos Resistance': [4, 27], '# to Strength': [5, 33], '# to Dexterity': [5, 33], '# to Intelligence': [5, 33], '#% increased Movement Speed': [10, 35], '#% increased Attack Speed': [5, 28], '# to maximum Mana': [10, 120], '#% increased Rarity of Items found': [6, 25], '# to Spirit': [10, 60] };
const ARMADURA = ['elmo', 'peitoral', 'luvas', 'botas', 'escudo'];
// quando o guia da build não fala da peça: comparação simples, e o motivo avisa
const GERAL = { arma: { titulo: 'Arma', principal: 'dps_total', classes: [] }, frasco: { titulo: 'Frasco', recupera: .1, classes: ['Flask'], pesos: { '#% increased Amount Recovered': 0, '#% increased Recovery rate': .5, '#% of Recovery applied Instantly': .8, '#% increased Charges gained': .5, '#% increased Charges per use': -.5, '#% increased maximum Charges': .3, 'Gains # Charges per Second': 80, '#% Chance to gain a charge when you kill an enemy': .8 } }, patua: { titulo: 'Patuá', classes: ['Charm'], pesos: { '#% increased Charges gained': .5, '#% increased Charges per use': -.5, '#% increased Duration': .5, 'Gains # Charges per Second': 80, '#% Chance to gain a charge when you kill an enemy': .8, '#% increased maximum Charges': .3 } },
  outra: { lugares: ['escudo', 'aljava', 'foco'], pesos: { '# to maximum Life': 1, '#% increased maximum Life': 10, '# to Spirit': 1.6, '#% to all Elemental Resistances': 3.6, '#% to Fire Resistance': 1.2, '#% to Cold Resistance': 1.2, '#% to Lightning Resistance': 1.2, '#% to Chaos Resistance': 1.2, '# to Strength': .9, '# to Dexterity': .9, '# to Intelligence': .9, '# to all Attributes': 2.2, '# to maximum Mana': .3, '#% increased Movement Speed': 5, '#% increased Rarity of Items found': .5 } } };

function nota(item, regra) { // pontos do item para a build, com as parcelas que mais pesam. min e max se afastam quando faltou ler um número
  if (/^dps_/.test(regra.principal)) { const d = (regra.principal === 'dps_total' ? item.dpsTotal : item.dpsFisico) || 0; return { total: d, min: d, max: d || 1e9, partes: [], ...(d ? {} : { duvida: 'Não li o dano desta arma. Feche e abra a comparação de novo.' }) }; }
  const partes = [], poe = (k, pc, rot, valor, pontos, pt) => partes.push({ k, pc: !!pc, rotulo: rot, valor, pontos, pt }); let total = 0;
  for (const a of item.atributos || []) { const p = regra.pesos[a.en]; if (!p || !Number.isFinite(media(a))) continue; const s = media(a) * p, [pc, r] = rotulo(a.en, a.pt); total += s; poe(a.en, pc, r, media(a), s, a.pt.replace(/#/g, () => num(media(a)))); }
  const def = ARMADURA.includes(item.lugar) ? (item.armadura || 0) + (item.evasao || 0) + (item.escudo || 0) : 0; if (def) { const s = def * (regra.defesa == null ? .05 : regra.defesa); total += s; poe('defesa', 0, 'de defesa', def, s, num(def) + ' de defesa'); }
  if (regra.recupera && item.recupera) { const s = item.recupera.n * regra.recupera; total += s; poe('recupera', 0, `de ${item.recupera.de} por uso`, item.recupera.n, s, num(item.recupera.n)); }
  let min = total, max = total; const naoLi = []; for (const f of item.falhas || []) { const p = regra.pesos[f.en]; if (p) { const [a, b] = LIMITE[f.en] || [0, 40 / Math.abs(p)], x = [a * p, b * p].sort((q, z) => q - z); min += x[0]; max += x[1]; naoLi.push(rotulo(f.en, f.pt)[1].replace(/^(de|em) /, '')); } else if (f.cega) max += 45; else if (!f.en && item.raridade !== 'unico' && item.raridade !== 'normal') max += 25; }
  return { total: naoLi.length ? (min + max) / 2 : total, min, max, partes: partes.sort((a, b) => b.pontos - a.pontos), ...(max > min ? { duvida: naoLi.length ? `Não li o número de ${C.lista([...new Set(naoLi)])}. Feche e abra a comparação de novo.` : 'Não li uma linha deste. Feche e abra a comparação de novo.' } : {}) };
}
// o que costuma valer orbes para outros jogadores, em qualquer build
function chamaAtencao(it) {
  let p = 0; const pq = [], A = en => { const a = (it.atributos || []).find(x => x.en === en); return a ? media(a) : 0; }, s = (n, t) => { p += n; pq.push(t); };
  if (A('# to maximum Life') >= 70) s(1, 'muita vida');
  const res = (it.atributos || []).filter(a => /^#% to (Fire|Cold|Lightning|Chaos) Resistance$/.test(a.en) && media(a) >= 30).length; if (res) s(res, res + (res > 1 ? ' resistências altas' : ' resistência alta'));
  if (A('#% increased Movement Speed') >= 30) s(2, 'muita velocidade de movimento');
  if (A('# to Spirit') >= 40) s(1.5, 'espírito alto');
  if ((it.atributos || []).some(a => /^# to Level of all .*Skills$/.test(a.en) && media(a) >= 3)) s(2, 'nível de habilidades');
  if (it.dpsTotal >= 380) s(3, 'dano muito alto'); else if (it.dpsTotal >= 300) s(2, 'dano alto');
  return { p, pq };
}

function avaliar(it, c) {
  if (!it) return v('naosei', 'Nenhum item na tela. Pare em cima de um item e aperte de novo.');
  const b = c.build, eu = c.eu || {}, preco = it.en || it.categoria === 'UncutSkillGem' ? c.preco(it) : null, caro = preco && preco.exaltado * (it.quantidade || 1) >= (c.limite || 1);
  const P = x => ({ ...x, preco });
  if (it.mercado) return compra(it, c, P);
  if (it.tipo === 'missao') return v('guarda', 'Item de missão.');
  if (it.tipo === 'moeda') { if (!it.seguro) return v('naosei', 'Não reconheci este item.'); return v('guarda', c.uso[it.en] || (caro ? 'Dá para trocar por outros orbes.' : 'Serve para melhorar itens ou trocar.'), P({})); }
  if (it.tipo === 'gemaBruta') return bruta(it, c, P);
  if (it.tipo === 'gema') return gema(it, c, P);
  return equipamento(it, c, P, caro);
}

function bruta(it, c, P) {
  const b = c.build, n = it.nivel || 0, f = b.filtro || {}; if (!n) return v('naosei', 'Não li o nível da gema bruta.');
  const nvs = c.eu.niveisGemas || {}, tipo = it.especie === 'espirito' ? 'spirit' : 'skill', minhas = b.habilidades.filter(h => ativa(h, c.eu) && (GEMAS[h.en] || [])[1] === tipo);
  if (it.especie === 'habilidade' || it.especie === 'espirito') {
    // a gema bruta cria uma habilidade que falta, ou sobe o nível de uma que já existe
    const visto = Object.keys(nvs).length, cria = visto ? minhas.filter(h => !nvs[h.en] && CORTE[h.en] && CORTE[h.en] <= n) : [], sobe = minhas.filter(h => nvs[h.en] && nvs[h.en] < n), g = l => l.map(h => ({ pt: h.pt, en: h.en, n: corte(h.en), s: 'falta', nota: nvs[h.en] ? `do nível ${nvs[h.en]} para o ${n}` : 'você ainda não tem' }));
    if (cria.length) return v('usa', cria.length > 1 ? 'Cria habilidades da sua build:' : `Cria ${cria[0].pt}, que falta na sua build.`, P({ gemas: g([...cria, ...sobe]).slice(0, 8) }));
    if (sobe.length) return v('usa', `Sobe ${sobe[0].pt} do nível ${nvs[sobe[0].en]} para o ${n}. Comece por ela.`, P({ gemas: sobe.length > 1 ? g(sobe).slice(0, 8) : undefined }));
    const min = (it.especie === 'espirito' ? f.gemaEspirito : f.gemaHabilidade) || 1; if (!visto) return v('guarda', 'Abra a tela Habilidades uma vez para eu saber o nível das suas gemas.', P({}));
    return minhas.length && minhas.every(h => nvs[h.en]) ? (n >= min ? v('guarda', `Suas gemas ${tipo === 'spirit' ? 'de espírito' : 'de habilidade'} da build já estão neste nível ou acima.`, P({})) : v('vende', 'Nível abaixo do que você já usa.', P({}))) : n >= min ? v('guarda', minhas.length ? 'As que faltam pedem nível maior.' : 'Sua build não usa gema desse tipo agora.', P({})) : v('vende', 'Nível baixo para a sua build.', P({}));
  }
  if (it.especie === 'reforco') {
    const falta = faltam(c).filter(s => CORTE[s.en] && CORTE[s.en] <= n).sort((x, y) => CORTE[y.en] - CORTE[x.en]), uteis = falta.filter(s => CORTE[s.en] === n), l = (uteis.length ? uteis : falta).slice(0, 8).map(s => ({ pt: s.pt, en: s.en, n: corte(s.en), s: 'falta', nota: s.em + (cheio(s.en, c.eu) ? `, mas falta ${cheio(s.en, c.eu)}` : '') }));
    return falta.length ? v('usa', uteis.length ? 'Dá para gravar, da sua build:' : `Nenhuma que falta pede o nível ${ROMANO[n]}, mas ela também grava:`, P({ gemas: l })) : v('guarda', faltam(c).length ? `As gemas que faltam pedem nível maior que ${ROMANO[n]}.` : 'Guarde para as próximas gemas de reforço.', P({}));
  }
  return v('naosei', 'Não reconheci o tipo desta gema bruta.');
}
// "quando" é habilidade de mais tarde. Passa a valer quando o jogador já tem a gema, ou quando sobra o Espírito que ela pede
function ativa(h, eu = {}) { if (!h.quando) return true; if (h.antes || h.reserva) return false; if ((eu.niveisGemas || {})[h.en]) return true; const m = /(\d+) de Espírito/.exec(h.quando); return !!m && (eu.espirito || 0) >= +m[1]; }
const faltam = c => c.build.habilidades.filter(h => ativa(h, c.eu)).flatMap(h => h.suportes.filter(s => !(c.eu.postas || {})[h.en + '|' + s.en]).map(s => ({ ...s, n: corte(s.en), em: h.pt })));

// habilidades que não são gema: de onde elas vêm
const VEM = [[/^sangue da arena/, 'vem da ascendência Mestre de Armas e fica sempre ligada'], [/^aparar/, 'já vem com a arma'], [/^golpe com espadas?/, 'é o ataque comum da espada'], [/^caminhante das chamas/, 'vem das botas Nascimento da Fúria']], vem = n => (VEM.find(([re]) => re.test(chave(n))) || [])[1];
const fam = n => grau(n)[0], temNela = l => ((l && l.gemas) || []).filter(g => !g.vazio);
// as gemas que a build pede numa habilidade, na ordem do guia, e a situação de cada uma
function pede(h, linha, c, atual) {
  const postas = c.eu.postas || {}, nela = temNela(linha), out = h.suportes.map(s => {
    const talvez = nela.find(g => g.semGrau && fam(g.nome) === fam(s.pt)), irma = nela.find(g => g.nome && !g.semGrau && g.en !== s.en && fam(g.nome) === fam(s.pt)), tem = nela.some(g => !g.semGrau && g.en === s.en) || (!talvez && !irma && postas[h.en + '|' + s.en] && (!linha || nela.some(g => !g.nome)));
    return { pt: s.pt, en: s.en, n: corte(s.en), s: tem ? 'tem' : talvez ? 'talvez' : irma ? 'grau' : 'falta', nota: tem ? '' : talvez ? 'está nela: passe por cima para eu ver o grau' : irma ? `você tem a ${irma.nome}` : '', aqui: !!atual && atual === s.en };
  });
  const cheia = h.suportes.length > 0 && out.every(g => g.s === 'tem'); for (const g of nela) if (g.nome && !h.suportes.some(s => s.en === g.en || fam(s.pt) === fam(g.nome))) { const o = deOutra(h, g); out.push({ pt: g.nome, en: g.en, n: cortes(g), extra: true, s: !o && cheia ? 'tem' : o ? 'talvez' : 'fora', nota: o ? `${o.depois ? 'é da' : 'serve por enquanto: é da'} etapa ${o.etapa}` : cheia ? 'pode ficar' : 'não é daqui', aqui: !!atual && atual === (g.en || g.nome) }); }
  const n = nela.filter(g => !g.nome).length; if (n) out.push({ pt: n > 1 ? `${n} gemas que ainda não conheço` : '1 gema que ainda não conheço', s: 'talvez', nota: `passe por cima ${n > 1 ? 'delas' : 'dela'} uma vez` }); return out;
}
// nível da gema bruta. Sem saber o grau, mostra os possíveis: "I ou V"
const FAM = new Map(); for (const en of Object.keys(CORTE)) { const k = en.replace(/ (I{1,3}|IV|V)$/, ''); FAM.set(k, [...(FAM.get(k) || []), CORTE[en]]); }
const cortes = g => { if (g.en) return corte(g.en); const e = porFamilia(g.nome), l = e ? [...new Set(FAM.get(e.replace(/ (I{1,3}|IV|V)$/, '')) || [])].filter(Boolean).sort((a, b) => a - b) : []; return l.map(x => ROMANO[x]).join(' ou '); };
// quanto cada atributo aguenta de gema de reforço. O jogo desliga gemas quando passa
const ATR = { s: ['Força', 'vermelha'], d: ['Destreza', 'verde'], i: ['Inteligência', 'azul'] }, estouro = eu => Object.entries((eu || {}).capacidade || {}).filter(([, [usa, tem]]) => usa > tem).map(([k, [usa, tem]]) => ({ k, nome: ATR[k][0], cor: ATR[k][1], usa, tem, chegar: usa * 5 })), cheio = (en, eu) => { const k = (COR_R[en] || '')[0], q = k && ((eu || {}).capacidade || {})[k]; return q && q[0] >= q[1] ? ATR[k][0] : ''; };
// gema que o guia usa nesta habilidade em outra etapa
const deOutra = (h, g) => (h.outras || []).find(o => o.en === g.en || (g.semGrau && fam(o.pt) === fam(g.nome)));
const contagem = l => { const t = l.filter(g => g.en && !g.extra).length, f = l.filter(g => g.s === 'falta' || g.s === 'grau').length, x = l.some(g => !g.en && !g.extra && g.s === 'talvez'); return !t ? 'O guia não pede gemas nela.' : x ? `Já vi ${t - f} de ${t} gemas:` : f ? `Falta${f > 1 ? 'm' : ''} ${f} de ${t} gemas:` : 'Todas as gemas da build estão nela:'; };
const NAO = 'NÃO É DA BUILD', naoE = (motivo, x) => ({ ...v('vende', motivo, x), palavra: NAO }), junta = (...l) => l.filter(Boolean).join(' ');

function habilidade(it, c, P) {
  const h = c.build.habilidades.find(x => (it.en ? x.en === it.en : chave(x.pt) === chave(it.nome))), linha = it.linha || null;
  if (!h) { // fora da build, ou uma que vem de outro lugar: diz de onde vem e o destino das gemas que estão nela
    const o = vem(it.nome), nela = temNela(linha).filter(g => g.nome).map(g => { const vai = c.build.habilidades.filter(x => x.suportes.some(s => s.en === g.en || (g.semGrau && fam(s.pt) === fam(g.nome)))); const quer = vai.filter(x => ativa(x, c.eu) && x.suportes.some(s => (s.en === g.en || (g.semGrau && fam(s.pt) === fam(g.nome))) && !(c.eu.postas || {})[x.en + '|' + s.en])); return { pt: g.nome, en: g.en, n: cortes(g), extra: true, s: quer.length ? 'grau' : o ? 'tem' : 'fora', nota: quer.length ? 'leve para ' + C.lista(quer.map(x => x.pt)) : o ? 'pode ficar' : 'a build não usa' }; }), x = P({ gemas: nela });
    return o ? { ...v('guarda', junta(`${it.nome} ${o}.`, 'O guia não pede gemas nela.', nela.length && 'O que está nela:'), x), palavra: 'DEIXE ASSIM' } : naoE(junta('O guia não usa esta habilidade.', nela.length && 'O que está nela:'), x);
  }
  if (h.antes && linha && !temNela(linha).length) return { ...v('guarda', `O guia só usa gemas nela ${h.quando.charAt(0).toLowerCase() + h.quando.slice(1)}. Não precisa pôr.`, P({})), palavra: 'DEIXE ASSIM' };
  const g = pede(h, linha, c); return v('usa', junta(h.conjunto && `Conjunto ${h.conjunto}.`, h.nota && h.nota + '.', h.quando && !(ativa(h, c.eu) && !h.nota) && h.quando + '.', h.semReforco && !h.suportes.length ? 'O guia não põe gema de reforço nela.' : contagem(g)), P({ onde: [h.en], gemas: g }));
}
function gema(it, c, P) {
  if (!it.suporte) return habilidade(it, c, P);
  const b = c.build, vivas = b.habilidades.filter(h => !h.antes), usa = vivas.filter(h => h.suportes.some(s => s.en === it.en)), postas = c.eu.postas || {}, [nome, g] = grau(it.nome), irmas = vivas.concat(b.habilidades.filter(h => h.antes && it.em && h.en === it.em.en)).flatMap(h => h.suportes.filter(s => s.en !== it.en && grau(s.pt)[0] === nome).map(s => [h, s])), tarde = h => !ativa(h, c.eu), dito = h => h.pt + (tarde(h) ? ' (mais tarde)' : '');
  const outro = usa.filter(h => !it.em || h.en !== it.em.en), leva = outro.length ? `${nome} é da build em ${C.lista(outro.map(dito))}.` : '', precisa = outro.filter(h => !postas[h.en + '|' + it.en] && !tarde(h));
  if (it.em) { // está encaixada: a resposta fala da habilidade em que ela está
    const h = b.habilidades.find(x => x.en && x.en === it.em.en), onde = it.em.nome;
    if (!h || !h.suportes.length) { // o guia não pede nada ali: só vale tirar se outra habilidade precisa dela
      const o = !h && vem(onde), sobre = h ? `Está em ${onde}, e o guia não pede gemas lá.` : `Está em ${onde}, que ${o || 'a build não usa'}.`;
      return precisa.length ? { ...v('vender', junta(sobre, `Leve para ${C.lista(precisa.map(dito))}, que precisa dela.`), P({})), palavra: 'TROCA' } : usa.length ? { ...v('guarda', junta(sobre, 'Pode ficar: a build já tem a dela.'), P({})), palavra: 'PODE FICAR' } : naoE(junta(sobre, 'A build não usa esta gema em nenhuma habilidade.', (h || o) && 'Pode ficar aí, não atrapalha.'), P({}));
    }
    const l = pede(h, it.linhaDela, c, it.en || it.nome); if (h.suportes.some(s => s.en === it.en)) return { ...v('usa', `Certa em ${h.pt}. ${contagem(l)}`, P({ onde: [h.en], gemas: l, posta: h.en + '|' + it.en })), palavra: 'CERTO' };
    const ir = irmas.find(([x]) => x === h); if (ir) { const q = grau(ir[1].pt)[1]; return g > q ? { ...v('usa', `Em ${h.pt}, é melhor que a ${ir[1].pt} do guia. ${contagem(l)}`, P({ gemas: l })), palavra: 'CERTO' } : { ...v('guarda', `Em ${h.pt}, serve por enquanto. Troque pela ${ir[1].pt} quando achar. ${contagem(l)}`, P({ gemas: l })), palavra: 'POR ENQUANTO' }; }
    const falta = l.filter(x => (x.s === 'falta' || x.s === 'grau') && x.en).map(x => x.pt), o = deOutra(h, it); if (o) return { ...v(o.depois ? 'usa' : 'guarda', junta(`Em ${h.pt}, é da etapa ${o.etapa} do guia.`, !o.depois && falta.length ? `Troque por ${falta[0]} quando achar.` : '', contagem(l)), P({ gemas: l, onde: [h.en] })), palavra: o.depois ? 'CERTO' : 'POR ENQUANTO' }; if (!falta.length && !precisa.length) return { ...v('usa', junta(`Pode ficar em ${h.pt}: as gemas do guia já estão lá, e esta soma.`), P({ gemas: l, onde: [h.en] })), palavra: 'CERTO' }; return { ...v('vende', junta(`Em ${h.pt}, tire esta${falta.length ? ` e ponha ${falta[0]}.` : ': o guia não pede outra no lugar.'}`, leva, contagem(l)), P({ gemas: l })), palavra: 'TROCA' };
  }
  if (usa.length) { const l = usa.map(h => ({ pt: h.pt, en: h.en, s: postas[h.en + '|' + it.en] ? 'tem' : 'falta', nota: (postas[h.en + '|' + it.en] ? 'já está nela' : 'falta nela') + (tarde(h) ? ', mais tarde' : '') })), falta = l.some(x => x.s === 'falta'); return falta ? v('usa', 'É da build. Vai em:', P({ onde: usa.map(h => h.en), gemas: l })) : v('guarda', 'É da build e já está em uso. Esta fica de reserva.', P({ gemas: l })); }
  if (irmas.length) { const [h, s] = irmas.find(([h, s]) => !postas[h.en + '|' + s.en]) || irmas[0], q = grau(s.pt)[1]; return g > q ? v('usa', `Melhor que a ${s.pt} que vai em ${h.pt}.`, P({ onde: [h.en] })) : postas[h.en + '|' + s.en] ? naoE(`Você já tem a ${s.pt} em ${h.pt}, que é melhor.`, P({})) : { ...v('usa', `Vai em ${h.pt} até você achar a ${s.pt}.`, P({ onde: [h.en] })), palavra: 'USA POR ENQUANTO' }; }
  const antes = b.habilidades.flatMap(h => [...(h.outras || []), ...(h.antes ? h.suportes.map(s => ({ ...s, etapa: h.etapa || '' })) : [])].filter(o => o.en === it.en).map(o => [h, o])).sort((x, y) => !!y[1].depois - !!x[1].depois)[0]; if (antes) { const [h, o] = antes; return o.depois ? v('guarda', `Vai em ${h.pt} na etapa ${o.etapa} do guia.`, P({ onde: [h.en] })) : { ...v('guarda', `O guia usa em ${h.pt} na etapa ${o.etapa}. Serve enquanto faltam as da etapa atual.`, P({ onde: [h.en] })), palavra: 'POR ENQUANTO' }; }
  const p = P({}).preco; return p && p.exaltado >= (c.limite || 1) ? v('vender', 'Não é da build. Venda para outros jogadores, por orbes.', P({})) : naoE('Nenhuma habilidade da build usa esta gema.', P({}));
}

const preco = (c, it) => c.preco(it);
// Mercado de Trocas: vale comprar? Compara com o que está em uso e mostra o que se ganha e o que se perde
const SIM = 'COMPRE', NEM = 'NÃO COMPRE';
const unicoForte = (u, eu) => u.raridade === 'unico' && !(u.nivel && eu.nivel && eu.nivel - u.nivel >= 12); // único de nível muito baixo já não segura o lugar pelo efeito
function mudancas(novo, velho, r) {
  if (/^dps_/.test(r.principal)) { const d = novo.total - velho.total; return [{ pt: `${d > 0 ? '+' : '−'}${num(Math.abs(Math.round(d)))} de dano ${r.principal === 'dps_fisico' ? 'físico ' : ''}por segundo`, s: d > 0 ? 'tem' : 'fora', nota: `${num(Math.round(novo.total))} contra ${num(Math.round(velho.total))}` }]; }
  const k = new Map(); for (const [l, q] of [[novo, 0], [velho, 1]]) for (const p of l.partes) { const o = k.get(p.k) || { p, v: [0, 0], n: [0, 0] }; o.v[q] = p.valor; o.n[q] = p.pontos; k.set(p.k, o); }
  return [...k.values()].map(o => ({ ...o, d: o.n[0] - o.n[1] })).filter(o => Math.abs(o.d) > .5).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5).sort((a, b) => b.d - a.d).map(o => { const d = o.v[0] - o.v[1]; return { pt: `${d > 0 ? '+' : '−'}${num(Math.abs(d))}${o.p.pc ? '%' : ''} ${o.p.rotulo}`, s: o.d > 0 ? 'tem' : 'fora', nota: `${num(o.v[0])} contra ${num(o.v[1])}` }; });
}
// quanto pedem, em Exaltado. Quantidade não lida (0): sabe só a moeda, e o valor é o mínimo possível
function pedem(it, c) {
  const q = it.mercado && it.mercado.preco; if (!q) return null; const en = /Divino/.test(q.moeda) ? 'Divine Orb' : /Caos/.test(q.moeda) ? 'Chaos Orb' : '', d = en ? c.preco({ tipo: 'moeda', en, quantidade: 1 }) : { exaltado: 1 }, um = d ? d.exaltado : 0, nome = q.n > 1 ? q.moeda.replace('Orbe', 'Orbes').replace(/(Divino|Exaltado)$/, '$1s') : q.moeda;
  return { ex: um * (q.n || 1), pt: q.n ? `Pedem ${num(q.n)} ${nome}${en && um ? ` (uns ${num(Math.round(um * q.n))} Exaltados)` : ''}.` : `Pedem em ${q.moeda}${en && um ? ` (cada um vale uns ${num(Math.round(um))} Exaltados)` : ''}: confira quantos.` };
}
// o preço entra na resposta: até os mapas (nível 65) cada peça dura pouco, e meio Divino já é muito por ela
function compra(it, c, P) {
  const r = compara(it, c, P); if (![SIM, 'CONFIRA'].includes(r.palavra) || it.tipo !== 'equipamento') return r; const q = pedem(it, c); if (!q) return { ...r, motivo: junta('Não li o preço: confira antes.', r.motivo) };
  const d = c.preco({ tipo: 'moeda', en: 'Divine Orb', quantidade: 1 }), nv = (c.eu || {}).nivel || 0; if (nv && nv < 65 && ((d && q.ex >= d.exaltado / 2) || /Divino/.test(it.mercado.preco.moeda))) return { ...r, veredito: 'guarda', palavra: 'CARO', motivo: junta(q.pt, `No nível ${nv} você ainda troca de peça rápido: procure parecida mais barata antes.`, r.motivo) };
  return { ...r, motivo: junta(q.pt, r.motivo) };
}
function compara(it, c, P) {
  const sim = (m, x) => ({ ...v('usa', m, P(x || {})), palavra: SIM }), nao = (m, x) => ({ ...v('vende', m, P(x || {})), palavra: NEM }), b = c.build, eu = c.eu || {}, lib = { ...it, mercado: null, equipado: false };
  if (it.tipo !== 'equipamento') { const r = avaliar(lib, c); return r.veredito === 'usa' ? { ...r, palavra: SIM } : /NÃO É DA BUILD/.test(r.palavra) || r.veredito === 'vende' ? { ...r, veredito: 'vende', palavra: NEM } : r; }
  if (it.semIdentificar) return semNome(); const regra = Object.entries(b.equipamento || {}).find(([, r]) => r.classes.includes(it.categoria)), livre = GERAL[it.lugar] || (GERAL.outra.lugares.includes(it.lugar) ? GERAL.outra : null);
  if (!regra && (!livre || it.lugar === 'arma' || ((b.equipamento || {}).arma && it.lugar === 'escudo'))) return nao(b.equipamento && b.equipamento.arma && /arma|escudo/.test(it.lugar) ? `A build usa ${b.equipamento.arma.titulo.toLowerCase()}.` : 'A build não usa este tipo de item.');
  const [lugar, r] = regra || [it.lugar, livre], n = nota(it, r), nm = r.titulo || it.lugar || 'item'; if (n.duvida && n.max - n.min > 40) return v('naosei', 'Não li todos os números. Saia e volte ao item.');
  const mesmo = u => it.categoria !== 'Flask' || !it.recupera || !u.recupera || u.recupera.de === it.recupera.de, usados = ((eu.equipado || {})[lugar] || []).filter(mesmo); if (lugar === 'joia') { const p = n.partes.filter(x => x.pontos > 0); return n.total >= (r.minimo || 20) ? sim(`Ajuda a build: ${C.lista(p.slice(0, 2).map(x => x.pt))}.`) : nao(p.length ? `Ajuda pouco: ${p[0].pt}.` : 'Nada nela ajuda a build.'); }
  if (!usados.length) return v('naosei', `Ainda não sei qual ${nm.toLowerCase()} você usa. Passe uma vez pelo que está equipado e volte aqui.`, P({}));
  const pior = usados.map(u => ({ u, n: nota(u, r) })).sort((x, y) => x.n.total - y.n.total)[0], dif = pior.n.total ? (n.total / pior.n.total - 1) * 100 : 100, seu = pior.u.raridade === 'magico' || pior.u.raridade === 'normal' ? pior.u.base || pior.u.nome : pior.u.nome || nm, x = { comparar: { novo: n.total, atual: pior.n.total, dif, nome: seu, partes: n.partes.slice(0, 3) }, troca: mudancas(n, pior.n, r) };
  const contra = usados.length > 1 ? `Contra o mais fraco dos seus, ${seu}:` : `Contra o seu, ${seu}:`; if (it.nivel && eu.nivel && it.nivel > eu.nivel) return nao(`Só no nível ${it.nivel}, e você é ${eu.nivel}. ${contra}`, x); if (dif > 3) return unicoForte(pior.u, eu) && lugar !== 'arma' ? { ...sim(`Mais atributos, mas o seu é único: confira o efeito dele antes. ${contra}`, x), veredito: 'guarda', palavra: 'CONFIRA' } : sim(contra, x); return nao(dif > -3 ? `É quase igual ao que você já tem. ${contra}` : contra, x);
}
// o que está em uso: serve ou já ficou fraco, e o que procurar no próximo
const UM = { arma: 'uma arma', botas: 'umas botas', luvas: 'umas luvas', aljava: 'uma aljava' }, um = l => UM[l] || 'um ' + l;
function emUso(it, lugar, r, c, P) {
  const eu = c.eu || {}, n = nota(it, r), nv = eu.nivel || it.nivel || 0, X = x => P({ salvar: true, emUso: true, lugar, nota: n.total, ...x }), arma = /^dps_/.test(r.principal);
  if (it.categoria === 'Flask' || it.categoria === 'Charm') { const velho = it.nivel && nv - it.nivel >= 14, l = it.categoria === 'Flask' ? [{ pt: `Frasco de ${(it.recupera || {}).de || 'vida'} de nível mais alto`, s: 'falta', nota: it.nivel ? `o seu é de nível ${it.nivel}` : '' }, { pt: 'Quantidade recuperada aumentada', en: '#% increased Amount Recovered' }, { pt: 'Cargas por segundo', en: 'Gains # Charges per Second' }, { pt: 'Cargas recebidas aumentadas', en: '#% increased Charges gained' }] : [{ pt: 'Cargas recebidas aumentadas', en: '#% increased Charges gained' }, { pt: 'Duração aumentada', en: '#% increased Duration' }, { pt: 'Cargas gastas por uso reduzidas', en: '#% increased Charges per use' }]; for (const o of l) if (!o.s) o.s = (it.atributos || []).some(a => a.en === o.en) ? 'tem' : 'falta'; return velho && it.categoria === 'Flask' ? { ...v('vender', `É de nível ${it.nivel} e você já é ${nv}. Busque um com:`, X({ busca: l, forca: .3 })), palavra: 'TROCA' } : v('usa', 'Está em uso. No próximo, busque:', X({ busca: l })); }
  const { lista, ideal } = buscar(it, lugar, r, nv, c.pt || (e => e), media); // parte: quanto do bom para o nível ela já entrega. Arma perde força a cada nível; com 10 de diferença já é hora de trocar
  if (arma) { const d = n.total, outra = Math.max(0, ...((eu.equipado || {})[lugar] || []).map(u => nota(u, r).total)); lista.unshift({ pt: `Dano ${r.principal === 'dps_fisico' ? 'Físico ' : ''}por Segundo: ${num(Math.ceil(Math.max(d * 1.15 * 1.025 ** Math.max(0, nv - (it.nivel || nv) - 5), outra) / 5) * 5)} ou mais`, s: 'falta', nota: d ? `esta tem ${num(Math.round(d))}` : '' }); }
  const parte = arma ? (it.nivel && nv ? 1 - Math.max(0, nv - it.nivel - 4) / 9 : 1) : ideal ? n.total / ideal : 1, velho = it.nivel && nv - it.nivel >= (arma ? 10 : 12) ? `É de nível ${it.nivel} e você já é ${nv}. ` : '';
  if (!lista.length) return v('usa', 'Está em uso e serve para a build.', X({}));
  if (it.raridade === 'unico' && !arma) return v('usa', velho ? `É único, mas de nível ${it.nivel}, e você já é ${nv}. Ainda serve. Para melhorar, busque ${um(lugar)} com:` : `É único: confira o efeito dele antes de trocar. Para passar dele, busque ${um(lugar)} com:`, X({ busca: lista }));
  if (parte < .34) return { ...v('vender', `${velho || `Fraco para o nível ${nv}. `}Busque ${um(lugar)} com:`, X({ busca: lista, forca: parte })), palavra: 'TROCA' };
  return v('usa', `${parte >= .85 ? 'Muito bom para a build. Só troque por mais que isto:' : `${velho ? velho + 'Ainda serve. ' : 'Bom para a build. '}Para melhorar, busque ${um(lugar)} com:`}`, X({ busca: lista }));
}
function equipamento(it, c, P, caro) {
  const b = c.build, eu = c.eu, regra = Object.entries(b.equipamento || {}).find(([, r]) => r.classes.includes(it.categoria)), at = chamaAtencao(it);
  const vender = extra => caro ? v('vender', extra || 'Venda para outros jogadores, por orbes.', P({ comparar: extra && extra.comparar })) : at.p >= 3 ? v('vender', `Tem ${at.pq.slice(0, 2).join(' e ')}. Segure Y para ver o preço no jogo.`, P({})) : null;
  if (!regra) {
    if (it.equipado && (it.categoria === 'Charm' || it.categoria === 'Flask' || GERAL.outra.lugares.includes(it.lugar))) return emUso(it, it.lugar, GERAL[it.lugar] || GERAL.outra, c, P);
    if (it.categoria === 'Charm') { const q = (b.filtro.patuas || []).some(x => c.base(x) === it.base); if (q) return v('guarda', 'Patuá que a build aproveita.', P({})); return vender() || v('naosei', 'O guia não diz qual patuá usar. Escolha pelo efeito.', P({})); }
    if (it.categoria === 'Flask') { // vida com vida, mana com mana
      const meus = ((eu.equipado || {}).frasco || []).filter(u => !it.recupera || !u.recupera || u.recupera.de === it.recupera.de); if (!it.recupera) return vender() || v('naosei', 'Não li quanto este frasco recupera. Saia e volte ao item.'); if (!meus.length) return vender() || v('naosei', 'Passe uma vez pelo frasco que está em uso, para eu comparar.');
      const n = nota(it, GERAL.frasco), u = nota(meus[0], GERAL.frasco), dif = u.total ? (n.total / u.total - 1) * 100 : 100, comparar = { novo: n.total, atual: u.total, dif, nome: meus[0].nome, unidade: 'pontos', partes: [] }, t = `Recupera ${num(it.recupera.n)} de ${it.recupera.de}${meus[0].recupera ? `, contra ${num(meus[0].recupera.n)}` : ''}.`; if (dif <= 3) return vender() || v('vende', t, P({ comparar })); return it.nivel && eu.nivel && it.nivel > eu.nivel ? v('guarda', `Só no nível ${it.nivel}. ${t}`, P({ comparar })) : v('usa', t, P({ comparar }));
    }
    return vender() || (it.seguro ? v('vende', it.lugar === 'arma' || it.lugar === 'escudo' ? 'A build usa ' + (b.equipamento.arma ? b.equipamento.arma.titulo.toLowerCase() : 'outra arma') + '.' : 'A build não usa este tipo de item.', P({})) : v('naosei', 'Não li o item direito. Saia e volte ao item.'));
  }
  const [lugar, r] = regra, n = nota(it, r), usados = (eu.equipado || {})[lugar] || [];
  if (it.equipado) return emUso(it, lugar, r, c, P);
  if (r.principal === 'dps_fisico' && !it.dpsFisico) return v('naosei', 'Não li o dano da arma. Saia e volte ao item.');
  if (lugar === 'joia') { const p = n.partes[0]; if (n.total >= (r.minimo || 20)) return v('guarda', `Serve na árvore: ${p.pt}.`, P({ nota: n.total })); if (p) return v('guarda', `Ajuda um pouco: ${p.pt}. Troque quando achar melhor.`, P({ nota: n.total })); return vender() || v('vende', 'Nada nela ajuda a build.', P({})); }
  if ((it.falhas ? n.max - n.min > 40 : it.perdidas > 1) && r.principal !== 'dps_fisico') return v('naosei', 'Não li todos os atributos. Saia e volte ao item.');
  if (it.raridade === 'unico' && !preco(c, it)) return v('naosei', 'É um item único e não tenho o preço dele. Segure Y para ver no jogo antes de vender.', P({ nota: n.total }));
  if (!usados.length) return vender() || v('naosei', `Ainda não sei qual ${r.titulo.toLowerCase()} você usa. Passe uma vez pelo que está equipado.`, P({ nota: n.total }));
  const pior = usados.map(u => ({ u, n: nota(u, r).total })).sort((x, y) => x.n - y.n)[0], dif = pior.n ? (n.total / pior.n - 1) * 100 : 100, comparar = { novo: n.total, atual: pior.n, dif, nome: pior.u.nome, unidade: r.principal === 'dps_fisico' ? 'dano físico por segundo' : 'pontos para a build', partes: n.partes.slice(0, 3) };
  const nm = r.principal === 'dps_fisico' ? `${Math.round(n.total)} de dano físico por segundo, contra ${Math.round(pior.n)} da sua.` : dif > 0 ? `Melhor que o seu ${pior.u.nome || r.titulo}: ${n.partes.slice(0, 2).map(p => p.pt).join(' e ')}.` : `O seu ${pior.u.nome || r.titulo} é melhor para a build.`;
  if (dif > 3) { if (it.nivel && eu.nivel && it.nivel > eu.nivel) return v('guarda', `Só no nível ${it.nivel}. ${nm}`, P({ comparar })); if (unicoForte(pior.u, eu) && lugar !== 'arma') return v('guarda', `Mais atributos que o seu ${pior.u.nome}, mas ele é único. Confira o efeito dele antes de trocar.`, P({ comparar })); return v('usa', nm, P({ comparar })); }
  return vender(nm) || v('vende', nm, P({ comparar }));
}

// ---------- comparação: todos os quadros abertos de uma vez ----------
function comparar(itens, c) {
  const b = c.build, eu = c.eu || {}, grupos = new Map(), out = new Map(), grupo = it => it.lugar + (it.categoria === 'Flask' ? '|' + (it.recupera ? it.recupera.de : /mana/i.test(it.base || it.nome) ? 'mana' : 'vida') : ''); for (const it of itens) { const g = grupo(it); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(it); }
  for (const l of grupos.values()) {
    if (l.length < 2) { out.set(l[0], l[0].semIdentificar ? semNome() : avaliar(l[0], c)); continue; }
    const lugar = l[0].lugar, doGuia = (b.equipamento || {})[lugar] || Object.values(b.equipamento || {}).find(r => r.classes.includes(l[0].categoria)), r = doGuia || GERAL[lugar] || { titulo: l[0].categoria, classes: [], ...GERAL.outra }, preco = it => (it.en ? c.preco(it) : null), caro = it => { const p = preco(it); return p && p.exaltado >= (c.limite || 1); };
    const guia = (b.filtro && b.filtro.patuas || []).map(c.base), pede = it => lugar === 'patua' && guia.includes(it.base);
    if (lugar === 'patua' && new Set(l.map(i => i.base)).size > 1 && !l.some(pede)) { for (const it of l) out.set(it, v('naosei', 'Os efeitos são diferentes e o guia não diz qual usar. Escolha pelo efeito.')); continue; }
    const pot = it => (it.dpsFisico || 0) / (1 + (it.qualidade || 0) / 100) * 1.2, arma = /^dps_/.test(r.principal), nome = it => (it.raridade === 'magico' || it.raridade === 'normal' ? it.base || it.nome : it.nome);
    const res = C.comparar(l, {
      nome, unidade: arma ? 'de dano ' + (r.principal === 'dps_fisico' ? 'físico ' : '') + 'por segundo' : '', nota: it => { const n = nota(it, r); if (pede(it)) { n.partes.unshift({ k: 'guia', pontos: 200, valor: 1, texto: 'o efeito que o guia pede' }); n.total += 200; n.min += 200; n.max += 200; } return n; },
      impede: it => (it.semIdentificar ? 'Identifique antes de decidir.' : r.classes.length && !r.classes.includes(it.categoria) ? `A build usa ${r.titulo.toLowerCase()}.` : ''),
      espera: it => (it.nivel && eu.nivel && it.nivel > eu.nivel ? `Só no nível ${it.nivel}.` : it.naoPode ? 'Faltam atributos para usar: estão em vermelho no quadro.' : ''),
      aviso: (a, u) => (unicoForte(u, eu) && !arma ? 'Mas o seu é único: confira o efeito dele antes de trocar.' : ''), sozinho: it => avaliar(it, c),
      guardado: () => { const u = ((eu.equipado || {})[lugar] || []).map(x => nota(x, r)).sort((x, y) => x.total - y.total)[0]; return u && u.total ? u : null; },
      perdeu: (it, motivo, fora, seu) => {
        if (it.semIdentificar) return semNome(); const at = chamaAtencao(it); if (caro(it)) return v('vender', motivo); if (at.p >= 3) return v('vender', `${motivo} Mas tem ${at.pq.slice(0, 2).join(' e ')}: segure Y para ver o preço.`);
        if (arma && seu && !fora && pot(it) > pot(seu) * 1.03) return v('guarda', `${motivo} Com 20% de qualidade ele passa o seu: chega a ${num(pot(it))}.`);
        if (it.raridade === 'unico' && !preco(it)) return v('guarda', `${motivo} É único: segure Y para ver o preço antes de vender.`); return v('vende', motivo);
      },
    });
    for (const { it, v: x } of res) out.set(it, { ...x, preco: preco(it), geral: !doGuia });
  }
  return itens.map(it => ({ it, v: out.get(it) }));
}
const semNome = () => ({ ...v('naosei', 'Identifique antes de decidir.'), palavra: 'IDENTIFIQUE' });
// que gemas brutas a build precisa agora, para o filtro de itens: nível mínimo de cada tipo
function precisa(c) {
  const nvs = c.eu.niveisGemas || {}, visto = Object.keys(nvs).length, out = faltam(c).map(s => ({ especie: 'reforco', nivel: CORTE[s.en] || 0 })); if (visto) for (const h of c.build.habilidades) { const t = (GEMAS[h.en] || [])[1]; if (!ativa(h, c.eu) || !/^(skill|spirit)$/.test(t || '')) continue; out.push({ especie: t === 'spirit' ? 'espirito' : 'habilidade', nivel: nvs[h.en] ? nvs[h.en] + 1 : CORTE[h.en] || 0 }); }
  return out.filter(x => x.nivel > 0);
}
module.exports = { estouro, cheio, ativa, avaliar, comparar, nota, faltam, precisa, corte, origem, NOME, chave };
