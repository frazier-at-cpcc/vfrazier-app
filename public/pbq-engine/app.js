// Browser interface for a set of PBQ simulations. Each set calls run() with its content and page text.
import { grade, initial, nextUp, solved, spotKey } from './grade.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function run({ SIMS, DOMAINS, WEIGHTS, key: KEY, name, intro, legal }) {
const main = $('#main');
let done = {};
try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage is blocked or damaged: start empty */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* progress lasts for this visit only */ } };
let last;
try { last = localStorage.getItem(KEY + ':last'); } catch { /* storage is blocked */ }
last ||= Object.keys(done).at(-1);
const keepLast = id => { last = id; try { id ? localStorage.setItem(KEY + ':last', id) : localStorage.removeItem(KEY + ':last'); } catch { /* remembered for this visit only */ } };
const say = t => { $('#live').textContent = ''; setTimeout(() => $('#live').textContent = t, 50); };

let sim, st, res, shown, log; // current simulation, answers, marks, solution shown, terminal text by task

const status = s => { const r = done[s.id]; return !r ? 'Not started' : r.b === r.n ? 'Complete' : `Best ${r.b} of ${r.n}`; };

function home() {
  sim = null;
  document.title = `${name} PBQ Simulations`;
  const isDone = s => status(s) === 'Complete', n = SIMS.filter(isDone).length, up = nextUp(SIMS, isDone, last);
  main.innerHTML = `<header class="hero"><div class="wrap"><h1>${name} PBQ simulations</h1>
    <p>${intro}</p>
    <p><strong>${n} of ${SIMS.length} complete</strong></p>
    ${up ? `<p><a class="go" href="#/${up.id}">${last ? 'Continue' : 'Start'}: ${up.title}</a></p>` : ''}</div></header>
    <div class="wrap">${Object.entries(DOMAINS).map(([d, name]) => `<section class="dom"><div><h2>${name}</h2><p>${WEIGHTS[d]}% of the exam</p></div>
      <ul class="list">${SIMS.filter(s => s.d == d).map(s => `<li><a href="#/${s.id}"><b>${s.title}</b><span>Objective ${s.obj}</span><span>${s.min} min</span><span class="${status(s) === 'Complete' ? 'done' : ''}">${status(s)}</span></a></li>`).join('')}</ul></section>`).join('')}
    <footer><p>Progress is saved in this browser only. No account is required.</p>
    <p>${legal}</p>
    <p><a href="/resources/">More free resources from Frazier Smith</a></p>
    ${last ? '<button data-a="clear">Erase my progress</button>' : ''}</footer></div>`;
}

const mark = k => k == null || !res || shown ? '' : `<span class="mark ${res[k] ? 'y' : 'n'}">${res[k] ? '✓ Correct' : '✗ Incorrect'}</span>`;
function control(f, name) {
  const v = st[f.id], at = `data-f="${f.id}" ${name ? `aria-label="${esc(name)}"` : `id="f-${f.id}"`}`;
  if (f.kind === 'toggle') return `<span class="tog"><input type="checkbox" role="switch" ${at} ${v ? 'checked' : ''}><span>${v ? 'On' : 'Off'}</span></span>`;
  if (f.kind === 'text') return `<input type="text" ${at} value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false">`;
  // A closed select cannot wrap, so the visible text is a copy that can.
  return `<span class="pick"><select ${at}>${v ? '' : '<option value="">Select</option>'}${f.options.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select><span aria-hidden="true">${esc(v || 'Select')}</span></span>`;
}
const goals = t => t.goals.map(g => { const y = g.test(st[t.id]); return `<li class="${y ? 'y' : ''}">${g.label}<span class="sr">${y ? ' (done)' : ' (not done)'}</span></li>`; }).join('');
const VIEW = {
  form: t => t.fields.map(f => `<div class="field"><label for="f-${f.id}">${f.label}</label>${control(f)}${mark(f.id)}</div>`).join(''),
  grid: t => `<div class="grid"><table><thead><tr>${t.head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((c, i) => i ? `<td data-h="${t.head[i]}">${control(c, `${t.head[i]}: ${r[0]}`)}${mark(c.id)}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  order: t => `<p class="note">Drag an item, or use its arrow buttons.</p><ol class="order">${st[t.id].map((v, i, a) => `<li draggable="true" data-o="${t.id}" data-i="${i}"><span class="num">${i + 1}</span><span class="tx">${t.items[v]}${mark(`${t.id}:${i}`)}</span>
    <button data-a="up" aria-label="Move up: ${t.items[v]}" ${i ? '' : 'disabled'}>↑</button><button data-a="down" aria-label="Move down: ${t.items[v]}" ${i < a.length - 1 ? '' : 'disabled'}>↓</button></li>`).join('')}</ol>`,
  spot: t => `<p class="note">Select a line to flag it. Select it again to remove the flag.</p><div class="spot">${t.parts.map((p, i) => `<button data-s="${t.id}" data-i="${i}" aria-pressed="${!!st[t.id][i]}">${esc(p.t)}${mark(spotKey(t, i))}</button>`).join('')}</div>`,
  term: t => `<p class="note">${t.note}</p><div class="term" data-t="${t.id}"><pre>${esc(log[t.id] || '')}</pre><form><label for="in-${t.id}">${esc(t.shell.prompt(st[t.id]))}</label><input id="in-${t.id}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Command"></form></div>
    <ul class="goals">${goals(t)}</ul>${shown ? `<h3>Commands that complete the task</h3><pre>${esc(t.solution.join('\n'))}</pre>` : ''}`
};

function tasks() {
  $('#tasks').innerHTML = sim.tasks.map(t => `<section class="win" id="w-${t.id}"><h2>${t.title}</h2><div class="body">${VIEW[t.type](t)}</div></section>`).join('');
}
function result() {
  const v = res && Object.values(res), ok = v && v.filter(Boolean).length, full = v && ok === v.length;
  const n = SIMS[SIMS.indexOf(sim) + 1];
  $('#result').innerHTML = `<div class="act">${shown ? '' : '<button class="main" data-a="check">Check answers</button><button data-a="solve">Show solution</button>'}<button data-a="reset">Start over</button></div>
    ${shown ? '<p class="score">The solution is displayed. Start over to try the simulation again.</p>' : res ? `<p class="score">${ok} of ${v.length} correct. ${full ? 'This simulation is complete.' : 'Correct the marked items and check again.'}</p>` : ''}
    ${shown || full ? `<section class="why"><h2>Why this solution works</h2><ul>${sim.why.map(w => `<li>${w}</li>`).join('')}</ul></section>` : ''}
    ${shown || res ? `<p class="onward"><a class="go" href="#/${n ? n.id : ''}">${n ? `Next: ${n.title}` : 'Back to all simulations'}</a></p>` : ''}`;
}
function evidence(i = 0) {
  const e = sim.evidence; if (!e) return;
  $('#evid').innerHTML = `<h2>Evidence</h2><div class="tabs" role="tablist" aria-label="Evidence">${e.map((x, k) => `<button role="tab" id="tab${k}" aria-controls="pane" aria-selected="${k === i}" tabindex="${k === i ? 0 : -1}" data-e="${k}">${x.tab}</button>`).join('')}</div><div class="body" id="pane" role="tabpanel" tabindex="0" aria-labelledby="tab${i}">${e[i].html}</div>`;
}
function start() { st = initial(sim); res = null; shown = false; log = {}; tasks(); result(); }

function open(s) {
  sim = s; keepLast(s.id);
  document.title = `${s.title} | ${name} PBQ Simulations`;
  const i = SIMS.indexOf(s), p = SIMS[i - 1], n = SIMS[i + 1];
  main.innerHTML = `<nav class="bar" aria-label="Simulations"><div class="wrap"><a href="#/">All simulations</a><span class="sp">${i + 1} of ${SIMS.length}</span>${p ? `<a href="#/${p.id}">Previous</a>` : ''}${n ? `<a href="#/${n.id}">Next</a>` : ''}</div></nav>
    <div class="wrap sim"><div class="ticket"><h1>${s.title}</h1><p class="meta">${DOMAINS[s.d]}, objective ${s.obj}<br>Suggested time: ${s.min} minutes</p>${s.brief}</div>
    <div>${s.evidence ? '<section class="win evid" id="evid"></section>' : ''}<div id="tasks"></div><div id="result"></div></div></div>`;
  evidence(); start();
}
function route(e) {
  const s = SIMS.find(x => '#/' + x.id === location.hash);
  s ? open(s) : home();
  scrollTo(0, 0);
  if (e) main.focus({ preventScroll: true });
}

// An edit after a check clears the old marks, so a mark never describes a changed answer.
function edited() { if (res && !shown) { res = null; $$('.mark').forEach(m => m.remove()); result(); } }
function move(id, i, j) {
  const a = st[id]; if (j < 0 || j >= a.length) return;
  a.splice(j, 0, a.splice(i, 1)[0]); edited(); tasks();
  say(`Moved to position ${j + 1}`);
}

main.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { const t = e.target.closest('.term'); if (t && !String(getSelection())) $('input', t).focus(); return; }
  const a = b.dataset.a;
  if (b.dataset.e) { evidence(+b.dataset.e); $('#tab' + b.dataset.e).focus(); }
  else if (b.dataset.s) { const s = st[b.dataset.s], i = b.dataset.i; s[i] = !s[i]; edited(); b.setAttribute('aria-pressed', s[i]); }
  else if (a === 'up' || a === 'down') {
    const li = b.closest('li'), i = +li.dataset.i, j = i + (a === 'up' ? -1 : 1), id = li.dataset.o;
    move(id, i, j);
    const q = `[data-o="${id}"][data-i="${j}"] button`; ($(`${q}[data-a=${a}]:not(:disabled)`) || $(`${q}:not(:disabled)`)).focus();
  }
  else if (a === 'check') {
    res = grade(sim, st);
    const v = Object.values(res), ok = v.filter(Boolean).length;
    done[sim.id] = { b: Math.max(ok, done[sim.id]?.b || 0), n: v.length }; save();
    tasks(); result(); $('[data-a=check]').focus(); say(`${ok} of ${v.length} correct`);
  }
  else if (a === 'solve') { st = solved(sim); shown = true; tasks(); result(); $('[data-a=reset]').focus(); say('The solution is displayed.'); }
  else if (a === 'reset') { start(); main.focus({ preventScroll: true }); scrollTo(0, 0); say('The simulation is reset.'); }
  else if (a === 'clear') { done = {}; save(); keepLast(null); home(); say('Your progress is erased.'); }
});
main.addEventListener('input', e => {
  const f = e.target.dataset.f; if (!f) return;
  const box = e.target.type === 'checkbox';
  st[f] = box ? e.target.checked : e.target.value;
  if (box) e.target.nextElementSibling.textContent = st[f] ? 'On' : 'Off';
  if (e.target.tagName === 'SELECT') e.target.nextElementSibling.textContent = st[f] || 'Select';
  edited();
});
const past = []; let at = 0;
main.addEventListener('submit', e => {
  e.preventDefault();
  const box = e.target.closest('.term'), t = sim.tasks.find(x => x.id === box.dataset.t), inp = $('input', box), line = inp.value, s = st[t.id];
  const head = t.shell.prompt(s) + (t.shell.prompt(s).endsWith('$') ? ' ' : '') + line, out = t.shell.run(line, s);
  if (line.trim()) at = past.push(line);
  log[t.id] = out === null ? '' : (log[t.id] || '') + head + '\n' + (out ? out + '\n\n' : '');
  $('pre', box).textContent = log[t.id]; $('label', box).textContent = t.shell.prompt(s); inp.value = '';
  $('.goals', box.parentNode).innerHTML = goals(t); edited(); box.scrollTop = box.scrollHeight; say(out || 'Command completed');
});
main.addEventListener('keydown', e => {
  if (e.target.closest('.term') && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1))); e.target.value = past[at] || ''; }
  if (e.target.dataset.e && /^Arrow(Left|Right)$/.test(e.key)) { const n = sim.evidence.length, k = (+e.target.dataset.e + (e.key === 'ArrowRight' ? 1 : n - 1)) % n; evidence(k); $('#tab' + k).focus(); }
});
let drag;
main.addEventListener('dragstart', e => { const li = e.target.closest?.('.order li'); if (li) { drag = { id: li.dataset.o, i: +li.dataset.i }; e.dataTransfer.setData('text/plain', ''); } });
main.addEventListener('dragover', e => { const li = e.target.closest('.order li'); $$('.over').forEach(x => x.classList.remove('over')); if (drag && li?.dataset.o === drag.id) { e.preventDefault(); li.classList.add('over'); } });
main.addEventListener('drop', e => { const li = e.target.closest('.order li'); if (drag && li) { e.preventDefault(); move(drag.id, drag.i, +li.dataset.i); } drag = null; });
main.addEventListener('dragend', () => { drag = null; $$('.over').forEach(x => x.classList.remove('over')); });
$('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); }); // the hash is reserved for routing
addEventListener('hashchange', route);
route();
}
