const { lerTela } = require('../src/jogos/poe2/ler'), { linhas } = require('../src/nucleo/quadros'), fs = require('fs');
const d = process.argv[2], so = process.argv[3], cru = process.argv[4];
for (const f of fs.readdirSync(d)) {
  if (so && !f.includes(so)) continue; const j = JSON.parse(fs.readFileSync(d + '/' + f)); if (j.erro) { console.log(f, j.erro); continue; }
  if (cru) { for (const l of linhas(j.linhas)) console.log(String(l.x).padStart(5), String(l.y).padStart(4), String(l.w).padStart(4), String(l.h).padStart(3), 'f' + l.f, '[' + l.c + ']', l.t); }
  const r = lerTela(j), o = r.foco;
  console.log('##', f.replace('.json', '').padEnd(22), j.ms + 'ms', r.tela || '-', r.nivel || '', '|', o ? [o.tipo, o.categoria || '', o.raridade || '', o.nome, o.base || '', o.nivel ? 'nv' + o.nivel : '', o.dpsFisico ? 'dps' + o.dpsFisico.toFixed(0) : '', o.equipado ? 'EQUIPADO' : '', o.seguro ? '' : '(inseguro)'].filter(Boolean).join(' · ') : 'NADA', r.equipados.length ? '| equipados: ' + r.equipados.map(e => e.base).join(', ') : '');
  if (o && o.atributos) for (const a of o.atributos) console.log('      ', a.valores.join('/'), '|', a.pt, a.nota < 1 ? a.nota.toFixed(2) : '');
  if (r.habilidades) console.log('      hab:', r.habilidades.map(h => h.nome + ' ' + h.nivel).join(', '));
}
