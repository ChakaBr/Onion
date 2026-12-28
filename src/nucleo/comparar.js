// Compara todos os quadros abertos, de qualquer jogo: diz qual é o melhor para a build e o motivo de cada um.
// itens: lista com { equipado }. J: o que muda de jogo para jogo
//   nota(it) -> { total, min, max, partes: [{ k, rotulo, pc, valor, pontos }] }   min e max abrem quando faltou ler algum número
//   nome(it), nivel (do personagem), impede(it) -> texto quando o item nem entra na disputa, perdeu(it, motivo) -> resposta do novo que perde
const n1 = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR'), lista = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l.at(-1) : l[0] || '');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1), FOLGA = 1.03;
const R = (veredito, palavra, motivo, x = {}) => ({ veredito, palavra, motivo, ...x });

// o que A tem a mais (e a menos) que B, do que mais pesa para o que menos pesa
function troca(a, b) {
  const s = new Map(), poe = (ps, z) => { for (const p of ps) { const o = s.get(p.k) || { ...p, valor: 0, pontos: 0 }; o.valor += p.valor * z; o.pontos += p.pontos * z; s.set(p.k, o); } }; poe(a.partes, 1); poe(b.partes, -1);
  const l = [...s.values()].filter(p => Math.abs(p.pontos) > .8 && Math.abs(p.valor) > .04), t = p => p.texto || `${n1(Math.abs(p.valor))}${p.pc ? '%' : ''} ${p.rotulo}`;
  return { mais: l.filter(p => p.pontos > 0).sort((x, y) => y.pontos - x.pontos).map(t), menos: l.filter(p => p.pontos < 0).sort((x, y) => x.pontos - y.pontos).map(t) };
}
const lugares = (it, todos) => { // "o de cima", "o da direita": é assim que se acha na tela
  const o = todos.filter(x => x !== it); if (o.length !== 1) return ''; const c = q => [q.quadro.x + q.quadro.w / 2, q.quadro.y + q.quadro.h / 2], [x, y] = c(it), [a, b] = c(o[0]); return Math.abs(y - b) > Math.min(it.quadro.h, o[0].quadro.h) * .6 ? (y > b ? 'de baixo' : 'de cima') : x > a ? 'da direita' : 'da esquerda';
};

function comparar(itens, J) {
  const P = itens.map(it => ({ it, n: J.nota(it), fora: J.impede(it) })), out = new Map(), diz = (p, r) => out.set(p.it, { pontos: p.n.total, ...r }), ganha = (a, b) => (a.n.min > b.n.max * FOLGA + .5 ? 1 : a.n.max <= b.n.min * FOLGA + .5 ? -1 : 0);
  const usados = P.filter(p => p.it.equipado), novos = P.filter(p => !p.it.equipado), un = J.unidade || 'pontos', conta = (a, b) => `${Math.round(a.n.total)} ${un}, contra ${Math.round(b.n.total)}`;
  const porque = (a, b, k = 3) => { if (J.unidade) return cap(conta(a, b)) + '.'; const t = troca(a.n, b.n); return t.mais.length ? `Tem ${lista(t.mais.slice(0, k))} a mais.` : 'Empata no que a build usa.'; };
  const pc = (a, b) => (b.n.total ? (a.n.total / b.n.total - 1) * 100 : a.n.total ? 100 : 0), eleito = u => { const w = lugares(u.it, usados.map(x => x.it)); return usados.length > 1 ? `${J.nome(u.it)}${w ? ` (o ${w})` : ''}` : J.meu || 'que você usa'; };
  for (const p of novos.filter(p => p.fora)) diz(p, J.perdeu(p.it, p.fora, true));
  const ns = novos.filter(p => !p.fora).sort((a, b) => b.n.total - a.n.total), us = usados.filter(p => !p.fora).sort((a, b) => b.n.total - a.n.total); for (const p of usados.filter(p => p.fora)) diz(p, R('guarda', 'EM USO', p.fora));

  if (!us.length) { // nenhum em uso na tela (loja, busca): só a ordem entre eles
    const [a, ...r] = ns; if (!a) return fim(); if (!r.length) { diz(a, J.sozinho(a.it)); return fim(); }
    if (r.some(p => ganha(a, p) === 0 && pc(a, p) > 3)) { for (const p of ns) diz(p, duvida(p)); return fim(); }
    const guardado = J.guardado ? J.guardado() : null, bate = guardado && a.n.min > guardado.total * FOLGA, igual = pc(a, r[0]) <= 3;
    diz(a, R('usa', igual ? 'EMPATE' : 'MELHOR', (igual ? 'Quase igual ao segundo. ' : porque(a, r[0], 2) + ' ') + (guardado ? (bate ? 'Também ganha do que você usa.' : 'Mas o que você usa ainda é melhor.') : ''), { melhor: !igual, dif: pc(a, r[0]) })); if (guardado && !bate) out.get(a.it).veredito = 'guarda';
    r.forEach((p, i) => { const t = troca(a.n, p.n); diz(p, R(guardado && p.n.min > guardado.total * FOLGA ? 'guarda' : 'vende', `${i + 2}º`, J.unidade ? conta(p, a) + '.' : t.mais.length ? `Tem ${lista(t.mais.slice(0, 2))} a menos.` : 'Quase igual ao primeiro.', { dif: pc(p, a) })); }); return fim();
  }
  if (!ns.length && us.length && novos.length) { us.forEach((p, i) => diz(p, i ? R('guarda', 'FICA', 'Continua com você.') : R('usa', 'MELHOR', 'Continue com ele. O outro não serve para a build.', { melhor: true }))); if (novos.some(p => p.it.semIdentificar)) for (const p of us) diz(p, R('guarda', 'EM USO', 'Identifique o outro para comparar.')); return fim(); }
  if (!ns.length) { us.forEach((p, i) => diz(p, us.length > 1 && !i && pc(p, us[1]) > 3 ? R('usa', 'MELHOR', porque(p, us[1]), { melhor: true }) : R('guarda', 'EM USO', J.nada || 'É o que você usa.'))); return fim(); }

  const a = ns[0], pior = us.at(-1), topo = us[0], g = ganha(a, pior), espera = J.espera(a.it);
  for (const p of ns.slice(1)) { const d = ganha(p, pior); diz(p, d === 0 && pc(p, pior) > 3 ? duvida(p) : p.n.total > pior.n.total * FOLGA ? R('guarda', '2º', 'Bom, mas o outro novo é melhor. ' + porque(a, p, 2).replace(/^Tem/, 'Ele tem'), { dif: pc(p, a) }) : J.perdeu(p.it, 'Perde para o seu. ' + falta(p, pior), false, pior.it)); }
  if (g === 0) { const culpa = [a, pior].filter(p => p.n.max > p.n.min); for (const p of [a, ...us]) diz(p, culpa.includes(p) ? duvida(p) : R('guarda', p.it.equipado ? 'EM USO' : 'NÃO SEI', 'Falta ler um número do outro quadro para decidir.')); return fim(); }
  if (g > 0) {
    const t = troca(a.n, pior.n), motivo = J.unidade ? cap(conta(a, pior)) + '.' : `Ganha ${lista(t.mais.slice(0, 3))}.` + (t.menos.length ? ` Perde ${lista(t.menos.slice(0, 2))}.` : ''), aviso = J.aviso ? J.aviso(a.it, pior.it) : '';
    if (espera) { diz(a, R('guarda', 'GUARDA', `${espera} ${motivo}`, { dif: pc(a, pior) })); us.forEach((p, i) => diz(p, i || us.length === 1 ? R('guarda', 'FICA', p === pior ? 'Use este até lá.' : 'Continua com você.') : R('usa', 'MELHOR', 'O mais forte agora. Continua com você.', { melhor: true }))); return fim(); }
    const primeiro = a.n.total >= topo.n.total * .97;
    diz(a, R(aviso ? 'guarda' : 'usa', primeiro ? 'MELHOR' : 'USA', (us.length > 1 ? `Entra no lugar de ${eleito(pior)}. ` : '') + motivo + (aviso ? ' ' + aviso : ''), { melhor: primeiro, dif: pc(a, pior), troca: pior.it }));
    us.forEach(p => diz(p, p === pior ? (aviso ? R('guarda', 'EM USO', 'Confira o efeito dele antes de trocar.') : R('vende', 'TROCA', us.length > 1 ? `O pior dos ${us.length + ns.length}. Sai este.` : 'Sai este e entra o novo.', { sai: true })) : p === topo && !primeiro ? R('usa', 'MELHOR', `O mais forte dos ${us.length + ns.length}. Continua com você.`, { melhor: true }) : R('guarda', 'FICA', 'Continua com você.')));
    return fim();
  }
  // o novo perde: o melhor é um dos que já estão em uso
  const claro = us.length < 2 || ganha(us[0], us[1]) > 0; // só coroa um quando dá para ter certeza
  us.forEach((p, i) => diz(p, i || !claro ? R('guarda', 'FICA', (us.length > 1 ? 'Também ganha do novo. ' : 'Ganha do novo. ') + porque(p, a, 2)) : R('usa', 'MELHOR', 'Continue com ele. ' + porque(p, a), { melhor: true }))); const igual = pc(a, pior) > -3 && a.n.total > 0;
  diz(a, { dif: pc(a, pior), ...J.perdeu(a.it, igual ? 'Quase igual ao seu. Não vale a troca.' : (us.length > 1 ? `Perde para os ${us.length} que você usa. ` : 'Perde para o seu. ') + falta(a, pior), false, pior.it) }); return fim();

  function falta(p, m) { if (J.unidade) return cap(conta(p, m)) + '.'; const t = troca(m.n, p.n); return t.mais.length ? `Tem ${lista(t.mais.slice(0, 2))} a menos.` : 'Não traz nada a mais para a build.'; }
  function duvida(p) { return p.n.max > p.n.min ? R('naosei', 'NÃO SEI', p.n.duvida || 'Não li todos os números deste. Feche e abra a comparação de novo.') : R('guarda', p.it.equipado ? 'EM USO' : 'NÃO SEI', 'Falta ler um número do outro quadro para decidir.'); }
  function fim() { return itens.map(it => ({ it, v: out.get(it) || R('naosei', 'NÃO SEI', 'Não li este quadro direito.') })); }
}
module.exports = { comparar, troca, lista, n1 };
