// Gera src/jogos/poe2/dados/joias.json: o que cada cor de joia pode ter, com os valores.
// Uso: node ferramentas/joias.js <pasta do PathOfBuilding-PoE2>/src/Data/ModJewel.lua
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../src/jogos/poe2/dados'), PT = new Map(require(D + '/atributos.json').map(a => [a[1], a[0]]).reverse()), out = [];
for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) {
  const m = l.match(/type = "(Prefix|Suffix)", affix = "[^"]*", "([^"]+)"/); if (!m) continue;
  const chaves = ((l.match(/weightKey = \{([^}]*)\}/) || [])[1] || '').match(/"[^"]+"/g) || [], pesos = ((l.match(/weightVal = \{([^}]*)\}/) || [])[1] || '').match(/\d+/g) || [];
  const cores = chaves.filter((x, i) => +pesos[i] && /^"(str|dex|int)jewel"$/.test(x)).map(x => x[1]).join(''); if (!cores) continue; // só as joias comuns
  const faixa = m[2].match(/\((\d+)-(\d+)\)/) || (n => [0, n, n])((m[2].match(/\d+/) || [0])[0]), cru = m[2].replace(/\+?\(\d+-\d+\)|\+?\d+/g, '#'), en = [cru, cru.replace(' additional ', ' # additional ')].find(x => PT.has(x)); if (!en) { console.log('sem par:', cru); continue; }
  const pt = PT.get(en); out.push([en, m[1][0], +faixa[1], +faixa[2], cores, /increased/.test(en) ? pt.replace(/\breduzid([oa]s?)\b/g, 'aumentad$1') : pt]);
}
fs.writeFileSync(D + '/joias.json', '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n'); console.log(out.length, 'atributos de joia');
