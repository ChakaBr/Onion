// Decide USA, GUARDA, GUARDA PARA VENDER, VENDE ou NÃO SEI. A build manda primeiro; o preço vem depois.
const { chave } = require('../../nucleo/texto'), C = require('../../nucleo/comparar');
const NOME = { usa: 'USA', guarda: 'GUARDA', vender: 'GUARDA PARA VENDER', vende: 'VENDE', naosei: 'NÃO SEI' };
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
  outra: { pesos: { '# to maximum Life': 1, '#% increased maximum Life': 10, '# to Spirit': 1.6, '#% to all Elemental Resistances': 3.6, '#% to Fire Resistance': 1.2, '#% to Cold Resistance': 1.2, '#% to Lightning Resistance': 1.2, '#% to Chaos Resistance': 1.2, '# to Strength': .9, '# to Dexterity': .9, '# to Intelligence': .9, '# to all Attributes': 2.2, '# to maximum Mana': .3, '#% increased Movement Speed': 5, '#% increased Rarity of Items found': .5 } } };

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
  if (it.tipo === 'missao') return v('guarda', 'Item de missão.');
  if (it.tipo === 'moeda') { if (!it.seguro) return v('naosei', 'Não reconheci este item.'); return v('guarda', c.uso[it.en] || (caro ? 'Vale mais do que o seu limite.' : 'Serve para melhorar itens ou trocar.'), P({})); }
  if (it.tipo === 'gemaBruta') return bruta(it, c, P);
  if (it.tipo === 'gema') return gema(it, c, P);
  return equipamento(it, c, P, caro);
}

function bruta(it, c, P) {
  const b = c.build, n = it.nivel || 0, f = b.filtro || {}; if (!n) return v('naosei', 'Não li o nível da gema bruta.');
  if (it.especie === 'habilidade') {
    const nv = (c.eu.niveisGemas || {}), l = b.habilidades.filter(h => nv[h.en] && nv[h.en] < n).sort((x, y) => nv[x.en] - nv[y.en]);
    const alvo = b.habilidades.find(h => nv[h.en] && nv[h.en] < n) || l[0];
    if (alvo) return v('usa', `Sobe ${alvo.pt} do nível ${nv[alvo.en]} para o ${n}. Comece por ela.`, P({}));
    return n >= (f.gemaHabilidade || 1) ? v('guarda', Object.keys(nv).length ? 'Suas habilidades da build já estão neste nível ou acima.' : 'Abra a tela Habilidades uma vez para eu saber o nível das suas gemas.', P({})) : v('vende', 'Nível baixo para as suas habilidades.', P({}));
  }
  if (it.especie === 'reforco') {
    const falta = faltam(c).filter(s => grau(s.pt)[1] <= n); return falta.length ? v('usa', `Dá para gravar ${falta[0].pt}, que falta em ${falta[0].em}.`, P({})) : v('guarda', 'Guarde para as próximas gemas de reforço.', P({}));
  }
  return n >= (f.gemaEspirito || 1) ? v('guarda', 'Serve para o Arauto Sangrento ou outra gema de espírito.', P({})) : v('vende', 'Nível baixo para as suas gemas de espírito.', P({}));
}
const faltam = c => c.build.habilidades.filter(h => !h.quando).flatMap(h => h.suportes.filter(s => !(c.eu.postas || {})[h.en + '|' + s.en]).map(s => ({ ...s, em: h.pt })));

function gema(it, c, P) {
  const b = c.build, onde = b.habilidades.filter(h => h.suportes.some(s => s.en === it.en)), postas = c.eu.postas || {};
  if (!it.suporte) {
    const h = b.habilidades.find(x => x.en === it.en); if (!h) return v('vende', 'A build não usa esta habilidade.', P({}));
    return v('usa', `${h.botao ? 'Botão ' + h.botao + '. ' : ''}${h.conjunto ? 'Conjunto ' + h.conjunto + '. ' : ''}${h.quando || 'Faz parte da build.'}`, P({ onde: [h.en] }));
  }
  if (onde.length) {
    const livre = onde.filter(h => !postas[h.en + '|' + it.en]);
    if (it.encaixada) return { ...v('usa', 'É da build: vai em ' + onde.map(h => h.pt).join(' e em ') + '.', P({ onde: onde.map(h => h.en), posta: onde.length === 1 ? onde[0].en + '|' + it.en : null })), palavra: 'CERTO' };
    if (livre.length) return v('usa', 'Vai em ' + livre.map(h => h.pt + (h.quando ? ' (mais tarde)' : '')).join(' e em ') + '.', P({ onde: livre.map(h => h.en) }));
    return v('guarda', 'Já está em uso. Esta fica de reserva.', P({}));
  }
  const [nome, g] = grau(it.nome), irma = b.habilidades.flatMap(h => h.suportes.filter(s => grau(s.pt)[0] === nome).map(s => [h, s]))[0];
  if (irma) { const q = grau(irma[1].pt)[1]; return g > q ? v('usa', `Melhor que a ${irma[1].pt} que vai em ${irma[0].pt}.`, P({ onde: [irma[0].en] })) : postas[irma[0].en + '|' + irma[1].en] ? v('vende', `Você já tem a ${irma[1].pt}.`, P({})) : v('usa', `Serve em ${irma[0].pt} até achar a ${irma[1].pt}.`, P({ onde: [irma[0].en] })); }
  if (it.encaixada) { const f = faltam(c).slice(0, 2).map(s => s.pt); return { ...v('vende', 'Não é da build.' + (f.length ? ` No lugar dela, procure ${f.join(' ou ')}.` : ''), P({})), palavra: 'TROCA' }; }
  return v('vende', 'A build não usa esta gema.', P({}));
}

const preco = (c, it) => c.preco(it);
function equipamento(it, c, P, caro) {
  const b = c.build, eu = c.eu, regra = Object.entries(b.equipamento || {}).find(([, r]) => r.classes.includes(it.categoria)), at = chamaAtencao(it);
  const vender = extra => caro ? v('vender', extra || 'Vale mais do que o seu limite.', P({ comparar: extra && extra.comparar })) : at.p >= 3 ? v('vender', `Tem ${at.pq.slice(0, 2).join(' e ')}. Segure Y para ver o preço no jogo.`, P({})) : null;
  if (!regra) {
    if (it.equipado && (it.categoria === 'Charm' || it.categoria === 'Flask')) return v('usa', 'É o que você está usando. Guardei para comparar com os próximos.', P({ salvar: true, lugar: it.lugar }));
    if (it.categoria === 'Charm') { const q = (b.filtro.patuas || []).some(x => c.base(x) === it.base); if (q) return v('guarda', 'Patuá que a build aproveita.', P({})); return vender() || v('naosei', 'O guia não diz qual patuá usar. Escolha pelo efeito.', P({})); }
    if (it.categoria === 'Flask') { // vida com vida, mana com mana
      const meus = ((eu.equipado || {}).frasco || []).filter(u => !it.recupera || !u.recupera || u.recupera.de === it.recupera.de); if (!it.recupera) return vender() || v('naosei', 'Não li quanto este frasco recupera. Saia e volte ao item.'); if (!meus.length) return vender() || v('naosei', 'Passe uma vez pelo frasco que está em uso, para eu comparar.');
      const n = nota(it, GERAL.frasco), u = nota(meus[0], GERAL.frasco), dif = u.total ? (n.total / u.total - 1) * 100 : 100, comparar = { novo: n.total, atual: u.total, dif, nome: meus[0].nome, unidade: 'pontos', partes: [] }, t = `Recupera ${num(it.recupera.n)} de ${it.recupera.de}${meus[0].recupera ? `, contra ${num(meus[0].recupera.n)}` : ''}.`; if (dif <= 3) return vender() || v('vende', t, P({ comparar })); return it.nivel && eu.nivel && it.nivel > eu.nivel ? v('guarda', `Só no nível ${it.nivel}. ${t}`, P({ comparar })) : v('usa', t, P({ comparar }));
    }
    return vender() || (it.seguro ? v('vende', it.lugar === 'arma' || it.lugar === 'escudo' ? 'A build usa ' + (b.equipamento.arma ? b.equipamento.arma.titulo.toLowerCase() : 'outra arma') + '.' : 'A build não usa este tipo de item.', P({})) : v('naosei', 'Não li o item direito. Saia e volte ao item.'));
  }
  const [lugar, r] = regra, n = nota(it, r), usados = (eu.equipado || {})[lugar] || [];
  if (it.equipado) return v('usa', 'É o que você está usando. Guardei para comparar com os próximos.', P({ salvar: true, lugar, nota: n.total }));
  if (r.principal === 'dps_fisico' && !it.dpsFisico) return v('naosei', 'Não li o dano da arma. Saia e volte ao item.');
  if (lugar === 'joia') { const p = n.partes[0]; if (n.total >= (r.minimo || 20)) return v('guarda', `Serve na árvore: ${p.pt}.`, P({ nota: n.total })); if (p) return v('guarda', `Ajuda um pouco: ${p.pt}. Troque quando achar melhor.`, P({ nota: n.total })); return vender() || v('vende', 'Nada nela ajuda a build.', P({})); }
  if ((it.falhas ? n.max - n.min > 40 : it.perdidas > 1) && r.principal !== 'dps_fisico') return v('naosei', 'Não li todos os atributos. Saia e volte ao item.');
  if (it.raridade === 'unico' && !preco(c, it)) return v('naosei', 'É um item único e não tenho o preço dele. Segure Y para ver no jogo antes de vender.', P({ nota: n.total }));
  if (!usados.length) return vender() || v('naosei', `Ainda não sei qual ${r.titulo.toLowerCase()} você usa. Passe uma vez pelo que está equipado.`, P({ nota: n.total }));
  const pior = usados.map(u => ({ u, n: nota(u, r).total })).sort((x, y) => x.n - y.n)[0], dif = pior.n ? (n.total / pior.n - 1) * 100 : 100, comparar = { novo: n.total, atual: pior.n, dif, nome: pior.u.nome, unidade: r.principal === 'dps_fisico' ? 'dano físico por segundo' : 'pontos para a build', partes: n.partes.slice(0, 3) };
  const nm = r.principal === 'dps_fisico' ? `${Math.round(n.total)} de dano físico por segundo, contra ${Math.round(pior.n)} da sua.` : dif > 0 ? `Melhor que o seu ${pior.u.nome || r.titulo}: ${n.partes.slice(0, 2).map(p => p.pt).join(' e ')}.` : `O seu ${pior.u.nome || r.titulo} é melhor para a build.`;
  if (dif > 3) { if (it.nivel && eu.nivel && it.nivel > eu.nivel) return v('guarda', `Só no nível ${it.nivel}. ${nm}`, P({ comparar })); if (pior.u.raridade === 'unico' && lugar !== 'arma') return v('guarda', `Mais atributos que o seu ${pior.u.nome}, mas ele é único. Confira o efeito dele antes de trocar.`, P({ comparar })); return v('usa', nm, P({ comparar })); }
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
      aviso: (a, u) => (u.raridade === 'unico' && !arma ? 'Mas o seu é único: confira o efeito dele antes de trocar.' : ''), sozinho: it => avaliar(it, c),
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
module.exports = { avaliar, comparar, nota, faltam, NOME, chave };
