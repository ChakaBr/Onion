// Junta as palavras lidas em linhas e as linhas em quadros (janelinhas de item, listas, títulos).
// palavra: [texto, x, y, largura, altura, r, g, b, fundo]
function linhas(brutas, inteiras) { // inteiras: não parte a linha quando há um vão grande no meio
  const ws = []; for (const l of brutas) for (const p of l) ws.push({ t: p[0], x: p[1], y: p[2], w: p[3], h: p[4], c: [p[5], p[6], p[7]], f: p[8] });
  // altura típica: maiúsculas e minúsculas têm caixas diferentes, então compara pelo meio da linha
  ws.sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2);
  const fileiras = [];
  for (const w of ws) {
    const m = w.y + w.h / 2; let r = null;
    for (let i = fileiras.length - 1; i >= 0 && i > fileiras.length - 12; i--) { const f = fileiras[i]; if (Math.abs(f.m - m) < Math.max(4, Math.min(f.h, w.h) * .45)) { r = f; break; } }
    if (!r) fileiras.push(r = { m, h: w.h, ws: [] });
    r.ws.push(w); r.m = r.ws.reduce((s, q) => s + q.y + q.h / 2, 0) / r.ws.length; r.h = Math.max(r.h, w.h);
  }
  const out = [];
  for (const f of fileiras) {
    f.ws.sort((a, b) => a.x - b.x); let at = [];
    const fecha = () => { if (at.length) out.push(monta(at)); at = []; };
    for (const w of f.ws) { if (at.length && !inteiras) { const u = at[at.length - 1]; if (w.x - u.x - u.w > Math.max(Math.min(u.h, w.h * 1.6), 12) * 2.2) fecha(); } at.push(w); }
    fecha();
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}
function monta(ws) {
  const x = Math.min(...ws.map(w => w.x)), y = Math.min(...ws.map(w => w.y)), x2 = Math.max(...ws.map(w => w.x + w.w)), y2 = Math.max(...ws.map(w => w.y + w.h));
  const g = ws.reduce((a, w) => w.w > a.w ? w : a, ws[0]);
  return { t: ws.map(w => w.t).join(' '), x, y, w: x2 - x, h: y2 - y, c: g.c, f: Math.min(...ws.map(w => w.f)), ws };
}
// agrupa linhas empilhadas que dividem a mesma coluna
function quadros(ls) {
  const pai = ls.map((_, i) => i), raiz = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; };
  const alt = ls.map(l => l.h).sort((a, b) => a - b)[ls.length >> 1] || 12;
  for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
    const a = ls[i], b = ls[j]; if (b.y > a.y + a.h + alt * 7) break;
    const vao = b.y - (a.y + a.h), h = Math.min(Math.max(a.h, b.h), alt * 1.6); if (vao < -a.h * .5 || b.y < a.y + a.h * .4) continue;
    const o = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x); if (o <= 0) continue;
    const dc = Math.abs(a.x + a.w / 2 - b.x - b.w / 2), centro = dc < alt * 1.1, junto = o >= Math.min(a.w, b.w) * .5 && dc < Math.max(a.w, b.w) * .5;
    if ((centro && vao < h * 3.6) || (junto && vao < h * 1.7)) pai[raiz(i)] = raiz(j);
  }
  const g = new Map(); ls.forEach((l, i) => { const r = raiz(i); if (!g.has(r)) g.set(r, []); g.get(r).push(l); });
  return [...g.values()].map(l => { l.sort((a, b) => a.y - b.y || a.x - b.x); const x = Math.min(...l.map(q => q.x)), y = Math.min(...l.map(q => q.y)); return { linhas: l, x, y, w: Math.max(...l.map(q => q.x + q.w)) - x, h: Math.max(...l.map(q => q.y + q.h)) - y }; });
}
module.exports = { linhas, quadros };
