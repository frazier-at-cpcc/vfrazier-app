// @ts-nocheck -- the simulations are plain browser modules served from public/.
import { describe, expect, it } from 'vitest';
import { SIMS, DOMAINS, WEIGHTS } from '../public/network-plus-pbqs/sims.js';
import { fieldsOf, grade, initial, solved } from '../public/network-plus-pbqs/grade.js';
import { ios } from '../public/network-plus-pbqs/shells.js';

const prose = (s) => [s.title, s.brief, ...s.why, ...s.tasks.flatMap((t) => [t.title, t.note || '', ...(t.items || []), ...(t.goals || []).map((g) => g.label), ...(t.parts || []).map((p) => p.t), ...fieldsOf(t).flatMap((f) => [f.label || '', ...(f.options || [])]), ...(t.rows || []).flat().filter((c) => typeof c === 'string')]), ...(s.evidence || []).map((e) => e.html)].join('\n');

it('has 30 simulations, distributed by the exam weights', () => {
  expect(SIMS).toHaveLength(30);
  expect(new Set(SIMS.map((s) => s.id)).size).toBe(30);
  for (const d of Object.keys(DOMAINS)) expect(Math.abs(SIMS.filter((s) => s.d === +d).length - WEIGHTS[d] * 0.3)).toBeLessThan(1);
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
    expect(prose(s).match(/.{0,20}([—–;]|\w'(t|s|re|ll|ve)\b|\b(simply|just|easily|obviously)\b).{0,10}/i)).toBeNull();
  });
  it('accepts every solution command', () => {
    for (const t of s.tasks) if (t.type === 'term') { const st = t.shell.init(); for (const c of t.solution) expect(`${c}: ${t.shell.run(c, st)}`).not.toMatch(/: %|rejected|not recognized/); }
  });
});

describe('command line', () => {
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
