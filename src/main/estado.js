// Guarda as escolhas e o progresso em um arquivo só, na pasta do usuário.
const fs = require('fs'), path = require('path');
const PADRAO = { jogo: 'poe2', build: { poe2: 'poe2-sangramento-mestre-de-armas' }, eu: {}, jogos: {}, limite: 0, voz: false, volume: .9, segundos: 7, sozinho: true, tecla: 'F8', teclaMenu: 'F9', botao: 0, botaoMenu: 48, tamanho: .9, espera: 400, registro: '', filtro: {}, primeira: true, avisarTroca: true, comecarComJogo: false, esquema: 4 };
class Estado {
  constructor(pasta) { this.arq = path.join(pasta, 'onion.json'); this.pasta = pasta; let d = {}; try { d = JSON.parse(fs.readFileSync(this.arq, 'utf8')); } catch { try { d = JSON.parse(fs.readFileSync(this.arq + '.bak', 'utf8')); } catch {} } this.d = { ...PADRAO, ...d };
    if (d.voz !== undefined && (d.esquema || 1) < 2) { delete this.d.direcional; this.d.sozinho = true; if (!d.botaoMenu) this.d.botaoMenu = PADRAO.botaoMenu; this.d.esquema = 2; }
    if (Object.keys(d).length && (d.esquema || 1) < 3) { this.d.voz = false; this.d.tamanho = { .85: .72, 1.25: 1.15 }[d.tamanho] || .9; this.d.esquema = 3; } // 1.2: voz desligada e avisos menores
    if (Object.keys(d).length && (d.esquema || 1) < 4) { if (d.limite === 5) this.d.limite = 0; this.d.esquema = 4; } } // 1.2.1: anuncia a partir de 1 Orbe Real
  salva() { clearTimeout(this.t); this.t = setTimeout(() => this.jaSalva(), 300); }
  jaSalva() { clearTimeout(this.t); try { fs.mkdirSync(this.pasta, { recursive: true }); const t = this.arq + '.novo'; fs.writeFileSync(t, JSON.stringify(this.d)); if (fs.existsSync(this.arq)) fs.copyFileSync(this.arq, this.arq + '.bak'); fs.renameSync(t, this.arq); } catch (e) { console.error('não salvei', e.message); } }
  eu(b) { const id = b ? b.id : 'sem'; return this.d.eu[id] || (this.d.eu[id] = { nivel: null, equipado: {}, postas: {}, niveisGemas: {}, feitoAte: (b && b.jaFeitas) || 0 }); }
}
module.exports = Estado;
