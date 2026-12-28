// Lê os prints de teste em um Windows de verdade. Guarda a foto lida inteira e cada quadro relido.
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), rl = require('readline');
const { ler } = require('../src/nucleo/leitura'), jogo = require('../src/jogos/poe2/jogo'), idioma = process.argv[3], so = process.argv[4] || '';
const J = { ...jogo, info: { ...jogo.info, leitura: { ...jogo.info.leitura, idioma } } }, out = path.join(__dirname, 'leituras', idioma); fs.mkdirSync(out, { recursive: true });
const p = spawn(process.argv[2], [], { stdio: ['pipe', 'pipe', 'inherit'] }); let n = 0; const esp = new Map();
rl.createInterface({ input: p.stdout }).on('line', l => { const m = JSON.parse(l); if (m.ev) { console.log(l.slice(0, 200)); return; } const f = esp.get(m.id); esp.delete(m.id); f && f(m); });
const pede = o => new Promise(r => { o.id = ++n; esp.set(o.id, r); p.stdin.write(JSON.stringify(o) + '\n'); });
(async () => {
  for (const f of fs.readdirSync(path.join(__dirname, 'telas')).filter(f => so.split(',').some(x => f.startsWith(x)))) {
    const log = [], olho = { pede: async o => { const c = { ...o }, r = await pede(o); log.push([c, JSON.parse(JSON.stringify(r))]); return r; } };
    try { const r = await ler(olho, J, { arquivo: path.join(__dirname, 'telas', f), escala: 2 }); r.bruto.ms = r.ms; if ((r.itens && r.itens.length > 1) || r.lista || log.some(([c]) => /pedaco|grades/.test(c.cmd))) fs.writeFileSync(path.join(out, f.replace('.jpg', '.passos.gz')), require('zlib').gzipSync(JSON.stringify(log))); else fs.writeFileSync(path.join(out, f.replace('.jpg', '.json')), JSON.stringify(r.bruto)); console.log(f, r.ms, 'ms', r.foco && r.foco.base, (r.equipados || []).map(e => e.base).join()); } catch (e) { console.log(f, 'ERRO', e.message); }
  } p.stdin.end();
})();
