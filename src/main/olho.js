// Conversa com o onion-olho.exe (foto, leitura e controle). Religa sozinho se ele cair.
const { spawn } = require('child_process'), rl = require('readline'), { EventEmitter } = require('events');
class Olho extends EventEmitter {
  constructor(exe, args = []) { super(); this.exe = exe; this.args = args; this.n = 0; this.espera = new Map(); this.idiomas = []; this.pronto = false; this.quedas = 0; }
  liga() {
    if (!this.exe) return; const p = this.p = spawn(this.exe, this.args, { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true, env: { ...process.env, ...(this.args.length ? { ELECTRON_RUN_AS_NODE: '1' } : {}) } });
    rl.createInterface({ input: p.stdout }).on('line', l => {
      let m; try { m = JSON.parse(l); } catch { return; }
      if (m.ev === 'pronto') { this.pronto = true; this.idiomas = m.idiomas; this.quedas = 0; this.emit('pronto'); if (this.ouvindo) this.manda({ cmd: 'controle', ligado: true }); } else if (m.ev) this.emit(m.ev, m);
      else { const f = this.espera.get(m.id); this.espera.delete(m.id); if (f) { clearTimeout(f.t); f.r(m); } }
    });
    p.stdin.on('error', () => {}); p.on('error', e => this.emit('falha', e.message));
    p.on('exit', () => {
      if (this.p !== p) return; this.pronto = false; for (const f of this.espera.values()) { clearTimeout(f.t); f.r({ erro: 'o leitor reiniciou' }); } this.espera.clear();
      if (!this.fim && this.quedas++ < 5) setTimeout(() => this.liga(), 800 * this.quedas); else if (!this.fim) this.emit('falha', 'o leitor de tela não abriu');
    });
  }
  manda(o) { try { this.p.stdin.write(JSON.stringify(o) + '\n'); } catch {} }
  pede(o, ms = 9000) {
    return new Promise(r => {
      if (!this.p || !this.pronto) return r({ erro: 'o leitor de tela ainda está abrindo' }); const id = ++this.n;
      this.espera.set(id, { r, t: setTimeout(() => { this.espera.delete(id); r({ erro: 'a leitura demorou demais' }); }, ms) }); this.manda({ ...o, id });
    });
  }
  escuta(v) { this.ouvindo = v; this.manda({ cmd: 'controle', ligado: v }); }
  desliga() { this.fim = true; try { this.p.stdin.end(); setTimeout(() => this.p.kill(), 500).unref(); } catch {} }
}
module.exports = Olho;
