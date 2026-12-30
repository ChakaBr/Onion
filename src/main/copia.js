// A cópia das informações do jogador: um arquivo só (.onion) para levar a outro computador, ou para manter sempre em dia em uma pasta (a do Google Drive, por exemplo).
// Nada vai para a internet por aqui: o arquivo fica onde o jogador escolher.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const EXT = '.onion', LEVA = ['jogo', 'build', 'eu', 'jogos', 'limite', 'voz', 'volume', 'segundos', 'sozinho', 'tecla', 'teclaMenu', 'botao', 'botaoMenu', 'tamanho', 'espera', 'filtro', 'mapa', 'avisarTroca', 'comecarComJogo', 'esquema', 'icones', 'filtroFeito'], MAX = 20e6; // 'registro' e 'copia' são deste computador
const maquina = () => (process.env.ONION_MAQUINA || os.hostname() || 'computador').replace(/[^\p{L}\d_-]/gu, '').slice(0, 40) || 'computador', nome = () => `Onion - ${maquina()}${EXT}`;
const chaveDe = n => String(n || '').toLowerCase(), ehObj = o => !!o && typeof o === 'object' && !Array.isArray(o);

// só o que muda a vida do jogador entra na conta de "mudou": lugar no mapa e hora em que o item foi visto não contam
const FORA = ['filtroFeito', 'comecarComJogo'], sinal = (dados, builds) => crypto.createHash('sha1').update(JSON.stringify([LEVA.filter(k => !FORA.includes(k)).map(k => dados[k]), builds.map(b => [b.id, b.versao, b.etapa])], (k, v) => (k === 'visto' || k === 'lugar' ? undefined : v))).digest('hex');
function monta(E, builds, versao, mais = {}) {
  const dados = Object.fromEntries(LEVA.filter(k => E.d[k] !== undefined).map(k => [k, E.d[k]])), bs = [...builds.m.values()].filter(b => b.arquivo.startsWith(builds.pasta)).map(({ arquivo, minha, ...b }) => ({ ...b, minha: !!minha }));
  const eus = Object.values(E.d.eu || {}).filter(ehObj), ativo = (E.d.eu || {})[(E.d.build || {})[E.d.jogo]], eu = ehObj(ativo) && ativo.nivel ? ativo : [...eus].sort((a, b) => (b.nivel || 0) - (a.nivel || 0))[0] || {}; return { onion: 'copia', formato: 1, versao, computador: maquina(), em: Date.now(), nivel: eu.nivel || null, personagens: [...new Set(eus.map(e => e.personagem).filter(Boolean))], sinal: sinal(dados, bs), ...mais, dados, builds: bs };
}
// dois computadores na mesma pasta, cada um com o seu arquivo. "vistas" diz até que hora de cada outro já entrou naquela cópia
// "foram" são os estados por onde aquela cópia já passou
// igual: nada a fazer. antiga: já vi. segue: veio depois da minha e já conta com ela, pode entrar sozinha. conflito: os dois mudaram, quem decide é o jogador
function relacao(eu, c) {
  if (c.sinal === eu.sinal) return 'igual'; if (c.em <= ((eu.visto || {})[chaveDe(c.computador)] || 0)) return 'antiga'; if (eu.em && ((c.vistas || {})[chaveDe(eu.maquina)] || 0) >= eu.em) return 'segue';
  const aquiEra = (c.foram || []).includes(eu.sinal), laEra = (eu.foram || []).includes(c.sinal); return aquiEra === laEra ? 'conflito' : aquiEra ? 'segue' : 'antiga'; // um deles está parado onde o outro já esteve
}
const juntaForam = (a, c) => [...new Set([...(a || []), ...(Array.isArray(c.foram) ? c.foram : []), c.sinal].filter(x => typeof x === 'string' && x).reverse())].slice(0, 60).reverse();
function juntaVistas(a, c) { const r = { ...a }; for (const [k, v] of [...Object.entries(c.vistas || {}), [chaveDe(c.computador), c.em]]) if (Number.isFinite(+v)) r[k] = Math.max(r[k] || 0, +v); delete r[chaveDe(maquina())]; return r; }
function confere(t) {
  let c; try { c = JSON.parse(String(t).replace(/^\uFEFF/, '')); } catch { throw new Error('Este arquivo não é uma cópia do Onion, ou está incompleto.'); }
  if (!ehObj(c) || c.onion !== 'copia' || !ehObj(c.dados) || !ehObj(c.dados.eu)) throw new Error('Este arquivo não é uma cópia do Onion.'); if (c.formato > 1) throw new Error('Esta cópia é de um Onion mais novo. Atualize este e tente de novo.');
  c.builds = (Array.isArray(c.builds) ? c.builds : []).filter(b => ehObj(b) && typeof b.id === 'string' && /^[\w-]{1,120}$/.test(b.id) && typeof b.jogo === 'string' && Array.isArray(b.habilidades)); return c;
}
async function le(arq) { const s = await fs.promises.stat(arq); if (s.size > MAX) throw new Error('Este arquivo é grande demais para ser uma cópia do Onion.'); return confere(await fs.promises.readFile(arq, 'utf8')); }
async function grava(arq, c) { const t = arq + '.novo'; await fs.promises.writeFile(t, JSON.stringify(c)); await fs.promises.rename(t, arq).catch(async () => { await fs.promises.copyFile(t, arq); await fs.promises.unlink(t).catch(() => {}); }); return arq; }

// troca o que o Onion sabe pelo que está na cópia; o que havia aqui fica guardado em onion-antes.onion
function aplica(E, builds, c, versao) {
  const antes = path.join(E.pasta, 'onion-antes' + EXT); fs.writeFileSync(antes, JSON.stringify(monta(E, builds, versao)));
  const P = E.constructor.PADRAO, d = { ...JSON.parse(JSON.stringify(P)), registro: E.d.registro || '', copia: E.d.copia || {} }, fica = E.d.primeira ? [] : FORA; /* o filtro gravado e a abertura com o Windows são de cada computador, depois da primeira vez */ for (const k of LEVA) { const v = fica.includes(k) ? E.d[k] : c.dados[k]; if (v != null && (P[k] === undefined || (typeof v === typeof P[k] && Array.isArray(v) === Array.isArray(P[k])))) d[k] = v; }
  for (const b of c.builds) { const a = builds.pega(b.id); if (!a || (b.versao || 1) >= (a.versao || 1) || b.minha) builds.salva(b); }
  d.primeira = false; for (const k of Object.keys(E.d)) delete E.d[k]; Object.assign(E.d, d); E.jaSalva(); return antes;
}

// onde uma cópia costuma estar: a pasta escolhida, Downloads, Área de Trabalho, Documentos e as pastas de nuvem (Google Drive, OneDrive, Dropbox)
const soNuvem = ls => ls.filter(p => /drive|dropbox/i.test(p));
function lugares(casa = os.homedir(), letras = process.platform === 'win32' ? 'CDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => l + ':\\') : []) {
  const nuvem = ['Meu Drive', 'My Drive', 'Google Drive', path.join('Google Drive', 'Meu Drive'), path.join('Google Drive', 'My Drive')]; return [...['Downloads', 'Desktop', 'Documents', 'OneDrive', path.join('OneDrive', 'Desktop'), path.join('OneDrive', 'Documents'), 'Dropbox', ...nuvem].map(p => path.join(casa, p)), ...letras.flatMap(l => nuvem.slice(0, 3).map(p => path.join(l, p)))];
}
const espera = (p, ms, v) => Promise.race([p, new Promise(r => setTimeout(() => r(v), ms))]);
async function procura(pastas) { // até 4 pastas de fundura, mas só entra em pastas com cara de Onion depois da segunda
  const achadas = new Map(), vistas = new Set(); let n = 0;
  const entra = async (p, f) => {
    if (vistas.has(p) || ++n > 1500) return; vistas.add(p); let l; try { l = await espera(fs.promises.readdir(p, { withFileTypes: true }), 4000, []); } catch { return; }
    for (const e of l) { const q = path.join(p, e.name); if (e.isFile() && e.name.toLowerCase().endsWith(EXT)) { try { const c = await espera(le(q), 6000, null); if (c) achadas.set(c.computador + '|' + c.em, { arq: q, computador: String(c.computador || '').slice(0, 40), em: +c.em || 0, nivel: c.nivel, sinal: c.sinal, versao: c.versao, vistas: ehObj(c.vistas) ? c.vistas : {}, foram: Array.isArray(c.foram) ? c.foram : [], junta: !!c.junta, personagens: Array.isArray(c.personagens) ? c.personagens : Object.values(c.dados.eu).map(e => e && e.personagem).filter(Boolean) }); } catch {} } }
    if (f < 4) await Promise.all(l.filter(e => e.isDirectory() && !/^[.$]|node_modules/i.test(e.name) && (f < 2 || /onion|dados|backup|c[óo]pia/i.test(e.name))).map(e => entra(path.join(p, e.name), f + 1)));
  };
  await espera(Promise.all([...new Set(pastas.filter(Boolean))].map(p => entra(p, 1))), 20000); return [...achadas.values()].sort((a, b) => b.em - a.em);
}
module.exports = { chaveDe, relacao, juntaVistas, juntaForam, soNuvem, EXT, LEVA, maquina, nome, sinal, monta, confere, le, grava, aplica, lugares, procura };
