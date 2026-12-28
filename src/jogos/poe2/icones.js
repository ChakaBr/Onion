// Memória de desenhos: qual gema é qual. Começa com os que já conheço e aprende os outros quando o jogador passa por eles.
// O desenho é o mesmo em todos os graus (I, II, III): o grau só é certo depois de passar pela gema naquela habilidade.
const EN = require('./encaixes'), BASE = require('./dados/icones.json');
const GRAU = /\s+(I{1,3}|IV|V)$/, familia = n => String(n || '').replace(GRAU, ''), LIMITE = .125;
const abre = i => { if (!i.s) Object.defineProperty(i, 's', { value: EN.abre(i.g), enumerable: false }); return i.s; };
function acha(sig, proprios) { let m = null; for (const i of [...(proprios || []), ...BASE]) { const d = EN.difere(abre(i), sig); if (!m || d < m.d - 1e-6) m = { d, i }; } return m && m.d < LIMITE ? { fam: m.i.fam, d: m.d } : null; }
// passou por uma gema encaixada: guarda o desenho com o nome (vale mais do que o que eu supunha)
function aprende(sig, nome, proprios) {
  const fam = familia(nome), igual = i => EN.difere(abre(i), sig) < LIMITE, i = proprios.findIndex(igual); if (i >= 0) { if (proprios[i].fam === fam) return false; proprios.splice(i, 1); } else if (BASE.some(b => b.fam === fam && igual(b))) return false;
  proprios.unshift({ fam, g: EN.guarda(sig) }); proprios.length = Math.min(proprios.length, 300); return true;
}
// põe nome nas gemas de cada habilidade da lista e acerta o que está marcado como encaixado
function sincroniza(r, eu, proprios, build) {
  if (!r.lista) return false; let mudou = false; const f = r.foco, postas = eu.postas || (eu.postas = {}), vistas = eu.encaixes || (eu.encaixes = {}), H = ((build || {}).habilidades || []), temGrau = x => GRAU.test(x);
  for (const h of r.lista) for (const e of h.encaixes) if (e.aqui && !e.vazio && f && f.tipo === 'gema' && f.suporte) { mudou = aprende(e.sig, f.nome, proprios) || mudou; e.certa = { nome: f.nome, en: f.en || null }; }
  for (const h of r.lista) {
    const k = h.nome && (h.en || h.nome), v = (k && vistas[k]) || [], b = h.en && H.find(x => x.en === h.en); // vistas: o que já li nesta habilidade, com o grau certo
    h.gemas = h.encaixes.map(e => { if (e.vazio) return { vazio: true }; if (e.certa) return { ...e.certa, fam: familia(e.certa.nome) }; const a = acha(e.sig, proprios); if (!a) return { nome: null }; const j = v.find(x => familia(x.nome) === a.fam); return j ? { ...j, fam: a.fam } : { nome: a.fam, fam: a.fam, semGrau: true }; });
    // a build pede esta gema e só existe um grau dela: o desenho já basta
    for (const g of h.gemas) if (g.semGrau) { const s = H.flatMap(x => x.suportes).find(s => familia(s.pt) === g.fam); if (s && !temGrau(s.pt)) { g.nome = s.pt; g.en = s.en; delete g.semGrau; } else if (s) g.deBuild = true; }
    if (!k) continue; const n = h.gemas.filter(g => g.nome && !g.vazio && !g.semGrau).map(g => ({ nome: g.nome, en: g.en || null })); if (JSON.stringify(n) !== JSON.stringify(v)) { vistas[k] = n; mudou = true; } if (!b) continue;
    const cheias = h.gemas.filter(g => !g.vazio), sabe = cheias.every(g => g.nome);
    for (const s of b.suportes) { const c = h.en + '|' + s.en, tem = cheias.some(g => !g.semGrau && g.en === s.en), talvez = cheias.some(g => g.semGrau && g.fam === familia(s.pt)); if (tem && !postas[c]) { postas[c] = 1; mudou = true; } else if (!tem && !talvez && sabe && postas[c]) { delete postas[c]; mudou = true; } }
  } if (f && f.linha) f.linha = r.lista.find(h => h.y === f.linha.y) || f.linha; return mudou;
}
module.exports = { sincroniza, aprende, acha, familia, LIMITE };
