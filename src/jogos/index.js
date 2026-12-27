// Lista de jogos: os que vêm com o Onion e os que o usuário criou na tela "Builds".
const fs = require('fs'), path = require('path');
const cache = {};
function embutidos() { return fs.readdirSync(__dirname, { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(path.join(__dirname, d.name, 'jogo.js'))).map(d => d.name); }
function jogo(id, meus = {}) {
  if (embutidos().includes(id)) return cache[id] || (cache[id] = require('./' + id + '/jogo.js'));
  if (meus[id]) return require('./modelo.js')(meus[id]);
  return null;
}
module.exports = { embutidos, jogo };
