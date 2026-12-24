// The simulated computers for the command-line tasks. Nothing here reaches a real network or system.
import { bash, checked, fail, read, sha256 } from '../pbq-engine/bash.js';

/* ---------- 1. Dataset with a changed label (data-preparation) ---------- */
const HEAD = 'id,time,src_ip,rule,severity,label\n';
const ROWS = [['A-1001', '08:00:12', '10.1.4.20', 'failed_login', 'low', 'benign'], ['A-1002', '08:04:51', '10.1.4.31', 'new_device', 'low', 'benign'], ['A-1005', '08:15:09', '203.0.113.9', 'port_scan', 'medium', 'malicious'], ['A-1007', '08:22:40', '10.1.7.14', 'large_upload', 'medium', 'benign'], ['A-1009', '08:31:27', '198.51.100.23', 'c2_beacon', 'high', 'malicious'], ['A-1010', '08:40:02', '10.1.4.20', 'failed_login', 'low', 'benign'], ['A-1012', '08:52:33', '203.0.113.77', 'sql_injection', 'high', 'malicious']];
const CLEAN = HEAD + ROWS.map(([id, t, ...r]) => [id, `2026-10-05T${t}Z`, ...r].join(',') + '\n').join('');
const SCRIPT = '# cleanse.py, version 1.4\n# Trims spaces, sets the case, drops duplicates, and rejects invalid rows.\n';
const NOTES = 'Source: SIEM export, tenant soc-prod\nCollected by: svc-siem-export\nCollected on: 2026-10-05\nApproved by: data owner, 2026-10-06\n';
export const DATA = bash({
  host: 'ml-prep', locked: ['approved/'],
  files: {
    'clean.csv': { text: CLEAN.replace('c2_beacon,high,malicious', 'c2_beacon,high,benign'), owner: 'mlteam' }, 'cleanse.py': SCRIPT, 'provenance.txt': NOTES, 'approved/clean.csv': { text: CLEAN, mode: '444' },
    MANIFEST: [['clean.csv', CLEAN], ['cleanse.py', SCRIPT], ['provenance.txt', NOTES]].map(([n, t]) => `${sha256(t)}  ${n}\n`).join('')
  }
});
export const dataGoals = [
  { label: 'Compare the files with MANIFEST and find the file that changed', test: s => !!s.did.checkFailed },
  { label: 'Restore <code>clean.csv</code> from the approved copy', test: s => s.files['clean.csv']?.text === CLEAN },
  { label: 'Verify that every file now matches the original MANIFEST', test: s => checked(s) && s.files['clean.csv'].text === CLEAN && s.files.MANIFEST.text.startsWith(sha256(CLEAN)) }
];

/* ---------- 2. Model server that is open to the network (exposed-model-server) ---------- */
const bind = s => /^OLLAMA_HOST=(?:https?:\/\/)?([\w.]*)(?::(\d+))?\s*$/m.exec(s.files['/etc/ollama.env']?.text || '');
const MODELS = '{"models":[{"name":"helpdesk-chat:8b","size":4920753328}]}\n';
export const MODEL_SERVER = bash({
  user: 'admin', host: 'llm01', state: { listen: '0.0.0.0', port: '11434', up: true },
  files: { '/etc/ollama.env': { text: '# Read when the service starts\nOLLAMA_HOST=0.0.0.0:11434\n', owner: 'root' }, '/etc/gateway/keys.env': { text: 'HELPDESK_KEY=example-not-a-real-key\n', owner: 'root' }, 'notes.txt': 'The gateway runs on this server and forwards requests to 127.0.0.1:11434.\nClients use https://llm.northgate.example/v1/models with an API key.\n' },
  cmds: {
    ss: (a, s) => `State   Local Address:Port      Process\nLISTEN  0.0.0.0:22              sshd\nLISTEN  0.0.0.0:443             gateway\n${s.up ? `LISTEN  ${`${s.listen}:${s.port}`.padEnd(23)} ollama\n` : ''}`,
    systemctl(a, s) {
      const [c, u = ''] = a.filter(x => !x.startsWith('-')); if (c === 'daemon-reload') return '';
      if (!/^ollama(\.service)?$/.test(u)) fail(u ? `Unit ${u} is not part of this simulation.` : 'usage: systemctl cat|status|restart|stop|start ollama');
      if (c === 'cat') return '# /etc/systemd/system/ollama.service\n[Service]\nUser=ollama\nEnvironmentFile=/etc/ollama.env\nExecStart=/usr/local/bin/ollama serve\nRestart=always\n';
      if (c === 'status') return `ollama.service: ${s.up ? `active (running), listening on ${s.listen}:${s.port}` : 'inactive (dead)'}\n`;
      if (c === 'stop') { s.up = false; return ''; }
      if (c === 'restart' || c === 'start') {
        if (c === 'start' && s.up) return '';
        const m = bind(s), h = !m ? '127.0.0.1' : m[1] === 'localhost' ? '127.0.0.1' : m[1] || '0.0.0.0';
        if (!['0.0.0.0', '127.0.0.1', '10.20.5.8'].includes(h)) { s.up = false; fail('Job for ollama.service failed. The address in /etc/ollama.env is not available on this server.'); }
        s.up = true; s.listen = h; s.port = m?.[2] || '11434'; return '';
      }
      return fail(`systemctl: ${c} is not available in this simulation`);
    },
    curl(a, s) {
      const url = a.find(x => /^(https?:\/\/|[\w.]+(:\d+)?(\/|$))/.test(x) && !/^(GET|POST)$/.test(x)); if (!url) fail('curl: name a URL, as in curl http://10.20.5.8:11434/api/tags');
      const m = /^(?:(https?):\/\/)?([\w.-]+)(?::(\d+))?(\/.*)?$/.exec(url) || fail('curl: (3) URL rejected'), [, scheme = 'http', h, port = scheme === 'https' ? '443' : '80', p = '/'] = m;
      if (h === 'llm.northgate.example' && port === '443') return a.some(x => /example-not-a-real-key/.test(x)) ? s.up && s.port === '11434' && s.listen !== '10.20.5.8' ? '{"data":[{"id":"helpdesk-chat"}]}\n' : '{"status":502,"error":"model server unavailable"}\n' : '{"status":401,"error":"unknown API key"}\n';
      if (!['10.20.5.8', '127.0.0.1', 'localhost'].includes(h)) fail(`curl: (6) Could not resolve host: ${h}`);
      const local = h !== '10.20.5.8', open = s.up && port === s.port && (s.listen === '0.0.0.0' || (local ? s.listen === '127.0.0.1' : s.listen === '10.20.5.8'));
      if (open && !local) s.did.sawOpen = true;
      if (!open && !local && port === '11434') s.did.sawClosed = s.listen;
      return open ? p === '/api/tags' ? MODELS : p === '/' ? 'Ollama is running\n' : '404 page not found\n' : fail(`curl: (7) Failed to connect to ${h} port ${port}: Connection refused`);
    }
  }
});
export const serverGoals = [
  { label: 'Make the model service listen on 127.0.0.1 only', test: s => s.up && s.listen === '127.0.0.1' && s.port === '11434' && bind(s)?.[1] !== '0.0.0.0' },
  { label: 'Confirm with <code>curl</code> that 10.20.5.8 refuses connections on port 11434', test: s => s.did.sawClosed === '127.0.0.1' && s.listen === '127.0.0.1' && s.up },
  { label: 'Give only the owner access to <code>/etc/gateway/keys.env</code> (mode 600)', test: s => s.files['/etc/gateway/keys.env']?.mode === '600' }
];

/* ---------- 3. Gateway log with a stolen key (usage-investigation) ---------- */
const clock = t => [t / 3600, t / 60 % 60, t % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');
export const LOG = (() => {
  const r = [], keys = [['hd-7f3a', '10.20.1.15', 'helpdesk-chat', 19], ['in-21c9', '10.20.1.22', 'intern-portal', 7], ['qa-90b2', '10.20.1.30', 'helpdesk-chat', 12]];
  keys.forEach(([k, ip, app, n], j) => { for (let i = 0; i < n; i++) r.push([28800 + j * 137 + i * (1500 + j * 420), k, ip, app, 180 + (i * 53 + j * 31) % 240, 60 + (i * 37 + j * 17) % 180]); });
  for (let i = 0; i < 40; i++) r.push([7805 + i * 5, 'in-21c9', '198.51.100.77', 'intern-portal', 8000, 4000]);
  return r.sort((a, b) => a[0] - b[0]).map(([t, ...x]) => [clock(t), ...x].join(' ') + '\n').join('');
})();
export const GATEWAY = bash({
  host: 'aigw01', state: { revoked: [], quota: { 'hd-7f3a': 200000, 'in-21c9': 0, 'qa-90b2': 200000, 'in-new': 0 }, issued: false },
  files: { 'gateway.log': { text: LOG, mode: '640', owner: 'gateway' }, 'README.txt': 'Fields in gateway.log, separated by one space:\n1 time   2 key   3 source_ip   4 application   5 input_tokens   6 output_tokens\n\nExamples:\n  cut -d " " -f 2 gateway.log | sort | uniq -c\n  awk \'{n[$2] += $5} END {for (k in n) print k, n[k]}\' gateway.log\n' },
  cmds: {
    gwctl(a, s) {
      const [c, k, n] = a, known = Object.keys(s.quota).filter(x => x !== 'in-new' || s.issued);
      if (c === 'list') return 'KEY       STATUS    TOKENS PER DAY\n' + known.map(x => `${x.padEnd(9)} ${(s.revoked.includes(x) ? 'revoked' : 'active').padEnd(9)} ${s.quota[x] || 'no limit'}\n`).join('');
      if (c === 'issue') { if (k !== 'intern-portal') fail('usage: gwctl issue intern-portal'); s.issued = true; return 'Issued key in-new for intern-portal. The key has no token quota.\n'; }
      if (c === 'revoke' || c === 'quota') {
        if (!known.includes(k)) fail(`gwctl: unknown key: ${k ?? 'none given'}`);
        if (c === 'revoke') { if (!s.revoked.includes(k)) s.revoked.push(k); return `Revoked ${k}\n`; }
        if (!/^\d+$/.test(n || '')) fail('usage: gwctl quota KEY TOKENS'); s.quota[k] = +n; return `Set ${k} to ${n} tokens per day\n`;
      }
      return fail('usage: gwctl list\n       gwctl revoke KEY\n       gwctl issue intern-portal\n       gwctl quota KEY TOKENS');
    }
  }
});
export const gatewayGoals = [
  { label: 'Revoke the stolen key and leave the other keys active', test: s => String(s.revoked) === 'in-21c9' },
  { label: 'Issue a new key for the intern portal', test: s => s.issued },
  { label: 'Limit the new key <code>in-new</code> to 20000 tokens per day', test: s => s.issued && s.quota['in-new'] === 20000 }
];

/* ---------- 4. Program that asks a model for commands (ai-malware) ---------- */
const PROXY = (() => {
  const r = [];
  for (let i = 0; i < 14; i++) r.push([32413 + i * 30, 'WS-118', 'wsvc.exe', 'api.llm-host.example', 412 + i * 7 % 23]);
  [[32405, 'DEV-02', 'code.exe', 'api.llm-host.example', 5120], [32466, 'WS-104', 'chrome.exe', 'www.northgate.example', 902], [32533, 'DEV-02', 'code.exe', 'api.llm-host.example', 7316], [32551, 'WS-118', 'outlook.exe', 'mail.northgate.example', 2210], [32607, 'WS-121', 'chrome.exe', 'news.example', 1188], [32689, 'WS-104', 'teams.exe', 'chat.northgate.example', 640], [32742, 'DEV-05', 'code.exe', 'api.llm-host.example', 2874], [32795, 'WS-121', 'chrome.exe', 'www.northgate.example', 733]].forEach(x => r.push(x));
  return r.sort((a, b) => a[0] - b[0]).map(([t, ...x]) => [clock(t), ...x].join(' ') + '\n').join('');
})();
export const SOC = bash({
  host: 'soc01', state: { isolated: [], policy: 'allow-all' },
  files: {
    'proxy.log': PROXY, 'approved-ai.txt': 'Programs that may use AI services: code.exe\nHosts that may use AI services: DEV-02, DEV-05\n',
    'edr.log': '09:00:12 WS-118 wsvc.exe started by winword.exe\n09:00:14 WS-118 wsvc.exe runs: cmd.exe /c whoami /all\n09:00:44 WS-118 wsvc.exe runs: cmd.exe /c net group "Domain Admins" /domain\n09:01:14 WS-118 wsvc.exe runs: cmd.exe /c dir C:\\Users /s /b\n09:01:44 WS-118 wsvc.exe runs: powershell.exe Compress-Archive C:\\Users\\Public\\d.zip\n09:02:10 DEV-02 code.exe started by explorer.exe\n09:03:30 WS-121 chrome.exe started by explorer.exe\n',
    'README.txt': 'Fields in proxy.log, separated by one space:\n1 time   2 host   3 program   4 destination   5 bytes_sent\n'
  },
  cmds: {
    edrctl(a, s) {
      const [c, h = ''] = a, H = h.toUpperCase(), hosts = ['DEV-02', 'DEV-05', 'WS-104', 'WS-118', 'WS-121'];
      if (c === 'list') return hosts.map(x => `${x.padEnd(8)}${s.isolated.includes(x) ? 'isolated' : 'connected'}\n`).join('');
      if (c === 'isolate' || c === 'release') { if (!hosts.includes(H)) fail(`edrctl: unknown host: ${h || 'none given'}`); s.isolated = s.isolated.filter(x => x !== H); if (c === 'isolate') s.isolated.push(H); return `${H} is ${c === 'isolate' ? 'isolated' : 'connected'}\n`; }
      return fail('usage: edrctl list\n       edrctl isolate HOST\n       edrctl release HOST');
    },
    proxyctl(a, s) {
      const [c, v] = a;
      if (c === 'show') return `AI service policy: ${s.policy}\n`;
      if (c === 'ai-policy' && ['allow-all', 'approved-only', 'block-all'].includes(v)) { s.policy = v; return `AI service policy: ${v}\n`; }
      return fail('usage: proxyctl show\n       proxyctl ai-policy allow-all|approved-only|block-all');
    }
  }
});
export const socGoals = [
  { label: 'Isolate the infected computer and leave the others connected', test: s => String(s.isolated) === 'WS-118' },
  { label: 'Let only approved programs reach AI services, so developers can continue to work', test: s => s.policy === 'approved-only' }
];

/* ---------- 5. Release pipeline (model-pipeline) ---------- */
const torch = s => { const m = /^torch==(\d+)\.(\d+)\.(\d+)\s*$/m.exec(s.files['requirements.txt']?.text || ''); return m && m.slice(1).map(Number); };
export const PIPELINE = bash({
  user: 'mlops', host: 'ci01', state: { prod: 'v3' },
  files: {
    'requirements.txt': 'numpy==2.1.3\ntorch==2.5.1\nsafetensors==0.4.5\n', 'src/triage.py': 'import subprocess\nimport torch\n\nAPI_TOKEN = "example-not-a-real-token"\n\ndef enrich(host):\n    return subprocess.run("lookup " + host, shell=True)\n',
    'releases.txt': 'v1  2026-06-02  retired: the registry no longer has the file\nv2  2026-08-11  recall 0.91\nv3  2026-10-05  recall 0.74, retrained after a labeling change\n'
  },
  cmds: {
    'pip-audit'(a, s) {
      const i = a.indexOf('-r'); if (i < 0) fail('usage: pip-audit -r requirements.txt'); read(s, a[i + 1] ?? '', 'pip-audit');
      const v = torch(s) || fail('pip-audit: requirements.txt needs a line such as torch==X.Y.Z'), old = v[0] < 2 || (v[0] === 2 && v[1] < 6);
      s.did.clean = old ? '' : s.files['requirements.txt'].text;
      return old ? `Found 1 known vulnerability in 1 package\nName   Version  ID              Fix versions\ntorch  ${v.join('.').padEnd(8)} CVE-2025-32434  2.6.0\n` : 'No known vulnerabilities found\n';
    },
    bandit: (a, s) => { if (!a.includes('-r')) fail('usage: bandit -r src'); return 'src/triage.py:1  B404  LOW   subprocess module imported\nsrc/triage.py:4  B105  LOW   possible hardcoded password\nsrc/triage.py:7  B602  HIGH  subprocess call with shell=True\n'; },
    modelctl(a, s) {
      const [c, v] = a;
      if (c === 'status') return `Production model: ${s.prod}\nRecall today: ${s.prod === 'v2' ? '0.91' : '0.74 (alert threshold 0.85)'}\n`;
      if (c === 'deploy') { if (v === 'v1') fail('modelctl: v1 is not in the registry'); if (!['v2', 'v3'].includes(v)) fail(`modelctl: unknown version: ${v ?? 'none given'}`); s.prod = v; return `Signature verified\nProduction model: ${v}\n`; }
      return fail('usage: modelctl status\n       modelctl deploy VERSION');
    }
  }
});
export const pipelineGoals = [
  { label: 'Return production to the last version that worked', test: s => s.prod === 'v2' },
  { label: 'Change <code>requirements.txt</code> to the fixed version of <code>torch</code>', test: s => { const v = torch(s); return !!v && v.join('.') === '2.6.0'; } },
  { label: 'Run <code>pip-audit</code> again and get a clean result', test: s => !!s.did.clean && s.did.clean === s.files['requirements.txt']?.text }
];
