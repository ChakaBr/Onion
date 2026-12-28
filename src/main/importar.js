// Transforma um link em build. Ordem: guia estruturado (Mobalytics), arquivo .build, código do Path of Building
// e, por último, o texto da página comparado com os nomes das gemas do jogo. No YouTube, segue o guia da descrição.
const zlib = require('zlib'), AR = require('../jogos/poe2/dados/arvore.json'), GE = require('../jogos/poe2/dados/gemas.json'), pl = require('../jogos/poe2/planejador'), JO = require('../jogos/poe2/joias');
const slug = s => String(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), POR_SLUG = new Map(Object.keys(GE).map(n => [slug(n), n]));
const gemaDe = s => { s = slug(s || ''); return POR_SLUG.get(s) || POR_SLUG.get(s.replace(/-\d$/, '')) || null; };
const VIZ = (() => { const m = new Map(); for (const [a, b] of AR.lig) { if (!m.has(a)) m.set(a, []); if (!m.has(b)) m.set(b, []); m.get(a).push(b); m.get(b).push(a); } return m; })();

// roda dentro da página aberta em uma janela escondida
const NA_PAGINA = `(() => {
  const S = window.__PRELOADED_STATE__, saida = { titulo: document.title, url: location.href, etapas: [], textos: [], links: [] }; let doc = null; const visto = new Set();
  (function v(o, d) { if (doc || !o || typeof o !== 'object' || d > 14 || visto.has(o)) return; visto.add(o); if (o.data && o.data.buildVariants && Array.isArray(o.data.buildVariants.values)) { doc = o; return; } for (const k of Object.keys(o)) v(o[k], d + 1); })(S, 0);
  if (doc) {
    const nomes = {}; JSON.stringify(doc.content, (k, v) => { if (v && Array.isArray(v.childrenVariants)) for (const c of v.childrenVariants) nomes[c.id] = c.title; return v; });
    saida.nome = doc.data.name; saida.autor = (doc.author || {}).name || ''; saida.classes = ((doc.tags || {}).data || []).map(t => t.name);
    const nos = t => ((t || {}).selectedSlugs || []).map(s => +String(s).replace('node-', '')).filter(Boolean);
    saida.etapas = doc.data.buildVariants.values.map((v, i) => { const p = v.passiveTree || {}; return { titulo: nomes[v.id] || 'Etapa ' + (i + 1),
      gemas: (((v.skillGems || {}).gems) || []).map(g => ({ nome: (g.activeSkill || {}).name, slug: (g.activeSkill || {}).gemSlug, conjunto: +g.weaponSet || 0, suportes: (g.subSkills || []).map(s => s.gemSlug) })),
      geral: nos(p.mainTree), c1: nos(p.set1Tree), c2: nos(p.set2Tree), c3: nos(p.set3Tree), atrib: Object.fromEntries((p.attributeNodes || []).map(a => [String(a.nodeSlug).replace('node-', ''), a.attribute])),
      itens: Object.entries(v.equipment || {}).flatMap(([k, e]) => { const l = []; (function a(o, d) { if (!o || typeof o !== 'object' || d > 5 || l.length > 5) return; if (o.name && o.itemClassSlug) { l.push([k, o.name, o.itemClassSlug]); return; } for (const q of Object.keys(o)) a(o[q], d + 1); })(e, 0); return l; }) }; });
    return saida;
  }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode()) && saida.textos.length < 8000) { if (n.nodeType === 3) { if (n.parentElement && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName)) continue; const t = n.textContent.trim(); if (t) saida.textos.push(t.slice(0, 300)); } else for (const a of ['alt', 'title', 'aria-label']) { const t = n.getAttribute(a); if (t) saida.textos.push(t.slice(0, 120)); } }
  saida.links = [...document.querySelectorAll('a[href]')].map(a => a.href).slice(0, 600); return saida;
})()`;

const nomeDoPt = porEn => en => ({ en, pt: (porEn.get(en) || [en])[0] });
const LETRA = { str: 'F', dex: 'D', int: 'I', strength: 'F', dexterity: 'D', intelligence: 'I' };

function ordem(etapas, fim, classe) { // põe as bolinhas em ordem de pegar, sempre ligadas ao que já foi pego
  const ini = (AR.inicios[classe] || {}).id, F = new Set(fim.geral), C = [null, new Set(fim.c1), new Set(fim.c2), new Set(fim.c3)], tem = new Set(ini ? [ini] : []), ct = [null, new Set(), new Set(), new Set()], seq = [], paradas = [];
  const perto = (id, s) => !ini || (VIZ.get(id) || []).some(v => tem.has(v) || (s && s.has(v))), at = id => LETRA[String((fim.atrib || {})[id] || '').toLowerCase()] || '';
  const rodar = lista => { let f = lista.filter(id => F.has(id) && !tem.has(id) && AR.nos[id]), ult = null; while (f.length) { let c = f.filter(id => perto(id)); if (!c.length) break; const p = (ult && c.find(id => (VIZ.get(ult) || []).includes(id))) || c[0]; tem.add(p); seq.push([p, 0, at(p)]); paradas.push([seq.length]); ult = p; f = f.filter(x => x !== p); } };
  const conj = listas => { const fila = [1, 2, 3].map(k => { const o = [], tenho = new Set(ct[k]); let f = listas[k].filter(id => C[k].has(id) && !tenho.has(id) && !tem.has(id) && AR.nos[id]); while (f.length) { const c = f.find(id => (VIZ.get(id) || []).some(v => tem.has(v) || tenho.has(v))); if (!c) break; tenho.add(c); o.push(c); f = f.filter(x => x !== c); } return o; }); const n = Math.max(...fila.map(x => x.length)); for (let i = 0; i < n; i++) { const g = []; fila.forEach((l, j) => { if (l[i]) { ct[j + 1].add(l[i]); seq.push([l[i], j + 1, at(l[i])]); g.push(seq.length); } }); if (g.length) paradas.push(g); } };
  for (const e of [...etapas, fim]) { rodar(e.geral); conj([null, e.c1, e.c2, e.c3]); }
  const soltas = [...F].filter(id => !tem.has(id) && AR.nos[id]); for (const id of soltas) { seq.push([id, 0, at(id)]); paradas.push([seq.length]); }
  return { base: ini ? [ini] : [], feitas: {}, seq, paradas, soltas: soltas.length };
}
const CLASSE_PT = { Ranger: 'Patrulheira', Huntress: 'Caçadora', Warrior: 'Guerreiro', Duelist: 'Duelista', Mercenary: 'Mercenário', Druid: 'Druida', Witch: 'Bruxa', Sorceress: 'Feiticeira', Shadow: 'Sombra', Monk: 'Monge' };

// uma habilidade por nome. Se o guia lista duas vezes, vale a que tem mais gemas
function semRepetir(l) { const m = new Map(); for (const h of l) { const a = m.get(h.en); if (!a) m.set(h.en, h); else if (h.suportes.length > a.suportes.length) m.set(h.en, { ...h, conjunto: h.conjunto || a.conjunto, botao: h.botao || a.botao }); } return [...m.values()]; }
const SEM_GEMA = { 'Raise Shield': 'Erguer Escudo', 'Blood of the Arena': 'Sangue da Arena', Parry: 'Aparar' }; // vêm da arma, da ascendência ou de um item
// Junta as habilidades de todas as etapas do guia: as da etapa escolhida valem agora, as outras dizem de quando são. Cada uma leva as gemas dela.
function deTodasAsEtapas(etapas, i, N) {
  const nome = en => ({ ...N(en), ...(SEM_GEMA[en] ? { pt: SEM_GEMA[en] } : {}) }), E = etapas.map(e => semRepetir(e.gemas.map(g => ({ en: gemaDe(g.nome) || gemaDe(g.slug), conjunto: g.conjunto, suportes: [...new Set(g.suportes.map(gemaDe).filter(Boolean))] })).filter(h => h.en && GE[h.en][1] !== 'support'))), tit = k => etapas[k].titulo;
  const onde = ks => (ks.length === 1 ? tit(ks[0]) : ks.at(-1) - ks[0] === ks.length - 1 ? `${tit(ks[0])} a ${tit(ks.at(-1))}` : ks.map(tit).join(', ')), usa = en => E.map((l, k) => (l.some(h => h.en === en) ? k : -1)).filter(k => k >= 0), pega = (k, en) => E[k].find(h => h.en === en);
  const todas = [...new Set([...E[i].map(h => h.en), ...E.map((l, k) => [Math.abs(k - i) + (k < i ? .5 : 0), l]).sort((a, b) => a[0] - b[0]).flatMap(x => x[1].map(h => h.en))])], out = [];
  for (const en of todas) {
    const ks = usa(en), perto = [...ks].sort((a, b) => Math.abs(a - i) - Math.abs(b - i) || b - a), com = perto.find(k => pega(k, en).suportes.length), base = pega(perto[0], en), sup = com == null ? [] : pega(com, en).suportes, h = { ...nome(en), botao: '', conjunto: base.conjunto, suportes: sup.map(N) };
    if (!ks.includes(i)) { const vem = ks.filter(k => k > i); if (vem.length) h.quando = `A partir da etapa ${tit(vem[0])}`; else { h.antes = true; h.etapa = onde(ks); h.quando = `${ks.length > 1 ? 'Nas etapas' : 'Na etapa'} ${onde(ks)}`; } }
    if (sup.length && com !== perto[0]) h.gemasDe = tit(com); if (!sup.length) h.semReforco = true;
    // gemas que o guia usa nela em outras etapas: servem enquanto as da etapa escolhida não chegam
    const outras = new Map(); for (const k of ks) for (const s of pega(k, en).suportes) if (!sup.includes(s)) outras.set(s, [...(outras.get(s) || []), k]); if (outras.size) h.outras = [...outras].map(([s, l]) => ({ ...N(s), etapa: onde(l), ...(l.every(k => k > i) ? { depois: true } : {}) }));
    if (SEM_GEMA[en] || !N(en).pt || N(en).pt === en) h.fixa = true; out.push(h);
  }
  return out;
}
function doGuia(p, qual, porEn) {
  const N = nomeDoPt(porEn), i = qual == null || !p.etapas[qual] ? p.etapas.length - 1 : qual, fim = p.etapas[i], classe = Object.keys(AR.inicios).find(c => (p.classes || []).includes(c)) || '', asc = classe && AR.inicios[classe].asc.findIndex(a => (p.classes || []).includes(a));
  const habilidades = deTodasAsEtapas(p.etapas, i, N);
  const perdidas = [...new Set(fim.gemas.flatMap(g => [...(g.nome || g.slug) && !(gemaDe(g.nome) || gemaDe(g.slug)) ? [g.nome || g.slug] : [], ...g.suportes.filter(x => x && !gemaDe(x))]))];
  const ps = fim.geral.length ? ordem(p.etapas.slice(0, i), fim, classe) : null;
  return { nome: p.nome || p.titulo, autor: p.autor, classe: CLASSE_PT[classe] || classe, codigoAscendencia: asc >= 0 && classe ? AR.inicios[classe].cod[asc] : '', habilidades, passivas: ps, etapas: p.etapas.map(e => e.titulo), etapa: i, perdidas, texto: JSON.stringify(fim.gemas) + ' ' + fim.itens.map(x => x.join(' ')).join(' ') };
}
function doTexto(textos, porEn, nome) { // página comum: nome de habilidade seguido dos nomes dos reforços dela
  const N = nomeDoPt(porEn), hs = []; let h = null; const nomes = Object.keys(GE), curto = t => t.length < 60 && gemaDe(t);
  for (const t of textos) { const en = curto(t); if (!en) continue; if (GE[en][1] === 'support') { if (h && !h.suportes.some(s => s.en === en) && h.suportes.length < 5) h.suportes.push(N(en)); } else { h = hs.find(x => x.en === en); if (!h) hs.push(h = { ...N(en), botao: '', conjunto: 0, suportes: [] }); } }
  const boas = hs.filter(x => x.suportes.length); return { nome, autor: '', habilidades: boas.length ? boas : hs.slice(0, 12), passivas: null, texto: textos.join(' ').slice(0, 40000), nomes: nomes.length };
}
function doPob(codigo, porEn) {
  const b = Buffer.from(codigo.trim().replace(/-/g, '+').replace(/_/g, '/'), 'base64'); let x; try { x = zlib.inflateSync(b, { maxOutputLength: 3e7 }).toString('utf8'); } catch { throw new Error('O código do Path of Building não abriu. Copie de novo, inteiro.'); }
  if (!/<PathOfBuilding/.test(x)) throw new Error('Este código não é do Path of Building.'); const N = nomeDoPt(porEn), atr = (t, k) => ((t.match(new RegExp(`\\b${k}="([^"]*)"`)) || [])[1] || '').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/&#39;/g, "'"), habilidades = [];
  for (const s of x.match(/<Skill\b[\s\S]*?<\/Skill>/g) || []) { const gs = (s.match(/<Gem\b[^>]*>/g) || []).map(g => gemaDe(atr(g, 'nameSpec'))).filter(Boolean), a = gs.find(g => GE[g][1] !== 'support'); if (a) habilidades.push({ ...N(a), botao: '', conjunto: 0, suportes: [...new Set(gs.filter(g => GE[g][1] === 'support'))].map(N) }); }
  const bd = (x.match(/<Build\b[^>]*>/) || [''])[0], spec = (x.match(/<Spec\b[\s\S]*?(?:<\/Spec>|\/>)/g) || []).pop() || '', lista = s => s.split(',').map(Number).filter(n => AR.nos[n]), classe = atr(bd, 'className'), W = k => lista(((spec.match(new RegExp(`<WeaponSet${k}\\b[^>]*>`)) || [''])[0].match(/nodes="([^"]*)"/) || ['', ''])[1]);
  const c1 = W(1), c2 = W(2), c3 = W(3), cs = new Set([...c1, ...c2, ...c3]), geral = lista(atr(spec, 'nodes')).filter(n => !cs.has(n)), fim = { geral, c1, c2, c3, atrib: {} };
  return { nome: 'Build do Path of Building' + (atr(bd, 'ascendClassName') ? ': ' + atr(bd, 'ascendClassName') : ''), autor: '', classe: CLASSE_PT[classe] || classe, habilidades: semRepetir(habilidades), passivas: geral.length ? ordem([], fim, classe) : null, texto: x.slice(0, 60000) };
}

function completar(r, link, modelo) { // junta as regras de item: aproveita as da build de exemplo quando o dano é físico
  const t = (r.texto || '').toLowerCase(), c = p => (t.match(p) || []).length, fis = c(/physical|bleed|brutality|heft|impale|sword|mace|axe/g), mag = c(/spell|cast speed|wand|staff|energy shield/g), agora = r.habilidades.filter(h => !h.quando), ataques = agora.filter(h => (GE[h.en] || [])[3]).length, tipo = ataques >= 2 ? 'ataque' : mag > fis || (!ataques && agora.length) ? 'magia' : 'ataque';
  const ARMAS = [['two hand sword|two-hand-sword|two-handed sword|greatsword', 'Two Hand Sword', 'Espada de duas mãos', 'Two Hand Swords'], ['one hand sword|one-hand-sword', 'One Hand Sword', 'Espada de uma mão', 'One Hand Swords'], ['quarterstaff|warstaff', 'Warstaff', 'Bastão', 'Quarterstaves'], ['two hand mace|two-hand-mace', 'Two Hand Mace', 'Maça de duas mãos', 'Two Hand Maces'], ['one hand mace|one-hand-mace', 'One Hand Mace', 'Maça de uma mão', 'One Hand Maces'], ['spear', 'Spear', 'Lança', 'Spears'], ['crossbow', 'Crossbow', 'Besta', 'Crossbows'], ['\\bbow\\b', 'Bow', 'Arco', 'Bows'], ['wand', 'Wand', 'Varinha', 'Wands'], ['\\bstaff\\b|staves', 'Staff', 'Cajado', 'Staves'], ['dagger', 'Dagger', 'Adaga', 'Daggers'], ['talisman', 'Talisman', 'Talismã', 'Talismans'], ['sceptre', 'Sceptre', 'Cetro', 'Sceptres']];
  // cada habilidade diz com que arma funciona: isso vale mais que o texto da página
  const votos = {}; for (const h of agora) for (const w of String((GE[h.en] || [])[3] || '').replace('Dual Swords', 'One Hand Sword, Two Hand Sword').replace('Quarterstaff', 'Warstaff').split(/, | or /)) if (ARMAS.some(x => x[1] === w)) votos[w] = (votos[w] || 0) + 1; const mv = Math.max(0, ...Object.values(votos)), conta = x => c(new RegExp(x[0], 'g')); let cand = ARMAS.filter(x => votos[x[1]] === mv && mv > 0); if (cand.length > 1) { const mt = Math.max(...cand.map(conta)); if (mt > 0) cand = cand.filter(x => conta(x) === mt); } const melhorTexto = ARMAS.map(x => [conta(x), x]).sort((x, y) => y[0] - x[0])[0], armas = cand.length ? cand : melhorTexto[0] ? [melhorTexto[1]] : []
;
  // a build de exemplo empresta só a forma: atributo, dano e defesa saem da classe, das armas e do texto deste guia
  const eq = JSON.parse(JSON.stringify(modelo.equipamento)); delete eq.arma; const { defesa, atributos, ...fm } = modelo.filtro || {}, filtro = { ...fm, armas: [], joias: [], patuas: [] };
  const ELEM = [['Fire', c(/fire|flame|burn|ignite|magma|volcan|infern/g)], ['Cold', c(/cold|ice|frost|freez|glaci|arctic|chill/g)], ['Lightning', c(/lightning|shock|storm|spark|thunder/g)], ['Chaos', c(/chaos|poison|wither|contagion|toxic/g)]].sort((x, y) => y[1] - x[1]), nf = c(/physical|bleed|brutality|heft|impale|lacerat|armour break/g), elem = ELEM[0][1] > nf ? ELEM.filter(e => e[1] >= ELEM[0][1] * .5 && e[1]).map(e => e[0]) : [], lac = c(/minion|skeletal|spectre|zombie|summon|companion/g) >= 4;
  const FDI = { Guerreiro: [.9, .3, .3], Duelista: [.9, .9, .5], Mercenário: [.9, .9, .5], Patrulheira: [.3, .9, .3], Caçadora: [.5, .9, .3], Druida: [.9, .3, .9], Bruxa: [.3, .3, .9], Feiticeira: [.3, .3, .9], Sombra: [.3, .9, .9], Monge: [.3, .9, .9] }[r.classe] || [.7, .7, .7], tiro = armas.length && armas.every(a => /Bow|Crossbow/.test(a[1]));
  for (const k of ['anel', 'amuleto', 'cinto', 'botas', 'luvas', 'elmo', 'peitoral']) if (eq[k]) {
    const p = eq[k].pesos; ['Strength', 'Dexterity', 'Intelligence'].forEach((n, i) => (p[`# to ${n}`] = FDI[i])); if (tipo === 'ataque' && elem.length) { if (p['Adds # to # Physical Damage to Attacks']) { p['Adds # to # Physical Damage to Attacks'] = 1; for (const e of elem) if (e !== 'Chaos') p[`Adds # to # ${e} damage to Attacks`] = 2.5; } }
    if (tiro && p['# to Level of all Melee Skills']) { delete p['# to Level of all Melee Skills']; if (k === 'amuleto') p['# to Level of all Projectile Skills'] = 45; } if (lac && /amuleto|elmo/.test(k)) p['# to Level of all Minion Skills'] = 45; if (elem.includes('Fire') || elem.includes('Cold') || elem.includes('Lightning') || elem.includes('Chaos')) if (k === 'anel') for (const e of elem) p[`#% increased ${e} Damage`] = 1;
  }
  if (tipo === 'ataque' && armas.length) { const tot = elem.length > 0 && !elem.every(e => e === 'Chaos'); eq.arma = { titulo: armas.map(a => a[2]).join(' ou ').replace(/^(.)(.*)$/, (_, p, q) => p + q.toLowerCase()), classes: armas.map(a => a[1]), principal: tot ? 'dps_total' : 'dps_fisico', nota: tot ? 'Comparo pelo dano total por segundo.' : 'Comparo pelo dano físico por segundo.' }; }
  if (tipo === 'magia') { const magas = ARMAS.filter(x => /Wand|Staff|Sceptre/.test(x[1]) && x[1] !== 'Warstaff' && conta(x) > 0), W = magas.length ? magas : ARMAS.filter(x => /^(Wand|Staff)$/.test(x[1]));
    armas.length = 0; armas.push(...W); eq.arma = { titulo: W.map(a => a[2]).join(' ou ').replace(/^(.)(.*)$/, (_, p, q) => p + q.toLowerCase()), classes: W.map(a => a[1]), pesos: { '#% more Spell Damage': 3, '#% increased Spell Damage': 1.2, '#% increased Cast Speed': 3, '# to Level of all Spell Skills': 45, '#% increased Critical Hit Chance for Spells': .4, '# to maximum Mana': .3, '# to Intelligence': .5, ...Object.fromEntries(elem.map(e => [`# to Level of all ${e} Spell Skills`, 40])), ...(lac ? { '# to Level of all Minion Skills': 45, 'Minions deal #% increased Damage': 1.2 } : {}) } };
    for (const k of ['anel', 'amuleto', 'luvas', 'elmo', 'peitoral', 'botas', 'cinto']) if (eq[k]) { const p = eq[k].pesos; delete p['Adds # to # Physical Damage to Attacks']; delete p['# to Level of all Melee Skills']; delete p['#% increased Attack Speed']; delete p['# to Accuracy Rating']; Object.assign(p, { '#% increased Cast Speed': 4, '#% increased Spell Damage': 1.6, '# to maximum Energy Shield': .8, '# to maximum Mana': .5 }); if (k === 'amuleto') p['# to Level of all Spell Skills'] = 45; } }
  filtro.armas = armas.map(a => a[3]); { const x = { ...r, equipamento: eq, filtro }; eq.joia = JO.regra(x, { sangra: c(/bleed|haemorrh/g) >= 3, veneno: c(/poison/g) >= 3 }); filtro.joias = JO.bases(x); } // as joias da build de exemplo são de sangramento
  const falta = []; if (!r.passivas) falta.push('A página não trouxe a árvore de passivas.'); if (!r.habilidades.length) falta.push('Não achei as habilidades.'); if (!eq.arma) falta.push('Não descobri a arma da build: espadas, arcos e afins ficam como NÃO SEI.'); if (r.perdidas && r.perdidas.length) falta.push('Gemas do guia que não existem mais com este nome no jogo: ' + r.perdidas.slice(0, 8).join(', ') + '.'); falta.push('Os pesos dos atributos são os padrões do Onion.');
  const mudas = r.habilidades.filter(h => !h.suportes.length && !h.fixa && !h.antes).map(h => h.pt); if (mudas.length) falta.push(`O guia não diz gema de reforço para: ${mudas.slice(0, 10).join(', ')}.`); const { texto, nomes, perdidas, ...b } = r; return { id: 'minha-' + slug(b.nome).slice(0, 50) + '-' + Date.now().toString(36), jogo: 'poe2', versao: 2, minha: true, ...b, links: { ...(b.links || {}), [/youtu/.test(link) ? 'video' : 'guia']: link, ...(r.guiaAchado ? { guia: r.guiaAchado } : {}) }, equipamento: eq, filtro, transicao: [], jogada: [], falta };
}

async function importar(entrada, { abrirPagina, buscar = fetch, porEn, modelo, etapa, fundo = 0 }) {
  const e = String(entrada || '').trim(); if (!e) throw new Error('Copie um link antes de colar.');
  if (/^\{/.test(e)) return completar(pl.importar(JSON.parse(e), porEn), '', modelo);
  if (!/^https?:\/\//i.test(e)) { if (/^[A-Za-z0-9+/_=-]{200,}$/.test(e)) return completar(doPob(e, porEn), '', modelo); const t = doTexto(e.split(/[\n\t]+/).map(x => x.trim()).filter(Boolean), porEn, (e.split('\n')[0] || 'Build copiada').trim().slice(0, 70)); if (t.habilidades.length >= 2) return completar(t, '', modelo); throw new Error('Isto não parece um link. Copie o endereço completo do guia ou do vídeo.'); }
  const u = new URL(e), texto = async x => { const r = await buscar(x, { headers: { 'User-Agent': 'Mozilla/5.0 Onion' } }); if (!r.ok) throw new Error(`O site respondeu ${r.status}.`); return r.text(); };
  if (/(^|\.)pobb\.in$/.test(u.hostname)) return completar(doPob(await texto('https://pobb.in' + u.pathname.replace(/\/raw$/, '') + '/raw'), porEn), e, modelo);
  if (/(^|\.)pastebin\.com$/.test(u.hostname)) return completar(doPob(await texto('https://pastebin.com/raw/' + u.pathname.split('/').pop()), porEn), e, modelo);
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(u.hostname)) {
    if (fundo) throw new Error('O link do vídeo leva a outro vídeo. Copie o link do guia.'); const id = u.searchParams.get('v') || u.pathname.split('/').pop(), yt = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id) + '&hl=pt', h = await texto(yt).catch(() => ''), d = h.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/), pg = d ? null : await abrirPagina(yt, `(() => { const v = (window.ytInitialPlayerResponse || {}).videoDetails || {}; return { titulo: v.title, desc: v.shortDescription || '', textos: v.title ? Array(300).fill('') : [] }; })()`).catch(() => null), desc = d ? JSON.parse('"' + d[1] + '"') : (pg && pg.desc) || '', tit = (h.match(/<title>(.*?)( - YouTube)?<\/title>/) || [])[1] || (pg && pg.titulo);
    const links = [...new Set(desc.match(/https?:\/\/[^\s)>\]]+/g) || [])], boa = links.filter(l => /mobalytics\.gg|maxroll\.gg|pobb\.in|poe\.ninja|pastebin\.com|poe2db|poe-vault|game8/i.test(l)).sort((a, b) => /mobalytics/.test(b) - /mobalytics/.test(a));
    for (const l of boa) { try { const r = await importar(l, { abrirPagina, buscar, porEn, modelo, etapa, fundo: 1 }); if (r.habilidades.length) { r.links = { ...r.links, video: e, guia: l }; return r; } } catch {} }
    throw new Error(desc ? `O vídeo "${tit || id}" não traz um guia que eu consiga ler na descrição. Procure o guia da build (Mobalytics, Maxroll ou pobb.in) e cole o link dele.` : 'O YouTube não me entregou a descrição do vídeo. Cole o link do guia da build.');
  }
  const p = await abrirPagina(e, NA_PAGINA); if (p.etapas && p.etapas.length) return completar(doGuia(p, etapa, porEn), e, modelo);
  const pob = (p.links || []).find(l => /pobb\.in\/\w+/.test(l)); if (pob) { try { return completar({ ...doPob(await texto(pob.replace(/\/raw$/, '') + '/raw'), porEn), nome: p.titulo }, e, modelo); } catch {} }
  const r = doTexto(p.textos || [], porEn, p.titulo || u.hostname); if (!r.habilidades.length) throw new Error((p.textos || []).length < 40 ? 'O site não liberou a página. Abra o guia no navegador, copie a página inteira (Ctrl+A e Ctrl+C) e aperte Colar link de novo.' : 'Abri a página, mas não achei nomes de habilidades do Path of Exile 2 nela.'); return completar(r, e, modelo);
}
module.exports = { importar, doGuia, deTodasAsEtapas, doPob, doTexto, ordem, gemaDe, NA_PAGINA };
