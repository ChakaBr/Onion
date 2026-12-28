// Preços: uma tarefa do GitHub baixa a tabela do poe.ninja e o Onion lê a cópia (é o que o poe.ninja pede). Se a cópia atrasar, o Onion busca sozinho no poe2scout.
const fs = require('fs'), { poe2scout } = require('./reserva'), VELHA = 90 * 60e3, ENDERECO = 'https://raw.githubusercontent.com/ChakaBr/Onion/precos/poe2.json';
class Precos {
  constructor(arq, busca = (...a) => fetch(...a), quem = 'Onion-PoE2 (contato: github.com/ChakaBr/Onion)') { this.arq = arq; this.busca = busca; this.quem = quem; this.d = null; try { this.d = JSON.parse(fs.readFileSync(arq)); } catch {} }
  idade() { return this.d ? Date.now() - new Date(this.d.em) : Infinity; }
  async atualiza() {
    if (this.ultima && Date.now() - this.ultima < 15 * 60e3) return; this.ultima = Date.now(); this.erro = null;
    try { const r = await this.busca(ENDERECO); if (!r.ok) throw new Error('HTTP ' + r.status); const d = await r.json(); if (!d.itens) throw new Error('tabela vazia'); if (!this.d || new Date(d.em) > new Date(this.d.em)) this.guarda(d); } catch (e) { this.erro = e.message; }
    if (this.idade() < VELHA) return; // a cópia atrasou: busca direto na segunda fonte, e o que ela não tem fica da tabela anterior
    try { const n = await poe2scout(this.busca, this.quem), v = this.d && this.d.liga === n.liga ? this.d.itens : {}; this.guarda({ ...n, itens: { ...v, ...n.itens } }); this.erro = null; } catch (e) { this.erro = e.message; }
  }
  guarda(d) { this.d = d; try { fs.writeFileSync(this.arq, JSON.stringify(d)); } catch {} }
  de(it) {
    if (!this.d) return null; const nomes = it.tipo === 'gemaBruta' ? [{ habilidade: 'Uncut Skill Gem', reforco: 'Uncut Support Gem', espirito: 'Uncut Spirit Gem' }[it.especie] + ` (Level ${it.nivel})`] : [it.en], p = this.d.itens[nomes[0]]; if (!p) return null;
    const q = it.quantidade || 1; return { exaltado: p[0], quantidade: q, anuncios: p[1], texto: this.escreve(p[0] * q, nomes[0]) + (Date.now() - new Date(this.d.em) > 24 * 36e5 ? ' (cotação antiga)' : ''), de: this.d.em };
  }
  // na moeda em que se anuncia: Divino, Caos, Exaltado, Real ou Transmutação. Nunca "menos de 1"
  escreve(ex, eu) { // eu: a própria moeda não serve para dizer quanto ela vale
    const f = n => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('pt-BR'), i = this.d.itens, v = n => (i[n] || [0])[0], d = this.d.divino, caos = v('Chaos Orb'), tr = v('Orb of Transmutation') || .25, inteiro = n => Math.max(1, Math.round(n));
    if (d && ex >= d * .95) return `${f(ex / d)} ${ex / d >= 1.95 ? 'Orbes Divinos' : 'Orbe Divino'}`; if (caos && eu !== 'Chaos Orb' && ex >= caos * 1.95) return `${f(ex / caos)} Orbes do Caos (${f(ex)} Exaltados)`;
    if (ex >= .95) return `${f(ex)} ${ex >= 1.95 ? 'Orbes Exaltados' : 'Orbe Exaltado'}`; if (/Regal|Transmutation|Augmentation/.test(eu)) return `${(Math.round(ex * 100) / 100).toLocaleString('pt-BR')} Orbe Exaltado`; if (ex >= this.minimo()) return '1 Orbe Real'; if (ex >= tr * .6) { const n = inteiro(ex / tr); return n > 1 ? `${n} Orbes da Transmutação` : '1 Orbe da Transmutação'; } return 'quase nada';
  }
  real() { return ((this.d && this.d.itens['Regal Orb']) || [.85])[0]; } // quanto vale 1 Orbe Real, em Exaltado
  minimo() { return Math.max(.6, Math.min(1, this.real())) * .7; } // a partir daqui já se anuncia por 1 Orbe Real (a cotação dele balança bastante)
}
module.exports = Precos;
