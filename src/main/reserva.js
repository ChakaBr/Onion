// Segunda fonte de preços: se a tabela do GitHub atrasar, o Onion pergunta ao poe2scout, que aceita programas identificados.
const BASE = 'https://api.poe2scout.com/poe2/', PAUSA = 250;
async function poe2scout(busca, quem, espera = ms => new Promise(r => setTimeout(r, ms))) {
  const pega = async u => { const r = await busca(BASE + u, { headers: { 'User-Agent': quem, Accept: 'application/json' } }); if (!r.ok) throw new Error('poe2scout HTTP ' + r.status); await espera(PAUSA); return r.json(); };
  const ligas = await pega('Leagues'), liga = ligas.find(l => l.IsCurrent && !/^(HC|Hardcore|SSF|Solo)\b/i.test(l.Value)); if (!liga) throw new Error('sem liga atual');
  const L = 'Leagues/' + encodeURIComponent(liga.Value) + '/', cat = await pega(L + 'Items/Categories'), itens = {};
  for (const [tipo, l] of [['Currencies', cat.CurrencyCategories], ['Uniques', cat.UniqueCategories]]) for (const c of l || []) {
    for (let p = 1, n = 1; p <= n && p < 9; p++) { const d = await pega(`${L}${tipo}/ByCategory?category=${encodeURIComponent(c.ApiId)}&referenceCurrency=exalted&perPage=250&page=${p}`); n = d.Pages || 1; for (const i of d.Items || []) { const nome = tipo === 'Uniques' ? i.Name : i.Text, v = +i.CurrentPrice, q = i.CurrentQuantity || 0; if (!nome || !(v > 0)) continue; if (!itens[nome] || q > itens[nome][1]) itens[nome] = [+v.toPrecision(4), q]; } }
  }
  const divino = (itens['Divine Orb'] || [liga.DivinePrice])[0]; if (Object.keys(itens).length < 50 || !divino) throw new Error('tabela incompleta'); itens['Exalted Orb'] = [1, 0]; return { liga: liga.Value, em: new Date().toISOString(), divino, fonte: 'poe2scout', itens };
}
module.exports = { poe2scout };
