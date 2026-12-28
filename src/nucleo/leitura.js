// Uma leitura = uma foto. Primeiro lê a tela inteira, acha o quadro e relê só ele, ampliado, na mesma foto.
async function ler(olho, jogo, pedido) {
  const { soComMenu, ...resto } = pedido, base = { cmd: 'ler', idioma: jogo.info.leitura.idioma, ...resto }; let r, comMenu = true, insp = false;
  if (soComMenu && jogo.temMenu) { // uma foto só: antes de ler tudo, olha a legenda de botões no rodapé dessa foto
    const f = await olho.pede({ ...base, soFoto: true }); if (f.erro) throw new Error(f.erro); if (f.preta) return { preta: true, ms: f.ms }; if (f.igual) return { igual: true, ms: f.ms };
    const p = await olho.pede({ cmd: 'reler', idioma: base.idioma, x: Math.round(f.W * .12), y: Math.round(f.H * .955), w: Math.round(f.W * .76), h: Math.floor(f.H * .044), escala: Math.max(1, Math.min(3, 4200 / f.W)) });
    comMenu = !p.erro && jogo.temMenu(p.linhas || []); insp = !p.erro && !!jogo.temInspecao && jogo.temInspecao(p.linhas || []); if (!comMenu && soComMenu !== 'insiste') return { semMenu: true, ms: f.ms + (p.ms || 0) }; r = await olho.pede({ ...base, daFoto: true });
  } else r = await olho.pede(base);
  if (r.erro) throw new Error(r.erro); if (r.igual) return { igual: true, ms: r.ms }; if (r.preta) return { preta: true, ms: r.ms };
  let s = jogo.lerTela(r), extra = 0; const regioes = [], pede = o => olho.pede(o);
  if (jogo.mercado && s.mercadoLista) s = await jogo.mercado(s, r, pede);
  // comparação: cada quadro é relido separado, e todos ganham resposta
  if (jogo.refina && s.geo && s.geo.length > 1) { const t = await jogo.refina(s, r, pede); if (t.itens.length > 1) s = jogo.lerTela(r, t.itens); return fim(t.ms); }
  for (const o of [s.foco, ...(s.equipados || [])].filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 3)) regioes.push(regiao(o.quadro, r));
  if (!regioes.length && s.releitura) regioes.push(...s.releitura);
  const antes = r.linhas, bom = t => (t.foco ? 10 + (t.foco.seguro ? 10 : 0) + (t.foco.atributos || []).length + (t.foco.dpsFisico ? 3 : 0) : 0) + (t.habilidades || []).length + t.equipados.length * 2;
  for (const g of regioes) {
    const p = await olho.pede({ cmd: 'reler', ...g }); if (p.erro) continue; extra += p.ms;
    const fora = l => l.map(w => w).filter(w => !(w[1] + w[3] / 2 > g.x && w[1] + w[3] / 2 < g.x + g.w && w[2] + w[4] / 2 > g.y && w[2] + w[4] / 2 < g.y + g.h));
    r.linhas = r.linhas.map(fora).filter(l => l.length).concat(p.linhas);
  }
  if (regioes.length) { const t = jogo.lerTela(r); if (bom(t) >= bom(s)) s = t; else r.linhas = antes; }
  // um quadro só, mas com número faltando: a mesma busca nos moldes
  if (jogo.refina && s.geo && s.geo.length === 1 && s.foco && s.foco.tipo === 'equipamento' && (s.foco.perdidas || s.buracos)) { const t = await jogo.refina(s, r, pede), i = t.itens[0]; extra += t.ms; if (i && i.atributos.length >= s.foco.atributos.length && (i.perdidas <= s.foco.perdidas || i.falhas.some(f => f.cega))) { i.equipado = i.equipado || s.foco.equipado; s.foco = i; s.itens = [i]; if (i.equipado) s.equipados = [i]; } }
  if (jogo.encaixes && s.tela === 'habilidades') s = await jogo.encaixes(s, r, pede);
  if (r.mercado && s.foco) { s.foco.mercado = { preco: r.mercado.preco || null }; s.itens = []; s.equipados = []; s.foco.equipado = false; }
  return fim(extra);
  function fim(x) { s.ms = r.ms + x; s.idioma = r.idioma; s.x = r.x; s.y = r.y; s.bruto = r; s.comMenu = comMenu || !!s.foco || !!s.tela; s.inspecao = s.inspecao || insp; return s; }
}
function regiao(q, r) {
  const hs = q.linhas.map(l => l.h).sort((a, b) => a - b), h = hs[hs.length >> 1] || 14, k = Math.max(1, Math.min(4, 42 / h));
  const x = Math.max(0, Math.round(q.x - h * 3.2)), y = Math.max(0, Math.round(q.y - h * 3.4));
  return { x, y, w: Math.min(r.W - x, Math.round(q.w + h * 6.4)), h: Math.min(r.H - y, Math.round(q.h + h * 4.6)), escala: k };
}
module.exports = { ler, regiao };
