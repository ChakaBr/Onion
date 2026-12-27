// Preços: uma tarefa do GitHub baixa a tabela do poe.ninja e o Onion lê a cópia (é o que o poe.ninja pede).
const fs = require('fs'), ENDERECO = 'https://raw.githubusercontent.com/ChakaBr/Onion/precos/poe2.json';
class Precos {
  constructor(arq, busca = (...a) => fetch(...a)) { this.arq = arq; this.busca = busca; this.d = null; try { this.d = JSON.parse(fs.readFileSync(arq)); } catch {} }
  async atualiza() {
    if (this.ultima && Date.now() - this.ultima < 20 * 60e3) return; this.ultima = Date.now();
    try { const r = await this.busca(ENDERECO); if (!r.ok) throw new Error('HTTP ' + r.status); const d = await r.json(); if (!d.itens) throw new Error('tabela vazia'); this.d = d; this.erro = null; fs.writeFileSync(this.arq, JSON.stringify(d)); } catch (e) { this.erro = e.message; }
  }
  de(it) {
    if (!this.d) return null; const nomes = it.tipo === 'gemaBruta' ? [{ habilidade: 'Uncut Skill Gem', reforco: 'Uncut Support Gem', espirito: 'Uncut Spirit Gem' }[it.especie] + ` (Level ${it.nivel})`] : [it.en], p = this.d.itens[nomes[0]]; if (!p) return null;
    const q = it.quantidade || 1; return { exaltado: p[0], quantidade: q, anuncios: p[1], texto: this.escreve(p[0] * q), de: this.d.em };
  }
  escreve(ex) {
    const f = n => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('pt-BR'), d = this.d.divino;
    if (d && ex >= d) return `${f(ex / d)} ${ex / d >= 1.95 ? 'Orbes Divinos' : 'Orbe Divino'}`; if (ex >= .95) return `${f(ex)} ${ex >= 1.95 ? 'Orbes Exaltados' : 'Orbe Exaltado'}`; return 'menos de 1 Orbe Exaltado';
  }
}
module.exports = Precos;
