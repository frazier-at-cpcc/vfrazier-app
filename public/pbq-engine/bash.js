// A small Linux shell for simulations. It works on an in-memory file list and never touches a real system.
// bash({ user, host, files: { name: text or { text, mode } }, cmds: { name: (args, state) => text }, help: [names], state })

/* ---------- SHA-256, so that checksum exercises give real values ---------- */
export function sha256(text) {
  const frac = x => Math.floor((x - Math.floor(x)) * 4294967296), K = [], H = [];
  for (let n = 2; K.length < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (H.length < 8) H.push(frac(Math.sqrt(n)) | 0); K.push(frac(Math.cbrt(n)) | 0); } }
  const b = [...new TextEncoder().encode(text)], bits = b.length * 8;
  b.push(128); while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(Math.floor(bits / 2 ** (8 * i)) & 255);
  const r = (x, n) => x >>> n | x << 32 - n;
  for (let o = 0; o < b.length; o += 64) {
    const w = Array.from({ length: 16 }, (_, i) => b[o + 4 * i] << 24 | b[o + 4 * i + 1] << 16 | b[o + 4 * i + 2] << 8 | b[o + 4 * i + 3]);
    for (let i = 16; i < 64; i++) w[i] = w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ w[i - 15] >>> 3) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ w[i - 2] >>> 10) | 0;
    let [a, c, d, e, f, g, h, k] = H;
    for (let i = 0; i < 64; i++) {
      const t = k + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + (f & g ^ ~f & h) + K[i] + w[i] | 0, u = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & c ^ a & d ^ c & d) | 0;
      k = h; h = g; g = f; f = e + t | 0; e = d; d = c; c = a; a = t + u | 0;
    }
    [a, c, d, e, f, g, h, k].forEach((v, i) => { H[i] = H[i] + v | 0; });
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

/* ---------- Parser ---------- */
class Fail extends Error {}
export const fail = t => { throw new Fail(t); };
const lines = t => t === '' ? [] : t.replace(/\n$/, '').split('\n');
const join = a => a.length ? a.join('\n') + '\n' : '';

// Words and operators. A quoted word keeps its spaces and is never expanded.
function split(line) {
  const out = []; let i = 0;
  while (i < line.length) {
    if (/\s/.test(line[i])) { i++; continue; }
    const op = /^(&&|\|\||>>|[|>;<&])/.exec(line.slice(i));
    if (op) { out.push({ op: op[0] }); i += op[0].length; continue; }
    let w = '', q = false;
    while (i < line.length && !/[\s|><;&]/.test(line[i])) {
      const c = line[i];
      if (c === '"' || c === "'") { const j = line.indexOf(c, i + 1); if (j < 0) fail('bash: unexpected EOF while looking for matching `' + c + "'"); w += line.slice(i + 1, j); i = j + 1; q = true; }
      else if (c === '\\' && i + 1 < line.length) { w += line[i + 1]; i += 2; }
      else { w += c; i++; }
    }
    out.push({ w, q });
  }
  return out;
}
const globRe = g => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');

// Separate single-letter options from operands. Letters in "val" take a value.
function opts(args, flags, val = '') {
  const o = {}, rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!/^-[^-]/.test(a)) { rest.push(a); continue; }
    for (let j = 1; j < a.length; j++) {
      if (val.includes(a[j])) { o[a[j]] = a.slice(j + 1) || args[++i]; if (o[a[j]] === undefined) fail(`option requires an argument -- '${a[j]}'`); break; }
      if (!flags.includes(a[j])) fail(`option -${a[j]} is not available in this simulation`);
      o[a[j]] = true;
    }
  }
  return [o, rest];
}

const path = p => p.replace(/^\.\//, '').replace(/^~\//, '').replace(/\/+$/, '');
export const read = (s, name, cmd) => {
  const f = s.files[path(name)];
  if (f) return f.text;
  return fail(`${cmd}: ${name}: ${Object.keys(s.files).some(k => k.startsWith(path(name) + '/')) || /^[.~]?$/.test(path(name)) ? 'Is a directory' : 'No such file or directory'}`);
};
const input = (s, names, stdin, cmd) => names.length ? names.map(n => read(s, n, cmd)).join('') : stdin ?? fail(`${cmd}: name a file, or send text through a pipe`);
const regex = (p, f) => { try { return new RegExp(p, f); } catch { return fail(`invalid regular expression: ${p}`); } };

const TOOLS = {
  ls(a, s) {
    const [o, r] = opts(a, 'la1h'), names = Object.keys(s.files), out = [];
    for (const t of r.length ? r : ['']) {
      const p = path(t), dir = p === '' || p === '.' ? '' : p + '/';
      if (s.files[p]) { out.push(p); continue; }
      const inside = [...new Set(names.filter(n => n.startsWith(dir) && (dir || n[0] !== '/')).map(n => { const x = n.slice(dir.length), k = x.indexOf('/'); return k < 0 ? x : x.slice(0, k + 1); }))].sort();
      if (!inside.length) fail(`ls: cannot access '${t}': No such file or directory`);
      out.push(...inside.map(n => dir + n));
    }
    if (!o.l) return join(out.map(n => r.length === 1 && !s.files[path(r[0])] ? n.slice(path(r[0]).length ? path(r[0]).length + 1 : 0) : n));
    const bits = m => [...m].map(d => (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-')).join('');
    return join(out.map(n => { const f = s.files[n]; return f ? `-${bits(f.mode)} ${f.owner} ${String(f.size ?? f.text.length).padStart(6)} ${n}` : `drwxr-xr-x ${s.user}   4096 ${n}`; }));
  },
  cat: (a, s, i) => input(s, a, i, 'cat'),
  head(a, s, i) { const [o, r] = opts(a.map(x => x.replace(/^-(\d+)$/, '-n$1')), '', 'n'); return join(lines(input(s, r, i, 'head')).slice(0, +(o.n ?? 10))); },
  tail(a, s, i) { const [o, r] = opts(a.map(x => x.replace(/^-(\d+)$/, '-n$1')), '', 'n'), n = +(o.n ?? 10); return join(n ? lines(input(s, r, i, 'tail')).slice(-n) : []); },
  grep(a, s, i) {
    const [o, r] = opts(a, 'icvnEFowhr', 'e'), pat = o.e ?? r.shift() ?? fail('usage: grep [options] pattern [file]');
    let p = o.F ? pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : o.E ? pat : pat.replace(/\\\|/g, '|'); if (o.w) p = `\\b(?:${p})\\b`;
    const re = regex(p, 'g' + (o.i ? 'i' : '')), many = r.length > 1 && !o.h, out = [];
    for (const n of r.length ? r : [null]) {
      const t = lines(n === null ? input(s, [], i, 'grep') : read(s, n, 'grep')), tag = many ? n + ':' : ''; let c = 0;
      t.forEach((l, k) => { re.lastIndex = 0; if (re.test(l) === !!o.v) return; c++; if (o.c) return; for (const x of o.o && !o.v ? l.match(re) : [l]) out.push(tag + (o.n ? k + 1 + ':' : '') + x); });
      if (o.c) out.push(tag + c);
    }
    return join(out);
  },
  cut(a, s, i) {
    const [o, r] = opts(a, '', 'df'); if (!o.f) fail('cut: you must specify a list of fields');
    const want = o.f.split(',').flatMap(x => { const m = /^(\d+)(?:-(\d+))?$/.exec(x) || fail(`cut: invalid field value '${x}'`); return Array.from({ length: (m[2] || m[1]) - m[1] + 1 }, (_, k) => +m[1] + k); });
    return join(lines(input(s, r, i, 'cut')).map(l => { const f = l.split(o.d ?? '\t'); return f.length < 2 ? l : want.map(k => f[k - 1]).filter(x => x !== undefined).join(o.d ?? '\t'); }));
  },
  sort(a, s, i) {
    const [o, r] = opts(a, 'nru', 'kt'), f = l => { if (!o.k) return l; const p = o.t ? l.split(o.t) : l.trim().split(/\s+/); return p[parseInt(o.k) - 1] ?? ''; }, num = o.n || /n/.test(o.k || ''), rev = o.r || /r/.test(o.k || '');
    const t = lines(input(s, r, i, 'sort')).sort((x, y) => { const c = num ? (parseFloat(f(x)) || 0) - (parseFloat(f(y)) || 0) : f(x) < f(y) ? -1 : f(x) > f(y) ? 1 : 0; return (c || (x < y ? -1 : x > y ? 1 : 0)) * (rev ? -1 : 1); });
    return join(o.u ? t.filter((l, k) => l !== t[k - 1]) : t);
  },
  uniq(a, s, i) {
    const [o, r] = opts(a, 'cd'), g = [];
    for (const l of lines(input(s, r, i, 'uniq'))) g.at(-1)?.[0] === l ? g.at(-1)[1]++ : g.push([l, 1]);
    return join(g.filter(x => !o.d || x[1] > 1).map(([l, n]) => o.c ? String(n).padStart(7) + ' ' + l : l));
  },
  wc(a, s, i) { const [o, r] = opts(a, 'lwc'), t = input(s, r, i, 'wc'), v = [lines(t).length, t.split(/\s+/).filter(Boolean).length, t.length], k = ['l', 'w', 'c'], any = k.some(x => o[x]); return v.filter((_, n) => !any || o[k[n]]).join(' ') + (r.length ? ' ' + r.join(' ') : '') + '\n'; },
  awk(a, s, i) {
    const [o, r] = opts(a, '', 'F'), src = (r.shift() ?? fail('usage: awk \'{print $1}\' [file]')).trim(), no = () => fail('awk: this simulation supports conditions, print, and sums such as {n[$2] += $5} END {for (k in n) print k, n[k]}');
    const recs = lines(input(s, r, i, 'awk')).map(l => { const f = o.F ? l.split(o.F) : l.trim().split(/\s+/); return n => n === 'NF' ? f.at(-1) : +n ? f[n - 1] ?? '' : l; }), FLD = '\\$(\\d+|NF)';
    const list = e => { const p = e.trim() ? e.split(',').map(x => x.trim()) : ['$0'], one = x => { let m; return (m = /^\$(\d+|NF)$/.exec(x)) ? g => g(m[1]) : (m = /^"([^"]*)"$/.exec(x)) ? () => m[1] : no(); }, f = p.map(one); return g => f.map(x => x(g)).join(' '); };
    const cond = c => {
      if (!c) return () => true;
      const all = c.split('&&').map(x => { let m; x = x.trim();
        if ((m = /^\/(.*)\/$/.exec(x))) { const re = regex(m[1]); return g => re.test(g(0)); }
        if ((m = new RegExp(`^${FLD}\\s*(==|!=|>=|<=|>|<|!?~)\\s*(?:"([^"]*)"|/(.*)/|(-?[\\d.]+))$`).exec(x))) {
          const [, f, op, str, re, n] = m, v = str ?? n;
          if (op.endsWith('~')) { const t = regex(re ?? v); return g => t.test(g(f)) === (op === '~'); }
          return g => { const x = str !== undefined ? g(f) : +g(f), y = str !== undefined ? str : +n; return { '==': x === y, '!=': x !== y, '>': x > y, '<': x < y, '>=': x >= y, '<=': x <= y }[op]; };
        }
        return no(); });
      return g => all.every(f => f(g));
    };
    let m;
    if ((m = new RegExp(`^([^{]*)\\{\\s*(\\w+)\\s*(?:\\+=\\s*${FLD}|(\\+\\+))\\s*;?\\s*\\}\\s*END\\s*\\{\\s*print\\s+\\2\\s*;?\\s*\\}$`).exec(src))) { const c = cond(m[1].trim()); return recs.filter(c).reduce((t, g) => t + (m[4] ? 1 : +g(m[3]) || 0), 0) + '\n'; }
    if ((m = new RegExp(`^([^{]*)\\{\\s*(\\w+)\\[${FLD}\\]\\s*(?:\\+=\\s*${FLD}|(\\+\\+))\\s*;?\\s*\\}\\s*END\\s*\\{\\s*for\\s*\\(\\s*(\\w+)\\s+in\\s+\\2\\s*\\)\\s*\\{?\\s*print\\s+(\\6\\s*,\\s*\\2\\[\\6\\]|\\2\\[\\6\\]\\s*,\\s*\\6)\\s*;?\\s*\\}?\\s*\\}$`).exec(src))) {
      const c = cond(m[1].trim()), t = new Map(); recs.filter(c).forEach(g => t.set(g(m[3]), (t.get(g(m[3])) || 0) + (m[5] ? 1 : +g(m[4]) || 0)));
      return join([...t].map(([k, v]) => m[7].startsWith(m[6]) ? `${k} ${v}` : `${v} ${k}`));
    }
    if ((m = /^([^{]*)(?:\{\s*print\s*([^};]*);?\s*\})?$/.exec(src)) && src) { const c = cond(m[1].trim()), p = list(m[2] || ''); return join(recs.filter(c).map(p)); }
    return no();
  },
  sed(a, s, i) {
    const [o, r] = opts(a, 'iE'), e = r.shift() ?? '', d = e[1], m = e[0] === 's' && d ? e.slice(2).split(d) : [];
    if (m.length !== 3 || !/^[gi]*$/i.test(m[2])) fail("sed: this simulation supports substitution, as in sed -i 's/old/new/' file");
    const re = regex(m[0], m[2].toLowerCase()), sub = t => join(lines(t).map(l => l.replace(re, () => m[1])));
    if (!o.i) return sub(input(s, r, i, 'sed'));
    if (!r.length) fail('sed: no input files');
    for (const f of r) { const t = read(s, f, 'sed'); lock(s, path(f), 'sed'); s.files[path(f)].text = sub(t); }
    return '';
  },
  diff(a, s) {
    const [, r] = opts(a, 'u'); if (r.length !== 2) fail('usage: diff file1 file2');
    const [x, y] = r.map(f => lines(read(s, f, 'diff'))), out = [];
    if (x.length !== y.length) return `Files ${r[0]} and ${r[1]} have a different number of lines: ${x.length} and ${y.length}\n`;
    x.forEach((l, k) => { if (l !== y[k]) out.push(`${k + 1}c${k + 1}`, '< ' + l, '---', '> ' + y[k]); });
    return join(out);
  },
  sha256sum(a, s, i) {
    const [o, r] = opts(a.map(x => x === '--check' ? '-c' : x), 'c');
    if (!o.c) return r.length ? join(r.map(f => `${s.files[path(f)]?.sha ?? sha256(read(s, f, 'sha256sum'))}  ${f}`)) : sha256(input(s, [], i, 'sha256sum')) + '  -\n';
    const out = [], list = lines(input(s, r, i, 'sha256sum')); let bad = 0;
    if (!list.length || !list.every(l => /^[0-9a-f]{64}\s+\S+$/i.test(l))) fail(`sha256sum: ${r[0] ?? 'standard input'}: no properly formatted SHA256 checksum lines found`);
    for (const l of list) { const [h, f] = l.split(/\s+/), t = s.files[path(f)], ok = t && (t.sha ?? sha256(t.text)) === h; if (!ok) bad++; out.push(`${f}: ${ok ? 'OK' : t ? 'FAILED' : 'FAILED open or read'}`); }
    s.did[bad ? 'checkFailed' : 'checkOk'] = sig(s);
    if (bad) out.push(`sha256sum: WARNING: ${bad} computed checksum${bad > 1 ? 's' : ''} did NOT match`);
    return bad ? fail(out.join('\n')) : join(out);
  },
  cp(a, s) { const [, r] = opts(a, 'fpv'); if (r.length !== 2) fail('usage: cp source destination'); const t = read(s, r[0], 'cp'); let d = path(r[1]); if (d === '.' || d === '' || Object.keys(s.files).some(n => n.startsWith(d + '/'))) d = (d === '.' || d === '' ? '' : d + '/') + path(r[0]).split('/').at(-1); lock(s, d, 'cp'); s.files[d] = { ...s.files[path(r[0])], mode: s.files[d]?.mode ?? '644', owner: s.files[d]?.owner ?? s.user, text: t }; return ''; },
  mv(a, s) { const [, r] = opts(a, 'f'); lock(s, path(r[0] ?? ''), 'mv'); TOOLS.cp(a, s); if (path(r[0]) !== path(r[1])) delete s.files[path(r[0])]; return ''; },
  rm(a, s) { const [, r] = opts(a, 'f'); if (!r.length) fail('rm: missing operand'); for (const f of r) { read(s, f, 'rm'); lock(s, path(f), 'rm'); delete s.files[path(f)]; } return ''; },
  chmod(a, s) {
    const [m, ...r] = a; if (!r.length) fail('usage: chmod mode file');
    for (const f of r) {
      read(s, f, 'chmod'); lock(s, path(f), 'chmod'); const F = s.files[path(f)];
      if (/^0?[0-7]{3}$/.test(m)) { F.mode = m.slice(-3); continue; }
      const x = /^([ugoa]*)([-+=])([rwx]*)$/.exec(m) || fail(`chmod: invalid mode: '${m}'`), bits = [...x[3]].reduce((t, c) => t | { r: 4, w: 2, x: 1 }[c], 0), who = !x[1] || x[1].includes('a') ? 'ugo' : x[1];
      F.mode = [...'ugo'].map((w, k) => { const v = +F.mode[k]; return !who.includes(w) ? v : x[2] === '+' ? v | bits : x[2] === '-' ? v & ~bits : bits; }).join('');
    }
    return '';
  },
  echo: a => (a[0] === '-n' ? a.slice(1).join(' ') : a.join(' ') + '\n'),
  pwd: (a, s) => `/home/${s.user}\n`, whoami: (a, s) => s.user + '\n', hostname: (a, s) => s.host + '\n'
};
const lock = (s, f, cmd) => { if (s.locked.some(d => f.startsWith(d))) fail(`${cmd}: cannot modify '${f}': Read-only file system`); };
const sig = s => JSON.stringify(Object.entries(s.files).map(([n, f]) => [n, f.text]));
export const checked = s => s.did.checkOk === sig(s); // the last successful checksum run covers the files as they are now

/* ---------- Shell ---------- */
export function bash({ user = 'analyst', host, files = {}, locked = [], cmds = {}, state = {} }) {
  const all = { ...TOOLS, ...cmds };
  const pipeline = (words, s) => {
    let stdin; const parts = [[]];
    for (const w of words) w.op === '|' ? parts.push([]) : parts.at(-1).push(w);
    for (const part of parts) {
      const args = []; let to;
      for (let i = 0; i < part.length; i++) {
        const { op, w, q } = part[i];
        if (op === '>' || op === '>>') { to = [op, part[++i]?.w ?? fail("bash: syntax error near unexpected token `newline'")]; continue; }
        if (op) fail(`bash: ${op} is not available in this simulation`);
        const hit = !q && /[*?]/.test(w) ? Object.keys(s.files).filter(n => globRe(path(w)).test(n)).sort() : [];
        args.push(...(hit.length ? hit : [w]));
      }
      if (args[0] === 'sudo') args.shift();
      const name = args.shift(); if (!name) fail('bash: syntax error: a command is missing');
      if (!Object.hasOwn(all, name)) fail(`${name}: command not found. Enter help for the list of commands.`);
      let out;
      try { out = all[name](args, s, stdin) ?? ''; } catch (e) { if (e instanceof Fail && e.message && !/[:]/.test(e.message.slice(0, 40)) && !/^(usage|Usage)/.test(e.message)) e.message = `${name}: ${e.message}`; throw e; }
      if (to) { const f = path(to[1]); if (f !== '/dev/null') { lock(s, f, 'bash'); s.files[f] = { mode: '644', owner: s.user, ...s.files[f], text: (to[0] === '>>' ? s.files[f]?.text ?? '' : '') + out }; } out = ''; }
      stdin = out;
    }
    return stdin;
  };
  return {
    init: () => ({ user, host, locked, did: {}, ...JSON.parse(JSON.stringify(state)), files: Object.fromEntries(Object.entries(files).map(([n, f]) => [n, { mode: '644', owner: user, ...(typeof f === 'string' ? { text: f } : f) }])) }),
    prompt: s => `${s.user}@${s.host}:~$`,
    run(line, s) {
      if (!line.trim()) return '';
      if (/^\s*(clear|cls)\s*$/.test(line)) return null;
      if (/^\s*(help|\?)\s*$/.test(line)) return `Commands for this task:\n  ${Object.keys(cmds).sort().join('  ') || 'none'}\nGeneral commands:\n  ${[...Object.keys(TOOLS), 'clear'].sort().join('  ')}\nYou can join commands with | and &&, and save output with >.`;
      let out = '';
      try {
        const groups = [[]];
        for (const w of split(line)) w.op === '&&' || w.op === ';' ? groups.push([]) : groups.at(-1).push(w);
        for (const g of groups) if (g.length || groups.length > 1) out += pipeline(g, s);
      } catch (e) { if (!(e instanceof Fail)) throw e; out += e.message; }
      return out.replace(/\n$/, '');
    }
  };
}
