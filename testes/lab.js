// laboratório: que jeito de ampliar lê melhor os números dos atributos
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), rl = require('readline');
const { linhas } = require('../src/nucleo/quadros'), P = require('../src/jogos/poe2/paineis'), { atributo } = require('../src/jogos/poe2/ler');
const p = spawn(process.argv[2], [], { stdio: ['pipe', 'pipe', 'inherit'] }), idioma = process.argv[3]; let n = 0; const esp = new Map(), out = [], cont = {};
rl.createInterface({ input: p.stdout }).on('line', l => { const m = JSON.parse(l); if (m.ev) return; const f = esp.get(m.id); esp.delete(m.id); f && f(m); });
const pede = o => new Promise(r => { o.id = ++n; esp.set(o.id, r); p.stdin.write(JSON.stringify(o) + '\n'); }), diz = x => { out.push(x); console.log(x); };
(async () => {
  for (const f of fs.readdirSync(path.join(__dirname, 'telas')).filter(f => f.startsWith('c-'))) {
    const r = await pede({ cmd: 'ler', arquivo: path.join(__dirname, 'telas', f), escala: 2, idioma }), g = P.geometria(linhas(r.linhas).filter(l => l.y < r.H * .965)); diz('== ' + f + ' ' + r.ms + 'ms');
    for (const q of g) {
      const reg = P.regiao(q, r.W, r.H), V = {}; let base = null; const zona = ls => { const i = ls.findIndex(l => P.ehRequer(l.t)), z = ls.slice(i + 1), k = z.findIndex(l => P.ehPe(l.t)); return (k >= 0 ? z.slice(0, k) : z).filter(l => l.t.length > 8 && !(l.c[0] > l.c[2] + 40)); };
      for (const [nome, e, t] of [['t0-42', 42, 0], ['t1-42', 42, 1], ['t2-42', 42, 2], ['t0-30', 30, 0], ['t1-30', 30, 1], ['t0-60', 60, 0], ['t1-60', 60, 1], ['t2-60', 60, 2]]) { const x = await pede({ cmd: 'reler', ...reg, escala: e / q.h, tinta: t }); if (x.erro) { diz(nome + ' ' + x.erro); continue; } V[nome] = zona(P.fileiras(x.linhas, q, 3).ls); const c = cont[nome] || (cont[nome] = [0, 0, 0]); c[0] += V[nome].filter(l => atributo(l.t)).length; c[1] += V[nome].length; c[2] += x.ms; if (!base || V[nome].length > base.length) base = V[nome]; }
      V.t0a = zona(P.fileiras(r.linhas, q).ls); const c0 = cont.tela || (cont.tela = [0, 0, 0]); c0[0] += V.t0a.filter(l => atributo(l.t)).length; c0[1] += V.t0a.length;
      for (const l of base || []) { // cada linha: quem leu o número
        const lidos = Object.entries(V).map(([k, ls]) => { const m = ls.find(o => Math.abs(o.y - l.y) < q.h * .6); return m && atributo(m.t) ? k : null; }).filter(Boolean); diz(`  ${l.y} ${lidos.length ? 'ok ' + lidos.join(' ') : 'NINGUEM'} | ${l.t}`);
        for (const [nome, e, t, m] of [['f0', 42, 0, .5], ['f1', 42, 1, .5], ['f2', 42, 2, .5], ['f0g', 70, 0, .5], ['f1g', 70, 1, .5], ['f1l', 42, 1, 1.4], ['f0l', 42, 0, 1.4], ['f1p', 28, 1, 1]]) {
          const x0 = Math.max(0, Math.floor(q.cx - q.hw - q.h * 2)), y0 = Math.floor(l.y - q.h * m), x = await pede({ cmd: 'reler', x: x0, y: y0, w: Math.ceil(q.hw * 2 + q.h * 4), h: Math.ceil(l.h + q.h * m * 2), escala: e / q.h, tinta: t }); if (x.erro) { diz('     ' + nome + ' ' + x.erro); continue; }
          const z = linhas(x.linhas, true).filter(o => Math.abs(o.y + o.h / 2 - l.y - l.h / 2) < q.h * .6), tx = z.map(o => o.t).join(' '), a = atributo(tx), c = cont[nome] || (cont[nome] = [0, 0, 0]); c[1]++; c[2] += x.ms; if (a) c[0]++; if (!lidos.length || !a) diz(`     ${nome} ${a ? 'OK ' + a.valores : '--'} | ${tx}`);
        }
      }
    }
  }
  for (const [k, c] of Object.entries(cont)) diz(`${k}: ${c[0]}/${c[1]} em ${c[2]} ms`); fs.mkdirSync(path.join(__dirname, 'leituras', idioma), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'leituras', idioma, 'c-lab.txt'), out.join('\n')); p.stdin.end();
})();
