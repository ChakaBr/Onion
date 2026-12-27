// Finge ser o onion-olho.exe fora do Windows: devolve leituras gravadas em um Windows de verdade.
const fs = require('fs'), path = require('path'), rl = require('readline'), D = path.join(__dirname, 'leituras'); const diz = o => process.stdout.write(JSON.stringify(o) + '\n');
diz({ ev: 'pronto', idiomas: ['pt-BR'] }); let id = 0;
rl.createInterface({ input: process.stdin }).on('line', l => { const p = JSON.parse(l); id = p.id; const atual = () => { try { return fs.readFileSync(process.env.ONION_TELA, 'utf8').trim(); } catch { return 'jogo'; } };
  if (p.cmd === 'janela') diz({ id, achou: true, frente: true, x: 0, y: 0, w: 1456, h: 819 }); else if (p.cmd === 'ler') { const i = fs.readdirSync(D)[0]; diz({ ...JSON.parse(fs.readFileSync(path.join(D, i, atual() + '.json'))), id, x: 0, y: 0 }); } else if (p.cmd === 'reler') diz({ id, erro: 'sem releitura' }); else if (id) diz({ id, ok: true });
}).on('close', () => process.exit(0));
