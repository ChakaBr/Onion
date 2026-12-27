// Comparação de texto tolerante a erro de leitura: sem acento, sem maiúscula, por pedaços de 3 letras.
const limpo = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const chave = s => limpo(s).replace(/[^a-z0-9#%+]+/g, ' ').trim();
// letras que o leitor costuma trocar entre si
const parecido = s => chave(s).replace(/[|!1l]/g, 'i').replace(/0/g, 'o').replace(/5/g, 's').replace(/rn/g, 'm').replace(/ /g, '');

function pedacos(s) { const t = '  ' + s + ' ', o = []; for (let i = 0; i < t.length - 2; i++) o.push(t.slice(i, i + 3)); return o; }

function distancia(a, b, max = 99) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i]; let m = i;
    for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (q[j] < m) m = q[j]; }
    if (m > max) return max + 1; p = q;
  }
  return p[b.length];
}
const semelhanca = (a, b) => { const m = Math.max(a.length, b.length); return m ? 1 - distancia(a, b) / m : 0; };

// Índice de busca aproximada. itens: qualquer coisa; de(item) devolve o texto a comparar.
class Indice {
  constructor(itens, de = x => x) {
    this.itens = itens; this.k = itens.map(x => parecido(de(x))); this.exato = new Map(); this.p = new Map();
    this.k.forEach((s, i) => { if (!this.exato.has(s)) this.exato.set(s, i); for (const t of new Set(pedacos(s))) { let l = this.p.get(t); if (!l) this.p.set(t, l = []); l.push(i); } });
  }
  acha(texto, minimo = .8) {
    const s = parecido(texto); if (s.length < 3) return null;
    const e = this.exato.get(s); if (e !== undefined) return { item: this.itens[e], nota: 1 };
    const c = new Map(); for (const t of new Set(pedacos(s))) for (const i of this.p.get(t) || []) c.set(i, (c.get(i) || 0) + 1);
    const top = [...c].sort((a, b) => b[1] / (this.k[b[0]].length + 8) - a[1] / (this.k[a[0]].length + 8)).slice(0, 25);
    let m = null; for (const [i] of top) { const n = semelhanca(s, this.k[i]); if (!m || n > m.nota) m = { item: this.itens[i], nota: n }; }
    return m && m.nota >= minimo ? m : null;
  }
}
const numero = s => parseFloat(String(s).replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
module.exports = { limpo, chave, parecido, distancia, semelhanca, Indice, numero };
