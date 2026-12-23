// Pure scoring logic, shared by the page and test.mjs.
export const fieldsOf = t => t.type === 'form' ? t.fields : t.type === 'grid' ? t.rows.flat().filter(c => c.id) : [];
const norm = s => String(s ?? '').trim().toLowerCase();

// Deterministic shuffle, so an ordering task never opens in its solved order.
export function shuffled(n, seed) {
  let x = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), a;
  const rnd = k => (x = (x * 1664525 + 1013904223) >>> 0, Math.floor(x / 4294967296 * k));
  do {
    a = [...Array(n).keys()];
    for (let i = n - 1; i; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  } while (a.filter((v, i) => v === i).length > 1);
  return a;
}

export function initial(sim) {
  const st = {};
  for (const t of sim.tasks) {
    if (t.type === 'order') st[t.id] = shuffled(t.items.length, sim.id + t.id);
    else if (t.type === 'spot') st[t.id] = {};
    else if (t.type === 'term') st[t.id] = t.shell.init();
    else for (const f of fieldsOf(t)) st[f.id] = f.start ?? (f.kind === 'toggle' ? false : '');
  }
  return st;
}

export function solved(sim) {
  const st = {};
  for (const t of sim.tasks) {
    if (t.type === 'order') st[t.id] = t.items.map((_, i) => i);
    else if (t.type === 'spot') st[t.id] = Object.fromEntries(t.parts.map((p, i) => [i, !!p.bad]));
    else if (t.type === 'term') { st[t.id] = t.shell.init(); t.solution.forEach(c => t.shell.run(c, st[t.id])); }
    else for (const f of fieldsOf(t)) st[f.id] = f.answer;
  }
  return st;
}

// Returns { key: true|false }, one entry per scored item.
export function grade(sim, st) {
  const r = {};
  for (const t of sim.tasks) {
    if (t.type === 'order') t.items.forEach((_, i) => r[`${t.id}:${i}`] = st[t.id][i] === i);
    else if (t.type === 'spot') t.parts.forEach((p, i) => { if (!p.plain) r[`${t.id}:${i}`] = !!st[t.id][i] === !!p.bad; });
    else if (t.type === 'term') t.goals.forEach((g, i) => r[`${t.id}:${i}`] = !!g.test(st[t.id]));
    else for (const f of fieldsOf(t)) r[f.id] = f.kind === 'toggle' ? !!st[f.id] === f.answer : [f.answer, ...(f.accept || [])].some(a => norm(st[f.id]) === norm(a));
  }
  return r;
}
