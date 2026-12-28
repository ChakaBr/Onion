// Exporta a build para o planejador que já vem dentro do Path of Exile 2 (arquivo .build) e também lê arquivos .build.
const AR = require('./dados/arvore.json').nos, G = require('./dados/gemas.json'); const porCodigo = new Map(Object.entries(AR).map(([id, n]) => [n[4], +id])), gemaPorCodigo = new Map(Object.entries(G).map(([n, g]) => [g[0], n]));
const AT = { I: 'INTELIGÊNCIA', D: 'DESTREZA', F: 'FORÇA' };
function exportar(b) {
  const ps = b.passivas || {}, vistos = new Set(), passives = [], poe = (id, ws, txt) => { const n = AR[id]; if (!n || vistos.has(id)) return; vistos.add(id); passives.push({ id: n[4], ...(ws ? { weapon_set: ws } : {}), ...(txt ? { additional_text: txt } : {}) }); };
  for (const id of ps.base || []) poe(id); const f = ps.feitas || {}; for (const id of f.geral || []) poe(id); for (const k of [1, 2]) for (const id of f[k] || []) poe(id, k, `Conjunto ${k}.`);
  (ps.seq || []).forEach(([id, c, a], i) => { if (c === 3) return; poe(id, c || 0, `Número ${i + 1} do mapa. ${c ? 'Só conjunto ' + c : 'Vale nos 3 conjuntos'}.${a ? ' Escolha ' + AT[a] + '.' : ''}`); });
  const skills = (b.habilidades || []).filter(h => G[h.en] && !h.antes).map(h => ({ id: G[h.en][0], additional_text: [h.botao && 'Botão ' + h.botao, h.conjunto && 'Conjunto ' + h.conjunto, h.nota, h.quando].filter(Boolean).join('. ') || undefined, support_skills: h.suportes.map(s => G[s.en]).filter(Boolean).map(g => g[0]) }));
  return { name: 'Onion - ' + b.nome, author: b.autor || 'Onion', link: (b.links || {}).guia || '', description: 'Gerado pelo Onion.' + ((ps.seq || []).some(x => x[1] === 3) ? ' O conjunto 3 não cabe neste formato: siga o mapa do Onion.' : ''), ascendancy: b.codigoAscendencia || undefined, passives, skills, inventory_slots: b.equipamento && b.equipamento.arma ? [{ inventory_id: 'Weapon1', additional_text: b.equipamento.arma.titulo + '. ' + (b.equipamento.arma.nota || '') }] : [] };
}
function importar(j, porEn) {
  if (!j || !Array.isArray(j.skills) && !Array.isArray(j.passives)) throw new Error('Este arquivo não é uma build do planejador do jogo.'); const nome = en => ({ en, pt: (porEn.get(en) || [en])[0] }), cod = s => (typeof s === 'string' ? s : s.id);
  const habilidades = (j.skills || []).map(s => [gemaPorCodigo.get(cod(s)), s]).filter(x => x[0]).map(([en, s]) => ({ ...nome(en), botao: '', conjunto: 0, nota: s.additional_text || '', suportes: (s.support_skills || []).map(x => gemaPorCodigo.get(cod(x))).filter(Boolean).map(nome) }));
  const seq = (j.passives || []).map(p => (typeof p === 'string' ? { id: p } : p)).map(p => [porCodigo.get(p.id), p.weapon_set || 0, '']).filter(p => p[0]);
  return { nome: j.name || 'Build importada', autor: j.author || '', links: { guia: j.link || '' }, codigoAscendencia: j.ascendancy || '', habilidades, passivas: seq.length ? { base: [], feitas: {}, seq, paradas: seq.map((_, i) => [i + 1]) } : null };
}
module.exports = { exportar, importar };
