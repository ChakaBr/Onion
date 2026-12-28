// Modelo para qualquer outro jogo com itens: o usuário diz quais atributos quer e quanto cada um vale.
// def: { id, nome, processo, titulo, idioma, continua, tipos: [palavras], atributos: [{ nome, peso }], equipado: 'Equipado' }
const { linhas, quadros } = require('../nucleo/quadros'), { chave, parecido, semelhanca, numero } = require('../nucleo/texto'), C = require('../nucleo/comparar');
const NOME = { usa: 'USA', guarda: 'GUARDA', vende: 'VENDE', naosei: 'NÃO SEI' }, v = (veredito, motivo, x = {}) => ({ veredito, palavra: NOME[veredito], motivo, ...x });
const n1 = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
module.exports = def => {
  const at = (def.atributos || []).map(a => ({ ...a, k: parecido(a.nome) })).filter(a => a.k.length > 2), tipos = (def.tipos || []).map(t => [t, parecido(t)]);
  function atributo(t) { // "+45 de Vida Máxima", "Vida Máxima: 45", "12,5% de crítico"
    const nums = t.match(/\d+(?:[.,]\d+)*/g); if (!nums) return null; const k = parecido(t.replace(/[\d.,+\-%()[\]:]+/g, ' ')); let m = null;
    for (const a of at) { const s = k === a.k ? 1 : k.includes(a.k) ? .9 + a.k.length / 1000 : semelhanca(k, a.k); if (s > .8 && (!m || s > m.nota)) m = { a, nota: s }; }
    return m ? { pt: t.trim(), en: m.a.nome, peso: +m.a.peso || 1, valores: [numero(nums[0])] } : null;
  }
  function item(q) {
    const at2 = q.linhas.map(l => atributo(l.t)).filter(Boolean); if (!at2.length) return null;
    let tipo = ''; for (const l of q.linhas.slice(0, 6)) { const p = parecido(l.t), t = tipos.find(([, k]) => p === k || p.includes(k)); if (t) { tipo = t[0]; break; } }
    const eq = parecido(def.equipado || 'equipado');
    return { tipo: 'equipamento', lugar: tipo || 'item', categoria: tipo, nome: q.linhas[0].t, base: tipo, atributos: at2, equipado: q.linhas.some(l => semelhanca(parecido(l.t), eq) > .85), quadro: q, seguro: true };
  }
  const nota = it => { const partes = it.atributos.map(a => ({ pt: a.pt, pontos: a.valores[0] * a.peso })).sort((a, b) => b.pontos - a.pontos); return { total: partes.reduce((s, p) => s + p.pontos, 0), partes }; };
  // na comparação só entram quadros do mesmo tipo do primeiro
  const maioria = l => { const f = l.find(i => i.equipado) || l[0]; return f ? l.filter(i => i.lugar === f.lugar) : []; };
  return {
    info: { id: def.id, nome: def.nome, processo: def.processo || '', titulo: def.titulo || def.nome, leitura: { idioma: def.idioma || 'pt-BR', continua: !!def.continua, sozinho: true }, telas: ['itens'], meu: true, aviso: '' }, nota,
    lerTela(r) {
      const ls = linhas(r.linhas), itens = quadros(ls).filter(q => q.linhas.length > 1).map(item).filter(Boolean).sort((a, b) => b.atributos.length - a.atributos.length);
      return { tela: '', W: r.W, H: r.H, linhas: ls.length, foco: itens.find(i => !i.equipado) || itens[0] || null, equipados: itens.filter(i => i.equipado), itens: maioria(itens) };
    },
    comparar(itens, c) {
      const res = C.comparar(itens, { nome: i => i.nome, impede: () => '', espera: () => '', sozinho: i => this.avaliar(i, c), perdeu: (i, motivo) => v('vende', motivo),
        guardado: () => { const u = ((c.eu.equipado || {})[itens[0].lugar] || []).map(nota).sort((a, b) => a.total - b.total)[0]; return u && u.total ? u : null; },
        nota: i => { const n = nota(i); return { total: n.total, min: n.total, max: n.total, partes: i.atributos.map(a => ({ k: a.en, pc: /\d\s*%/.test(a.pt), rotulo: 'de ' + a.en.toLowerCase(), valor: a.valores[0], pontos: a.valores[0] * a.peso })) }; } });
      return res;
    },
    avaliar(it, c) {
      if (!it) return v('naosei', 'Nenhum item reconhecido na tela.'); const n = nota(it), us = ((c.eu.equipado || {})[it.lugar]) || [];
      if (it.equipado) { const busca = [...def.atributos].sort((a, b) => (+b.peso || 1) - (+a.peso || 1)).slice(0, 5).map(a => { const x = it.atributos.find(y => y.en === a.nome); return { pt: a.nome, s: x ? 'tem' : 'falta', nota: x ? `o seu tem ${n1(x.valores[0])}` : '' }; }); return v('usa', 'Está em uso. No próximo, busque mais de:', { salvar: true, lugar: it.lugar, nota: n.total, busca }); }
      if (!us.length) return v('naosei', 'Ainda não sei o que você usa' + (it.categoria ? ' em ' + it.categoria : '') + '. Passe uma vez pelo equipado.', { nota: n.total, salvarManual: true, lugar: it.lugar });
      const p = us.map(u => ({ u, n: nota(u).total })).sort((a, b) => a.n - b.n)[0], dif = p.n ? (n.total / p.n - 1) * 100 : 100, comparar = { novo: n.total, atual: p.n, dif, nome: p.u.nome, unidade: 'pontos para a build', partes: n.partes.slice(0, 3) };
      if (dif > 3) return v('usa', `Melhor que o seu: ${n.partes.slice(0, 2).map(x => x.pt).join(' e ')}.`, { comparar });
      if (dif > -5) return v('guarda', 'Quase igual ao seu.', { comparar }); return v('vende', `O seu é melhor (${n1(p.n)} contra ${n1(n.total)} pontos).`, { comparar });
    },
  };
};
