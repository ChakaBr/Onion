// Gera dados/faixas.json: até quanto cada atributo chega, por tipo de peça e por nível.
// Fonte: "item mods 2.json" do Exile UI (MIT), que vem dos dados do próprio jogo (RePoE).
// uso: node ferramentas/faixas.js "<Exile-UI>/data/global/item mods 2.json"
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../src/jogos/poe2/dados'), A = JSON.parse(fs.readFileSync(path.join(D, 'atributos.json'))), M = JSON.parse(fs.readFileSync(process.argv[2])).universal;
const limpa = t => t.toLowerCase().replace(/[+-](?=#)/g, '').replace(/\s+/g, ' ').trim(), nome = new Map(); for (const [, e] of A) if (!nome.has(limpa(e))) nome.set(limpa(e), e);
const out = {}; for (const [grupo, l] of Object.entries(M)) {
  if (/Essence|Alloy|HandWraps|Genesis|Influence|Abyss|Crafted/i.test(grupo)) continue; // só o que nasce em item comum
  for (const m of l) {
    if (m.text.length !== 1) continue; const [t, ...faixas] = m.text[0], en = nome.get(limpa(t.replace(/\.\*/g, '#').replace(/^(\D*)(\d+)(\D*)$/, faixas[0] && faixas[0].length === 1 ? '$1#$3' : '$&'))); if (!en) continue;
    const pos = m.weights.filter(w => w[1]).map(w => w[0]), neg = m.weights.filter(w => !w[1]).map(w => '-' + w[0]); if (!pos.length) continue; const ordem = m.weights.map(w => (w[1] ? '' : '-') + w[0]).join(' ');
    const k = (/^of /.test(m.name) ? 's' : 'p') + '|' + ordem, v = faixas.flatMap(f => (f.length > 1 ? f : [f[0], f[0]])).slice(0, 4), o = out[en] || (out[en] = {}); (o[k] = o[k] || []).push([m.level, ...v]);
  }
}
for (const o of Object.values(out)) for (const l of Object.values(o)) l.sort((a, b) => a[0] - b[0]); fs.writeFileSync(path.join(D, 'faixas.json'), JSON.stringify(out)); console.log(Object.keys(out).length, 'atributos');
