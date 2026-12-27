// Roda o caminho completo (olho + leitor) nos prints de teste, em um Windows de verdade, e guarda o que foi lido.
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), rl = require('readline');
const { ler } = require('../src/nucleo/leitura'), poe2 = { info: { leitura: { idioma: process.argv[4] || 'pt-BR' } }, lerTela: require('../src/jogos/poe2/ler').lerTela };
const exe = process.argv[2], out = path.join(__dirname, 'leituras', process.argv[3]); fs.mkdirSync(out, { recursive: true });
const p = spawn(exe, [], { stdio: ['pipe', 'pipe', 'inherit'] }); let n = 0; const esp = new Map();
rl.createInterface({ input: p.stdout }).on('line', l => { const m = JSON.parse(l); if (m.ev) { console.log(l.slice(0, 200)); return; } const f = esp.get(m.id); esp.delete(m.id); f && f(m); });
const olho = { pede: o => new Promise(r => { o.id = ++n; esp.set(o.id, r); p.stdin.write(JSON.stringify(o) + '\n'); }) };
(async () => {
  let t = 0, k = 0;
  for (const f of fs.readdirSync(path.join(__dirname, 'telas'))) {
    try { const r = await ler(olho, poe2, { arquivo: path.join(__dirname, 'telas', f), escala: 2 }); t += r.ms; k++; r.bruto.ms = r.ms; fs.writeFileSync(path.join(out, f.replace('.jpg', '.json')), JSON.stringify(r.bruto)); }
    catch (e) { console.log(f, 'ERRO', e.message); }
  }
  console.log('media', Math.round(t / k), 'ms por tela,', k, 'telas'); p.stdin.end();
})();
