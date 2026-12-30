// Onion: roda uma camada acima do jogo. Só olha e informa: nunca clica, nunca gasta ponto, nunca vende.
const { app, BrowserWindow, Tray, Menu, screen, globalShortcut, ipcMain, shell, clipboard, nativeImage, net, dialog } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
const TESTE = process.env.ONION_TESTE || '', RAIZ = path.join(__dirname, '..', '..'); if (process.env.ONION_PASTA) app.setPath('userData', process.env.ONION_PASTA);
const Olho = require('./olho'), Estado = require('./estado'), Builds = require('./builds'), Registro = require('./registro'), Precos = require('./precos'), COPIA = require('./copia'), jogos = require('../jogos'), { ler } = require('../nucleo/leitura'), contexto = require('../nucleo/contexto'), { chave, semelhanca } = require('../nucleo/texto'), { Botoes, B, nome: nomeBotoes } = require('../nucleo/botoes');
if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); app.setAppUserModelId('br.com.chaka.onion'); app.setName('Onion');

let E, builds, olho, registro, precos, painel, aviso, bandeja, atual = { jogo: null, build: null }, sessao = { itens: [], conferidas: {}, conferidaEm: 0 }, lendo = false, continuo = null, janelaJogo = null, status = { olho: 'abrindo', controle: false, jogo: false, tela: '', atualizacao: '', aviso: '' };
const D = () => E.d, eu = () => E.eu(atual.build), exeOlho = () => (TESTE && process.env.ONION_OLHO && !app.isPackaged ? [process.env.ONION_OLHO] : process.platform === 'win32' ? [path.join(app.isPackaged ? process.resourcesPath : RAIZ, 'olho', app.isPackaged ? '' : 'bin/saida', 'onion-olho.exe')] : [process.execPath, [path.join(RAIZ, 'testes', 'olho-falso.js')]]);

function escolhe() { // jogo e build ativos
  const j = jogos.jogo(D().jogo, D().jogos) || jogos.jogo('poe2'); atual.jogo = j; const l = builds.de(j.info.id); atual.build = builds.pega(D().build[j.info.id]) || l[0] || null; if (atual.build && atual.build.jogo !== j.info.id) atual.build = l[0] || null;
  sessao.itens = []; sessao.conferidas = {}; clearInterval(continuo); continuo = null; if (j.info.leitura.continua) continuo = setInterval(() => olhar('continuo'), 900); if (aviso) aviso.setContentProtection(!!j.info.leitura.continua && !TESTE);
}
const proc = () => (TESTE ? { processo: '', titulo: atual.jogo.info.titulo } : { processo: atual.jogo.info.processo, titulo: atual.jogo.info.processo ? '' : atual.jogo.info.titulo });

// ---------- a leitura: um aperto, uma foto ----------
async function olhar(origem) {
  if (lendo) return; lendo = true; const cont = origem === 'continuo';
  try {
    const j = await olho.pede({ cmd: 'janela', ...proc() }); if (j.erro) { if (!cont) mostra({ tipo: 'recado', titulo: 'O leitor de tela ainda está abrindo', texto: 'Aperte de novo em alguns segundos.' }); return; }
    acompanhaJogo(j); if (!j.achou) { if (!cont) mostra({ tipo: 'recado', titulo: 'Não achei o jogo aberto', texto: `Abra o ${atual.jogo.info.nome} e aperte de novo.` }); return; }
    if (!j.frente && !TESTE) return; // nunca lê outra janela que não seja o jogo
    if (j.minimizada || j.w < 300) return; janelaJogo = j; if (!cont && aviso.isVisible()) { aviso.webContents.send('limpa'); await new Promise(r => setTimeout(r, 45)); }
    const r = await ler(olho, atual.jogo, { x: j.x, y: j.y, w: j.w, h: j.h, ...(cont ? { seMudou: true } : {}), ...(origem === 'sozinho' ? { soComMenu: Date.now() < auto.ate ? 'insiste' : true } : {}) }); if (r.igual) return;
    if (origem === 'sozinho') { auto.ate = !r.semMenu && r.comMenu ? Date.now() + (r.tela === 'passivas' ? 15 * 60e3 : 60e3) : 0; /* na árvore se fica muito tempo */ if (r.semMenu || !r.comMenu) { auto.tela = ''; return; } }
    if (r.preta) { status.tela = 'exclusiva'; mostra({ tipo: 'recado', titulo: 'O jogo está em tela cheia', texto: 'Nas opções de vídeo do jogo, troque o modo para "Tela cheia em janela". Assim eu consigo ver e aparecer por cima.' }); return; } status.tela = 'ok';
    trata(r, cont, origem);
  } catch (e) { if (!cont) mostra({ tipo: 'recado', titulo: 'Não consegui ler agora', texto: e.message }); } finally { lendo = false; }
}
const ctx = () => contexto({ jogo: atual.jogo, build: atual.build, eu: eu(), precos: atual.jogo.info.id === 'poe2' ? precos : null, limite: D().limite || precos.minimo() }); // limite 0 = a partir de 1 Orbe Real

// de quem é a tela: o nome fica no canto, em qualquer menu. Um personagem conhecido troca a build sozinho; um novo pergunta no painel
const parecido = (a, b) => semelhanca(chave(a), chave(b)); let trocaNome = { nome: '', n: 0 };
function reconhece(nome) { // true: é o personagem da build em uso
  const m = eu(); if (!nome) return !status.outro; if (!m.personagem) { m.personagem = nome; E.salva(); return true; } if (parecido(m.personagem, nome) >= .75) { trocaNome.n = 0; if (status.outro) { status.outro = ''; manda(); } return true; }
  if (parecido(trocaNome.nome || '', nome) >= .85) trocaNome.n++; else trocaNome = { nome, n: 1 }; if (trocaNome.n < 2) return false;
  const ids = Object.entries(D().eu).filter(([id, e]) => e.personagem && builds.pega(id) && builds.pega(id).jogo === atual.jogo.info.id && parecido(e.personagem, nome) >= .85).map(x => x[0]);
  if (ids.length) { trocaNome.n = 0; status.outro = ''; const id = ids.sort((a, b) => (D().eu[b].visto || 0) - (D().eu[a].visto || 0))[0]; D().build[atual.jogo.info.id] = id; escolhe(); E.salva(); manda(); mostra({ tipo: 'recado', titulo: `Agora é ${nome}`, texto: `Troquei para a build dele: ${atual.build.nome}.` }); return 'trocou'; }
  if (status.outro !== nome) { status.outro = nome; manda(); mostra({ tipo: 'recado', titulo: `Personagem novo: ${nome}`, texto: `Abra o Onion${D().botaoMenu ? ' (' + nomeBotoes(D().botaoMenu) + ')' : ''} e diga qual é a build dele. Até lá eu não guardo nada.` }); } return false;
}
const capCheia = p => `${p.nome} estourou: ${p.usa} de ${p.tem}. Chegue a ${p.chegar} de ${p.nome} ou tire uma gema ${p.cor}.`;
function trata(r, cont, origem) {
  const dele = atual.jogo.info.id === 'poe2' ? reconhece(r.personagem) : true; if (dele === 'trocou') return; const m = dele ? eu() : JSON.parse(JSON.stringify(eu())); if (dele) m.visto = Date.now(); if (r.nivel && r.nivel > 0 && r.nivel <= 100) m.nivel = r.nivel; if (!dele) { if (status.outro) return; r = { ...r, lista: null, equipados: [] }; }
  for (const q of r.equipados || []) guardaEquipado(q, r.equipados);
  if (r.lista && atual.jogo.sincroniza && atual.jogo.sincroniza(r, m, D().icones || (D().icones = []), atual.build)) E.salva();
  if (r.espirito != null) m.espirito = r.espirito; if (r.capacidade) m.capacidade = r.capacidade;
  if (r.tela === 'gravar') return escolheGema(r);
  if ((r.itens || []).length > 1 && atual.jogo.comparar) return compara(r);
  if (r.foco) {
    auto.tela = r.inspecao ? 'inspecao' : r.tela || ''; const v = atual.jogo.avaliar(r.foco, ctx()); if (v.salvar) guardaEquipado(r.foco); if (v.posta) { m.postas[v.posta] = 1; E.salva(); } if (r.foco.tipo === 'gema' && r.foco.encaixada && !r.foco.suporte && r.foco.nivel && r.foco.en) { m.niveisGemas[r.foco.en] = r.foco.nivel; E.salva(); }
    if (r.foco.tipo === 'gemaBruta') sessao.bruta = { especie: r.foco.especie, nivel: r.foco.nivel, hora: Date.now() }; if (r.foco.lugar === 'joia' && !r.foco.equipado) guardaJoia(r.foco, v); const q = r.foco.quadro, item = anota(r.foco, v, r.ms);
    const alerta = r.tela === 'habilidades' && atual.jogo.estouro ? atual.jogo.estouro(m).map(capCheia).join(' ') : ''; return mostra({ tipo: 'item', item, alerta, quadro: { x: q.x, y: q.y, w: q.w, h: q.h }, calado: origem === 'sozinho' && v.veredito === 'naosei' });
  }
  const mudou = auto.tela !== (r.tela || ''); auto.tela = r.tela || ''; if (cont || (origem === 'sozinho' && r.tela !== 'passivas' && (!mudou || r.tela !== 'habilidades'))) return; /* a árvore mostra o próximo ponto toda vez que é aberta */ if (r.tela === 'habilidades') return confereHabilidades(r); if (r.tela === 'passivas') return mostra({ tipo: 'passivas', ...proximas() });
  mostra({ tipo: 'recado', titulo: 'Nenhum item na tela', texto: 'Pare em cima de um item, ou abra Habilidades ou Passivas, e aperte de novo.' });
}
// a tela de escolher a gema: marca o que liberar e o que subir de nível, na ordem da build
function escolheGema(r) {
  auto.tela = 'gravar'; if (!atual.build || !atual.jogo.escolheGema) return; const m = eu(), b = sessao.bruta && Date.now() - sessao.bruta.hora < 5 * 60e3 ? sessao.bruta : null, a = atual.jogo.escolheGema(r, ctx(), b); let mudou = false;
  for (const o of r.opcoes) if (o.sobe && o.niveis && o.niveis[0] && b && o.niveis[0] < b.nivel && m.niveisGemas[o.en] !== o.niveis[0]) { m.niveisGemas[o.en] = o.niveis[0]; mudou = true; } if (mudou) E.salva();
  mostra({ tipo: 'gravar', ...a });
}
// vários quadros abertos: cada um recebe a sua resposta, e o melhor para a build ganha destaque
function compara(r) {
  auto.tela = r.inspecao ? 'inspecao' : 'comparar'; const c = atual.jogo.comparar(r.itens, ctx()), proprio = it => (/raro|unico/.test(it.raridade || '') && it.nome ? it.nome : titulo(it)), curto = ({ it, v }) => ({ nome: proprio(it), base: it.base || '', equipado: !!it.equipado, v }), grupo = c.map(curto), m = c.find(x => x.v.melhor), foco = (c.some(x => x.it.equipado) ? c.find(x => !x.it.equipado && x.it.seguro) : m) || m || c[0];
  anota(foco.it, foco.v, r.ms, grupo); const sai = c.find(x => x.v.sai), em = c.filter(x => x.it.equipado), fala = !em.length ? (m ? 'Melhor: ' + proprio(m.it) : '') : sai ? (em.length > 1 ? 'Troca. Sai ' + proprio(sai.it) : 'Troca. O novo é melhor') : m && m.it.equipado && !foco.it.equipado && foco.v.veredito !== 'naosei' ? 'Fica com o seu' : foco.v.palavra.toLowerCase();
  mostra({ tipo: 'comparar', fala, marcas: c.map(x => ({ ...curto(x), quadro: { x: x.it.quadro.x, y: x.it.quadro.y, w: x.it.quadro.w, h: x.it.quadro.h } })) });
}
function anota(f, v, ms, grupo) {
  const item = { hora: Date.now(), nome: titulo(f), base: f.base || '', tipo: f.tipo, raridade: f.raridade || '', atributos: (f.atributos || []).map(a => ({ pt: escreveAtributo(a), en: a.en })), dps: f.dpsFisico || 0, nivel: f.nivel || null, v, ms, onde: v.onde || [], ...(grupo ? { grupo } : {}) };
  const sinal = x => x.nome + '|' + x.atributos.map(a => a.pt).join(); sessao.itens = sessao.itens.filter(x => sinal(x) !== sinal(item)); sessao.itens.unshift({ ...item, bruto: limpaItem(f) }); sessao.itens.length = Math.min(sessao.itens.length, 60); return item;
}
const titulo = f => (f.tipo === 'gema' ? f.nome : f.tipo === 'gemaBruta' ? `${f.nome}, nível ${f.nivel}` : f.tipo === 'moeda' ? f.nome + (f.quantidade > 1 ? ` (${f.quantidade})` : '') : f.raridade === 'unico' || !f.base ? f.nome : f.base), escreveAtributo = a => { let i = 0; return a.pt.replace(/#/g, () => { const v = a.valores[i++]; return v == null ? '?' : v.toLocaleString('pt-BR'); }); };
const limpaItem = f => { const { quadro, painel, linha, linhaDela, ...x } = f; return x; };
// as joias boas que já passaram pela tela, para lembrar delas na hora do encaixe
function guardaJoia(f, v) {
  const m = eu(), nome = f.nome || f.base, l = (m.joias || []).filter(j => j.nome !== nome); if (v.veredito === 'guarda' && v.nota > 0) l.push({ nome, base: f.base, nota: v.nota, build: atual.build && atual.build.id }); m.joias = l.slice(-12); E.salva();
}
function guardaEquipado(f, juntos) {
  if (!f.lugar || f.semIdentificar || (!(f.atributos || []).length && !f.dpsFisico && !f.recupera && !(f.armadura || f.evasao || f.escudo))) return; const m = eu(), l = m.equipado[f.lugar] || (m.equipado[f.lugar] = []), k = x => x.base + '|' + (x.atributos || []).map(a => a.en + a.valores.join()).sort().join(), max = atual.jogo.info.id === 'poe2' ? { arma: 6, anel: 3, patua: 3, frasco: 2, joia: 8 }[f.lugar] || 1 : 1, n = { ...limpaItem(f), visto: Date.now() };
  if (f.recupera) for (let j = l.length - 1; j >= 0; j--) if (l[j].recupera && l[j].recupera.de === f.recupera.de) l.splice(j, 1);
  if (f.lugar === 'anel' && juntos && juntos.length > 1 && juntos[0] === f) l.length = 0; // os dois anéis em uso estão na tela: o resto é antigo
  for (let i = l.length - 1; i >= 0; i--) { const x = l[i]; if (k(x) === k(n) || (Math.abs((x.dpsFisico || 0) - (n.dpsFisico || 0)) < .5 && n.dpsFisico && x.base === n.base)) l.splice(i, 1); } l.unshift(n); if (f.lugar === 'arma' && f.conjunto) { let c = 0; for (let j = 0; j < l.length; j++) if (l[j].conjunto === f.conjunto && ++c > 2) l.splice(j--, 1); } l.length = Math.min(l.length, max); E.salva(); // no máximo duas armas por conjunto: a terceira é antiga
}
const corteDe = en => (atual.jogo.corte ? atual.jogo.corte(en) : '');
function confereHabilidades(r) {
  const m = eu(), b = atual.build; if (!b) return; if (Date.now() - sessao.conferidaEm > 90e3) sessao.conferidas = {}; sessao.conferidaEm = Date.now(); const marcas = [];
  for (const h of r.habilidades || []) { m.niveisGemas[h.en] = h.nivel; sessao.conferidas[h.en] = 1; const q = b.habilidades.find(x => x.en === h.en), falta = q && !q.antes ? q.suportes.filter(s => !m.postas[q.en + '|' + s.en]) : []; marcas.push({ x: h.x, y: h.y, w: h.w, h: h.h, nome: h.nome, certo: !!q, falta: falta.map(s => ({ pt: s.pt, n: corteDe(s.en) })), total: q ? q.suportes.length : 0 }); }
  E.salva(); const passou = atual.jogo.estouro ? atual.jogo.estouro(m) : []; E.salva(); const ativa = atual.jogo.ativa || (x => !x.quando), dicas = m.espirito ? b.habilidades.filter(x => x.quando && !m.niveisGemas[x.en] && ativa(x, m)).map(x => `Você tem ${m.espirito} de Espírito livre: já dá para ligar ${x.pt}.`) : []; const faltam = b.habilidades.filter(x => ativa(x, m) && !sessao.conferidas[x.en]).map(x => ({ pt: x.pt, n: corteDe(x.en) })); for (const p of passou) dicas.unshift(capCheia(p)); mostra({ tipo: 'habilidades', marcas, faltam, dicas, passou: passou.length > 0 });
}
function proximas(n = 1) {
  const b = atual.build, m = eu(), p = b && b.passivas; if (!p) return { grupos: [], feito: 0, total: 0 }; const G = p.paradas.filter(g => g[g.length - 1] > m.feitoAte).slice(0, n + 2);
  let cap = atual.jogo.estouro ? atual.jogo.estouro(m)[0] : null; // capacidade de gema estourada: o próximo ponto de atributo resolve
  return { grupos: G.map(g => g.map(i => { let [id, c, a] = p.seq[i - 1], porque = ''; if (a && cap) { a = { s: 'F', d: 'D', i: 'I' }[cap.k]; porque = `para caber a gema ${cap.cor}`; cap = null; } return { n: i, id, conjunto: c, atributo: a, porque, livro: i >= (p.livros || 1e9) && c > 0, joia: atual.jogo.joiaPara ? atual.jogo.joiaPara(b, id, m.joias) : null }; })), feito: m.feitoAte, total: p.seq.length };
}

// ---------- avisos por cima do jogo ----------
function encaixa() {
  let r; if (janelaJogo && janelaJogo.w) r = process.platform === 'win32' ? screen.screenToDipRect(null, { x: janelaJogo.x, y: janelaJogo.y, width: janelaJogo.w, height: janelaJogo.h }) : { x: janelaJogo.x, y: janelaJogo.y, width: janelaJogo.w, height: janelaJogo.h }; else r = screen.getPrimaryDisplay().bounds;
  aviso.setBounds({ x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }); return janelaJogo && janelaJogo.w ? janelaJogo.w / r.width : 1;
}
function mostra(a) {
  const k = encaixa(); aviso.webContents.send('aviso', { ...a, k, segundos: D().segundos, voz: D().voz && !a.calado ? D().volume : 0, tamanho: D().tamanho, cobre: D().jogo }); if (!aviso.isVisible()) aviso.showInactive(); aviso.setAlwaysOnTop(true, 'screen-saver'); if (painel && painel.isVisible()) manda();
}

// ---------- jogo aberto, registro e controle ----------
function acompanhaJogo(j) {
  const antes = status.jogo; status.jogo = !!j.achou; if (j.achou && j.w) janelaJogo = j; if (!j.achou) janelaJogo = null;
  if (j.achou && atual.jogo.info.registro) registro.abre(D().registro || registro.acha(j.exe)); if (!j.achou) registro.fecha(); if (antes !== status.jogo) manda();
}
async function vigia() { const j = await olho.pede({ cmd: 'janela', ...proc() }, 4000); if (!j.erro) acompanhaJogo(j); }
function subiu(e) {
  const m = eu(); if (m.personagem && e.quem !== m.personagem) return; m.personagem = e.quem; m.nivel = e.nivel; E.salva(); manda(); // o próximo ponto só aparece quando o jogador entra no menu Passivas
}
// hora de trocar: peças em uso que ficaram fracas para o nível. A arma vem primeiro, porque é ela que dá o dano
const PECA = { arma: 'Arma', anel: 'Anel', amuleto: 'Amuleto', cinto: 'Cinto', botas: 'Botas', luvas: 'Luvas', elmo: 'Elmo', peitoral: 'Peitoral', escudo: 'Escudo', frasco: 'Frasco', patua: 'Patuá', aljava: 'Aljava', foco: 'Foco' }, ESPERA_TROCA = 4;
const trocas = l => (l || usando()).filter(x => x.v.palavra === 'TROCA').map(x => ({ ...x, peca: (x.lugar === 'arma' && ((atual.build.equipamento || {}).arma || {}).titulo) || PECA[x.lugar] || x.lugar })).sort((a, b) => (b.lugar === 'arma') - (a.lugar === 'arma') || (a.v.forca || 0) - (b.v.forca || 0));
function avisaTroca() { // ao chegar na cidade, uma vez por peça; volta depois de alguns níveis se a peça continuar a mesma
  const m = eu(); if (!D().avisarTroca || !auto.cidade || !m.nivel) return false; const av = m.avisadas || (m.avisadas = {}), k = x => x.lugar + '|' + x.nome, l = trocas(), nova = l.filter(x => !(m.nivel - (av[k(x)] || -99) < ESPERA_TROCA)); if (!nova.length) return false;
  const x = nova[0]; av[k(x)] = m.nivel; E.salva(); mostra({ tipo: 'troca', peca: x.peca, nome: x.nome, v: x.v, outras: l.filter(y => y !== x && y.peca !== x.peca).map(y => y.peca).filter((p, i, a) => a.indexOf(p) === i).slice(0, 5), painel: D().botaoMenu ? nomeBotoes(D().botaoMenu) : '' }); return true;
}
let botoes, botaoAntes = 0;
function controle(m) {
  if (m.on !== status.controle) { status.controle = m.on; manda(); } const novos = m.b & ~botaoAntes; botaoAntes = m.b;
  if (painel && painel.isVisible() && painel.isFocused() && !botoes.aprender) { painel.webContents.send('controle', { b: m.b, novos }); return; }
  botoes.muda(m.b);
  sozinho(m.b, novos);
}
// Marca sozinho enquanto o jogador anda pelos menus: cada toque dele no controle faz no máximo uma leitura.
const bits = (...l) => l.reduce((s, x) => s | 1 << x, 0), CRUZ = bits(B.CIMA, B.BAIXO, B.ESQ, B.DIR), ANALOGICO = bits(B.AN_CIMA, B.AN_BAIXO, B.AN_ESQ, B.AN_DIR), ABRE = bits(B.MENU, B.VISAO), NO_MENU = CRUZ | ANALOGICO | ABRE | bits(B.LB, B.RB, B.A, B.B, B.X, B.Y, B.R3), auto = { ate: 0, tela: '', t: null, atraso: 0, cidade: false };
function sozinho(b, novos) {
  if (!D().sozinho || !atual.jogo.info.leitura.sozinho || atual.jogo.info.leitura.continua || !status.jogo) return; const mm = D().botaoMenu; if (mm && (b & mm) === mm) { clearTimeout(auto.t); auto.atraso = 0; return; }
  const menu = Date.now() < auto.ate; if (!menu) auto.tela = ''; let quer = novos & (menu ? NO_MENU : CRUZ | ABRE | bits(B.R3) | (auto.cidade ? bits(B.A) : 0)); if (menu && auto.tela === 'inspecao') { quer &= ~(CRUZ | ANALOGICO); } // ali o direcional só anda pelas palavras: a resposta continua na tela
  if (menu && auto.tela === 'passivas') quer &= ~(CRUZ | ANALOGICO | bits(B.A, B.X, B.Y));
  if (quer) { if (aviso.isVisible()) { aviso.webContents.send('limpa'); aviso.hide(); } auto.atraso = quer & (CRUZ | ANALOGICO) ? D().espera || 400 : auto.tela === 'passivas' ? 650 : 480; }
  if (!auto.atraso) return; clearTimeout(auto.t); if (b & (CRUZ | ANALOGICO | bits(B.R3))) return; // ainda segurando: espera soltar para ler o item em que parou
  const vai = () => { if (lendo) { auto.t = setTimeout(vai, 40); return; } auto.atraso = 0; olhar('sozinho'); }; auto.t = setTimeout(vai, auto.atraso);
}
function teclas() {
  globalShortcut.unregisterAll(); const falhou = []; const reg = (t, f) => { if (!t) return; try { if (!globalShortcut.register(t, f)) falhou.push(t); } catch { falhou.push(t); } }; let ult = 0;
  reg(D().tecla, () => { const t = Date.now(), seguindo = t - ult < 130; ult = t; if (!seguindo) olhar('tecla'); }); reg(D().teclaMenu, () => { const t = Date.now(); if (t - ult < 350) return; ult = t; alterna(); }); status.teclas = falhou;
}
function alterna(pag) {
  if (painel && painel.isVisible() && painel.isFocused() && !pag) { guardaPainel(); if (status.jogo) olho.pede({ cmd: 'frente', ...proc() }); return; }
  const novo = !painel || painel.isDestroyed(), w = abrePainel(), abre = () => { w.show(); w.focus(); if (pag) w.webContents.send('pagina', pag); manda(); }; if (novo) w.once('ready-to-show', abre); else abre();
}

// ---------- o que o painel vê ----------
const resumoBuild = b => ({ id: b.id, nome: b.nome, autor: b.autor || '', jogo: b.jogo, links: b.links || {}, minha: b.minha, origem: !!b.origem, habilidades: b.habilidades.length, gemas: b.habilidades.reduce((s, h) => s + h.suportes.length, 0), passivas: b.passivas ? b.passivas.seq.length : 0, falta: b.falta || [], etapas: b.etapas || null, etapa: b.etapa });
function visao() {
  const b = atual.build, m = eu(), j = atual.jogo; return { versao: app.getVersion(), status: { ...status, idiomas: olho.idiomas, preco: precos.d ? { liga: precos.d.liga, em: precos.d.em, fonte: precos.d.fonte || 'poe.ninja', divino: precos.d.divino, n: Object.keys(precos.d.itens).length } : null, precoErro: precos.erro || '' }, cfg: { ...D(), eu: undefined }, nomesBotao: { botao: D().botao ? nomeBotoes(D().botao) : '', botaoMenu: D().botaoMenu ? nomeBotoes(D().botaoMenu) : '' },
    jogo: j.info, jogos: [...jogos.embutidos(), ...Object.keys(D().jogos)].map(id => jogos.jogo(id, D().jogos).info), builds: builds.de(j.info.id).map(resumoBuild), build: b ? { ...b, arquivo: undefined } : null, cortes: b ? Object.fromEntries((b.habilidades || []).flatMap(h => [h, ...h.suportes]).map(g => [g.en, corteDe(g.en)])) : {}, origens: b && j.origem ? Object.fromEntries((b.habilidades || []).flatMap(h => h.suportes).filter(g => j.origem(g.en)).map(g => [g.en, j.origem(g.en)])) : {}, eu: m, proximas: proximas(2), faltam: b && j.faltam ? j.faltam(ctx()).slice(0, 12) : [], itens: sessao.itens.map(({ bruto, ...x }) => x), ...(u => ({ usando: u, trocas: trocas(u) }))(usando()), filtro: b && j.info.id === 'poe2' ? verFiltro() : null, mapa: (b && D().mapa[b.id]) || {}, outroPersonagem: status.outro || '', copias: verCopias() };
}
// o filtro como o jogador deixou, com as cores prontas para a tela e o aviso de que o arquivo do jogo ficou para trás
const sinalFiltro = () => { const F = require('../jogos/poe2/filtro'), { nivel, ...o } = F.completa(D().filtro[atual.build.id], atual.build, eu()); return JSON.stringify(o); };
function verFiltro() { const F = require('../jogos/poe2/filtro'), o = F.completa(D().filtro[atual.build.id], atual.build, eu()), f = D().filtroFeito, nosso = f && f.b === atual.build.id; return { ...o, pintura: Object.fromEntries(Object.entries(o.grupos).map(([k, g]) => [k, F.pintura(g)])), feito: f ? f.em : 0, ativo: nosso ? f.ativo || 0 : 0, mudou: !!f && (!nosso || f.sinal !== sinalFiltro()), velho: !!nosso && o.nivel - f.nivel >= 4 ? f.nivel : 0 }; }
// o que está em uso, com o que procurar no próximo de cada peça
function usando() { if (!atual.build) return []; const c = ctx(); return Object.entries(eu().equipado || {}).flatMap(([lugar, l]) => l.map(i => { try { const v = atual.jogo.avaliar({ ...i, lugar, tipo: i.tipo || 'equipamento', equipado: true }, c); return { lugar, nome: i.raridade === 'unico' ? i.nome : i.base || i.nome, v }; } catch { return null; } })).filter(Boolean); }
let tm; function manda() { clearTimeout(tm); tm = setTimeout(() => { if (painel && !painel.isDestroyed()) painel.webContents.send('visao', visao()); }, 40); }
const pastaPoe2 = () => path.join(app.getPath('documents'), 'My Games', 'Path of Exile 2');
function abrirPagina(url, js) { // janela escondida, sem sessão do usuário, só para ler o guia
  return new Promise((ok, no) => {
    const w = new BrowserWindow({ show: false, width: 1300, height: 1000, webPreferences: { partition: 'importar', sandbox: true, contextIsolation: true, nodeIntegration: false, images: true } }); w.webContents.setAudioMuted(true); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-prevent-unload', e => e.preventDefault()); let fim = false, mostrou = false; w.setTitle('O site quer confirmar que é você'); w.on('page-title-updated', e => e.preventDefault()); w.on('close', () => acaba(no, new Error('A página foi fechada antes de eu ler.'))); const acaba = (f, v) => { if (fim) return; fim = true; clearTimeout(t); setTimeout(() => { if (!w.isDestroyed()) w.destroy(); }, 10); f(v); }, prazo = ms => { clearTimeout(t); t = setTimeout(() => acaba(no, new Error('A página demorou demais para abrir.')), ms); }; let t; prazo(45000);
    w.webContents.on('did-fail-load', (_, c, d, u, principal) => { if (principal && c !== -3) acaba(no, new Error('Não consegui abrir a página: ' + d)); }); w.webContents.session.setPermissionRequestHandler((_, __, f) => f(false));
    w.loadURL(url, { userAgent: w.webContents.userAgent.replace(/(Onion|onion|Electron)\/\S+ /g, '') }).then(async () => { let r; for (let i = 0; i < (mostrou ? 90 : 12) && !fim; i++) { await new Promise(z => setTimeout(z, 1200)); if (fim) return; r = await w.webContents.executeJavaScript(js, true).catch(() => null); if (!r) continue; if ((r.etapas || []).length || (i > 3 && (r.textos || []).length > 200)) break; const tit = await w.webContents.executeJavaScript('document.title', true).catch(() => ''); if (!mostrou && !TESTE && i > 3 && /just a moment|um momento|verif|attention required|robot|robô/i.test(tit)) { mostrou = true; prazo(110000); w.webContents.setImagesEnabled && w.webContents.setImagesEnabled(true); w.show(); } } acaba(ok, r || {}); }).catch(e => acaba(no, e));
  });
}
// o mesmo personagem com outra build leva junto nível, equipamento e gemas. Outra classe, ou um personagem novo, começa do zero
function trocaBuild(b) {
  const de = atual.build && atual.build.jogo === b.jogo ? atual.build : null, eDe = de && eu(), novo = status.outro; D().build[b.jogo] = b.id; escolhe(); const m = eu();
  if (novo) { if (m.personagem && parecido(m.personagem, novo) < .75) { D().eu[b.id] = E.novo(b); eu().personagem = novo; } else m.personagem = novo; status.outro = ''; trocaNome.n = 0; }
  else if (de && de.id !== b.id && (!de.classe || !b.classe || de.classe === b.classe)) E.herda(eDe, m, de, b); E.salva();
}
const importador = () => require('./importar');
// ---------- a cópia das informações: levar para outro computador, ou manter em dia em uma pasta ----------
const copias = { achadas: [], procurando: false, aberta: null, podem: new Set(), erro: '', desfaz: false }; let tCopia = null;
const pastaCopia = () => (D().copia || {}).pasta || '', FILTRO_COPIA = [{ name: 'Cópia do Onion', extensions: ['onion'] }], semArq = c => ({ arq: c.arq, computador: c.computador, em: c.em, nivel: c.nivel }), euAgora = () => ({ maquina: COPIA.maquina(), sinal: COPIA.monta(E, builds, '').sinal, em: D().copia.em || 0, visto: D().copia.visto || {}, foram: D().copia.foram || [] }), deOutro = c => COPIA.chaveDe(c.computador) !== COPIA.chaveDe(COPIA.maquina());
function verCopias() { const aqui = copias.achadas.length ? euAgora() : null, outras = copias.achadas.filter(c => c.sinal !== aqui.sinal); return { maquina: COPIA.maquina(), achadas: outras.map(semArq), procurando: copias.procurando, aberta: copias.aberta, desfaz: copias.desfaz, erro: copias.erro, trouxe: copias.trouxe || null, nova: D().primeira || !pastaCopia() ? null : (outras.filter(c => deOutro(c) && COPIA.relacao(aqui, c) === 'conflito').map(semArq)[0] || null) }; }
async function guardaCopia(forca) { // só grava quando mudou; "forca" é para contar ao outro que o jogador ficou com as daqui
  clearTimeout(tCopia); tCopia = null; const p = pastaCopia(); if (!p || D().primeira) return; const k = D().copia, arq = path.join(p, COPIA.nome()), c = COPIA.monta(E, builds, app.getVersion(), { junta: true, vistas: k.visto || {} });
  try {
    if (fs.existsSync(arq)) { if (!forca && c.sinal === k.sinal) return; if (!k.sinal) { const la = await COPIA.le(arq).catch(() => null); if (la) { D().copia = { ...D().copia, foram: COPIA.juntaForam(la.foram, { foram: [la.sinal, ...(k.foram || [])], sinal: c.sinal }) }; if (!forca && la.sinal === c.sinal && la.junta) { D().copia = { ...D().copia, sinal: la.sinal, em: la.em }; E.salva(); return; } } } }
    c.em = Math.max(c.em, (D().copia.em || 0) + 1); c.foram = COPIA.juntaForam(D().copia.foram, c); await COPIA.grava(arq, c); D().copia = { ...D().copia, sinal: c.sinal, em: c.em, foram: c.foram }; copias.erro = ''; E.salva(); } catch { copias.erro = `Não consegui gravar em ${p}. Confira se a pasta existe e se o programa da nuvem está aberto.`; } manda();
}
const agendaCopia = () => { if (pastaCopia() && !tCopia) tCopia = setTimeout(guardaCopia, TESTE ? 300 : 20e3); };
// os dois computadores iguais: o que veio depois entra sozinho; se os dois mudaram, pergunta
let conferindo = false;
async function emDia() {
  if (conferindo || !pastaCopia() || D().primeira) return; conferindo = true;
  try {
    await guardaCopia(); await achaCopias(); for (const c of copias.achadas.filter(deOutro)) { const r = COPIA.relacao(euAgora(), c); if (r === 'igual') { const v = COPIA.juntaVistas(D().copia.visto || {}, c); if (JSON.stringify(v) !== JSON.stringify(D().copia.visto || {})) { D().copia = { ...D().copia, visto: v }; E.salva(); } } if (r === 'segue') { await recebe(c.arq); break; } }
  } catch {} finally { conferindo = false; manda(); }
}
async function recebe(arq, pasta) {
  const era = D().primeira, c = await COPIA.le(arq), feito = D().filtroFeito; poeCopia(c); D().copia = { ...D().copia, ...(pasta ? { pasta, sinal: '', em: 0 } : {}), visto: COPIA.juntaVistas(D().copia.visto || {}, c), foram: COPIA.juntaForam(D().copia.foram, c) }; copias.desfaz = true; copias.aberta = null;
  if ((era || !feito) && c.dados.filtroFeito && atual.jogo.info.id === 'poe2' && atual.build) try { await ACOES.filtroCriar(); if (D().filtroFeito) delete D().filtroFeito.ativo; } catch {} E.salva(); await guardaCopia(); copias.trouxe = { computador: String(c.computador || '').slice(0, 40), nivel: c.nivel, em: c.em, hora: Date.now() };
  const t = `Trouxe o que você fez no ${copias.trouxe.computador}${c.nivel ? `: nível ${c.nivel}` : ''}.`; if (painel && !painel.isDestroyed() && painel.isVisible()) diz(t); else mostra({ tipo: 'recado', titulo: 'Onion em dia', texto: t }); manda(); return c;
}
// achou na nuvem uma pasta que o jogador já usa para isso, e o personagem é o mesmo: liga sozinho
async function ligaSozinho() {
  if (pastaCopia() || D().copia.parou) return; const vazio = D().primeira || !Object.values(D().eu).some(e => e && (e.nivel || Object.keys(e.equipado || {}).length)); await achaCopias(D().primeira, D().primeira ? null : COPIA.soNuvem(COPIA.lugares())); const meus = new Set(Object.values(D().eu).map(e => e && e.personagem).filter(Boolean)), l = copias.achadas.filter(c => c.junta && (vazio || c.personagens.some(p => meus.has(p)))); if (!l.length) return;
  if (vazio) await recebe(l[0].arq, path.dirname(l[0].arq)); else { D().copia = { ...D().copia, pasta: path.dirname(l[0].arq), sinal: '' }; E.salva(); await emDia(); } manda();
}
async function achaCopias(tudo, onde) { if (copias.procurando) return; copias.procurando = true; manda(); const g = k => { try { return app.getPath(k); } catch { return ''; } }; try { copias.achadas = await COPIA.procura(TESTE ? [process.env.ONION_COPIAS || pastaCopia()] : tudo ? [pastaCopia(), g('downloads'), g('desktop'), g('documents'), ...COPIA.lugares()] : onde || [pastaCopia()]); for (const c of copias.achadas) copias.podem.add(c.arq); } finally { copias.procurando = false; manda(); } }
async function mostraCopia(arq) { const c = await COPIA.le(arq); copias.podem.add(arq); copias.aberta = { arq, computador: String(c.computador || '').slice(0, 40), em: +c.em || 0, nivel: c.nivel }; manda(); return copias.aberta; }
const abreArquivo = args => { const a = args.slice(1).find(x => /\.onion$/i.test(x) && fs.existsSync(x)); if (a) mostraCopia(path.resolve(a)).then(() => alterna('inicio'), e => { alterna('inicio'); setTimeout(() => diz(e.message, true), 400); }); return !!a; };
const ACOES = {
  visao: () => visao(), olhar: () => olhar('painel'), fechar: () => alterna(), sair: () => { app.isQuitting = true; app.quit(); }, copiar: t => { clipboard.writeText(String(t).slice(0, 5000)); return true; },
  abrir: u => { if (/^https:\/\//.test(u)) shell.openExternal(u); }, ajuste: ({ k, v }) => { const P = { voz: 'boolean', volume: 'number', segundos: 'number', sozinho: 'boolean', limite: 'number', tecla: 'string', teclaMenu: 'string', botao: 'number', botaoMenu: 'number', tamanho: 'number', espera: 'number', primeira: 'boolean', avisarTroca: 'boolean', comecarComJogo: 'boolean' }; if (typeof v !== P[k]) return; D()[k] = v; if (/^tecla/.test(k)) teclas(); if (k === 'comecarComJogo' && app.isPackaged) app.setLoginItemSettings({ openAtLogin: v, args: ['--quieto'] }); if (k === 'comecarComJogo') bandejaMenu(); E.salva(); manda(); },
  aprender: k => new Promise(r => { if (!['botao', 'botaoMenu'].includes(k)) return r(null); const t = setTimeout(() => { botoes.aprender = null; r(null); }, 8000); botoes.ouve(m => { clearTimeout(t); D()[k] = m; E.salva(); manda(); r(nomeBotoes(m)); }); }),
  posta: ({ h, s, v }) => { const m = eu(); if (v) m.postas[h + '|' + s] = 1; else delete m.postas[h + '|' + s]; E.salva(); manda(); }, feitas: n => { const m = eu(), t = atual.build && atual.build.passivas ? atual.build.passivas.seq.length : 0; const antes = m.feitoAte; m.feitoAte = Math.max(0, Math.min(t, n | 0)); if (m.joias && atual.jogo.joiaPara) for (const s of atual.build.passivas.seq.slice(antes, m.feitoAte)) if (atual.jogo.joiaPara(atual.build, s[0], [])) { const a = m.joias.filter(j => j.build === atual.build.id).sort((x, y) => y.nota - x.nota)[0]; m.joias = m.joias.filter(j => j !== a); } /* a melhor foi para o encaixe */ E.salva(); manda(); },
  usarItem: i => { const it = sessao.itens[i]; if (it && it.bruto.lugar) guardaEquipado(it.bruto); manda(); }, esquecer: () => { eu().equipado = {}; E.salva(); manda(); }, mostrarProximas: () => { alterna(); setTimeout(() => mostra({ tipo: 'passivas', ...proximas() }), 250); },
  usarBuild: id => { const b = builds.pega(id); if (b) { trocaBuild(b); manda(); } }, apagarBuild: id => { builds.apaga(id); escolhe(); manda(); },
  importar: async ({ texto, etapa }) => { const t = texto || clipboard.readText(), j = jogos.jogo('poe2'); const b = await importador().importar(t, { abrirPagina, buscar: (u, o) => net.fetch(u, o), porEn: j.porEn, modelo: builds.pega('poe2-sangramento-mestre-de-armas'), etapa }); const s = builds.salva({ ...b, minha: true, origem: /^https?:/.test(t) ? t.trim() : '' }); D().jogo = 'poe2'; trocaBuild(s); manda(); return resumoBuild(s); },
  copiaSalvar: async () => { const base = pastaCopia() || app.getPath('downloads'), r = TESTE ? { filePath: path.join(process.env.ONION_COPIAS || base, COPIA.nome()) } : await dialog.showSaveDialog(painel, { title: 'Salvar a cópia das suas informações', defaultPath: path.join(base, COPIA.nome()), filters: FILTRO_COPIA }); if (r.canceled || !r.filePath) return null; await COPIA.grava(r.filePath, COPIA.monta(E, builds, app.getVersion())); return r.filePath; },
  copiaAbrir: async () => { const r = await dialog.showOpenDialog(painel, { title: 'Abrir uma cópia do Onion', defaultPath: pastaCopia() || app.getPath('downloads'), filters: FILTRO_COPIA, properties: ['openFile'] }); return r.canceled || !r.filePaths[0] ? null : mostraCopia(r.filePaths[0]); },
  copiaProcurar: () => achaCopias(true), copiaFechar: () => { copias.aberta = null; manda(); }, copiaIgnorar: async c => { const x = copias.achadas.find(a => a.arq === c.arq) || c; D().copia = { ...D().copia, visto: COPIA.juntaVistas(D().copia.visto || {}, x), foram: COPIA.juntaForam(D().copia.foram, x) }; E.salva(); await guardaCopia(true); manda(); },
  copiaUsar: async arq => { if (!copias.podem.has(arq)) throw new Error('Abra a cópia de novo.'); const tinha = D().filtroFeito, x = await COPIA.le(arq), p = path.dirname(arq), c = await recebe(arq, x.junta && !pastaCopia() && COPIA.soNuvem([p]).length ? p : ''); return { nivel: eu().nivel, build: atual.build ? atual.build.nome : '', falta: !tinha && c.dados.filtroFeito ? 'filtro' : '' }; },
  copiaDesfazer: async () => { poeCopia(await COPIA.le(path.join(E.pasta, 'onion-antes.onion'))); copias.desfaz = false; manda(); },
  copiaPasta: async () => { const r = TESTE ? { filePaths: [process.env.ONION_COPIAS] } : await dialog.showOpenDialog(painel, { title: 'Pasta onde a cópia fica sempre em dia', defaultPath: pastaCopia() || undefined, properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths[0]) return null; const { parou, ...k } = D().copia; D().copia = { ...k, pasta: r.filePaths[0], sinal: '' }; E.salva(); await guardaCopia(); if (copias.erro) throw new Error(copias.erro); await emDia(); return r.filePaths[0]; }, copiaParar: () => { const { pasta, sinal, em, ...x } = D().copia; D().copia = { ...x, parou: true }; copias.erro = ''; E.salva(); manda(); },
  mesmoPersonagem: () => { if (status.outro) { eu().personagem = status.outro; status.outro = ''; trocaNome.n = 0; E.salva(); manda(); } },
  copiaBuild: () => { const b = atual.build, nome = status.outro; if (!b || !nome) return; const s = builds.salva({ ...b, id: (b.id + '-' + nome.replace(/[^A-Za-z0-9]/g, '')).slice(0, 80), nome: `${b.nome} (${nome})`, minha: true, versao: 1, jaFeitas: 0 }); trocaBuild(s); manda(); return resumoBuild(s); }, zerar: () => { D().eu[atual.build.id] = { ...E.novo(atual.build), personagem: eu().personagem }; E.salva(); manda(); },
  mapa: v => { const b = atual.build, q = (o, ks) => (o && ks.every(k => Number.isFinite(o[k])) ? Object.fromEntries(ks.map(k => [k, o[k]])) : null); if (!b) return; D().mapa[b.id] = { toda: q(v.toda, ['x', 'y', 'w', 'h']), perto: q(v.perto, ['x', 'y', 'w', 'h', 'k']) }; E.salva(); },
  renovaBuild: async id => { const b = builds.pega(id); return ACOES.trocarEtapa({ id, etapa: b && b.etapa }); },
  trocarEtapa: async ({ id, etapa }) => { const b = builds.pega(id); if (!b || !b.origem) throw new Error('Esta build não tem etapas para trocar.'); const n = await ACOES.importar({ texto: b.origem, etapa }); builds.apaga(id); manda(); return n; },
  usarJogo: id => { if (jogos.jogo(id, D().jogos)) { D().jogo = id; escolhe(); E.salva(); manda(); } }, apagarJogo: id => { delete D().jogos[id]; if (D().jogo === id) D().jogo = 'poe2'; escolhe(); E.salva(); manda(); },
  criarJogo: d => { const id = 'meu-' + String(d.nome || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').slice(0, 30); if (!d.nome || !(d.atributos || []).length) throw new Error('Escreva o nome do jogo e pelo menos um atributo.'); D().jogos[id] = { id, nome: String(d.nome).slice(0, 60), titulo: String(d.titulo || d.nome).slice(0, 80), processo: String(d.processo || '').slice(0, 80), continua: !!d.continua, idioma: 'pt-BR', equipado: d.equipado || 'Equipado', tipos: (d.tipos || []).slice(0, 40), atributos: d.atributos.slice(0, 80).map(a => ({ nome: String(a.nome).slice(0, 80), peso: +a.peso || 1 })) }; const b = { id: id + '-build', jogo: id, versao: 1, minha: true, nome: String(d.build || 'Minha build').slice(0, 80), autor: '', links: d.link ? { guia: String(d.link) } : {}, habilidades: [], equipamento: {}, filtro: {} }; builds.salva(b); D().jogo = id; D().build[id] = b.id; escolhe(); E.salva(); manda(); return id; },
  filtroOpcoes: () => { const F = require('../jogos/poe2/filtro'); return { CLASSES: F.CLASSES, PECAS: F.PECAS, DEFESAS: F.DEFESAS, ATRIBUTOS: F.ATRIBUTOS, CORES: F.CORES, SONS: F.SONS, GRUPOS: F.GRUPOS }; },
  filtroMuda: o => { const F = require('../jogos/poe2/filtro'), b = atual.build; D().filtro[b.id] = F.completa({ ...(D().filtro[b.id] || {}), ...o }, b, eu()); E.salva(); manda(); }, filtroPadrao: () => { delete D().filtro[atual.build.id]; E.salva(); manda(); },
  filtroCriar: o => { const F = require('../jogos/poe2/filtro'), b = atual.build; if (o) D().filtro[b.id] = { ...(D().filtro[b.id] || {}), ...o }; const op = F.completa(D().filtro[b.id], b, eu()), dir = pastaPoe2(); fs.mkdirSync(dir, { recursive: true }); for (const s of F.usaSom(op)) fs.writeFileSync(path.join(dir, `onion-${s}.mp3`), fs.readFileSync(path.join(RAIZ, 'src', 'tela', 'sons', `onion-${s}.mp3`))); const arq = path.join(dir, 'Onion.filter'); fs.writeFileSync(arq, F.criar(op, b, eu(), atual.jogo.precisa(ctx())), 'utf8'); D().filtroFeito = { b: b.id, em: Date.now(), nivel: op.nivel, sinal: sinalFiltro() }; E.salva(); manda(); return arq; },
  // um botão só: grava o arquivo e, com o jogo aberto, manda o jogo carregar de novo
  filtroAtivar: async () => { await ACOES.filtroCriar(); const j = await olho.pede({ cmd: 'janela', ...proc() }); if (!j.achou) return 'Filtro salvo. Abra o jogo, entre com o personagem e aperte de novo para ativar.'; await ACOES.filtroAplicar(); return true; },
  filtroAplicar: async () => { if (!fs.existsSync(path.join(pastaPoe2(), 'Onion.filter'))) throw new Error('Crie o filtro primeiro.'); const j = await olho.pede({ cmd: 'janela', ...proc() }); if (!j.achou) throw new Error('Abra o Path of Exile 2 e entre com o personagem antes de ativar.'); guardaPainel(); const r = await olho.pede({ cmd: 'chat', ...proc(), texto: '/itemfilter Onion' }); if (!r.ok) throw new Error('Não consegui levar o comando ao jogo. Escolha "Onion" em Opções, no filtro de itens.'); if (D().filtroFeito) { D().filtroFeito.ativo = Date.now(); E.salva(); manda(); } setTimeout(() => mostra({ tipo: 'recado', titulo: 'Filtro da build ativado', texto: 'Se o chão não mudar, escolha "Onion" no filtro de itens, nas opções do jogo.' }), 700); return true; },
  planejador: () => { const P = require('../jogos/poe2/planejador'), d = path.join(pastaPoe2(), 'BuildPlanner'); fs.mkdirSync(d, { recursive: true }); const arq = path.join(d, ('Onion - ' + atual.build.nome).replace(/[^\p{L}\d ._-]/gu, '').slice(0, 80) + '.build'); fs.writeFileSync(arq, JSON.stringify(P.exportar(atual.build), null, 1)); return arq; },
  arvore: () => { const A = require('../jogos/poe2/dados/arvore.json'); return A; }, atualizar: () => { if (status.atualizacao === 'pronta') { app.isQuitting = true; require('electron-updater').autoUpdater.quitAndInstall(true, true); } else procuraVersao(true); }, doacao: () => JSON.parse(fs.readFileSync(path.join(RAIZ, 'recursos', 'doacao.json'), 'utf8')), lugar: ({ lugar }) => (eu().equipado[lugar] || []).map(limpaItem),
};
function poeCopia(c) { COPIA.aplica(E, builds, c, app.getVersion()); status.outro = ''; escolhe(); teclas(); if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!D().comecarComJogo, args: ['--quieto'] }); bandejaMenu(); }
ipcMain.handle('acao', async (ev, nome, dado) => { if (ev.senderFrame !== ev.sender.mainFrame || !Object.hasOwn(ACOES, nome)) return { erro: 'ação desconhecida' }; try { return { ok: await ACOES[nome](dado) }; } catch (e) { return { erro: e.message }; } });

// procurar versão nova: quando o jogador pede, sempre há uma resposta na tela
const VERSAO = { procurando: () => 'Procurando versão nova…', 'em dia': () => `Você está na versão mais nova (${app.getVersion()}).`, baixando: () => `Tem versão nova: ${status.versaoNova}. Baixando${status.baixado ? `: ${status.baixado}%` : '…'}`, pronta: () => `A versão ${status.versaoNova} está pronta. Aperte "Reiniciar e atualizar".`, 'sem resposta': () => 'Não consegui conferir agora. Veja a internet e tente de novo.', desenvolvimento: () => 'Esta cópia não se atualiza sozinha.' };
let atualizador, pediuVersao = false;
function dizVersao(x, v) { status.atualizacao = x; if (v) status.versaoNova = v; if (x !== 'baixando') status.baixado = 0; status.versaoTexto = VERSAO[x] ? VERSAO[x]() : ''; manda(); bandejaMenu(); if (pediuVersao && x !== 'procurando') { diz(status.versaoTexto, x === 'sem resposta'); if (x !== 'baixando') pediuVersao = false; } }
const diz = (t, ruim) => { if (painel && !painel.isDestroyed()) painel.webContents.send('diz', { t, ruim: !!ruim }); };
function procuraVersao(pedida) {
  if (pedida) { pediuVersao = true; if (['pronta', 'baixando'].includes(status.atualizacao)) return dizVersao(status.atualizacao); }
  if (!app.isPackaged || process.platform !== 'win32') { if (pedida) dizVersao('desenvolvimento'); return; }
  if (!atualizador) { atualizador = require('electron-updater').autoUpdater; atualizador.autoDownload = true; atualizador.autoInstallOnAppQuit = true; atualizador.logger = null; atualizador.on('update-available', i => dizVersao('baixando', i.version)); atualizador.on('download-progress', p => { const n = Math.floor(p.percent || 0); if (n !== status.baixado) { status.baixado = n; status.versaoTexto = VERSAO.baixando(); manda(); } }); atualizador.on('update-not-available', () => dizVersao('em dia')); atualizador.on('update-downloaded', i => { dizVersao('pronta', i.version); if (!painel || painel.isDestroyed() || !painel.isVisible()) mostra({ tipo: 'recado', titulo: `Onion ${i.version} pronto`, texto: 'Ele se atualiza sozinho quando você fechar o programa.' }); }); atualizador.on('error', () => dizVersao('sem resposta')); }
  if (status.atualizacao !== 'pronta') dizVersao('procurando'); const t = Date.now(), vai = () => atualizador.checkForUpdates().catch(() => {}); setTimeout(vai, pedida ? 500 : 0);
}
// menu do botão direito: no ícone perto do relógio, e nos ícones da barra de tarefas e do Iniciar
const ligaComWindows = v => ACOES.ajuste({ k: 'comecarComJogo', v }), ATALHOS = { '--apoiar': () => alterna('apoiar'), '--versao': () => { alterna('ajustes'); procuraVersao(true); }, '--iniciar': () => { ligaComWindows(!D().comecarComJogo); alterna('ajustes'); diz(D().comecarComJogo ? 'O Onion vai abrir junto com o Windows.' : 'O Onion não abre mais junto com o Windows.'); } }, atalho = args => { const k = Object.keys(ATALHOS).find(a => args.includes(a)); if (k) ATALHOS[k](); return !!k; };
function bandejaMenu() {
  const liga = !!D().comecarComJogo; if (bandeja) bandeja.setContextMenu(Menu.buildFromTemplate([{ label: 'Abrir o Onion', click: () => alterna('inicio') }, status.atualizacao === 'pronta' ? { label: `Reiniciar e atualizar para a ${status.versaoNova}`, click: () => ACOES.atualizar() } : { label: 'Procurar versão nova', click: ATALHOS['--versao'] }, { type: 'separator' }, { label: 'Iniciar com o Windows', type: 'checkbox', checked: liga, click: i => ligaComWindows(i.checked) }, { label: 'Apoiar o Onion', click: ATALHOS['--apoiar'] }, { type: 'separator' }, { label: 'Sair', click: () => ACOES.sair() }]));
  if (process.platform === 'win32' && app.isPackaged) try { const t = (title, arg, description) => ({ program: process.execPath, arguments: arg, iconPath: process.execPath, iconIndex: 0, title, description }); app.setUserTasks([t('Procurar versão nova', '--versao', 'Confere se há um Onion mais novo'), t(liga ? 'Não iniciar com o Windows' : 'Iniciar com o Windows', '--iniciar', 'Liga ou desliga a abertura junto com o Windows'), t('Apoiar o Onion', '--apoiar', 'Doar por Pix')]); } catch {}
}
const RECEM = { t: null }; function guardaPainel() { painel.hide(); clearTimeout(RECEM.t); RECEM.t = setTimeout(() => { if (painel && !painel.isDestroyed() && !painel.isVisible() && !TESTE) { painel.destroy(); painel = null; } }, 90e3); }
function abrePainel() {
  clearTimeout(RECEM.t); if (painel && !painel.isDestroyed()) return painel; painel = new BrowserWindow({ width: 1240, height: 800, minWidth: 980, minHeight: 640, show: false, backgroundColor: '#1b110c', title: 'Onion', icon: path.join(RAIZ, 'recursos', 'onion-logo.png'), autoHideMenuBar: true, webPreferences: WEB }); painel.removeMenu(); painel.loadFile(path.join(RAIZ, 'src', 'tela', 'painel.html')); painel.on('close', e => { if (!app.isQuitting) { e.preventDefault(); guardaPainel(); } }); painel.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); painel.webContents.on('will-navigate', e => e.preventDefault()); return painel;
}
const WEB = { preload: path.join(__dirname, 'ponte.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false };
function janelas() {
  const web = { preload: path.join(__dirname, 'ponte.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false };
  abrePainel();
  aviso = new BrowserWindow({ width: 800, height: 600, show: false, frame: false, transparent: true, resizable: false, movable: false, focusable: false, skipTaskbar: true, hasShadow: false, fullscreenable: false, title: 'Onion por cima', webPreferences: web }); aviso.setIgnoreMouseEvents(true); aviso.setAlwaysOnTop(true, 'screen-saver'); aviso.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }); aviso.loadFile(path.join(RAIZ, 'src', 'tela', 'aviso.html'));
  for (const w of [aviso]) { w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault()); } ipcMain.on('aviso-acabou', () => { if (!aviso.isDestroyed()) aviso.hide(); });
}
app.whenReady().then(async () => {
  E = new Estado(app.getPath('userData')); builds = new Builds(app.getPath('userData')); precos = new Precos(path.join(app.getPath('userData'), 'precos-poe2.json'), (u, o) => net.fetch(u, o), `Onion-PoE2/${app.getVersion()} (contato: github.com/ChakaBr/Onion)`); registro = new Registro(); botoes = new Botoes(() => [{ id: 'olhar', mascara: D().botao, segurar: !D().botaoMenu }, { id: 'menu', mascara: D().botaoMenu }], (id, fase) => { if (id === 'menu' || fase === 'segurou') alterna(); else olhar('controle'); });
  olho = new Olho(...exeOlho()); olho.on('pronto', () => { status.olho = 'pronto'; manda(); vigia(); }); olho.on('falha', m => { status.olho = 'falha: ' + m; manda(); }); olho.on('controle', controle);
  E.mudou = agendaCopia; escolhe(); janelas(); olho.liga(); olho.escuta(true); teclas(); registro.on('nivel', subiu); registro.on('area', e => { auto.cidade = /town|hideout|refuge|encampment/i.test(e.codigo); if (auto.cidade && !e.passado) setTimeout(() => { if (Date.now() > auto.ate) avisaTroca(); }, TESTE ? 50 : 6000); }); registro.on('lugar', e => { eu().lugar = e.nome; manda(); });
  try { bandeja = new Tray(nativeImage.createFromPath(path.join(RAIZ, 'recursos', 'onion-logo.png')).resize({ width: 32, height: 32 })); bandeja.setToolTip('Onion'); bandejaMenu(); bandeja.on('click', () => alterna()); } catch {}
  painel.once('ready-to-show', () => { if (!process.argv.includes('--quieto')) { painel.show(); manda(); } atalho(process.argv); const abriu = abreArquivo(process.argv); if (!TESTE) (pastaCopia() ? emDia() : abriu ? null : ligaSozinho()); }); setInterval(() => { if (!TESTE) emDia(); }, 3 * 60e3); for (const t of [45e3, 3 * 60e3, 10 * 60e3]) setTimeout(() => { if (!TESTE) ligaSozinho(); }, t); /* o programa da nuvem pode abrir depois do Onion */ setInterval(vigia, 5000); const novidades = () => { precos.atualiza().then(manda); builds.atualiza('poe2', (u, o) => net.fetch(u, o)).then(n => { if (n) { escolhe(); manda(); } }); procuraVersao(); }; setTimeout(novidades, 3000); setInterval(novidades, 60 * 60e3); setInterval(() => precos.atualiza().then(manda), 20 * 60e3);
  if (TESTE) require(path.join(RAIZ, 'testes', 'roteiro.js'))({ app, painel, aviso, ACOES, olhar, emDia, ligaSozinho, estado: () => ({ sessao, status, D: D(), eu: eu(), atual, visao: visao() }), olho, registro });
});
app.on('second-instance', (_, args) => { if (!atalho(args) && !abreArquivo(args)) alterna('inicio'); }); app.on('window-all-closed', () => {}); app.on('before-quit', () => { app.isQuitting = true; }); app.on('will-quit', () => { globalShortcut.unregisterAll(); if (olho) olho.desliga(); if (registro) registro.fecha(); if (E) { E.mudou = null; E.jaSalva(); if (tCopia) try { const c = COPIA.monta(E, builds, app.getVersion(), { junta: true, vistas: D().copia.visto || {} }); if (c.sinal !== D().copia.sinal) fs.writeFileSync(path.join(pastaCopia(), COPIA.nome()), JSON.stringify({ ...c, em: Math.max(c.em, (D().copia.em || 0) + 1) })); } catch {} } });
process.on('uncaughtException', e => console.error('erro:', e.stack));
