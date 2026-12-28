// Gera dados/cortes.json: o nível de gema bruta que libera cada gema (0 = gema de linhagem, que não sai de gema bruta).
// Fonte: data/skill_gems.json do RePoE (https://github.com/repoe-fork/poe2, MIT). uso: node ferramentas/cortes.js skill_gems.json
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../src/jogos/poe2/dados'), S = JSON.parse(fs.readFileSync(process.argv[2])), G = JSON.parse(fs.readFileSync(path.join(D, 'gemas.json')));
const out = {}; for (const v of Object.values(S)) { const n = v.base_item && v.base_item.display_name; if (!n || !G[n] || (v.base_item.release_state === 'unreleased' && out[n] != null)) continue; out[n] = v.is_lineage ? 0 : v.crafting_level || 0; }
fs.writeFileSync(path.join(D, 'cortes.json'), JSON.stringify(out)); console.log(Object.keys(out).length, 'de', Object.keys(G).length, 'gemas');
