// Acompanha o registro que o próprio jogo escreve (Client.txt): nível e área. Isso pode ficar ligado o tempo todo.
const fs = require('fs'), path = require('path'), { EventEmitter } = require('events');
class Registro extends EventEmitter {
  constructor() { super(); this.arq = null; this.pos = 0; }
  acha(exe) { if (!exe) return null; const p = /\\/.test(exe) ? path.win32 : path, f = p.join(p.dirname(exe), 'logs', 'Client.txt'); return fs.existsSync(f) ? f : null; }
  abre(arq) {
    if (!arq || arq === this.arq) return; this.fecha(); let t; try { t = fs.statSync(arq).size; } catch { return; }
    this.arq = arq; this.pos = Math.max(0, t - 400000); this.resto = ''; this.le(true); this.t = setInterval(() => this.le(false), 1500);
  }
  fecha() { clearInterval(this.t); this.arq = null; }
  le(passado) {
    let t; try { t = fs.statSync(this.arq).size; } catch { return; } if (t < this.pos) this.pos = 0; if (t === this.pos) return;
    const b = Buffer.alloc(Math.min(t - this.pos, 2e6)), d = fs.openSync(this.arq, 'r'); let n; try { n = fs.readSync(d, b, 0, b.length, this.pos); } finally { fs.closeSync(d); } this.pos += n;
    const ls = (this.resto + b.toString('utf8', 0, n)).split(/\r?\n/); this.resto = ls.pop(); const ult = {};
    for (const l of ls) { const e = Registro.linha(l); if (!e) continue; if (passado) ult[e.tipo] = e; else this.emit(e.tipo, e); }
    if (passado) for (const e of Object.values(ult)) this.emit(e.tipo, { ...e, passado: true });
  }
  static linha(l) {
    const m = l.match(/^\d{4}\/\d\d\/\d\d [\d:]+ .*?\] (?:: )?(.*)$/); if (!m) return null; const t = m[1]; let r;
    if ((r = t.match(/^([^\s:@#$%&(]+) \(([^)]+)\) .*?(?:nível|level|nivel)\D*(\d{1,3})\D*$/i))) return { tipo: 'nivel', quem: r[1], classe: r[2], nivel: +r[3] };
    if ((r = t.match(/Generating level (\d+) area "([^"]+)"/))) return { tipo: 'area', nivel: +r[1], codigo: r[2] };
    if ((r = t.match(/^\[SCENE\] Set Source \[(?!\(null\)|\(unknown\))([^\]]+)\]/))) return { tipo: 'lugar', nome: r[1] };
    return null;
  }
}
module.exports = Registro;
