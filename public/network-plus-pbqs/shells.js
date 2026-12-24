// Command-line emulators. Each has init() -> state, prompt(state), run(line, state) -> text.
// run() returns null when the screen should clear.
const tidy = s => s.trim().replace(/\s+/g, ' ');

/* ---------- IPv4 helpers ---------- */
const isIp = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every(o => +o < 256);
const num = ip => ip.split('.').reduce((a, o) => a * 256 + +o, 0);
const dot = n => [24, 16, 8, 0].map(k => Math.floor(n / 2 ** k) % 256).join('.');
const maskLen = m => { const b = num(m).toString(2).padStart(32, '0'); return /^1*0*$/.test(b) ? b.replace(/0/g, '').length : -1; };
const netOf = (ip, len) => dot(Math.floor(num(ip) / 2 ** (32 - len)) * 2 ** (32 - len));

/* ---------- 1. Router and switch command line, in the style of Cisco IOS ---------- */
const FULL = { Fa: 'FastEthernet', Gi: 'GigabitEthernet' };
const longName = n => n.replace(/^(Fa|Gi)/, x => FULL[x]);
function ifName(text) {
  const m = text.replace(/\s+/g, '').match(/^([a-z]+)(\d+(?:\/\d+)+(?:\.\d+)?)$/i); if (!m) return null;
  const k = Object.keys(FULL).find(x => FULL[x].toLowerCase().startsWith(m[1].toLowerCase()));
  return k ? k + m[2] : null;
}
function ifRange(text) {
  const out = [];
  for (const part of text.replace(/\s+/g, '').split(',')) {
    const m = part.match(/^([a-z]+\d+(?:\/\d+)*\/)(\d+)(?:-(\d+))?$/i); if (!m) return null;
    for (let i = +m[2]; i <= +(m[3] ?? m[2]); i++) { const n = ifName(m[1] + i); if (!n) return null; out.push(n); }
  }
  return out;
}
function vlanList(text) {
  const out = new Set();
  for (const p of text.split(',')) {
    const m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) return null;
    for (let i = +m[1]; i <= +(m[2] ?? m[1]); i++) { if (i < 1 || i > 4094) return null; out.add(i); }
  }
  return [...out].sort((a, b) => a - b);
}
const INVALID = "% Invalid input detected. Enter ? to list the commands for this mode.";
// '*' captures the rest of the line, '<x>' captures one word, and other words accept abbreviations.
function match(pattern, words) {
  const p = pattern.split(' '), cap = [];
  for (let i = 0; i < p.length; i++) {
    if (words[i] === undefined) return i ? 'short' : null;
    if (p[i] === '*') return [...cap, words.slice(i).join(' ')];
    if (p[i][0] === '<') cap.push(words[i]); else if (!p[i].startsWith(words[i].toLowerCase())) return null;
  }
  return words.length === p.length ? cap : null;
}
const PORT = { link: true, shut: false, err: false, mode: 'dynamic auto', vlan: 1, voice: 0, native: 1, allowed: null, ps: false, max: 1, sticky: false, viol: 'shutdown', speed: 'auto', duplex: 'auto', guard: false, crc: 0, late: 0, coll: 0 };

export function ios({ host, kind, ifs, vlans = {}, routes = [], hosts = {}, power }) {
  const sw = kind === 'switch';
  const up = (s, n) => { const i = s.ifs[n], p = s.ifs[n.split('.')[0]]; return !!i && !!p && p.link && !p.shut && !p.err && !i.shut && (!n.includes('.') || !!i.dot1q); };
  const oper = i => { // speed and duplex after negotiation with the attached device
    const fixed = i.peer, speed = i.speed === 'auto' ? fixed?.speed || 100 : +i.speed;
    return { speed, duplex: i.duplex !== 'auto' ? i.duplex : fixed ? 'half' : 'full' };
  };
  const connected = s => Object.keys(s.ifs).filter(n => s.ifs[n].ip && up(s, n)).map(n => ({ n, net: netOf(s.ifs[n].ip, maskLen(s.ifs[n].mask)), len: maskLen(s.ifs[n].mask) }));
  const statics = s => s.routes.filter(r => connected(s).some(c => netOf(r.nh, c.len) === c.net));
  const lookup = (s, ip) => [...connected(s), ...statics(s)].filter(r => netOf(ip, r.len) === r.net).sort((a, b) => b.len - a.len)[0];
  const reach = (s, ip) => { const r = lookup(s, ip); return !!r && (Object.values(s.ifs).some(i => i.ip === ip) || ip in hosts && (r.nh || '') === hosts[ip]); };

  function stanza(s, n) {
    const i = s.ifs[n], o = [`interface ${longName(n)}`];
    if (i.desc) o.push(` description ${i.desc}`);
    if (sw) {
      if (i.mode !== 'trunk' && i.vlan !== 1) o.push(` switchport access vlan ${i.vlan}`);
      if (i.native !== 1) o.push(` switchport trunk native vlan ${i.native}`);
      if (i.allowed) o.push(` switchport trunk allowed vlan ${i.allowed.join(',')}`);
      if (i.mode !== 'dynamic auto') o.push(` switchport mode ${i.mode}`);
      if (i.voice) o.push(` switchport voice vlan ${i.voice}`);
      if (i.max !== 1) o.push(` switchport port-security maximum ${i.max}`);
      if (i.viol !== 'shutdown') o.push(` switchport port-security violation ${i.viol}`);
      if (i.sticky) o.push(' switchport port-security mac-address sticky');
      if (i.ps) o.push(' switchport port-security');
      if (i.speed !== 'auto') o.push(` speed ${i.speed}`);
      if (i.duplex !== 'auto') o.push(` duplex ${i.duplex}`);
      if (i.guard) o.push(' spanning-tree bpduguard enable');
    } else {
      if (i.dot1q) o.push(` encapsulation dot1Q ${i.dot1q}`);
      o.push(i.ip ? ` ip address ${i.ip} ${i.mask}` : ' no ip address');
    }
    if (i.shut) o.push(' shutdown');
    return o.join('\n');
  }
  const state = i => i.shut ? 'disabled' : i.err ? 'err-disabled' : i.link ? 'connected' : 'notconnect';
  const cols = (r, w) => r.map((c, i) => String(c).padEnd(w[i])).join(' ').trimEnd();

  const SHOW = [
    ['running-config', s => { s.seen.run = true; return `hostname ${host}\n!\n` + (sw ? Object.entries(s.vlans).filter(([v]) => v !== '1').map(([v, n]) => `vlan ${v}\n name ${n}\n!\n`).join('') : '') + Object.keys(s.ifs).map(n => stanza(s, n)).join('\n!\n') + '\n!' + s.routes.map(r => `\nip route ${r.net} ${r.mask} ${r.nh}`).join('') + '\nend'; }],
    ...sw ? [
      ['vlan brief', s => { s.seen.vlan = true; return cols(['VLAN', 'Name', 'Status', 'Ports'], [4, 18, 8, 0]) + '\n' + Object.entries(s.vlans).map(([v, n]) => cols([v, n, 'active', Object.keys(s.ifs).filter(k => s.ifs[k].mode !== 'trunk' && (s.ifs[k].vlan === +v || s.ifs[k].voice === +v)).join(', ')], [4, 18, 8, 0])).join('\n'); }],
      ['vlan', s => SHOW[1][1](s)],
      ['interfaces status', s => { s.seen.status = true; const w = [8, 18, 13, 7, 8, 7]; return cols(['Port', 'Name', 'Status', 'Vlan', 'Duplex', 'Speed'], w) + '\n' + Object.entries(s.ifs).map(([n, i]) => { const o = oper(i), live = state(i) === 'connected'; return cols([n, i.desc || '', state(i), i.mode === 'trunk' ? 'trunk' : i.vlan, i.duplex === 'auto' ? live ? 'a-' + o.duplex : 'auto' : i.duplex, i.speed === 'auto' ? live ? 'a-' + o.speed : 'auto' : i.speed], w); }).join('\n'); }],
      ['interfaces trunk', s => { const t = Object.entries(s.ifs).filter(([, i]) => i.mode === 'trunk' && state(i) === 'connected'), w = [8, 8, 13, 10, 0]; return t.length ? cols(['Port', 'Mode', 'Encapsulation', 'Status', 'Native vlan'], w) + '\n' + t.map(([n, i]) => cols([n, 'on', '802.1q', 'trunking', i.native], w)).join('\n') + '\n\nPort     Vlans allowed on trunk\n' + t.map(([n, i]) => `${n.padEnd(8)} ${i.allowed ? i.allowed.join(',') : '1-4094'}`).join('\n') : 'No interface is trunking.'; }],
      ['port-security', s => { const w = [9, 12, 12, 0], t = Object.entries(s.ifs).filter(([, i]) => i.ps); return t.length ? cols(['Port', 'MaxAddr', 'Sticky', 'Action'], w) + '\n' + t.map(([n, i]) => cols([n, i.max, i.sticky ? 'Enabled' : 'Disabled', i.viol], w)).join('\n') : 'Port security is not enabled on any interface.'; }],
      ['power inline', s => { if (!power) return 'This switch does not supply power.'; s.seen.power = true; return power; }],
      ['power', s => SHOW.find(x => x[0] === 'power inline')[1](s)]
    ] : [
      ['ip route', s => { s.seen.route = true; const d = statics(s).find(r => !r.len); return 'Codes: C - connected, S - static, * - candidate default\n\n' + (d ? `Gateway of last resort is ${d.nh} to network 0.0.0.0` : 'Gateway of last resort is not set') + '\n\n' + [...statics(s).map(r => `${r.len ? 'S ' : 'S*'}    ${r.net}/${r.len} [1/0] via ${r.nh}`), ...connected(s).map(c => `C     ${c.net}/${c.len} is directly connected, ${longName(c.n)}`)].join('\n'); }],
      ['route', s => SHOW[1][1](s)],
      ['ip interface brief', s => { const w = [24, 16, 22, 0]; return cols(['Interface', 'IP-Address', 'Status', 'Protocol'], w) + '\n' + Object.entries(s.ifs).map(([n, i]) => { const p = s.ifs[n.split('.')[0]]; return cols([longName(n), i.ip || 'unassigned', i.shut || p.shut ? 'administratively down' : p.link ? 'up' : 'down', up(s, n) ? 'up' : 'down'], w); }).join('\n'); }]
    ],
    ['interfaces *', (s, [t]) => {
      const n = ifName(t), i = s.ifs[n]; if (!i) return INVALID;
      s.seen[n] = true; const o = sw ? oper(i) : { duplex: 'full', speed: 1000 }, live = up(s, n);
      return `${longName(n)} is ${i.shut ? 'administratively down' : i.err ? 'down' : i.link ? 'up' : 'down'}, line protocol is ${live ? 'up' : 'down'}${sw ? ` (${state(i)})` : ''}\n`
        + (i.desc ? `  Description: ${i.desc}\n` : '') + (i.ip ? `  Internet address is ${i.ip}/${maskLen(i.mask)}\n` : '')
        + `  MTU 1500 bytes\n  ${live ? `${o.duplex === 'half' ? 'Half' : 'Full'}-duplex, ${o.speed}Mb/s` : 'Auto-duplex, Auto-speed'}\n     ${i.crc || 0} input errors, ${i.crc || 0} CRC, 0 frame, 0 overrun\n     0 output errors, ${i.coll || 0} collisions\n     ${i.late || 0} late collision, 0 deferred`;
    }],
    ['interfaces', s => Object.keys(s.ifs).map(n => SHOW.find(x => x[0] === 'interfaces *')[1](s, [n])).join('\n')]
  ];
  const save = s => { s.saved = true; return 'Building configuration...\n[OK]'; };
  const ping = (s, [ip]) => {
    if (sw) return 'This simulation does not support ping on the switch.';
    if (!isIp(ip)) return '% Unrecognized host or address.';
    const ok = reach(s, ip); s.ping[ip] = ok;
    return `Sending 5, 100-byte ICMP Echos to ${ip}, timeout is 2 seconds:\n${ok ? '!!!!!' : '.....'}\nSuccess rate is ${ok ? '100 percent (5/5)' : '0 percent (0/5)'}`;
  };
  const trace = (s, [ip]) => {
    if (sw) return 'This simulation does not support traceroute on the switch.';
    if (!isIp(ip)) return '% Unrecognized host or address.';
    const r = lookup(s, ip), ok = reach(s, ip), h = r ? [...r.nh ? [r.nh] : [], ...ok ? [ip] : ['* * *', '* * *']] : ['* * *'];
    return `Tracing the route to ${ip}\n` + h.map((x, i) => `  ${i + 1} ${x}${x[0] === '*' ? '' : ' 2 msec'}`).join('\n');
  };
  const EXEC = [
    ['enable', s => { s.mode = 'priv'; return ''; }], ['disable', s => { s.mode = 'user'; return ''; }], ['exit', s => { s.mode = 'user'; return ''; }],
    ['configure terminal', s => { if (s.mode === 'user') return INVALID; s.mode = 'config'; return 'Enter configuration commands, one per line. Enter end to finish.'; }],
    ['copy running-config startup-config', s => s.mode === 'user' ? INVALID : save(s)], ['write memory', s => s.mode === 'user' ? INVALID : save(s)], ['write', s => s.mode === 'user' ? INVALID : save(s)],
    ['ping <ip>', ping], ['traceroute <ip>', trace],
    ...SHOW.map(([p, f]) => ['show ' + p, (s, c) => s.mode === 'user' && p === 'running-config' ? INVALID : f(s, c)])
  ];
  const each = (s, f) => { let out = ''; for (const n of s.ctx) { const r = f(s.ifs[n], n); if (r && !out) out = r; } return out; };
  const vid = v => /^\d+$/.test(v) && +v > 0 && +v < 4095;
  const setVlan = key => (s, [v], no) => { if (no) return each(s, i => { i[key] = key === 'voice' ? 0 : 1; }); if (!vid(v)) return INVALID; let note = ''; if (!s.vlans[v] && key !== 'native') { s.vlans[v] = 'VLAN' + v.padStart(4, '0'); note = `% Access VLAN does not exist. Creating vlan ${v}`; } each(s, i => { i[key] = +v; }); return note; };
  const GLOBAL = [
    ['interface range *', (s, [t]) => { const r = ifRange(t); if (!r || r.some(n => !s.ifs[n])) return INVALID; s.mode = 'if'; s.ctx = r; s.range = true; return ''; }],
    ['interface *', (s, [t], no) => {
      const n = ifName(t); if (!n) return INVALID;
      if (no) { if (!n.includes('.') || !s.ifs[n]) return INVALID; delete s.ifs[n]; return ''; }
      if (!s.ifs[n]) { if (sw || !n.includes('.') || !s.ifs[n.split('.')[0]]) return INVALID; s.ifs[n] = { link: true, shut: false }; }
      s.mode = 'if'; s.ctx = [n]; s.range = false; return '';
    }],
    ...sw ? [['vlan <id>', (s, [v], no) => { if (!vid(v)) return INVALID; if (no) { delete s.vlans[v]; return ''; } s.vlans[v] ??= 'VLAN' + v.padStart(4, '0'); s.mode = 'vlan'; s.ctx = [v]; return ''; }]]
      : [['ip route <net> <mask> <nh>', (s, [net, mask, nh], no) => {
        if (![net, mask, nh].every(isIp) || maskLen(mask) < 0) return INVALID;
        const len = maskLen(mask); if (netOf(net, len) !== net) return '%Inconsistent address and mask';
        const at = s.routes.findIndex(r => r.net === net && r.mask === mask && r.nh === nh);
        if (no) { if (at < 0) return '%No matching route to delete'; s.routes.splice(at, 1); } else if (at < 0) s.routes.push({ net, mask, len, nh });
        return '';
      }]],
    ['end', s => { s.mode = 'priv'; return ''; }],
    ['exit', s => { s.mode = s.mode === 'config' ? 'priv' : 'config'; return ''; }]
  ];
  const onIf = (fields, reset) => (s, c, no) => each(s, i => { Object.assign(i, no ? reset : typeof fields === 'function' ? fields(c) : fields); });
  const IF = [
    ['shutdown', (s, c, no) => each(s, i => { if (!no) { i.shut = true; i.err = false; } else i.shut = false; })],
    ['description *', (s, [d], no) => each(s, i => { i.desc = no ? '' : d; })],
    ...sw ? [
      ['switchport mode access', onIf({ mode: 'access' }, { mode: 'dynamic auto' })], ['switchport mode trunk', onIf({ mode: 'trunk' }, { mode: 'dynamic auto' })],
      ['switchport nonegotiate', () => ''],
      ['switchport access vlan <id>', setVlan('vlan')], ['switchport voice vlan <id>', setVlan('voice')], ['switchport trunk native vlan <id>', setVlan('native')],
      ['switchport trunk allowed vlan add <list>', (s, [t]) => { const v = vlanList(t); return v ? each(s, i => { if (i.allowed) i.allowed = vlanList([...i.allowed, ...v].join(',')); }) : INVALID; }],
      ['switchport trunk allowed vlan remove <list>', (s, [t]) => { const v = vlanList(t); return v ? each(s, i => { i.allowed = (i.allowed || vlanList('1-4094')).filter(x => !v.includes(x)); }) : INVALID; }],
      ['switchport trunk allowed vlan all', onIf({ allowed: null }, { allowed: null })],
      ['switchport trunk allowed vlan <list>', (s, [t], no) => { const v = vlanList(t); return v ? each(s, i => { i.allowed = no ? null : v; }) : INVALID; }],
      ['switchport port-security maximum <n>', (s, [n], no) => /^[1-9]\d*$/.test(n) ? each(s, i => { i.max = no ? 1 : +n; }) : INVALID],
      ['switchport port-security mac-address sticky', onIf({ sticky: true }, { sticky: false })],
      ...['protect', 'restrict', 'shutdown'].map(v => ['switchport port-security violation ' + v, onIf({ viol: v }, { viol: 'shutdown' })]),
      ['switchport port-security', (s, c, no) => each(s, (i, n) => { if (!no && i.mode === 'dynamic auto') return `Command rejected: ${longName(n)} is a dynamic port.`; i.ps = !no; })],
      ...['auto', 'full', 'half'].map(v => ['duplex ' + v, onIf({ duplex: v }, { duplex: 'auto' })]),
      ...['auto', '10', '100'].map(v => ['speed ' + v, (s, c, no) => each(s, i => { i.speed = no ? 'auto' : v; })]),
      ['spanning-tree bpduguard enable', onIf({ guard: true }, { guard: false })], ['spanning-tree portfast', () => '']
    ] : [
      ['encapsulation dot1q <id>', (s, [v], no) => vid(v) ? each(s, (i, n) => { if (!n.includes('.')) return INVALID; i.dot1q = no ? 0 : +v; }) : INVALID],
      ['ip address <ip> <mask>', (s, [ip, mask], no) => isIp(ip) && isIp(mask) && maskLen(mask) > 0 ? each(s, (i, n) => {
        if (no) { i.ip = i.mask = ''; return; }
        if (n.includes('.') && !i.dot1q) return '% Configure 802.1Q encapsulation on the subinterface before you assign an IP address.';
        const len = maskLen(mask), hit = Object.keys(s.ifs).find(k => k !== n && s.ifs[k].ip && (netOf(ip, len) === netOf(s.ifs[k].ip, len) || netOf(ip, maskLen(s.ifs[k].mask)) === netOf(s.ifs[k].ip, maskLen(s.ifs[k].mask))));
        if (hit) return `% ${netOf(ip, len)} overlaps with ${longName(hit)}`;
        i.ip = ip; i.mask = mask;
      }) : INVALID]
    ]
  ];
  const VLAN = [['name <n>', (s, [n]) => { s.vlans[s.ctx[0]] = n; return ''; }]];
  const table = s => s.mode === 'user' || s.mode === 'priv' ? EXEC : s.mode === 'config' ? GLOBAL : [...s.mode === 'if' ? IF : VLAN, ...GLOBAL];

  function dispatch(words, s, no) {
    const t = table(s), first = words[0].toLowerCase(), heads = [...new Set(t.map(c => c[0].split(' ')[0]))].filter(h => h.startsWith(first));
    if (heads.length > 1 && !heads.includes(first)) return `% Ambiguous command: "${words[0]}"`;
    let short = false;
    for (const [p, f] of t) { const c = match(p, words); if (c === 'short') short = true; else if (c) return f(s, c, no) || ''; }
    // The no form can leave out the value, as in: no ip address
    if (no) for (const [p, f] of t) {
      const all = p.split(' '), rest = all.slice(words.length);
      if (rest.length && rest.every(x => /^[<*]/.test(x)) && words.every((x, i) => all[i].startsWith(x.toLowerCase())))
        return f(s, rest.map(x => ({ '<ip>': '0.0.0.0', '<mask>': '255.0.0.0' })[x] || '1'), true) || '';
    }
    return short ? '% Incomplete command.' : INVALID;
  }
  return {
    init: () => ({ mode: 'user', ctx: [], saved: false, seen: {}, ping: {}, vlans: { 1: 'default', ...vlans }, routes: routes.map(([net, mask, nh]) => ({ net, mask, len: maskLen(mask), nh })), ifs: Object.fromEntries(Object.entries(ifs).map(([n, i]) => [n, sw ? { ...PORT, ...i } : { link: true, shut: false, ...i }])) }),
    prompt: s => host + { user: '>', priv: '#', config: '(config)#', vlan: '(config-vlan)#', if: s.range ? '(config-if-range)#' : s.ctx[0]?.includes('.') ? '(config-subif)#' : '(config-if)#' }[s.mode],
    run(line, s) {
      let w = tidy(line).split(' '); if (!w[0]) return '';
      if (/^(clear|cls)$/i.test(w[0])) return null;
      if (/^(\?|help)$/i.test(w.at(-1))) return 'Commands in this mode:\n' + [...new Set(table(s).map(c => '  ' + c[0].replace(/\*$/, '<interface or text>')))].join('\n') + (s.mode === 'user' || s.mode === 'priv' ? '' : '\n  do <command>\n  no <command>');
      const cfg = s.mode !== 'user' && s.mode !== 'priv';
      if (cfg && w[0].toLowerCase() === 'do') { if (!w[1]) return '% Incomplete command.'; const keep = s.mode; s.mode = 'priv'; const out = /^(sh|p|t|w|cop)/i.test(w[1]) ? dispatch(w.slice(1), s) : INVALID; s.mode = keep; return out; }
      if (cfg && /^sh(o|ow)?$/i.test(w[0]) && w[1]) return '% Invalid input detected. Enter end first, or put do before the show command.';
      const no = cfg && w[0].toLowerCase() === 'no'; if (no) w = w.slice(1);
      if (!w[0]) return '% Incomplete command.';
      const before = JSON.stringify([s.ifs, s.vlans, s.routes]), out = dispatch(w, s, no);
      if (JSON.stringify([s.ifs, s.vlans, s.routes]) !== before) s.saved = false;
      return out;
    }
  };
}

/* ---------- 2. Windows client that cannot obtain a DHCP lease ---------- */
export const leaseShell = {
  init: () => ({}),
  prompt: () => 'C:\\Users\\tech>',
  run(line, s) {
    const a = tidy(line).toLowerCase().split(' '), c = a[0].replace(/\.exe$/, ''), h = a.slice(1).find((x, i, v) => !/^[-/]/.test(x) && !/^[-/][nlw]$/.test(v[i - 1] || ''));
    if (!c) return '';
    if (c === 'cls') return null;
    if (c === 'help' || c === '?') return 'Commands in this simulation:\nipconfig  ping  tracert  nslookup  arp  hostname  cls';
    if (c === 'hostname') return 'WS-318';
    if (c === 'ipconfig') {
      if (a[1] === '/renew') { s.renew = true; return '\nWindows IP Configuration\n\nAn error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.'; }
      if (a[1] === '/release') return '\nWindows IP Configuration\n\nThe interface Ethernet has no DHCP lease to release.';
      if (a[1] === '/flushdns') return '\nWindows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.';
      if (a[1] && a[1] !== '/all') return '\nError: unrecognized or incomplete command line.\n\nThis simulation supports ipconfig, /all, /release, /renew, and /flushdns.';
      const all = a[1] === '/all'; if (all) s.all = true;
      return '\nWindows IP Configuration\n' + (all ? '\n   Host Name . . . . . . . . . . . . : WS-318\n' : '') + '\nEthernet adapter Ethernet:\n\n   Connection-specific DNS Suffix  . :\n'
        + (all ? '   Physical Address. . . . . . . . . : 00-53-00-31-08-AF\n   DHCP Enabled. . . . . . . . . . . : Yes\n   Autoconfiguration Enabled . . . . : Yes\n' : '')
        + `   Autoconfiguration IPv4 Address. . : 169.254.88.17${all ? '(Preferred)' : ''}\n   Subnet Mask . . . . . . . . . . . : 255.255.0.0\n   Default Gateway . . . . . . . . . :`;
    }
    if (c === 'ping') {
      if (!h) return 'Usage: ping target_name';
      if (h === '127.0.0.1' || h === 'localhost' || h === '169.254.88.17') return `\nPinging ${h} with 32 bytes of data:\n` + Array(4).fill(`Reply from ${h}: bytes=32 time<1ms TTL=128`).join('\n');
      if (!isIp(h)) return `Ping request could not find host ${h}. Please check the name and try again.`;
      if (h === '10.30.40.1') s.gw = true;
      return `\nPinging ${h} with 32 bytes of data:\n` + Array(4).fill('PING: transmit failed. General failure.').join('\n') + `\n\nPing statistics for ${h}:\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),`;
    }
    if (c === 'tracert') return h ? isIp(h) ? `\nTracing route to ${h} over a maximum of 30 hops\n\n  1  Transmit error: code 1231.\n\nTrace complete.` : `Unable to resolve target system name ${h}.` : 'Usage: tracert target_name';
    if (c === 'nslookup') return '*** Default servers are not available\nServer:  UnKnown\nAddress:  127.0.0.1';
    if (c === 'arp') return '\nInterface: 169.254.88.17 --- 0x5\n  Internet Address      Physical Address      Type\n  224.0.0.22            01-00-5e-00-00-16     static';
    return `'${a[0]}' is not recognized as an internal or external command,\noperable program or batch file.`;
  }
};
