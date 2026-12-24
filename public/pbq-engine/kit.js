// Builders for simulation content, shared by every PBQ set.
export const sel = (id, label, options, answer, start) => ({ id, label, kind: 'select', options, answer, start });
export const txt = (id, label, answer, start = '', accept) => ({ id, label, kind: 'text', answer, start, accept });
export const tog = (id, label, start, answer) => ({ id, label, kind: 'toggle', start, answer });
export const cell = (id, options, answer) => ({ id, kind: 'select', options, answer });
export const tcell = (id, answer) => ({ id, kind: 'text', answer });
export const table = (head, rows) => `<table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
// One-column matching worksheet: rows are [prompt, answer].
export const pick = (id, title, head, options, rows) => ({ type: 'grid', id, title, head, rows: rows.map(([q, a], i) => [q, cell(id + (i + 1), options, a)]) });
// Network diagram. nodes: { id: [x, y, title, subtitle, hub] }, links: [from, to, label, label near from, label near to]
export function topo(label, w, h, nodes, links) {
  const W = 134, H = 46, edge = (a, b) => { const x = Math.abs(b[0] - a[0]), y = Math.abs(b[1] - a[1]); return Math.min(W / 2 / x, H / 2 / y) + 27 / Math.hypot(x, y); };
  const at = (a, b, k) => `x="${Math.round(a[0] + (b[0] - a[0]) * k)}" y="${Math.round(a[1] + (b[1] - a[1]) * k) + 4}"`;
  return `<svg class="topo" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${links.map(([a, b]) => `<line x1="${nodes[a][0]}" y1="${nodes[a][1]}" x2="${nodes[b][0]}" y2="${nodes[b][1]}"/>`).join('')}${links.map(([a, b, m, p, q]) => [[m, .5], [p, edge(nodes[a], nodes[b])], [q, 1 - edge(nodes[a], nodes[b])]].filter(x => x[0]).map(([t, k]) => `<text class="l" ${at(nodes[a], nodes[b], k)}>${t}</text>`).join('')).join('')}${Object.values(nodes).map(([x, y, t, s, hub]) => `<g${hub ? ' class="hub"' : ''}><rect x="${x - W / 2}" y="${y - H / 2}" width="${W}" height="${H}"/><text class="t" x="${x}" y="${y + (s ? -3 : 5)}">${t}</text>${s ? `<text x="${x}" y="${y + 14}">${s}</text>` : ''}</g>`).join('')}</svg>`;
}
