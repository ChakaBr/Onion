// Roda no GitHub de hora em hora: baixa a economia do poe.ninja e grava uma tabela pequena, tudo em Orbe Exaltado.
const fs = require('fs'), BASE = 'https://poe.ninja/poe2/api/economy/', UA = { 'User-Agent': 'Onion-PoE2/1.0 (contato: github.com/ChakaBr/Onion)' };
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function pega(u) { for (let i = 0; i < 3; i++) { const r = await fetch(BASE + u, { headers: UA }); if (r.ok) return r.json(); if (r.status === 404) return null; await pausa(4000 * (i + 1)); } throw new Error('sem resposta: ' + u); }
(async () => {
  // o agendamento do GitHub atrasa e às vezes pula: ele chama várias vezes por hora, e aqui só segue se a tabela já tem 50 minutos
  if (process.env.SE_VELHA) { const v = await fetch('https://raw.githubusercontent.com/ChakaBr/Onion/precos/poe2.json').then(r => r.json()).catch(() => null), min = v ? (Date.now() - new Date(v.em)) / 6e4 : 1e9; if (min < 50) { console.log('tabela de ' + Math.round(min) + ' minutos: ainda serve'); return; } }
  const ligas = await pega('leagues'), liga = ligas[0], L = encodeURIComponent(liga.id), itens = {}; let divino = 0, primaria = '', taxas = {};
  for (const t of ['Currency', 'Fragments', 'Abyss', 'UncutGems', 'LineageSupportGems', 'Essences', 'SoulCores', 'Idols', 'Runes', 'Ritual', 'Expedition', 'Delirium', 'Breach', 'Verisium', 'Forgemarks']) {
    const d = await pega(`exchange/current/overview?league=${L}&type=${t}`); await pausa(700); if (!d || !d.lines) { console.log(t, 'vazio'); continue; }
    primaria = d.core.primary; taxas = d.core.rates || taxas; const nomes = new Map([...(d.items || []), ...(d.core.items || [])].map(i => [i.id, i.name])), emEx = primaria === 'exalted' ? 1 : (taxas.exalted || 0);
    let n = 0; for (const l of d.lines) { const nome = nomes.get(l.id) || l.name; if (!nome || !emEx || !Number.isFinite(l.primaryValue)) continue; itens[nome] = [+(l.primaryValue * emEx).toPrecision(4), Math.round(l.volumePrimaryValue || 0)]; n++; } console.log(t, n, primaria, JSON.stringify(taxas));
  }
  const emEx = primaria === 'exalted' ? 1 : taxas.exalted;
  for (const t of ['UniqueWeapons', 'UniqueArmours', 'UniqueAccessories', 'UniqueFlasks', 'UniqueCharms', 'UniqueJewels']) {
    const d = await pega(`stash/current/item/overview?league=${L}&type=${t}`); await pausa(700); if (!d || !d.lines) { console.log(t, 'vazio'); continue; }
    for (const l of d.lines) { const v = [+(l.primaryValue * emEx).toPrecision(4), l.listingCount || 0]; if (!l.name || !Number.isFinite(v[0]) || l.corrupted) continue; if (!itens[l.name] || v[1] > itens[l.name][1]) itens[l.name] = v; } console.log(t, d.lines.length);
  }
  divino = (itens['Divine Orb'] || [0])[0]; if (Object.keys(itens).length < 50 || !divino) throw new Error('tabela incompleta: ' + Object.keys(itens).length + ' itens, divino ' + divino);
  itens['Exalted Orb'] = itens['Exalted Orb'] || [1, 0]; fs.writeFileSync(process.argv[2] || 'poe2.json', JSON.stringify({ liga: liga.name || liga.id, em: new Date().toISOString(), divino, fonte: 'poe.ninja', itens })); console.log('ok', liga.id, Object.keys(itens).length, 'itens; 1 divino =', divino, 'exaltados');
})().catch(e => { console.error(e.message); process.exit(1); });
