// compara as duas fontes de preço de verdade. uso: node testes/precos-ao-vivo.js
const { poe2scout } = require('../src/main/reserva');
(async () => {
  const t = Date.now(), b = await poe2scout(fetch, 'Onion-PoE2/teste (contato: github.com/ChakaBr/Onion)'), s = ((Date.now() - t) / 1e3).toFixed(1), a = await fetch('https://raw.githubusercontent.com/ChakaBr/Onion/precos/poe2.json').then(r => r.json());
  console.log('poe2scout', b.liga, Object.keys(b.itens).length, 'itens', s + ' s', 'divino', b.divino, '| poe.ninja', a.liga, a.em, Object.keys(a.itens).length, 'itens, divino', a.divino); const c = Object.keys(a.itens).filter(k => b.itens[k]), r = c.map(k => b.itens[k][0] / a.itens[k][0]).sort((x, y) => x - y);
  console.log('em comum', c.length, '| razão 10%', r[Math.floor(r.length * .1)], 'mediana', r[r.length >> 1], '90%', r[Math.floor(r.length * .9)]); for (const k of ['Edge of Confluence', 'Regal Orb', 'Chaos Orb', 'Divine Orb', 'Orb of Transmutation', 'Uncut Skill Gem (Level 10)', 'Uncut Support Gem (Level 3)', 'Headhunter', 'Mageblood', 'Sable Edge']) console.log(k, a.itens[k], b.itens[k]);
  console.log('só no poe.ninja:', Object.keys(a.itens).filter(k => !b.itens[k]).slice(0, 25).join(', ')); console.log('nomes brutos:', Object.keys(b.itens).filter(k => /Uncut/.test(k)).slice(0, 6).join(', '));
})().catch(e => { console.log('FALHOU', e.message); process.exit(1); });
