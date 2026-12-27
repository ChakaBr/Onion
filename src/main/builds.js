// Builds que vêm com o programa, builds baixadas do GitHub (atualizam sozinhas) e builds do usuário.
const fs = require('fs'), path = require('path'), INDICE = 'https://raw.githubusercontent.com/ChakaBr/Onion/main/src/jogos/';
class Builds {
  constructor(pasta) { this.pasta = path.join(pasta, 'builds'); fs.mkdirSync(this.pasta, { recursive: true }); this.le(); }
  le() {
    this.m = new Map(); const poe = (f, minha) => { try { const b = JSON.parse(fs.readFileSync(f, 'utf8')); if (!b.id || !b.jogo) return; const a = this.m.get(b.id); if (!a || (b.versao || 1) > (a.versao || 1)) this.m.set(b.id, { ...b, arquivo: f, minha: !!b.minha || minha === 2 }); } catch {} };
    const J = path.join(__dirname, '..', 'jogos'); for (const j of fs.readdirSync(J)) { const d = path.join(J, j, 'builds'); if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (f.endsWith('.json') && f !== 'indice.json') poe(path.join(d, f)); }
    for (const f of fs.readdirSync(this.pasta)) if (f.endsWith('.json')) poe(path.join(this.pasta, f));
  }
  de(jogo) { return [...this.m.values()].filter(b => b.jogo === jogo); }
  pega(id) { return this.m.get(id) || null; }
  salva(b) { const { arquivo, ...x } = b; fs.writeFileSync(path.join(this.pasta, x.id.replace(/[^\w-]/g, '') + '.json'), JSON.stringify(x, null, 1)); this.le(); return this.pega(b.id); }
  apaga(id) { const b = this.pega(id); if (!b || !b.minha || !b.arquivo.startsWith(this.pasta)) return false; fs.unlinkSync(b.arquivo); this.le(); return true; }
  async atualiza(jogo, busca = fetch) {
    try { const r = await busca(`${INDICE}${jogo}/builds/indice.json`); if (!r.ok) return 0; const l = await r.json(); let n = 0; for (const { id, versao } of l) { const a = this.pega(id); if (a && (a.versao || 1) >= versao) continue; const q = await busca(`${INDICE}${jogo}/builds/${encodeURIComponent(id)}.json`); if (!q.ok) continue; const b = await q.json(); if (b.id === id && b.jogo === jogo && Array.isArray(b.habilidades)) { this.salva({ ...b, minha: false }); n++; } } return n; } catch { return 0; }
  }
}
module.exports = Builds;
