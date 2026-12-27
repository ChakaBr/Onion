// Entende o controle: combinação de botões, toque e segurar.
const B = { CIMA: 0, BAIXO: 1, ESQ: 2, DIR: 3, MENU: 4, VISAO: 5, L3: 6, R3: 7, LB: 8, RB: 9, GUIA: 10, A: 12, B: 13, X: 14, Y: 15, LT: 16, RT: 17, AN_CIMA: 18, AN_BAIXO: 19, AN_ESQ: 20, AN_DIR: 21 };
const NOMES = { 0: 'Direcional para cima', 1: 'Direcional para baixo', 2: 'Direcional para a esquerda', 3: 'Direcional para a direita', 4: 'Menu (≡)', 5: 'Exibir (⧉)', 6: 'Clique do analógico esquerdo', 7: 'Clique do analógico direito', 8: 'LB', 9: 'RB', 10: 'Xbox', 12: 'A', 13: 'B', 14: 'X', 15: 'Y', 16: 'LT', 17: 'RT' };
const SO_BOTAO = 0x3ffff; // ignora a direção do analógico nas combinações
const nome = m => Object.keys(NOMES).filter(b => m >>> b & 1).map(b => NOMES[b]).join(' + ');
class Botoes {
  // acoes(): [{ id, mascara, segurar }] ; ao(id, fase) fase: 'toque' | 'segurou'
  constructor(acoes, ao, agora = Date.now) { this.acoes = acoes; this.ao = ao; this.agora = agora; this.m = 0; this.ativo = null; }
  muda(m) {
    const antes = this.m; this.m = m = m & SO_BOTAO;
    if (this.aprender) { if (m) this.pico = (this.pico || 0) | m; else if (this.pico) { const f = this.aprender, p = this.pico; this.aprender = null; this.pico = 0; f(p); } return; }
    if (this.ativo && (m & this.ativo.mascara) !== this.ativo.mascara) { const a = this.ativo; this.ativo = null; clearTimeout(this.t); if (!a.feito) this.ao(a.id, 'toque'); }
    if (this.ativo || !(m & ~antes)) return;
    const a = this.acoes().filter(x => x.mascara && m === x.mascara).sort((x, y) => cont(y.mascara) - cont(x.mascara))[0]; if (!a) return;
    if (!a.segurar) { this.ao(a.id, 'toque'); return; }
    this.ativo = { ...a, feito: false }; this.t = setTimeout(() => { if (this.ativo) { this.ativo.feito = true; this.ao(a.id, 'segurou'); } }, 550);
  }
  ouve(f) { this.pico = 0; this.aprender = f; }
}
const cont = n => { let c = 0; while (n) { c += n & 1; n >>>= 1; } return c; };
module.exports = { Botoes, B, nome };
