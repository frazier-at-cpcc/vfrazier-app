// Command-line emulators for the Security+ PBQ simulations. Nothing here reaches a real network or system.
import { bash, checked, fail, sha256 } from '../pbq-engine/bash.js';
const tidy = s => s.trim().replace(/\s+/g, ' ');
const bits = m => [6, 3, 0].map(k => { const v = (m >> k) & 7; return (v & 4 ? 'r' : '-') + (v & 2 ? 'w' : '-') + (v & 1 ? 'x' : '-'); }).join('');

export function applyMode(mode, spec) {
  if (/^0?[0-7]{3}$/.test(spec)) return parseInt(spec, 8);
  for (const p of spec.split(',')) {
    const m = p.match(/^([ugoa]*)([-+=])([rwx]*)$/); if (!m) return null;
    const v = [...m[3]].reduce((x, ch) => x | { r: 4, w: 2, x: 1 }[ch], 0);
    for (const w of new Set((m[1] || 'a').replace(/a/g, 'ugo'))) {
      const k = { u: 6, g: 3, o: 0 }[w];
      mode = m[2] === '+' ? mode | v << k : m[2] === '-' ? mode & ~(v << k) : mode & ~(7 << k) | v << k;
    }
  }
  return mode;
}

const AK = '/home/tech/.ssh/authorized_keys';

export const hardenShell = {
  prompt: () => 'tech@app02:~$',
  init: () => ({ sshd: { PermitRootLogin: 'yes', PasswordAuthentication: 'yes' },
    ufw: { enabled: false, defaultIncoming: 'allow', allowed: new Set() },
    f2b: { enabled: false },
    files: { [AK]: 0o644 },
    disabled: new Set(), closed: new Set(), helpShown: false }),
  run(cmd, s) {
    let c = tidy(cmd); if (!c) return '';
    if (/^sudo\s+/i.test(c)) c = tidy(c.replace(/^sudo\s+/i, ''));
    const l = c.toLowerCase();
    if (l === 'help') { s.helpShown = true; return 'Commands: cat /etc/ssh/sshd_config | ss -tlnp | sed -i s/^Key.*/Key value/ /etc/ssh/sshd_config | ufw default deny incoming | ufw allow PORT/tcp | ufw enable | ufw status verbose | systemctl enable --now fail2ban | systemctl disable --now telnet | chmod MODE file | usermod -L account | ls -l'; }
    if (l === 'cat /etc/ssh/sshd_config') return Object.entries(s.sshd).map(([k, v]) => `${k} ${v}`).join('\n');
    if (l === 'ss -tlnp') {
      const rows = ['State   Recv-Q  Send-Q  Local Address  Port  Process'];
      rows.push('LISTEN  0       128     0.0.0.0          22    sshd');
      if (!s.closed.has('telnet')) rows.push('LISTEN  0       128    0.0.0.0          23    telnetd');
      rows.push('LISTEN  0       511    0.0.0.0          443   nginx');
      return rows.join('\n');
    }
    const sed = c.match(/^sed -i ['"]?s\/\^([A-Za-z]+)\.\*\/\1 ([A-Za-z]+)\/['"]? \/etc\/ssh\/sshd_config$/i);
    if (sed) {
      const key = Object.keys(s.sshd).find(k => k.toLowerCase() === sed[1].toLowerCase());
      if (!key) return `sed: no key ${sed[1]} in sshd_config`;
      s.sshd[key] = sed[2].toLowerCase();
      return '';
    }
    if (l === 'ufw default deny incoming') { s.ufw.defaultIncoming = 'deny'; return 'Default incoming policy changed to deny'; }
    if (l === 'ufw default allow incoming') { s.ufw.defaultIncoming = 'allow'; return 'Default incoming policy changed to allow'; }
    let m = c.match(/^ufw allow (\d+)\/tcp$/i);
    if (m) { s.ufw.allowed.add(m[1]); return `Rule added: allow ${m[1]}/tcp`; }
    if (l === 'ufw enable') {
      if (!s.ufw.allowed.has('22')) return 'ERROR: no rule allowing 22/tcp. Enabling the firewall now would lock you out of SSH. Add the rule allowing 22 first.';
      s.ufw.enabled = true; return 'Firewall is active and enabled on startup';
    }
    if (l === 'ufw status verbose') return `Status: ${s.ufw.enabled ? 'active' : 'inactive'}\nDefault: ${s.ufw.defaultIncoming} (incoming), allow (outgoing)\n` + [...s.ufw.allowed].map(p => `ALLOW ${p}/tcp`).join('\n');
    if (l === 'systemctl enable --now fail2ban') { s.f2b.enabled = true; return 'fail2ban.service enabled and running'; }
    if (l === 'systemctl disable --now telnet') { s.closed.add('telnet'); return 'telnet.service stopped and disabled'; }
    m = c.match(/^chmod (\S+) (\S+)$/i);
    if (m) {
      if (m[2] !== AK && m[2] !== '~/.ssh/authorized_keys') return `chmod: cannot access ${m[2]}: No such file or directory`;
      const nm = /^\d+$/.test(m[1]) ? parseInt(m[1], 8) : applyMode(s.files[AK], m[1]);
      if (nm === null) return 'chmod: invalid mode';
      s.files[AK] = nm; return '';
    }
    m = c.match(/^usermod (-\w) (\S+)$/);
    if (m) {
      if (m[1] === '-l') return 'usermod: -l renames an account. Use -L to lock one.';
      if (m[1] === '-L') { if (m[2] !== 'svc_legacy') return `usermod: unknown account ${m[2]}`; s.disabled.add(m[2]); return `${m[2]} locked`; }
      return `usermod: unsupported flag ${m[1]}`;
    }
    if (l === 'ls -l') return `${bits(s.files[AK])} 1 tech tech 582 Jan 12 08:00 ${AK}\nsvc_legacy: ${s.disabled.has('svc_legacy') ? 'locked' : 'active'}`;
    return `Command not found: ${c.split(' ')[0]}`;
  },
};

/* ---------- Altered installer (installer-integrity) ---------- */
const PKG = { 'agent-4.2.pkg': 'agent 4.2\nbuild 1180\n', 'reader-7.0.pkg': 'reader 7.0\nbuild 3021\n', 'vpn-client-9.1.pkg': 'vpn-client 9.1\nbuild 2207\n' };
const VPN = 'vpn-client-9.1.pkg', ALTERED = PKG[VPN] + 'postinstall: fetch http://203.0.113.66/u\n';
const SUMS = Object.entries(PKG).map(([n, t]) => `${sha256(t)}  ${n}\n`).join('');
export const INSTALLERS = bash({
  user: 'tech', host: 'deploy01', locked: ['mirror-east/', 'mirror-west/'],
  files: { ...PKG, [VPN]: ALTERED, SHA256SUMS: { text: SUMS, owner: 'vendor' }, [`mirror-east/${VPN}`]: ALTERED, [`mirror-west/${VPN}`]: PKG[VPN], 'quarantine/README.txt': 'Move suspicious files here. The security team collects them.\n' }
});
export const installerGoals = [
  { label: 'Compare the installers with <code>SHA256SUMS</code> and find the altered file', test: s => !!s.did.checkFailed },
  { label: 'Move the altered installer to the <code>quarantine</code> folder', test: s => s.files[`quarantine/${VPN}`]?.text === ALTERED },
  { label: 'Copy a clean installer from a mirror, then verify all three files', test: s => checked(s) && s.files.SHA256SUMS?.text === SUMS && Object.entries(PKG).every(([n, t]) => s.files[n]?.text === t) }
];

/* ---------- Block, isolate, and reset commands ---------- */
// One command that adds a known target to a list and can remove it again.
const control = (name, on, off, key, valid) => (a, s) => {
  const [c, t] = a;
  if (c === 'list') return s[key].length ? s[key].join('\n') + '\n' : 'none\n';
  if (![on, off].includes(c) || !t) fail(`usage: ${name} ${on} TARGET\n       ${name} ${off} TARGET\n       ${name} list`);
  if (!valid(t)) fail(`${name}: unknown target: ${t}`);
  s[key] = s[key].filter(x => x !== t); if (c === on) s[key].push(t);
  return `${name}: ${c} ${t}: done\n`;
};
const isIp = t => /^\d+\.\d+\.\d+\.\d+$/.test(t) && t.split('.').every(n => +n < 256);
const clock = t => [t / 3600, t / 60 % 60, t % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');

/* ---------- Sign-in log (sign-in-attack) ---------- */
const USERS = 'aadams bchen cdiaz devans efoster fgupta ghall hito ijones jpark kkhan llewis mlopez nmoore onguyen powens qreed rsingh storres uallen vbrown wclark xyoung zturner'.split(' ');
export const SPRAY = { ip: '203.0.113.58', hit: 'jpark', tried: String(USERS.length) };
const AUTH = (() => {
  const r = [];
  USERS.forEach((u, i) => { r.push([28800 + i * 211, `10.20.4.${20 + i}`, u, 'OK']); r.push([10800 + i * 95, SPRAY.ip, u, u === SPRAY.hit ? 'OK' : 'FAIL']); });
  for (let i = 0; i < 31; i++) r.push([32400 + i * 14, '10.20.4.32', 'mlopez', 'FAIL']);
  r.push([32900, '10.20.4.32', 'mlopez', 'OK']);
  return r.sort((a, b) => a[0] - b[0]).map(([t, ...x]) => [clock(t), ...x].join(' ') + '\n').join('');
})();
export const SIGNINS = bash({
  host: 'siem01', state: { blocked: [], reset: [] },
  files: { 'auth.log': { text: AUTH, mode: '640', owner: 'siem' }, 'README.txt': 'Fields in auth.log, separated by one space:\n1 time   2 source_ip   3 user   4 result\n\nExamples:\n  cut -d " " -f 3 auth.log | sort | uniq -c\n  awk \'$4 == "FAIL" {print $2}\' auth.log | sort | uniq -c\n' },
  cmds: { fwctl: control('fwctl', 'block', 'unblock', 'blocked', isIp), idctl: control('idctl', 'reset', 'cancel', 'reset', t => USERS.includes(t)) }
});
export const signinGoals = [
  { label: 'Block the attacking address and no other address', test: s => String(s.blocked) === SPRAY.ip },
  { label: 'Reset the one account that the attacker signed in to', test: s => String(s.reset) === SPRAY.hit }
];

/* ---------- Network flow records (flow-investigation) ---------- */
const FLOW = { host: '10.20.6.41', dst: '203.0.113.140' };
const FLOWS = (() => {
  const r = [];
  for (let i = 0; i < 40; i++) r.push([28800 + i * 610, `10.20.6.${30 + i * 7 % 23}`, ['198.51.100.25', '192.0.2.80', '198.51.100.90'][i % 3], 443, 40000 + i * 7919 % 90000]);
  for (let i = 0; i < 12; i++) r.push([3600 + i * 300, '10.20.8.5', '198.51.100.10', 443, 900000000 + i * 1300000]);
  for (let i = 0; i < 18; i++) r.push([7805 + i * 240, FLOW.host, FLOW.dst, 443, 48000000 + i * 370000]);
  return r.sort((a, b) => a[0] - b[0]).map(([t, ...x]) => [clock(t), ...x].join(' ') + '\n').join('');
})();
const OUT = FLOWS.split('\n').filter(l => l.includes(FLOW.dst));
export const flowBytes = String(OUT.reduce((t, l) => t + +l.split(' ')[4], 0));
export const NETFLOW = bash({
  host: 'flow01', state: { blocked: [], isolated: [] },
  files: { 'flows.log': { text: FLOWS, mode: '640', owner: 'netflow' }, 'approved.txt': 'Approved large transfers\n10.20.8.5 to 198.51.100.10   nightly offsite backup\n', 'README.txt': 'Fields in flows.log, separated by one space:\n1 time   2 source   3 destination   4 port   5 bytes\n\nExample:\n  awk \'{n[$2] += $5} END {for (k in n) print n[k], k}\' flows.log | sort -rn\n' },
  cmds: { fwctl: control('fwctl', 'block', 'unblock', 'blocked', isIp), edrctl: control('edrctl', 'isolate', 'release', 'isolated', t => /^10\.20\.[68]\.\d+$/.test(t) && isIp(t)) }
});
export const flowGoals = [
  { label: 'Save every flow to the suspicious destination, and no other flow, in <code>evidence.txt</code>', test: s => s.files['evidence.txt']?.text.trim() === OUT.join('\n') },
  { label: 'Isolate the workstation that sent the data and no other host', test: s => String(s.isolated) === FLOW.host },
  { label: 'Block the suspicious destination and no other address', test: s => String(s.blocked) === FLOW.dst }
];
