// Memória de desenhos: qual gema é qual. Começa com os que já conheço e aprende os outros quando o jogador passa por eles.
// O desenho é o mesmo em todos os graus (I, II, III): o grau só é certo depois de passar pela gema naquela habilidade, uma vez.
const EN = require('./encaixes'), BASE = require('./dados/icones.json'), OFICIAIS = require('./dados/icones-oficiais.json');
const GRAU = /\s+(I{1,3}|IV|V)$/, familia = n => String(n || '').replace(GRAU, ''), LIMITE = .115, PARECE = .2, FOLGA = .04;
const abre = i => { if (!i.s) Object.defineProperty(i, 's', { value: EN.abre(i.g), enumerable: false }); return i.s; };
function acha(sig, proprios) {
  let m = null; for (const i of [...(proprios || []), ...BASE]) { const d = EN.difere(abre(i), sig); if (!m || d < m.d - 1e-6) m = { d, i }; } if (m && m.d < LIMITE) return { fam: m.i.fam, d: m.d };
  // nunca vista no jogo: compara com o desenho oficial da gema, e só responde quando nenhuma outra chega perto
  let a = null, b = 9; for (const i of OFICIAIS) { const d = EN.difere(abre(i), sig); if (!a || d < a.d) { if (a && a.i.fam !== i.fam) b = a.d; a = { d, i }; } else if (d < b && i.fam !== a.i.fam) b = d; } return a && a.d < PARECE && b - a.d >= FOLGA && !(m && m.d < a.d + .02 && m.i.fam !== a.i.fam) ? { fam: a.i.fam, d: a.d, parece: true } : null;
}
// passou por uma gema encaixada: guarda o desenho com o nome (vale mais do que o que eu supunha)
function aprende(sig, nome, proprios) {
  const fam = familia(nome), igual = i => EN.difere(abre(i), sig) < LIMITE; let m = false; for (let i = proprios.length - 1; i >= 0; i--) if (igual(proprios[i])) { if (proprios[i].fam === fam) return m; proprios.splice(i, 1); m = true; } if (BASE.some(b => b.fam === fam && igual(b))) return m;
  proprios.unshift({ fam, g: EN.guarda(sig) }); proprios.length = Math.min(proprios.length, 300); return true;
}
// O que já se sabe de cada habilidade fica guardado por encaixe, com o desenho visto ali. Uma leitura que falhou não apaga nada:
// a gema só sai da memória quando o encaixe mostra outro desenho, ou fica vazio, em duas leituras seguidas.
const MESMO = .15, VEZES = 2;
function lembra(v, e, k, proprios) { // v: memória da habilidade; e: o encaixe na tela agora
  const m = v[k], troca = () => { if (!m) return true; m.x = (m.x || 0) + 1; return m.x >= VEZES; };
  if (e.vazio) { if (m && troca()) v[k] = null; return { vazio: true }; }
  if (e.certa) { v[k] = { nome: e.certa.nome, en: e.certa.en, g: EN.guarda(e.sig) }; return { ...e.certa, fam: familia(e.certa.nome) }; }
  if (m && m.g && EN.difere(abre(m), e.sig) < MESMO) { delete m.x; return { nome: m.nome, en: m.en, fam: familia(m.nome) }; }
  const a = acha(e.sig, proprios); if (!a) { if (m && m.g && troca()) v[k] = null; return { nome: null }; }
  const j = v.findIndex(x => x && familia(x.nome) === a.fam); // a mesma gema mudou de encaixe, ou veio da memória antiga, que não tinha desenho
  if (j >= 0) { const x = { nome: v[j].nome, en: v[j].en, g: EN.guarda(e.sig) }; if (j !== k && v[j].g && m) return { nome: x.nome, en: x.en, fam: a.fam }; if (j !== k) v[j] = null; v[k] = x; return { nome: x.nome, en: x.en, fam: a.fam }; }
  if (m && troca()) v[k] = null; return { nome: a.fam, fam: a.fam, semGrau: true, ...(a.parece ? { parece: true } : {}) };
}
// Aparar e Golpe com Espadas aparecem duas ou três vezes na lista, uma por conjunto de armas, e rolar a lista troca qual vem primeiro.
// Nelas a memória é pelo desenho, sem ligar para o encaixe, e encaixe vazio não apaga nada.
function lembraSolta(v, e, proprios) {
  if (e.vazio) return { vazio: true }; const igual = x => x && x.g && EN.difere(abre(x), e.sig) < MESMO;
  if (e.certa) { const f = familia(e.certa.nome); for (let i = v.length - 1; i >= 0; i--) if (!v[i] || familia(v[i].nome) === f || igual(v[i])) v.splice(i, 1); v.push({ nome: e.certa.nome, en: e.certa.en, g: EN.guarda(e.sig) }); if (v.length > 12) v.shift(); return { ...e.certa, fam: f }; }
  const m = v.find(igual); if (m) return { nome: m.nome, en: m.en, fam: familia(m.nome) }; const a = acha(e.sig, proprios); if (!a) return { nome: null };
  const j = v.find(x => x && familia(x.nome) === a.fam); return j ? { nome: j.nome, en: j.en, fam: a.fam } : { nome: a.fam, fam: a.fam, semGrau: true, ...(a.parece ? { parece: true } : {}) };
}
// o Windows às vezes lê o nome da habilidade cortado ("Arauto Sang") ou com letra trocada: vale a da build que mais se parece
const { chave, semelhanca } = require('../../nucleo/texto');
function deQuem(h, H) { if (h.en || !h.nome || chave(h.nome).length < 5) return h.en || null; const n = chave(h.nome), l = H.map(x => { const p = chave(x.pt); return [n.length >= 7 && p.startsWith(n) ? 1 : semelhanca(p, n), x.en]; }).sort((a, b) => b[0] - a[0]); return l[0] && l[0][0] >= .62 && (!l[1] || l[0][0] - l[1][0] >= .15) ? l[0][1] : null; }
// põe nome nas gemas de cada habilidade da lista e acerta o que está marcado como encaixado
function sincroniza(r, eu, proprios, build) {
  if (!r.lista) return false; let mudou = false; const f = r.foco, postas = eu.postas || (eu.postas = {}), vistas = eu.encaixes || (eu.encaixes = {}), H = ((build || {}).habilidades || []), temGrau = x => GRAU.test(x), usadas = new Set(r.lista.map(h => h.en).filter(Boolean));
  const fixa = en => en === 'Parry' || !!(H.find(x => x.en === en) || {}).fixa, solta = h => !h.en || fixa(h.en);
  for (const h of r.lista) if (!h.en) { const en = deQuem(h, H); if (en && (!usadas.has(en) || fixa(en))) { h.en = en; h.nome = H.find(x => x.en === en).pt; usadas.add(en); if (f && f.linhaDela === h && f.em) { f.em.en = en; f.em.nome = h.nome; } } }
  for (const h of r.lista) for (const e of h.encaixes) if (e.aqui && !e.vazio && f && f.tipo === 'gema' && f.suporte) { mudou = aprende(e.sig, f.nome, proprios) || mudou; e.certa = { nome: f.nome, en: f.en || null }; }
  const vez = {}; for (const h of r.lista) {
    const n1 = h.nome && (h.en || h.nome), n = n1 ? (vez[n1] = (vez[n1] || 0) + 1) : 0, so = !!n1 && solta(h), k = n > 1 && !so ? n1 + '#' + n : n1, b = h.en && H.find(x => x.en === h.en), v = (k && vistas[k]) || [], antes = JSON.stringify(v); h.gemas = h.encaixes.map((e, i) => (so ? lembraSolta(v, e, proprios) : lembra(v, e, i, proprios)));
    // a build pede esta gema e só existe um grau dela: o desenho já basta
    for (const g of h.gemas) if (g.semGrau) { const s = H.flatMap(x => x.suportes).find(s => familia(s.pt) === g.fam); const aqui = ((b || {}).suportes || []).find(s => familia(s.pt) === g.fam);
      // a build pede o grau I nesta habilidade: qualquer grau da mesma gema já serve, então não precisa passar por cima
      if (aqui && / I$/.test(aqui.pt) && !g.parece) { g.nome = aqui.pt; g.en = aqui.en; delete g.semGrau; const i = h.gemas.indexOf(g); if (!so && !v[i]) { while (v.length < i) v.push(null); v[i] = { nome: g.nome, en: g.en, g: EN.guarda(h.encaixes[i].sig) }; } } else if (s && !temGrau(s.pt) && !g.parece) { g.nome = s.pt; g.en = s.en; delete g.semGrau; } else if (s) g.deBuild = true; }
    if (!k) continue; while (v.length && !v.at(-1)) v.pop(); if (JSON.stringify(v) !== antes) { if (v.length) vistas[k] = v; else delete vistas[k]; mudou = true; } if (!b) continue;
    const cheias = h.gemas.filter(g => !g.vazio), sabe = cheias.every(g => g.nome);
    for (const s of b.suportes) { const c = h.en + '|' + s.en, tem = cheias.some(g => !g.semGrau && g.en === s.en), talvez = cheias.some(g => g.semGrau && g.fam === familia(s.pt)); if (tem && !postas[c]) { postas[c] = 1; mudou = true; } else if (!tem && !talvez && sabe && !so && postas[c]) { delete postas[c]; mudou = true; } }
  } if (f && f.linha) f.linha = r.lista.find(h => h.y === f.linha.y) || f.linha; return mudou;
}
module.exports = { sincroniza, aprende, acha, familia, LIMITE };
