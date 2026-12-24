// @ts-nocheck -- the simulations are plain browser modules served from public/.
import { describe, expect, it } from 'vitest';
import * as network from '../public/network-plus-pbqs/sims.js';
import * as secai from '../public/secai-plus-pbqs/sims.js';
import * as security from '../public/security-plus-pbqs/sims.js';
import { fieldsOf, grade, initial, nextUp, solved, spotKey } from '../public/pbq-engine/grade.js';
import { bash, sha256 } from '../public/pbq-engine/bash.js';
import { ios } from '../public/network-plus-pbqs/shells.js';
import { createHash } from 'node:crypto';

const prose = (s) => [s.title, s.brief, ...s.why, ...s.tasks.flatMap((t) => [t.title, t.note || '', ...(t.items || []), ...(t.goals || []).map((g) => g.label), ...(t.parts || []).map((p) => p.t), ...fieldsOf(t).flatMap((f) => [f.label || '', ...(f.options || [])]), ...(t.rows || []).flat().filter((c) => typeof c === 'string')]), ...(s.evidence || []).map((e) => e.html)].join('\n').replace(/<pre>[\s\S]*?<\/pre>|<code>.*?<\/code>|&\w+;/g, '');

describe.each([['Network+', network, 30], ['SecAI+', secai, 30], ['Security+', security, 40]])('%s', (_, { SIMS, DOMAINS, WEIGHTS }, count) => {
  it('has every simulation, distributed by the exam weights', () => {
    expect(SIMS).toHaveLength(count);
    expect(new Set(SIMS.map((s) => s.id)).size).toBe(count);
    for (const d of Object.keys(DOMAINS)) expect(Math.abs(SIMS.filter((s) => s.d === +d).length - WEIGHTS[d] * count / 100)).toBeLessThan(1);
  });

  describe.each(SIMS.map((s) => [s.id, s]))('%s', (_, s) => {
    it('scores 100% when solved and does not open mostly solved', () => {
      const full = grade(s, solved(s)), start = Object.values(grade(s, initial(s)));
      expect(Object.keys(full).filter((k) => !full[k])).toEqual([]);
      expect(start.filter(Boolean).length / start.length).toBeLessThanOrEqual(0.4);
    });
    it('has unique ids and valid options', () => {
      const ids = s.tasks.flatMap((t) => [t.id, ...fieldsOf(t).map((f) => f.id)]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const f of s.tasks.flatMap(fieldsOf)) if (f.kind === 'select') {
        expect(new Set(f.options).size).toBe(f.options.length);
        expect(f.options).toContain(f.answer);
        if (f.start) expect(f.options).toContain(f.start);
      }
    });
    it('keeps the writing register', () => {
      expect(prose(s).match(/.{0,20}([—–;]|\w'(t|s|re|ll|ve)\b|\b(simply|just(?!-in-time)|easily|obviously)\b).{0,10}/i)).toBeNull();
    });
    it('accepts every solution command', () => {
      for (const t of s.tasks) if (t.type === 'term') { const st = t.shell.init(); for (const c of t.solution) expect(`${c}: ${t.shell.run(c, st)}`).not.toMatch(/: %|rejected|not recognized|command not found|No such file|not available|usage:/); }
    });
  });
});

it('accepts any spelling of an IPv6 answer, except where the shortest form is required', () => {
  const s = network.SIMS.find((x) => x.tasks.some((t) => fieldsOf(t).some((f) => f.id === 'll'))), st = solved(s);
  for (const [v, ok] of [['fe80:0000:0000:0000:0253:00ff:fe1a:2b3c', true], ['FE80::0253:00ff:fe1a:2b3c', true], ['fe80::253:ff:fe1a:2b3d', false], ['fe80::253::fe1a', false], ['', false]]) expect(grade(s, { ...st, ll: v }).ll).toBe(ok);
  expect(grade(s, { ...st, short: '2001:db8:0:a0:0:0:0:c15' }).short).toBe(false);
});

it('continues at the last simulation opened, then the next unfinished one', () => {
  const sims = ['a', 'b', 'c'].map((id) => ({ id })), go = (done, last) => nextUp(sims, (s) => done.includes(s.id), last)?.id;
  expect([go([], null), go([], 'b'), go(['b'], 'b'), go(['c'], 'c'), go(['a', 'b', 'c'], 'c'), go([], 'gone')]).toEqual(['a', 'b', 'c', 'a', undefined, 'a']);
});

describe('Linux shell', () => {
  const make = () => { const sh = bash({ host: 'h', locked: ['keep/'], files: { 'a.log': '1 k1 5\n2 k2 7\n3 k1 9\n', 'keep/b.txt': 'x\n' } }), s = sh.init(); return { s, run: (...c) => c.map((x) => sh.run(x, s)).at(-1) }; };
  it('computes real SHA-256 values', () => {
    for (const t of ['', 'abc', 'x'.repeat(55), 'y'.repeat(64), 'é'.repeat(200)]) expect(sha256(t)).toBe(createHash('sha256').update(t).digest('hex'));
  });
  it('joins commands and totals fields', () => {
    const { run } = make();
    expect(run('cut -d " " -f 2 a.log | sort | uniq -c | sort -rn | head -1')).toBe('      2 k1');
    expect(run("awk '{n[$2] += $3} END {for (k in n) print k, n[k]}' a.log")).toBe('k1 14\nk2 7');
    expect(run("awk '$2 == \"k1\" && $3 > 5 {print $1}' a.log")).toBe('3');
    expect(run('grep k1 a.log | wc -l')).toBe('2');
  });
  it('detects a changed file, protects read-only folders, and stops a chain after an error', () => {
    const { s, run } = make();
    expect(run('sha256sum a.log > M && sha256sum -c M')).toBe('a.log: OK');
    run("sed -i 's/k1/k9/' a.log"); expect(run('sha256sum -c M')).toMatch(/FAILED/);
    expect(run('cp a.log keep/b.txt')).toMatch(/Read-only/); run('cat missing && rm a.log'); expect(s.files['a.log']).toBeDefined();
    expect(run('frob')).toMatch(/not found/); expect(run("echo 'open")).toMatch(/matching/);
  });
  it('protects read-only folders from every command that writes', () => {
    for (const c of ["sed -i 's/x/y/' keep/b.txt", 'chmod 777 keep/b.txt', 'rm keep/b.txt', 'mv keep/b.txt c', 'echo y > keep/b.txt']) {
      const { s, run } = make(), before = JSON.stringify(s.files);
      expect(run(c)).toMatch(/Read-only/); expect(JSON.stringify(s.files)).toBe(before);
    }
  });
  it('reports a file that is not a checksum list', () => {
    const { run } = make();
    expect(run('sha256sum -c a.log')).toMatch(/no properly formatted/);
    expect(run('echo -n "" | sha256sum -c')).toMatch(/no properly formatted/);
  });
  it('does not accept a wrong action as a solution', () => {
    const goals = (id, ...cmds) => { const t = secai.SIMS.find((x) => x.id === id).tasks.find((x) => x.type === 'term'), s = t.shell.init(); cmds.forEach((c) => t.shell.run(c, s)); return t.goals.map((g) => g.test(s)); };
    expect(goals('data-preparation', 'sha256sum clean.csv cleanse.py provenance.txt > MANIFEST', 'sha256sum -c MANIFEST')).toEqual([false, false, false]);
    expect(goals('exposed-model-server', "sed -i 's/0.0.0.0/127.0.0.1/' /etc/ollama.env")).toEqual([false, false, false]);
    expect(goals('exposed-model-server', 'systemctl stop ollama', 'curl http://10.20.5.8:11434/')).toEqual([false, false, false]);
    expect(goals('usage-investigation', 'gwctl revoke hd-7f3a', 'gwctl revoke in-21c9')).toEqual([false, false, false]);
    expect(goals('ai-malware', 'edrctl isolate ws-118', 'edrctl isolate DEV-02', 'proxyctl ai-policy block-all')).toEqual([false, false]);
    expect(goals('model-pipeline', 'modelctl deploy v1', 'pip-audit -r requirements.txt')).toEqual([false, false, false]);
  });
});

describe('Security+ terminals', () => {
  it('gives no mark to a plain line, and accepts the sed form that help shows', () => {
    const t = security.SIMS.find((x) => x.id === 'quishing-deepfake').tasks.find((x) => x.type === 'spot');
    expect([spotKey(t, 0), spotKey(t, 1)]).toEqual(['s:0', null]);
    const sh = security.SIMS.find((x) => x.id === 'harden-server').tasks[0].shell, s = sh.init();
    sh.run('sed -i s/^PasswordAuthentication.*/PasswordAuthentication no/ /etc/ssh/sshd_config', s); expect(s.sshd.PasswordAuthentication).toBe('no');
  });
  it('does not accept a wrong action as a solution', () => {
    const goals = (id, ...cmds) => { const t = security.SIMS.find((x) => x.id === id).tasks.find((x) => x.type === 'term'), s = t.shell.init(); cmds.forEach((c) => t.shell.run(c, s)); return t.goals.map((g) => g.test(s)); };
    expect(goals('sign-in-attack', 'fwctl block 10.20.4.32', 'idctl reset mlopez')).toEqual([false, false]);
    expect(goals('sign-in-attack', 'fwctl block 203.0.113.58', 'fwctl block 10.20.4.32')).toEqual([false, false]);
    expect(goals('sign-in-attack', 'fwctl block 10.20.4.32', 'fwctl unblock 10.20.4.32', 'fwctl block 203.0.113.58')).toEqual([true, false]);
    expect(goals('flow-investigation', 'cp flows.log evidence.txt', 'edrctl isolate 10.20.8.5', 'fwctl block 198.51.100.10')).toEqual([false, false, false]);
    expect(goals('installer-integrity', 'sha256sum -c SHA256SUMS', 'mv vpn-client-9.1.pkg quarantine/', 'cp mirror-east/vpn-client-9.1.pkg .', 'sha256sum *.pkg > SHA256SUMS', 'sha256sum -c SHA256SUMS')).toEqual([true, true, false]);
  });
  const shell = security.SIMS.find((x) => x.id === 'harden-server').tasks[0].shell;
  it('refuses to enable the firewall before SSH is allowed, and usermod -l does not lock', () => {
    const s = shell.init();
    expect(shell.run('sudo ufw enable', s)).toMatch(/allowing 22/); expect(s.ufw.enabled).toBe(false);
    shell.run('usermod -l svc_legacy', s); expect(s.disabled.has('svc_legacy')).toBe(false);
  });
});

describe('Cisco command line', () => {
  const make = (o) => { const sh = ios(o), s = sh.init(); return { s, sh, run: (...c) => c.map((x) => sh.run(x, s)).at(-1) }; };
  const sw = () => make({ host: 'S', kind: 'switch', ifs: { 'Fa0/1': {}, 'Fa0/2': {}, 'Fa0/3': { err: true }, 'Gi0/1': {} } });
  const rt = () => make({ host: 'R', kind: 'router', ifs: { 'Gi0/0': { shut: true }, 'Gi0/1': { ip: '203.0.113.2', mask: '255.255.255.252' } }, hosts: { '192.0.2.80': '203.0.113.1' } });
  it('accepts abbreviations and rejects bad input', () => {
    const { s, run } = sw();
    expect(run('conf t')).toMatch(/Invalid/);
    run('en', 'conf t', 'int g0/1', 'sw mo tr', 'sw tr all vl 10,20-22');
    expect(s.ifs['Gi0/1']).toMatchObject({ mode: 'trunk', allowed: [10, 20, 21, 22] });
    run('switchport trunk allowed vlan add 30'); expect(s.ifs['Gi0/1'].allowed).toEqual([10, 20, 21, 22, 30]);
    expect(run('s')).toMatch(/Ambiguous/); expect(run('switchport access vlan')).toMatch(/Incomplete/); expect(run('frob')).toMatch(/Invalid/);
    expect(run('int gigabitEthernet 0/9')).toMatch(/Invalid/); expect(run('do sh run')).toMatch(/allowed vlan 10,20,21,22,30/); expect(s.mode).toBe('if');
  });
  it('requires an access or trunk port for port security, and no removes it', () => {
    const { s, run } = sw(); run('en', 'conf t', 'int fa0/1', 'sw port max 2');
    expect(run('sw port')).toMatch(/dynamic port/); run('sw mode acc', 'sw port'); expect(s.ifs['Fa0/1'].ps).toBe(true);
    run('no sw port'); expect(s.ifs['Fa0/1']).toMatchObject({ ps: false, max: 2 });
    run('sw acc vl 7'); expect(s.vlans[7]).toBe('VLAN0007'); run('no sw acc vl'); expect(s.ifs['Fa0/1'].vlan).toBe(1);
  });
  it('recovers an error-disabled port only after shutdown', () => {
    const { s, run } = sw(); run('en', 'conf t', 'int fa0/3', 'no shut'); expect(s.ifs['Fa0/3'].err).toBe(true);
    run('shut', 'no shut'); expect(s.ifs['Fa0/3']).toMatchObject({ err: false, shut: false });
  });
  it('clears the saved flag after a later change, and range edits every port', () => {
    const { s, run } = sw(); run('en', 'conf t', 'int range fa0/1 - 2', 'shut', 'end', 'wr'); expect([s.saved, s.ifs['Fa0/1'].shut, s.ifs['Fa0/2'].shut]).toEqual([true, true, true]);
    run('conf t', 'exit'); expect(s.saved).toBe(true); run('conf t', 'vlan 5'); expect(s.saved).toBe(false);
  });
  it('routes by longest prefix and only through interfaces that are up', () => {
    const { run } = rt(); run('en'); expect(run('ping 192.0.2.80')).toMatch(/0 percent/);
    expect(run('conf t', 'ip route 10.0.0.5 255.255.255.0 203.0.113.1')).toMatch(/Inconsistent/);
    run('ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'int g0/0.20'); expect(run('ip address 10.1.20.1 255.255.255.0')).toMatch(/encapsulation/);
    run('enc dot 20', 'ip add 10.1.20.1 255.255.255.0', 'int g0/0.30', 'enc dot 30'); expect(run('ip add 10.1.20.9 255.255.255.0')).toMatch(/overlaps/);
    expect(run('end', 'ping 192.0.2.80')).toMatch(/100 percent/); expect(run('sh ip route')).not.toMatch(/10\.1\.20/);
    run('conf t', 'int g0/0', 'no shut', 'end'); expect(run('sh ip route')).toMatch(/10\.1\.20\.0\/24 is directly/);
  });
});
