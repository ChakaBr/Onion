// Decide USA, GUARDA, GUARDA PARA VENDER, VENDE ou NÃO SEI. A build manda primeiro; o preço vem depois.
const { chave } = require('../../nucleo/texto');
const NOME = { usa: 'USA', guarda: 'GUARDA', vender: 'GUARDA PARA VENDER', vende: 'VENDE', naosei: 'NÃO SEI' };
const v = (veredito, motivo, x = {}) => ({ veredito, palavra: NOME[veredito], motivo, ...x });
const num = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
const media = a => a.valores.length > 1 && /Adds # to #/.test(a.en) ? (a.valores[0] + a.valores[1]) / 2 : a.valores[0];
const GRAU = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
const grau = n => { const m = n.match(/^(.*?)\s+(I{1,3}|IV|V)$/); return m ? [m[1], GRAU[m[2]]] : [n, 0]; };

function nota(item, regra) { // pontos do item para a build, com as parcelas que mais pesam
  if (regra.principal === 'dps_fisico') return { total: item.dpsFisico || 0, partes: [] };
  const partes = []; let total = 0;
  for (const a of item.atributos || []) { const p = regra.pesos[a.en]; if (!p || !Number.isFinite(media(a))) continue; const s = media(a) * p; total += s; partes.push({ pt: a.pt.replace(/#/g, () => num(media(a))), pontos: s }); }
  return { total, partes: partes.sort((a, b) => b.pontos - a.pontos) };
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
    return n >= (f.gemaHabilidade || 1) ? v('guarda', Object.keys(nv).length ? 'Suas habilidades da build já estão neste nível ou acima.' : 'Abra Habilidades e aperte o botão do Onion para eu saber o nível das suas gemas.', P({})) : v('vende', 'Nível baixo para as suas habilidades.', P({}));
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
    if (it.categoria === 'Charm') { const q = (b.filtro.patuas || []).some(x => c.base(x) === it.base); if (q) return v('guarda', 'Patuá que a build aproveita.', P({})); return vender() || v('naosei', 'O guia não diz qual patuá usar. Escolha pelo efeito.', P({})); }
    if (it.categoria === 'Flask') return vender() || v('naosei', 'Ainda não comparo frascos.', P({}));
    return vender() || (it.seguro ? v('vende', it.lugar === 'arma' || it.lugar === 'escudo' ? 'A build usa ' + (b.equipamento.arma ? b.equipamento.arma.titulo.toLowerCase() : 'outra arma') + '.' : 'A build não usa este tipo de item.', P({})) : v('naosei', 'Não li o item direito. Aperte de novo.'));
  }
  const [lugar, r] = regra, n = nota(it, r), usados = (eu.equipado || {})[lugar] || [];
  if (it.equipado) return v('usa', 'É o que você está usando. Guardei para comparar com os próximos.', P({ salvar: true, lugar, nota: n.total }));
  if (r.principal === 'dps_fisico' && !it.dpsFisico) return v('naosei', 'Não li o dano da arma. Aperte de novo.');
  if (lugar === 'joia') { const p = n.partes[0]; if (n.total >= (r.minimo || 20)) return v('guarda', `Serve na árvore: ${p.pt}.`, P({ nota: n.total })); if (p) return v('guarda', `Ajuda um pouco: ${p.pt}. Troque quando achar melhor.`, P({ nota: n.total })); return vender() || v('vende', 'Nada nela ajuda a build.', P({})); }
  if (it.perdidas > 1 && r.principal !== 'dps_fisico') return v('naosei', 'Não li todos os atributos. Aperte de novo.');
  if (it.raridade === 'unico' && !preco(c, it)) return v('naosei', 'É um item único e não tenho o preço dele. Segure Y para ver no jogo antes de vender.', P({ nota: n.total }));
  if (!usados.length) return vender() || v('naosei', `Ainda não sei qual ${r.titulo.toLowerCase()} você usa. Pare em cima do que está equipado e aperte uma vez.`, P({ nota: n.total }));
  const pior = usados.map(u => ({ u, n: nota(u, r).total })).sort((x, y) => x.n - y.n)[0], dif = pior.n ? (n.total / pior.n - 1) * 100 : 100, comparar = { novo: n.total, atual: pior.n, dif, nome: pior.u.nome, unidade: r.principal === 'dps_fisico' ? 'dano físico por segundo' : 'pontos para a build', partes: n.partes.slice(0, 3) };
  const nm = r.principal === 'dps_fisico' ? `${Math.round(n.total)} de dano físico por segundo, contra ${Math.round(pior.n)} da sua.` : dif > 0 ? `Melhor que o seu ${pior.u.nome || r.titulo}: ${n.partes.slice(0, 2).map(p => p.pt).join(' e ')}.` : `O seu ${pior.u.nome || r.titulo} é melhor para a build.`;
  if (dif > 3) { if (it.nivel && eu.nivel && it.nivel > eu.nivel) return v('guarda', `Só no nível ${it.nivel}. ${nm}`, P({ comparar })); if (pior.u.raridade === 'unico' && lugar !== 'arma') return v('guarda', `Mais atributos que o seu ${pior.u.nome}, mas ele é único. Confira o efeito dele antes de trocar.`, P({ comparar })); return v('usa', nm, P({ comparar })); }
  return vender(nm) || v('vende', nm, P({ comparar }));
}
module.exports = { avaliar, nota, faltam, NOME, chave };
