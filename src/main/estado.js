// Guarda as escolhas e o progresso em um arquivo só, na pasta do usuário.
const fs = require('fs'), path = require('path');
const PADRAO = { jogo: 'poe2', build: { poe2: 'poe2-sangramento-mestre-de-armas' }, eu: {}, jogos: {}, limite: 0, voz: false, volume: .9, segundos: 7, sozinho: true, tecla: 'F8', teclaMenu: 'F9', botao: 0, botaoMenu: 48, tamanho: .9, espera: 400, registro: '', filtro: {}, mapa: {}, primeira: true, avisarTroca: true, comecarComJogo: false, copia: {}, esquema: 4 };
class Estado {
  constructor(pasta) { this.arq = path.join(pasta, 'onion.json'); this.pasta = pasta; let d = {}; try { d = JSON.parse(fs.readFileSync(this.arq, 'utf8')); } catch { try { d = JSON.parse(fs.readFileSync(this.arq + '.bak', 'utf8')); } catch {} } this.d = { ...PADRAO, ...d };
    if (d.voz !== undefined && (d.esquema || 1) < 2) { delete this.d.direcional; this.d.sozinho = true; if (!d.botaoMenu) this.d.botaoMenu = PADRAO.botaoMenu; this.d.esquema = 2; }
    if (Object.keys(d).length && (d.esquema || 1) < 3) { this.d.voz = false; this.d.tamanho = { .85: .72, 1.25: 1.15 }[d.tamanho] || .9; this.d.esquema = 3; } // 1.2: voz desligada e avisos menores
    if (Object.keys(d).length && (d.esquema || 1) < 4) { if (d.limite === 5) this.d.limite = 0; this.d.esquema = 4; } } // 1.2.1: anuncia a partir de 1 Orbe Real
  salva() { clearTimeout(this.t); this.t = setTimeout(() => this.jaSalva(), 300); }
  jaSalva() { clearTimeout(this.t); try { fs.mkdirSync(this.pasta, { recursive: true }); const t = this.arq + '.novo'; fs.writeFileSync(t, JSON.stringify(this.d)); if (fs.existsSync(this.arq)) fs.copyFileSync(this.arq, this.arq + '.bak'); fs.renameSync(t, this.arq); if (this.mudou) this.mudou(); } catch (e) { console.error('não salvei', e.message); } }
  novo(b) { return { nivel: null, equipado: {}, postas: {}, niveisGemas: {}, feitoAte: (b && b.jaFeitas) || 0 }; }
  eu(b) { const id = b ? b.id : 'sem'; return this.d.eu[id] || (this.d.eu[id] = this.novo(b)); }
  // o mesmo personagem trocou de build: nível, equipamento e gemas continuam sendo dele; os pontos contam os que as duas árvores têm em comum
  herda(de, para, bDe, bPara) {
    if (!de || !para || de === para || para.nivel || Object.keys(para.equipado).length) return false; for (const k of ['nivel', 'personagem']) if (de[k]) para[k] = de[k]; for (const k of ['equipado', 'postas', 'niveisGemas']) para[k] = JSON.parse(JSON.stringify(de[k] || {}));
    const pd = bDe && bDe.passivas, pp = bPara && bPara.passivas; if (pd && pp) { const f = pd.feitas || {}, tem = new Set([...pd.base, ...(f.geral || []), ...(f[1] || []), ...(f[2] || []), ...(f[3] || []), ...pd.seq.slice(0, de.feitoAte || 0).map(s => s[0])]); let n = 0; while (n < pp.seq.length && tem.has(pp.seq[n][0])) n++; para.feitoAte = Math.max(para.feitoAte || 0, n); } return true;
  }
}
Estado.PADRAO = PADRAO; module.exports = Estado;
