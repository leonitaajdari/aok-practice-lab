/* AOK Practice Lab — ushtrime interaktive për çdo ligjëratë */
'use strict';

// ---------- helpers ----------
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = n => {
  if (!isFinite(n)) return String(n);
  const r = Math.abs(n) >= 1e6 || Number.isInteger(n) ? Math.round(n * 1000) / 1000 : Math.round(n * 1000) / 1000;
  const [i, d] = String(r).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? ',' + d : '');
};
const r2 = n => Math.round(n * 100) / 100;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function parseNum(s) {
  s = String(s).trim().replace(/\s| /g, '');
  if (!s) return NaN;
  if (/^-?\d+\/\d+$/.test(s)) { const [a, b] = s.split('/'); return +a / +b; }
  s = s.replace(',', '.');
  s = s.replace(/^(-?[\d.]+)\*?10\^(-?\d+)$/, (m, a, e) => String(+a * Math.pow(10, +e)));
  s = s.replace(/^2\^(\d+)$/, (m, e) => String(Math.pow(2, +e)));
  return Number(s);
}
const close = (u, a) => Math.abs(u - a) <= Math.max(0.011, Math.abs(a) * 0.005);

// ---------- progress ----------
const store = JSON.parse(localStorage.getItem('aokLab') || '{}');
const save = () => localStorage.setItem('aokLab', JSON.stringify(store));
function record(lec, ok) {
  store[lec] = store[lec] || { ok: 0, tot: 0 };
  store[lec].tot++; if (ok) store[lec].ok++;
  save(); renderNav(); renderScore();
}

// ---------- Boolean algebra engine ----------
function parseBool(src) {
  const s = src.replace(/\s+/g, '').replace(/[’`´]/g, "'").replace(/[·⋅∙&*]/g, '.').replace(/[|∨]/g, '+');
  let i = 0;
  const peek = () => s[i];
  function primary() {
    const c = peek();
    if (c === '(') { i++; const e = or(); if (peek() !== ')') throw Error('Mungon “)”'); i++; return e; }
    if (c === '0' || c === '1') { i++; return { t: 'c', v: +c }; }
    if (c === '!' || c === '¬') { i++; return { t: 'n', a: unary() }; }
    if (/[a-z]/i.test(c || '')) { i++; return { t: 'v', v: c.toLowerCase() }; }
    throw Error(c ? `Simbol i papritur “${c}”` : 'Shprehja përfundon papritur');
  }
  function unary() { let e = primary(); while (peek() === "'") { i++; e = { t: 'n', a: e }; } return e; }
  function and() {
    let e = unary();
    while (i < s.length && peek() !== '+' && peek() !== ')') { if (peek() === '.') i++; e = { t: 'a', a: e, b: unary() }; }
    return e;
  }
  function or() { let e = and(); while (peek() === '+') { i++; e = { t: 'o', a: e, b: and() }; } return e; }
  if (!s) throw Error('Shprehja është bosh');
  const e = or();
  if (i < s.length) throw Error(`Simbol i papritur “${s[i]}”`);
  return e;
}
function evalB(e, env) {
  switch (e.t) {
    case 'c': return e.v; case 'v': if (!(e.v in env)) throw Error(`Ndryshore e panjohur “${e.v}”`); return env[e.v];
    case 'n': return 1 - evalB(e.a, env);
    case 'a': return evalB(e.a, env) & evalB(e.b, env);
    case 'o': return evalB(e.a, env) | evalB(e.b, env);
  }
}
function countLits(e) { return e.t === 'v' ? 1 : e.t === 'c' ? 0 : e.t === 'n' ? countLits(e.a) : countLits(e.a) + countLits(e.b); }
function rows(vars) { const n = vars.length, out = []; for (let m = 0; m < 1 << n; m++) { const env = {}; vars.forEach((v, k) => env[v] = (m >> (n - 1 - k)) & 1); out.push(env); } return out; }
function truth(src, vars) { const e = parseBool(src); return rows(vars).map(env => evalB(e, env)); }
function termStr(cube, vars) { // cube: array of 0/1/-1(dash)
  const t = cube.map((b, k) => b === -1 ? '' : vars[k] + (b ? '' : "'")).filter(Boolean);
  return t.length ? t.join('·') : '1';
}
function minimize(ones, vars) { // returns minimal SOP string
  const n = vars.length, N = 1 << n;
  if (!ones.length) return '0';
  if (ones.length === N) return '1';
  const cubes = [];
  (function gen(k, c) { if (k === n) { cubes.push(c.slice()); return; } for (const b of [0, 1, -1]) { c[k] = b; gen(k + 1, c); } })(0, []);
  const covers = c => { const ms = []; for (let m = 0; m < N; m++) { let ok = true; for (let k = 0; k < n; k++) { const bit = (m >> (n - 1 - k)) & 1; if (c[k] !== -1 && c[k] !== bit) ok = false; } if (ok) ms.push(m); } return ms; };
  const set = new Set(ones);
  const imps = cubes.map(c => ({ c, ms: covers(c) })).filter(x => x.ms.every(m => set.has(m)));
  const primes = imps.filter(x => !imps.some(y => y !== x && y.ms.length > x.ms.length && x.ms.every(m => y.ms.includes(m))));
  let best = null;
  for (let mask = 1; mask < 1 << primes.length; mask++) {
    const ch = primes.filter((_, k) => mask >> k & 1);
    const cov = new Set(ch.flatMap(p => p.ms));
    if (!ones.every(m => cov.has(m))) continue;
    const lits = ch.reduce((s, p) => s + p.c.filter(b => b !== -1).length, 0);
    const score = ch.length * 100 + lits;
    if (!best || score < best.score) best = { score, ch };
  }
  return best.ch.map(p => termStr(p.c, vars)).join(' + ');
}
const mintermStr = (m, vars) => termStr(vars.map((_, k) => (m >> (vars.length - 1 - k)) & 1), vars);
const bin = (m, n) => m.toString(2).padStart(n, '0');

// ---------- tiny MIPS interpreter ----------
const REGN = ['zero', 'at', 'v0', 'v1', 'a0', 'a1', 'a2', 'a3', 't0', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 's0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 't8', 't9', 'k0', 'k1', 'gp', 'sp', 'fp', 'ra'];
function runMips(src) {
  const mem = {}, reg = new Array(32).fill(0); let HI = 0, LO = 0; const out = [];
  const lines = src.split('\n'); let seg = 'text'; const code = []; const labels = {};
  lines.forEach((raw, ln) => {
    let l = raw.replace(/#.*/, '').trim(); if (!l) return;
    if (l === '.data') { seg = 'data'; return; } if (l === '.text') { seg = 'text'; return; }
    if (/^\.(globl|global)\b/.test(l)) return;
    let m;
    while ((m = l.match(/^([A-Za-z_]\w*)\s*:\s*(.*)$/))) {
      const name = m[1]; l = m[2].trim();
      if (seg === 'data') {
        const w = l.match(/^\.word\s+(-?\d+)/); if (!w) throw Error(`Rreshti ${ln + 1}: pritej “.word” pas “${name}:”`);
        mem[name] = +w[1]; l = '';
      } else labels[name] = code.length;
    }
    if (!l) return;
    if (seg === 'data') throw Error(`Rreshti ${ln + 1}: në .data lejohet vetëm “emri: .word vlera”`);
    code.push({ l, ln: ln + 1 });
  });
  const R_ = (t, ln) => { const x = t.trim().replace(/^\$/, ''); const k = /^\d+$/.test(x) ? +x : REGN.indexOf(x); if (k < 0 || k > 31 || !t.trim().startsWith('$')) throw Error(`Rreshti ${ln}: regjistër i pavlefshëm “${t.trim()}”`); return k; };
  const set = (k, v) => { if (k) reg[k] = v | 0; };
  const imm = (t, ln) => { const v = Number(t.trim()); if (!Number.isInteger(v)) throw Error(`Rreshti ${ln}: vlerë e pavlefshme “${t.trim()}”`); return v; };
  const addr = (t, ln) => { const x = t.trim(); if (!(x in mem)) throw Error(`Rreshti ${ln}: etiketa “${x}” nuk ekziston në .data`); return x; };
  let pc = 0, steps = 0, exited = false;
  while (pc < code.length) {
    if (++steps > 10000) throw Error('Programi nuk përfundon (cikël i pafund?)');
    const { l, ln } = code[pc++];
    const [op, rest = ''] = [l.split(/\s+/)[0].toLowerCase(), l.replace(/^\S+\s*/, '')];
    const a = rest ? rest.split(',') : [];
    const need = n => { if (a.length !== n) throw Error(`Rreshti ${ln}: “${op}” pret ${n} operandë`); };
    switch (op) {
      case 'lw': need(2); set(R_(a[0], ln), mem[addr(a[1], ln)]); break;
      case 'sw': need(2); mem[addr(a[1], ln)] = reg[R_(a[0], ln)]; break;
      case 'li': need(2); set(R_(a[0], ln), imm(a[1], ln)); break;
      case 'move': need(2); set(R_(a[0], ln), reg[R_(a[1], ln)]); break;
      case 'add': case 'addu': need(3); set(R_(a[0], ln), reg[R_(a[1], ln)] + reg[R_(a[2], ln)]); break;
      case 'sub': case 'subu': need(3); set(R_(a[0], ln), reg[R_(a[1], ln)] - reg[R_(a[2], ln)]); break;
      case 'addi': case 'addiu': need(3); set(R_(a[0], ln), reg[R_(a[1], ln)] + imm(a[2], ln)); break;
      case 'mul': need(3); set(R_(a[0], ln), Math.imul(reg[R_(a[1], ln)], reg[R_(a[2], ln)])); break;
      case 'mult': need(2); LO = Math.imul(reg[R_(a[0], ln)], reg[R_(a[1], ln)]); HI = 0; break;
      case 'div':
        if (a.length === 3) { const d = reg[R_(a[2], ln)]; if (!d) throw Error(`Rreshti ${ln}: pjesëtim me 0`); set(R_(a[0], ln), Math.trunc(reg[R_(a[1], ln)] / d)); break; }
        need(2); { const x = reg[R_(a[0], ln)], d = reg[R_(a[1], ln)]; if (!d) throw Error(`Rreshti ${ln}: pjesëtim me 0`); LO = Math.trunc(x / d); HI = x % d; } break;
      case 'mflo': need(1); set(R_(a[0], ln), LO); break;
      case 'mfhi': need(1); set(R_(a[0], ln), HI); break;
      case 'beq': case 'bne': { need(3); const eq = reg[R_(a[0], ln)] === reg[R_(a[1], ln)]; const t = a[2].trim(); if (!(t in labels)) throw Error(`Rreshti ${ln}: etiketa “${t}” nuk ekziston`); if (eq === (op === 'beq')) pc = labels[t]; break; }
      case 'j': { need(1); const t = a[0].trim(); if (!(t in labels)) throw Error(`Rreshti ${ln}: etiketa “${t}” nuk ekziston`); pc = labels[t]; break; }
      case 'syscall': {
        const v = reg[2];
        if (v === 10) { exited = true; pc = code.length; }
        else if (v === 1) out.push(String(reg[4]));
        else throw Error(`Rreshti ${ln}: syscall me $v0 = ${v} nuk mbështetet këtu (përdor 1 ose 10)`);
        break;
      }
      default: throw Error(`Rreshti ${ln}: instruksion i panjohur “${op}”`);
    }
  }
  return { mem, reg, HI, LO, out, exited };
}

// ---------- exercise generators ----------
// Each generator returns {q, type, answer|options|..., sol}
const UNIT = { KB: [10, 1024], MB: [20, 1048576], GB: [30, 1073741824] };
const p2 = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512];

const MCQ = (q, correct, wrong, sol) => ({ q, type: 'mcq', options: shuffle([correct, ...wrong]), correct, sol });

const LECTURES = [
  {
    id: 'hyrje', week: 'Java 1', title: 'Hyrje në kompjuter',
    desc: 'Arkitektura vs organizimi, komponentët, nivelet, Von Neumann',
    cheat: `<ul>
      <li><b>Kompjuteri</b>: makinë elektronike, digjitale, për qëllime të përgjithshme, që ndjek automatikisht një program.</li>
      <li>Tre funksionet: <b>komunikon</b> (I/O), <b>përpunon</b> (CPU), <b>memorizon</b> (memoria).</li>
      <li><b>Arkitektura</b> = çfarë sheh programeri (ISA, regjistrat, tipet e të dhënave, adresimi, formati i instruksioneve). <b>Organizimi</b> = si është ndërtuar (qarqet, sinjalet e kontrollit, lloji i memories, teknologjia).</li>
      <li>Rregulla: <i>a e sheh programeri kur shkruan program?</i> Po → arkitekturë, Jo → organizim.</li>
      <li>Parimi i ekuivalencës: çdo gjë me softuer mund të bëhet me harduer dhe anasjelltas (harduer = shpejtësi, softuer = fleksibilitet).</li>
      <li>Cikli i instruksionit (Von Neumann): <b>Fetch → Decode → Execute</b>; programi dhe të dhënat në të njëjtën memorie.</li>
    </ul>`,
    gens: [
      { name: 'Arkitekturë apo organizim?', gen() {
        const items = [
          ['Bashkësia e instruksioneve (ADD, LOAD)', 'Arkitekturë', 'Programeri i përdor drejtpërdrejt.'],
          ['Lloji i memories (DRAM apo SRAM)', 'Organizim', 'Programeri nuk e sheh si është ndërtuar memoria.'],
          ['Mënyrat e adresimit', 'Arkitekturë', 'Programeri zgjedh si t’i gjejë të dhënat.'],
          ['Sinjalet e kontrollit brenda procesorit', 'Organizim', 'Ndodhin brenda çipit; programeri nuk i sheh.'],
          ['Tipet e të dhënave (numër i plotë, me presje)', 'Arkitekturë', 'Programeri zgjedh tipin e çdo variable.'],
          ['Dizajni i qarqeve elektronike', 'Organizim', 'Detaj fizik i ndërtimit.'],
          ['Numri dhe lloji i regjistrave', 'Arkitekturë', 'Në asembler programeri i thërret regjistrat me emër.'],
          ['Formati i instruksioneve', 'Arkitekturë', 'Përcakton si shkruhet çdo instruksion.'],
          ['Teknologjia me të cilën prodhohet çipi', 'Organizim', 'Mund të ndryshojë pa ndryshuar asnjë program.'],
          ['Shpejtësia e orës (clock) të procesorit', 'Organizim', 'Programi i njëjtë punon pavarësisht frekuencës.'],
          ['Madhësia e cache-it', 'Organizim', 'Programeri nuk e adreson cache-in drejtpërdrejt.'],
        ];
        const [t, a, why] = pick(items);
        return MCQ(`Është ky tipar <b>arkitekturë</b> apo <b>organizim</b>?<br><br>👉 <b>${t}</b>`, a, [a === 'Arkitekturë' ? 'Organizim' : 'Arkitekturë'], `<b>${a}</b> — ${why}`);
      } },
      { name: 'Koncepte bazë', gen() {
        const bank = [
          ['Cilat janë tre funksionet themelore të kompjuterit?', 'Komunikon, përpunon, memorizon', ['Lexon, shkruan, fshin', 'Llogarit, printon, ndez', 'Fetch, decode, execute'], 'Komunikon (I/O), përpunon (CPU), memorizon (memoria).'],
          ['Kush e kryen funksionin “përpunon”?', 'Procesori (CPU)', ['Memoria', 'Hyrje/Dalje (I/O)', 'Magjistralja (bus)'], 'CPU mbledh, zbret, krahason, rendit.'],
          ['Çfarë është magjistralja (bus)?', '“Rruga” nëpër të cilën lëvizin të dhënat mes komponentëve', ['Një lloj memorie', 'Pjesa që ekzekuton instruksionet', 'Një pajisje dalëse'], 'Bus lidh CPU, memorien dhe I/O.'],
          ['Te instruksioni C = A + B, cilët janë operandët?', 'A dhe B', ['C', '+', 'A, B dhe C'], 'Operand = vlera mbi të cilën bëhet veprimi; rezultati vendoset në C.'],
          ['Cila është radha e ciklit të instruksionit?', 'Fetch → Decode → Execute', ['Decode → Fetch → Execute', 'Execute → Fetch → Decode', 'Fetch → Execute → Decode'], 'Merret instruksioni, dekodohet, pastaj ekzekutohet.'],
          ['Në arkitekturën Von Neumann, ku ruhen programi dhe të dhënat?', 'Në të njëjtën memorie', ['Në memorie të ndara', 'Programi në CPU, të dhënat në disk', 'Vetëm në regjistra'], 'Koncepti i “programit të ruajtur” (stored program).'],
          ['Çfarë është ISA?', 'Kufiri ndërmjet softuerit dhe harduerit — lista e instruksioneve që di procesori', ['Një lloj RAM-i', 'Një gjuhë programimi e nivelit të lartë', 'Sistemi operativ'], 'Instruction Set Architecture.'],
          ['Intel dhe AMD prodhojnë procesorë x86. Çfarë kanë të njëjtë?', 'Arkitekturën', ['Organizimin', 'Çmimin', 'Teknologjinë e prodhimit'], 'Arkitekturë e njëjtë, organizim i ndryshëm → i njëjti Windows punon në të dy.'],
          ['Sipas parimit të ekuivalencës, çfarë fiton harduerit krahasuar me softuerin?', 'Shpejtësi', ['Fleksibilitet', 'Çmim më të ulët', 'Përditësim më të lehtë'], 'Harduer = shpejtësi; softuer = fleksibilitet.'],
          ['Shumëzimi 4 × 3 me softuer mund të bëhet si:', '4 + 4 + 4', ['4 · 4 · 4', '3 + 4', '4 − 3'], 'Programi mbledh numrin disa herë: rezultati i njëjtë, shpejtësia ndryshon.'],
          ['“Backward compatibility” do të thotë:', 'Programet e vjetra punojnë në procesorët e rinj', ['Procesori punon prapa', 'Memoria fshihet', 'Programet e reja punojnë vetëm në procesorë të vjetër'], 'Kur ndryshon vetëm organizimi, arkitektura mbetet → programet e vjetra punojnë.'],
          ['Me 8 bitë sa kombinime të ndryshme kemi?', '256', ['8', '64', '1024'], '2⁸ = 256.'],
        ];
        const [q, c, w, s] = pick(bank);
        return MCQ(q, c, w, s);
      } },
    ]
  },
  {
    id: 'njesite', week: 'Java 2', title: 'Njësitë: memoria, koha, frekuenca',
    desc: 'KB/MB/GB, ms/µs/ns, T = 1/f, disku, Ligji i Moore',
    cheat: `<ul>
      <li>Memoria (fuqi të 2): <b>K = 2¹⁰ = 1 024</b>, <b>M = 2²⁰ = 1 048 576</b>, <b>G = 2³⁰ = 1 073 741 824</b>. Bitë = bajtë × 8.</li>
      <li>Koha (fuqi të 10): s → ms → µs → ns, çdo hap <b>× 1 000</b>.</li>
      <li>Frekuenca: <b>T = 1 / f</b>. 1 GHz → 1 ns, 1 MHz → 1 µs = 1 000 ns.</li>
      <li>Disku/USB shitet me fuqi të 10 (1 GB = 10⁹ B), Windows tregon me 2³⁰: <b>GB<sub>Windows</sub> = X · 10⁹ / 2³⁰</b>.</li>
      <li>Ligji i Moore: numri i transistorëve <b>dyfishohet çdo 2 vjet</b> → N = N₀ · 2<sup>(vite/2)</sup>.</li>
    </ul>`,
    gens: [
      { name: 'Memoria → bajtë/bitë', gen() {
        const u = pick(['KB', 'MB', 'GB']), n = pick(u === 'GB' ? [1, 2, 3, 4, 8, 16] : [2, 4, 8, 16, 32, 64, 128, 256, 512]);
        const bits = Math.random() < .4, B = n * UNIT[u][1], ans = bits ? B * 8 : B;
        const what = pick(['RAM', 'cache', 'memorie']);
        return { q: `Sa <b>${bits ? 'bitë' : 'bajtë'}</b> ka një ${what} prej <b>${n} ${u}</b>?`, type: 'num', answer: ans, unit: bits ? 'bit' : 'B',
          sol: `${u} = 2<sup>${UNIT[u][0]}</sup> = ${fmt(UNIT[u][1])} B<br>${n} × ${fmt(UNIT[u][1])} = <b>${fmt(B)} B</b>` + (bits ? `<br>${fmt(B)} × 8 = <b>${fmt(ans)} bit</b>` : '') };
      } },
      { name: 'Konvertimi i kohës', gen() {
        const U = ['s', 'ms', 'µs', 'ns'];
        let a = R(0, 3), b = R(0, 3); while (a === b) b = R(0, 3);
        const v = pick([0.5, 2, 3, 4, 5, 25, 250, 1500, 2000, 2000000, 0.25, 40]);
        const ans = v * Math.pow(1000, b - a);
        const op = b > a ? `× ${fmt(Math.pow(1000, b - a))}` : `÷ ${fmt(Math.pow(1000, a - b))}`;
        return { q: `Sa <b>${U[b]}</b> janë <b>${fmt(v)} ${U[a]}</b>?`, type: 'num', answer: ans, unit: U[b],
          sol: `Nga ${U[a]} në ${U[b]} janë ${Math.abs(b - a)} hap(a) ⇒ ${op}<br>${fmt(v)} ${op} = <b>${fmt(ans)} ${U[b]}</b>` };
      } },
      { name: 'Frekuenca ↔ cikli', gen() {
        const t = R(0, 2);
        if (t === 0) {
          const [f, u] = pick([[500, 'MHz'], [250, 'MHz'], [100, 'MHz'], [2.5, 'GHz'], [2, 'GHz'], [4, 'GHz'], [1, 'GHz'], [800, 'MHz']]);
          const Hz = f * (u === 'GHz' ? 1e9 : 1e6), ns = 1e9 / Hz;
          return { q: `Një procesor punon me <b>${fmt(f)} ${u}</b>. Sa zgjat një cikël (në <b>ns</b>)?`, type: 'num', answer: ns, unit: 'ns',
            sol: `T = 1 / f = 1 / (${fmt(f)} · 10<sup>${u === 'GHz' ? 9 : 6}</sup> Hz) = ${ns >= 1 ? fmt(ns) : fmt(ns)} · 10⁻⁹ s = <b>${fmt(ns)} ns</b>` };
        }
        if (t === 1) {
          const ns = pick([0.5, 0.25, 1, 2, 4, 10, 0.4]); const GHz = 1 / ns;
          return { q: `Një cikël zgjat <b>${fmt(ns)} ns</b>. Sa është frekuenca (në <b>GHz</b>)?`, type: 'num', answer: GHz, unit: 'GHz',
            sol: `f = 1 / T = 1 / (${fmt(ns)} · 10⁻⁹ s) = ${fmt(GHz)} · 10⁹ Hz = <b>${fmt(GHz)} GHz</b>${GHz < 1 ? ` (= ${fmt(GHz * 1000)} MHz)` : ''}` };
        }
        const f = pick([100, 200, 50, 400]), [tv, tu, tf] = pick([[1, 'ms', 1e-3], [2, 'ms', 1e-3], [10, 'µs', 1e-6], [1, 's', 1]]);
        const ans = f * 1e6 * tv * tf;
        return { q: `Një bus punon me <b>${f} MHz</b>. Sa cikle bën në <b>${tv} ${tu}</b>?`, type: 'num', answer: ans, unit: 'cikle',
          sol: `Cikle = f · t = ${f} · 10⁶ Hz · ${tv} ${tu} = ${f} · 10⁶ · ${fmt(tv * tf)} s = <b>${fmt(ans)} cikle</b>` };
      } },
      { name: 'Disku: sa tregon Windows?', gen() {
        const [n, u] = pick([[32, 'GB'], [64, 'GB'], [128, 'GB'], [256, 'GB'], [500, 'GB'], [1, 'TB'], [2, 'TB'], [4, 'TB']]);
        const bytes = n * (u === 'TB' ? 1e12 : 1e9), ans = bytes / 2 ** 30;
        return { q: `Bleni një ${u === 'TB' || n >= 500 ? 'disk' : 'USB'} “<b>${n} ${u}</b>”. Sa GB tregon Windows? (2 decimale)`, type: 'num', answer: ans, unit: 'GB',
          sol: `Prodhuesi: 1 ${u} = 10<sup>${u === 'TB' ? 12 : 9}</sup> B ⇒ ${n} ${u} = ${fmt(bytes)} B<br>Windows: 1 GB = 2³⁰ = 1 073 741 824 B<br>${fmt(bytes)} ÷ 1 073 741 824 ≈ <b>${r2(ans).toString().replace('.', ',')} GB</b>` };
      } },
      { name: 'Ligji i Moore', gen() {
        const y0 = pick([1971, 1985, 1990, 1995, 2000, 2010, 2016]), d = pick([2, 4, 6, 8, 10]), n0 = pick([2300, 20000, 50000, 1e6, 2e9, 3e6]);
        const k = d / 2, ans = n0 * 2 ** k;
        return { q: `Një çip ka <b>${fmt(n0)}</b> transistorë në vitin <b>${y0}</b>. Sipas Ligjit të Moore, sa transistorë do të ketë në vitin <b>${y0 + d}</b>?`, type: 'num', answer: ans, unit: 'transistorë',
          sol: `Kalojnë ${d} vjet ⇒ ${d} / 2 = ${k} dyfishime<br>N = ${fmt(n0)} · 2<sup>${k}</sup> = ${fmt(n0)} · ${2 ** k} = <b>${fmt(ans)}</b>` };
      } },
    ]
  },
  {
    id: 'bool', week: 'Java 3', title: 'Algjebra e Bool-it',
    desc: 'Veprimet, tabela e vërtetësisë, thjeshtimi, DeMorgan, SOP, Karnaugh',
    cheat: `<ul>
      <li>Rendi: <b>( )</b> → <b>'</b> (NOT) → <b>·</b> (AND) → <b>+</b> (OR). 1 + 1 = 1.</li>
      <li>x + x' = 1, x · x' = 0, x · 1 = x, x + 0 = x, x + 1 = 1, x · 0 = 0, x + x = x.</li>
      <li>Faktorizimi: x·y + x·y' = x·(y + y') = x.</li>
      <li>DeMorgan: (x·y)' = x' + y', (x + y)' = x'·y'.</li>
      <li>SOP: për çdo rresht me F = 1 shkruaj një produkt (0 → x', 1 → x), pastaj bashkoji me +.</li>
      <li><b>Si të shkruash përgjigjen:</b> <code>x'y + z</code>, <code>x'·y + z</code> ose <code>x'*y+z</code> — të gjitha pranohen.</li>
    </ul>`,
    gens: [
      { name: 'Vlerëso shprehjen', gen() {
        const exprs = ["x'·y", "(x + y)'", "x·y + z'", "x' + y·z", "(x·y)' + z", "x·(y + z')", "x' · y' + z", "(x + y')·z", "x·y' + x'·y"];
        const e = pick(exprs), vars = ['x', 'y', 'z'].filter(v => e.includes(v));
        const env = {}; vars.forEach(v => env[v] = R(0, 1));
        const ans = evalB(parseBool(e), env);
        const as = vars.map(v => `${v} = ${env[v]}`).join(', ');
        return { q: `Sa është <b>F = ${e}</b>, kur ${as}?`, type: 'mcq', options: ['0', '1'], correct: String(ans),
          sol: `Zëvendësojmë: ${e.replace(/[xyz]/g, v => env[v])} ⇒ fillimisht ', pastaj ·, pastaj + ⇒ <b>F = ${ans}</b>` };
      } },
      { name: 'Tabela e vërtetësisë', gen() {
        const e = pick(["x' + y", "x·y' + z", "(x + y)'", "x'·y + z", "x·y + x'·z", "(x + y)·z'", "x ⊕ y"]).replace('x ⊕ y', "x·y' + x'·y");
        const vars = ['x', 'y', 'z'].filter(v => e.includes(v));
        return { q: `Plotësoni tabelën e vërtetësisë për <b>F = ${e}</b>.`, type: 'truth', vars, expected: truth(e, vars),
          sol: `Për çdo rresht zëvendësoni vlerat. Rezultati: F = ${truth(e, vars).join(', ')} (nga rreshti ${bin(0, vars.length)} deri ${bin((1 << vars.length) - 1, vars.length)}).` };
      } },
      { name: 'Thjeshto shprehjen', gen() {
        const bank = [["x·y + x·y'", 'x'], ["x'·y·z + x'·y·z'", "x'·y"], ["x·y + x", 'x'], ["x + x'·y", 'x + y'], ["x·y·z + x·y'·z", 'x·z'], ["(x + y)·(x + y')", 'x'], ["x'·y' + x'·y", "x'"], ["x·y + x·y'·z", 'x·y + x·z'], ["x·(x' + y)", 'x·y'], ["x·y + x'·y + x·y'", 'x + y']];
        const [e, min] = pick(bank), vars = ['x', 'y', 'z'].filter(v => e.includes(v));
        return { q: `Thjeshtoni: <b>F = ${e}</b>`, type: 'bool', vars, target: e, minLits: countLits(parseBool(min)),
          sol: `Forma minimale: <b>F = ${min}</b><br><span class="hint">Përdor faktorizimin (x·y + x·y' = x), x + x' = 1, x + x'·y = x + y, x·(x' + y) = x·y.</span>` };
      } },
      { name: 'DeMorgan', gen() {
        const bank = [["(x·y')'", "x' + y"], ["(x + y)'", "x'·y'"], ["(x'·y)'", "x + y'"], ["(x + y')'", "x'·y"], ["(x·y·z)'", "x' + y' + z'"], ["(x' + y + z')'", "x·y'·z"], ["(x·y + z)'", "(x' + y')·z'"]];
        const [e, ans] = pick(bank), vars = ['x', 'y', 'z'].filter(v => e.includes(v));
        return { q: `Me DeMorgan, shkruani pa komplement mbi kllapa: <b>F = ${e}</b>`, type: 'bool', vars, target: e, noOuterNot: true,
          sol: `(x·y)' = x' + y' dhe (x + y)' = x'·y' — ndrysho · ↔ + dhe komplemento çdo shkronjë (x'' = x).<br><b>F = ${ans}</b>` };
      } },
      { name: 'SOP nga tabela / minterma', gen() {
        const n = pick([2, 3]), vars = ['x', 'y', 'z'].slice(0, n), N = 1 << n;
        let ones = []; while (!ones.length || ones.length === N) ones = [...Array(N).keys()].filter(() => Math.random() < .4);
        const asTable = Math.random() < .5;
        const target = ones.map(m => mintermStr(m, vars)).join(' + ');
        const q = asTable
          ? `Tabela me ${n} shkronja jep <b>F = ${[...Array(N).keys()].map(m => ones.includes(m) ? 1 : 0).join(', ')}</b> (rreshtat ${[...Array(N).keys()].map(m => bin(m, n)).join(', ')}). Shkruani F si shumë produktesh (SOP).`
          : `Shkruani si SOP: <b>F = Σm(${ones.join(', ')})</b> &nbsp;<span class="hint">(ndryshoret: ${vars.join(', ')})</span>`;
        return { q, type: 'bool', vars, target,
          sol: ones.map(m => `m${m} = ${bin(m, n)} → ${mintermStr(m, vars)}`).join('<br>') + `<br><b>F = ${target}</b><br>Forma e thjeshtuar: ${minimize(ones, vars)}` };
      } },
      { name: 'Harta Karnaugh', gen() {
        const n = pick([2, 2, 3]), vars = ['x', 'y', 'z'].slice(0, n), N = 1 << n;
        let ones = []; while (ones.length < 2 || ones.length === N) ones = [...Array(N).keys()].filter(() => Math.random() < .5);
        const min = minimize(ones, vars);
        let km;
        if (n === 2) km = `<table><tr><th>x \\ y</th><th>0</th><th>1</th></tr>${[0, 1].map(x => `<tr><th>${x}</th>${[0, 1].map(y => `<td>${ones.includes(x * 2 + y) ? 1 : 0}</td>`).join('')}</tr>`).join('')}</table>`;
        else { const g = [0, 1, 3, 2]; km = `<table><tr><th>x \\ yz</th>${g.map(c => `<th>${bin(c, 2)}</th>`).join('')}</tr>${[0, 1].map(x => `<tr><th>${x}</th>${g.map(c => `<td>${ones.includes(x * 4 + c) ? 1 : 0}</td>`).join('')}</tr>`).join('')}</table>`; }
        return { q: `Me hartë Karnaugh (${n} shkronja) thjeshtoni: <b>F = Σm(${ones.join(', ')})</b>${km}`, type: 'bool', vars, target: ones.map(m => mintermStr(m, vars)).join(' + ') || '0', minLits: countLits(parseBool(min)),
          sol: `Grupo 1-shat fqinjë në grupe me madhësi 1, 2, 4 (sa më të mëdha). Në çdo grup mbaje vetëm ndryshoren që nuk ndryshon.<br><b>F = ${min}</b>` };
      } },
    ]
  },
  {
    id: 'mips', week: 'Java 4', title: 'MIPS Assembler',
    desc: 'Shkruaj programin e plotë dhe ekzekutoje në simulator',
    cheat: `<ul>
      <li><code>.data</code> — variablat: <code>A: .word 12</code>. <code>.text</code> + <code>main:</code> — kodi.</li>
      <li><code>lw $t0, A</code> lexon nga memoria; <code>sw $t6, result</code> ruan në memorie; <code>li $t0, 5</code> vlerë e menjëhershme.</li>
      <li><code>add/sub/mul $d, $s, $t</code>; <code>div $s, $t</code> → herësi në <b>LO</b> (<code>mflo</code>), mbetja në <b>HI</b> (<code>mfhi</code>).</li>
      <li>Rendi: <b>/</b> dhe <b>*</b> së pari (nga e majta), pastaj <b>+</b> dhe <b>−</b>.</li>
      <li>Fund: <code>li $v0, 10</code> + <code>syscall</code>. ($v0 = 1 printo numër nga $a0.)</li>
    </ul>`,
    gens: [
      { name: 'Program i plotë', gen() {
        const tpl = pick(['A/B*C-D', 'A/B*C+D', 'C+A/B*D', 'D-A/B+C', 'D+A/B-C', 'A*B-C/D', 'A+B*C-D']);
        const v = {}; v.B = R(2, 9); v.A = v.B * R(2, 7); v.C = R(2, 9); v.D = R(1, 15);
        if (tpl === 'A*B-C/D') { v.D = R(2, 5); v.C = v.D * R(1, 6); }
        const ans = Function('A', 'B', 'C', 'D', `return ${tpl.replace(/(\w)\/(\w)/g, 'Math.trunc($1/$2)')}`)(v.A, v.B, v.C, v.D);
        return { q: `Shkruani programin e plotë MIPS (.data dhe .text) që llogarit <b>${tpl.replace(/\*/g, '·')}</b> për <b>A = ${v.A}, B = ${v.B}, C = ${v.C}, D = ${v.D}</b> dhe e ruan rezultatin te <code>result</code>.`,
          type: 'mips', vals: v, answer: ans, sol: mipsSolution(tpl, v, ans) };
      } },
      { name: 'Çfarë bën instruksioni?', gen() {
        const bank = [
          ['Çfarë bën <code>lw $t0, A</code>?', 'Lexon vlerën e A nga memoria dhe e vendos në $t0', ['Ruan $t0 te A', 'Vendos numrin A direkt në $t0 si konstante', 'Mbledh $t0 me A']],
          ['Çfarë bën <code>sw $t2, result</code>?', 'Ruan vlerën e $t2 në memorie te result', ['Lexon result në $t2', 'Fshin result', 'Krahason $t2 me result']],
          ['Pas <code>div $t0, $t1</code>, ku ruhet herësi (pjesa e plotë)?', 'LO (merret me mflo)', ['HI (merret me mfhi)', 'Në $t0', 'Në $v0']],
          ['Pas <code>div $t0, $t1</code>, ku ruhet mbetja?', 'HI (merret me mfhi)', ['LO (merret me mflo)', 'Në $t1', 'Në $zero']],
          ['Cila vlerë e $v0 + syscall e mbyll programin?', '10', ['1', '4', '5']],
          ['Me $v0 = 1, syscall:', 'Printon një numër (nga $a0)', ['Lexon një numër', 'Printon tekst', 'Mbyll programin']],
          ['Me $v0 = 5, syscall:', 'Lexon një numër nga tastiera', ['Printon numër', 'Printon tekst', 'Mbyll programin']],
          ['Çfarë vlere ka gjithmonë $zero?', '0', ['1', 'Vlerën e fundit', '-1']],
          ['Për çfarë përdoren $a0–$a3?', 'Argumente në funksione', ['Rezultate të syscall', 'Vlera të përkohshme', 'Stack']],
          ['Çfarë do të thotë RISC?', 'Reduced Instruction Set Computer — pak komanda, të thjeshta e të shpejta', ['Random Instruction Set Computer', 'Shumë instruksione komplekse', 'Register Integrated System Core']],
          ['Pjesa <code>.data</code> përmban:', 'Të dhënat (variablat) e programit', ['Kodin ekzekutues', 'Regjistrat', 'Rezultatin e syscall']],
          ['Sa bajtë zë një <code>.word</code>?', '4 bajtë', ['1 bajt', '2 bajtë', '8 bajtë']],
        ];
        const [q, c, w] = pick(bank); return MCQ(q, c, w, `<b>${c}</b>`);
      } },
      { name: 'Gjej rezultatin', gen() {
        const a = R(10, 40), b = R(2, 6), c = R(2, 5), d = R(1, 20);
        const q = Math.trunc(a / b), m = a % b, res = q * c - d;
        const code = `li $t0, ${a}\nli $t1, ${b}\nli $t2, ${c}\nli $t3, ${d}\ndiv $t0, $t1\nmflo $t4\nmfhi $t7\nmul $t5, $t4, $t2\nsub $t6, $t5, $t3`;
        const askHi = Math.random() < .35;
        return { q: `Pas ekzekutimit të kodit, sa është <b>${askHi ? '$t7' : '$t6'}</b>?<pre>${code}</pre>`, type: 'num', answer: askHi ? m : res,
          sol: askHi ? `div ${a}, ${b} ⇒ HI = ${a} mod ${b} = <b>${m}</b>` : `div ⇒ LO = ${a} / ${b} = ${q}<br>$t5 = ${q} · ${c} = ${q * c}<br>$t6 = ${q * c} − ${d} = <b>${res}</b>` };
      } },
    ]
  },
  {
    id: 'set', week: 'Java 5', title: 'Instruction SET & CPI',
    desc: 'Ciklet e CPU-s dhe CPI mesatare për sekuencat e kodit',
    cheat: `<ul>
      <li><b>CPI</b> = Cycles Per Instruction — sa cikle i duhen një instruksioni.</li>
      <li><b>Ciklet = Σ (numri i instruksioneve × CPI)</b> për çdo klasë.</li>
      <li><b>CPI mesatare = ciklet ÷ numri total i instruksioneve</b>.</li>
      <li>Koha e CPU = ciklet × T (ose ciklet ÷ f).</li>
    </ul>`,
    gens: [
      { name: 'Ciklet & CPI mesatare', gen() {
        const cpi = pick([[1, 2, 4], [1, 2, 3], [1, 3, 5], [2, 3, 4]]), cnt = [R(1, 6), R(1, 5), R(1, 4)];
        const cyc = cnt.reduce((s, c, k) => s + c * cpi[k], 0), tot = cnt.reduce((a, b) => a + b, 0);
        const ask = pick(['cikle', 'cpi']);
        return { q: `Klasat e instruksioneve kanë CPI:<table><tr><th>Klasa</th><th>A</th><th>B</th><th>C</th></tr><tr><th>CPI</th>${cpi.map(x => `<td>${x}</td>`).join('')}</tr></table>Një sekuencë kodi ka:<table><tr><th>A</th><th>B</th><th>C</th></tr><tr>${cnt.map(x => `<td>${x}</td>`).join('')}</tr></table>Sa është <b>${ask === 'cikle' ? 'numri i cikleve të CPU-s' : 'CPI mesatare'}</b>?`,
          type: 'num', answer: ask === 'cikle' ? cyc : cyc / tot,
          sol: `Ciklet = ${cnt.map((c, k) => `${c}·${cpi[k]}`).join(' + ')} = ${cnt.map((c, k) => c * cpi[k]).join(' + ')} = <b>${cyc}</b><br>Instruksionet = ${cnt.join(' + ')} = ${tot}<br>CPI mesatare = ${cyc} / ${tot} = <b>${fmt(r2(cyc / tot))}</b>` };
      } },
      { name: 'Krahaso dy sekuenca', gen() {
        const cpi = [1, 2, pick([3, 4])]; let s1, s2;
        do { s1 = [R(1, 5), R(1, 4), R(1, 3)]; s2 = [R(1, 5), R(1, 4), R(1, 3)]; } while (s1.join() === s2.join());
        const c = s => s.reduce((a, x, k) => a + x * cpi[k], 0), t = s => s.reduce((a, b) => a + b, 0);
        const c1 = c(s1), c2 = c(s2), p1 = c1 / t(s1), p2 = c2 / t(s2);
        const opts = ['Sekuenca 1', 'Sekuenca 2', 'Janë të barabarta'];
        const ask = pick(['cikle', 'cpi']);
        const v1 = ask === 'cikle' ? c1 : p1, v2 = ask === 'cikle' ? c2 : p2;
        const correct = Math.abs(v1 - v2) < 1e-9 ? opts[2] : v1 > v2 ? opts[0] : opts[1];
        return { q: `CPI: A = ${cpi[0]}, B = ${cpi[1]}, C = ${cpi[2]}.<table><tr><th>Sekuenca</th><th>A</th><th>B</th><th>C</th></tr><tr><th>1</th>${s1.map(x => `<td>${x}</td>`).join('')}</tr><tr><th>2</th>${s2.map(x => `<td>${x}</td>`).join('')}</tr></table>Cila sekuencë ka <b>${ask === 'cikle' ? 'më shumë cikle' : 'CPI mesatare më të madhe'}</b>?`,
          type: 'mcq', options: opts, correct,
          sol: `Sek. 1: cikle = ${c1}, instr. = ${t(s1)}, CPI = ${fmt(r2(p1))}<br>Sek. 2: cikle = ${c2}, instr. = ${t(s2)}, CPI = ${fmt(r2(p2))}<br>⇒ <b>${correct}</b>` };
      } },
      { name: 'Koha e CPU-s', gen() {
        const f = pick([1, 2, 2.5, 4]), cyc = pick([20, 50, 100, 400, 1000]) * 1e6;
        const ms = cyc / (f * 1e9) * 1000;
        return { q: `Një program kërkon <b>${fmt(cyc)}</b> cikle. Procesori punon me <b>${fmt(f)} GHz</b>. Sa zgjat ekzekutimi (në <b>ms</b>)?`, type: 'num', answer: ms, unit: 'ms',
          sol: `t = ciklet / f = ${fmt(cyc)} / (${fmt(f)} · 10⁹) = ${fmt(cyc / (f * 1e9))} s = <b>${fmt(ms)} ms</b>` };
      } },
    ]
  },
  {
    id: 'perf', week: 'Java 5', title: 'Performanca & sistemet paralele',
    desc: 'Ligji i Amdahl-it, MIPS, Klasifikimi i Flynn',
    cheat: `<ul>
      <li><b>Amdahl:</b> S = 1 / ((1 − p) + p / n). p = pjesa paralele, n = procesorë.</li>
      <li>Kufiri: edhe me n → ∞, S ≤ 1 / (1 − p).</li>
      <li><b>MIPS</b> = f / (CPI · 10⁶). Speedup = T<sub>vjetër</sub> / T<sub>ri</sub>.</li>
      <li><b>Flynn:</b> SISD (1 instr., 1 data — CPU klasik), SIMD (1 instr., shumë data — GPU, vektorë), MISD (rrallë), MIMD (shumë bërthama, klastera).</li>
    </ul>`,
    gens: [
      { name: 'Ligji i Amdahl-it', gen() {
        const p = pick([0.5, 0.6, 0.75, 0.8, 0.9, 0.95, 0.7]), n = pick([2, 3, 4, 8, 10, 16]);
        const S = 1 / ((1 - p) + p / n);
        return { q: `p = <b>${p}</b> (${Math.round(p * 100)}% paralel), n = <b>${n}</b> procesorë. Sa është speedup-i S? (2 decimale)`, type: 'num', answer: S,
          sol: `S = 1 / ((1 − ${p}) + ${p} / ${n}) = 1 / (${r2(1 - p)} + ${fmt(Math.round(p / n * 10000) / 10000)}) = 1 / ${fmt(Math.round(((1 - p) + p / n) * 10000) / 10000)} ≈ <b>${fmt(r2(S))}</b>` };
      } },
      { name: 'A ia vlen? (Amdahl)', gen() {
        const p = pick([0.5, 0.6, 0.75, 0.8, 0.9]), n = pick([2, 3, 4, 8]), k = pick([2, 3]);
        const S = 1 / ((1 - p) + p / n), yes = S > k;
        return { q: `p = ${p}, n = ${n}. A është sistemi <b>më shumë se ${k} herë</b> më i shpejtë se një CPU i vetëm?`, type: 'mcq', options: ['Po', 'Jo'], correct: yes ? 'Po' : 'Jo',
          sol: `S = 1 / (${r2(1 - p)} + ${p}/${n}) ≈ ${fmt(r2(S))} ⇒ ${fmt(r2(S))} ${yes ? '>' : '≤'} ${k} ⇒ <b>${yes ? 'Po' : 'Jo'}</b>` };
      } },
      { name: 'Kufiri maksimal', gen() {
        const p = pick([0.5, 0.75, 0.8, 0.9, 0.95, 0.6]);
        return { q: `Nëse <b>${Math.round(p * 100)}%</b> e punës mund të paralelizohet, sa është speedup-i <b>maksimal</b> (me pafundësisht shumë procesorë)?`, type: 'num', answer: 1 / (1 - p),
          sol: `Kur n → ∞, p/n → 0 ⇒ S<sub>max</sub> = 1 / (1 − ${p}) = <b>${fmt(r2(1 / (1 - p)))}</b>` };
      } },
      { name: 'Klasifikimi i Flynn', gen() {
        const bank = [
          ['Një CPU klasik me një bërthamë që ekzekuton një instruksion mbi një të dhënë:', 'SISD'],
          ['GPU që aplikon të njëjtin veprim mbi mijëra piksela njëkohësisht:', 'SIMD'],
          ['Procesor shumë-bërthamësh ku çdo bërthamë ekzekuton program tjetër mbi të dhëna të veta:', 'MIMD'],
          ['Shumë instruksione mbi të njëjtën të dhënë (p.sh. sisteme redundante, rrallë në praktikë):', 'MISD'],
          ['Instruksionet vektoriale (SSE/AVX) që mbledhin 8 numra me një instruksion:', 'SIMD'],
          ['Një klaster serverësh ku secili punon në detyrë të ndryshme:', 'MIMD'],
        ];
        const [q, c] = pick(bank);
        return MCQ(q, c, ['SISD', 'SIMD', 'MISD', 'MIMD'].filter(x => x !== c), `<b>${c}</b> — ${{ SISD: 'Single Instruction, Single Data', SIMD: 'Single Instruction, Multiple Data', MISD: 'Multiple Instruction, Single Data', MIMD: 'Multiple Instruction, Multiple Data' }[c]}`);
      } },
      { name: 'MIPS (milion instr./s)', gen() {
        const f = pick([1, 2, 2.5, 3, 4]), cpi = pick([1, 1.5, 2, 2.5, 4]);
        const mips = f * 1e3 / cpi;
        return { q: `Procesor me <b>${fmt(f)} GHz</b> dhe CPI mesatare <b>${fmt(cpi)}</b>. Sa është vlerësimi <b>MIPS</b>?`, type: 'num', answer: mips, unit: 'MIPS',
          sol: `MIPS = f / (CPI · 10⁶) = ${fmt(f)} · 10⁹ / (${fmt(cpi)} · 10⁶) = <b>${fmt(mips)}</b>` };
      } },
    ]
  },
  {
    id: 'pipeline', week: 'Java 6', title: 'Pipelining',
    desc: 'Speedup i pipeline-it dhe hazard-et',
    cheat: `<ul>
      <li>Pa pipeline: një instruksion mbaron, pastaj fillon tjetri → n · k cikle.</li>
      <li>Me pipeline: n + k − 1 cikle.</li>
      <li><b>S = (n · k) / (n + k − 1)</b>. Kur n është shumë i madh, S → k.</li>
      <li><b>Data hazard</b>: instruksioni varet nga rezultati i atij para (<code>add $t0,…</code> pastaj <code>sub $t3, $t0,…</code>).</li>
      <li><b>Control hazard</b>: branch/jump — nuk dihet rruga deri sa të ekzekutohet branch-i.</li>
      <li><b>Structural hazard</b>: dy instruksione kërkojnë të njëjtin resurs harduerik njëkohësisht.</li>
    </ul>`,
    gens: [
      { name: 'Speedup', gen() {
        const n = pick([4, 5, 10, 20, 100, 1000]), k = pick([4, 5, 6]);
        const S = n * k / (n + k - 1);
        return { q: `n = <b>${n}</b> instruksione, k = <b>${k}</b> faza. Sa është speedup-i? (2 decimale)`, type: 'num', answer: S,
          sol: `S = (${n} · ${k}) / (${n} + ${k} − 1) = ${n * k} / ${n + k - 1} ≈ <b>${fmt(r2(S))}</b>` };
      } },
      { name: 'Numri i cikleve', gen() {
        const n = pick([5, 6, 8, 10, 12, 50]), k = pick([4, 5]), w = Math.random() < .5;
        const ans = w ? n + k - 1 : n * k;
        return { q: `${n} instruksione, pipeline me ${k} faza. Sa cikle duhen <b>${w ? 'me' : 'pa'}</b> pipeline?`, type: 'num', answer: ans,
          sol: w ? `Me pipeline: n + k − 1 = ${n} + ${k} − 1 = <b>${ans}</b>` : `Pa pipeline: n · k = ${n} · ${k} = <b>${ans}</b>` };
      } },
      { name: 'Lloji i hazard-it', gen() {
        const regs = shuffle(['$t0', '$t1', '$t2', '$t3', '$t4', '$s0']);
        const bank = [
          [`add ${regs[0]}, ${regs[1]}, ${regs[2]}\nsub ${regs[3]}, ${regs[0]}, ${regs[4]}`, 'Data hazard', `sub lexon ${regs[0]} para se add ta ketë shkruar.`],
          [`lw ${regs[0]}, A\nadd ${regs[1]}, ${regs[0]}, ${regs[2]}`, 'Data hazard', `add ka nevojë për ${regs[0]} që po ngarkohet nga memoria.`],
          [`beq ${regs[0]}, ${regs[1]}, label\nadd ${regs[2]}, ${regs[3]}, ${regs[4]}`, 'Control hazard', 'Nuk dihet nëse ekzekutohet add apo kërcehet te label, derisa të llogaritet beq.'],
          [`j end\nsub ${regs[2]}, ${regs[3]}, ${regs[4]}`, 'Control hazard', 'Kërcimi ndryshon rrjedhën e programit.'],
          [`add ${regs[0]}, ${regs[1]}, ${regs[2]}\nsub ${regs[3]}, ${regs[4]}, ${regs[5]}`, 'Asnjë hazard', 'Instruksionet nuk përdorin regjistra të përbashkët.'],
        ];
        const [code, c, why] = pick(bank);
        return MCQ(`Çfarë lloj hazard-i ka në këtë kod (pipeline 5-fazësh)?<pre>${code}</pre>`, c, ['Data hazard', 'Control hazard', 'Asnjë hazard', 'Structural hazard'].filter(x => x !== c).slice(0, 3), `<b>${c}</b> — ${why}`);
      } },
      { name: 'Teori', gen() {
        const bank = [
          ['Kur n (numri i instruksioneve) rritet shumë, speedup-i i afrohet:', 'k (numrit të fazave)', ['1', 'n', '0']],
          ['Pipeline-i i MIPS ka zakonisht:', '5 faza (IF, ID, EX, MEM, WB)', ['3 faza', '4 faza', '10 faza']],
          ['Çfarë është pipelining?', 'Instruksione të ndryshme ekzekutohen njëkohësisht në faza të ndryshme', ['Një instruksion ekzekutohet disa herë', 'Procesori punon me shumë bërthama', 'Memoria ndahet në blloqe']],
          ['Hazard-et:', 'Ndalojnë (vonojnë) pipeline-in', ['E përshpejtojnë pipeline-in', 'Ndodhin vetëm pa pipeline', 'Fshijnë memorien']],
        ];
        const [q, c, w] = pick(bank); return MCQ(q, c, w, `<b>${c}</b>`);
      } },
    ]
  },
];

function mipsSolution(tpl, v, ans) {
  const regOf = { A: '$t0', B: '$t1', C: '$t2', D: '$t3' };
  // build ops respecting precedence (left to right for * /, then + -)
  const toks = tpl.match(/[A-D]|[-+*/]/g);
  let terms = [], cur = [toks[0]], ops = [];
  for (let i = 1; i < toks.length; i += 2) { if ('*/'.includes(toks[i])) cur.push(toks[i], toks[i + 1]); else { terms.push(cur); ops.push(toks[i]); cur = [toks[i + 1]]; } }
  terms.push(cur);
  let lines = [], t = 4; const nt = () => `$t${t++}`;
  const termRegs = terms.map(tm => {
    let r = regOf[tm[0]];
    for (let i = 1; i < tm.length; i += 2) {
      const o = tm[i], b = regOf[tm[i + 1]], d = nt();
      if (o === '/') lines.push(`div ${r}, ${b}`, `mflo ${d}`); else lines.push(`mul ${d}, ${r}, ${b}`);
      r = d;
    }
    return r;
  });
  let acc = termRegs[0];
  ops.forEach((o, k) => { const d = nt(); lines.push(`${o === '+' ? 'add' : 'sub'} ${d}, ${acc}, ${termRegs[k + 1]}`); acc = d; });
  const code = `.data\nA: .word ${v.A}\nB: .word ${v.B}\nC: .word ${v.C}\nD: .word ${v.D}\nresult: .word 0\n\n.text\nmain:\n    lw $t0, A\n    lw $t1, B\n    lw $t2, C\n    lw $t3, D\n\n${lines.map(l => '    ' + l).join('\n')}\n\n    sw ${acc}, result\n\n    li $v0, 10\n    syscall`;
  return `Rezultati: <b>result = ${ans}</b><pre>${esc(code)}</pre>`;
}

// ---------- rendering ----------
const $ = s => document.querySelector(s);
let current = null;

function renderNav() {
  $('#nav').innerHTML = `<a href="#" data-id="" class="${!current ? 'active' : ''}">🏠 Faqja kryesore</a>` + LECTURES.map(L => {
    const s = store[L.id]; return `<a href="#${L.id}" data-id="${L.id}" class="${current === L.id ? 'active' : ''}">${L.title}${s ? `<span class="prog">${s.ok}/${s.tot}</span>` : ''}<small>${L.week}</small></a>`;
  }).join('');
}
function renderScore() {
  let ok = 0, tot = 0; Object.values(store).forEach(s => { ok += s.ok; tot += s.tot; });
  $('#totalScore').textContent = tot ? `✔ ${ok} / ${tot} të sakta` : '';
}
function home() {
  $('#main').innerHTML = `<h1>Laboratori i ushtrimeve</h1>
  <p class="sub">Arkitektura dhe Organizimi Kompjuterik — ushtrime të pafundme për çdo ligjëratë. Çdo ushtrim gjenerohet me numra të rinj, kontrollohet menjëherë dhe ka zgjidhje hap pas hapi.</p>
  <div class="grid">${LECTURES.map(L => { const s = store[L.id] || { ok: 0, tot: 0 }; return `<div class="card lec-card" data-go="${L.id}"><span class="hint">${L.week}</span><h3>${L.title}</h3><div class="hint">${L.desc}</div><div class="bar"><i style="width:${s.tot ? Math.round(s.ok / s.tot * 100) : 0}%"></i></div><div class="hint" style="margin-top:6px">${s.tot ? `${s.ok}/${s.tot} të sakta` : 'Fillo'}</div></div>`; }).join('')}</div>
  <div class="card"><b>Këshillë:</b> numrat mund t’i shkruani me presje (<code>2,83</code>) ose pikë (<code>2.83</code>), me ose pa hapësira (<code>1 048 576</code>). Pranohen edhe <code>2^20</code> dhe <code>3*10^9</code>. Progresi ruhet në këtë shfletues. <button class="btn ghost" id="reset" style="margin-left:8px">Rifillo progresin</button></div>`;
  document.querySelectorAll('[data-go]').forEach(el => el.onclick = () => location.hash = el.dataset.go);
  $('#reset').onclick = () => { if (confirm('Të fshihet progresi?')) { Object.keys(store).forEach(k => delete store[k]); save(); renderNav(); renderScore(); home(); } };
}
function lecture(L, gi = 0) {
  $('#main').innerHTML = `<span class="hint">${L.week}</span><h1>${L.title}</h1><p class="sub">${L.desc}</p>
    <div class="card cheat"><b>📌 Kujtesë</b>${L.cheat}</div>
    <h2>Ushtrime</h2>
    <div class="tabs">${L.gens.map((g, k) => `<button class="tab ${k === gi ? 'active' : ''}" data-g="${k}">${g.name}</button>`).join('')}<button class="tab" data-g="mix">🎲 Të përziera</button></div>
    <div id="ex"></div>`;
  document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
    gi = b.dataset.g; newEx();
  });
  const newEx = () => { const g = gi === 'mix' ? pick(L.gens) : L.gens[gi]; showEx(L, g.gen(), newEx); };
  newEx();
}

function showEx(L, ex, next) {
  const box = $('#ex'); let answered = false;
  box.innerHTML = `<div class="card"><div class="q">${ex.q}</div><div id="inp"></div><div class="fb" id="fb"></div><div class="sol" id="sol"><b>Zgjidhja:</b><br>${ex.sol}</div>
    <div class="row"><button class="btn ghost" id="showSol">Shfaq zgjidhjen</button><button class="btn" id="next">Ushtrim i ri →</button></div></div>`;
  const fb = $('#fb'), sol = $('#sol'), inp = $('#inp');
  const done = (ok, msg) => {
    fb.className = 'fb ' + (ok ? 'ok' : 'bad'); fb.innerHTML = msg;
    if (!answered) { answered = true; record(L.id, ok); }
    if (ok) sol.classList.add('show');
  };
  $('#showSol').onclick = () => { sol.classList.add('show'); if (!answered) { answered = true; record(L.id, false); } };
  $('#next').onclick = next;

  if (ex.type === 'mcq') {
    inp.innerHTML = `<div class="opts">${ex.options.map(o => `<button class="opt">${o}</button>`).join('')}</div>`;
    inp.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      if (answered) return;
      const ok = b.textContent === ex.correct.replace(/<[^>]+>/g, '');
      inp.querySelectorAll('.opt').forEach(x => { if (x.textContent === ex.correct.replace(/<[^>]+>/g, '')) x.classList.add('ok'); });
      if (!ok) b.classList.add('bad');
      done(ok, ok ? '✔ Saktë!' : '✘ Jo. Shiko zgjidhjen më poshtë.'); sol.classList.add('show');
    });
  }
  if (ex.type === 'num') {
    inp.innerHTML = `<div class="row"><input type="text" id="a" placeholder="Përgjigjja${ex.unit ? ' (' + ex.unit + ')' : ''}" autocomplete="off"><button class="btn" id="chk">Kontrollo</button></div>`;
    const check = () => {
      const u = parseNum($('#a').value);
      if (isNaN(u)) { fb.className = 'fb bad'; fb.textContent = 'Shkruaj një numër.'; return; }
      const ok = close(u, ex.answer);
      done(ok, ok ? '✔ Saktë!' : `✘ Jo e saktë. ${answered ? '' : ''}Provo përsëri ose shiko zgjidhjen.`);
    };
    $('#chk').onclick = check; $('#a').onkeydown = e => { if (e.key === 'Enter') check(); }; $('#a').focus();
  }
  if (ex.type === 'bool') {
    inp.innerHTML = `<div class="row"><span class="mono">F =</span><input type="text" id="a" placeholder="p.sh. x'y + z" autocomplete="off" spellcheck="false"><button class="btn" id="chk">Kontrollo</button></div><div class="hint" style="margin-top:6px">NOT: <code>'</code> · AND: <code>·</code>, <code>*</code> ose bashkë <code>xy</code> · OR: <code>+</code></div>`;
    const check = () => {
      let u;
      try { u = truth($('#a').value, ex.vars); } catch (e) { fb.className = 'fb bad'; fb.textContent = 'Gabim në shprehje: ' + e.message; return; }
      const t = truth(ex.target, ex.vars);
      const eq = u.every((x, k) => x === t[k]);
      if (!eq) { const k = u.findIndex((x, k) => x !== t[k]); const env = rows(ex.vars)[k]; return done(false, `✘ Nuk është ekuivalente. P.sh. për ${ex.vars.map(v => v + ' = ' + env[v]).join(', ')} shprehja juaj jep ${u[k]}, por duhet ${t[k]}.`); }
      if (ex.noOuterNot && /\)\s*'/.test($('#a').value)) return done(false, '✘ Ekuivalente, por ka ende komplement mbi kllapa — zbatoje DeMorgan deri në fund.');
      const lits = countLits(parseBool($('#a').value));
      if (ex.minLits != null && lits > ex.minLits) return done(true, `✔ Ekuivalente! Por mund të thjeshtohet më shumë (juaja: ${lits} shkronja, minimumi: ${ex.minLits}).`);
      done(true, '✔ Saktë!');
    };
    $('#chk').onclick = check; $('#a').onkeydown = e => { if (e.key === 'Enter') check(); }; $('#a').focus();
  }
  if (ex.type === 'truth') {
    const rs = rows(ex.vars);
    inp.innerHTML = `<table class="tt"><tr>${ex.vars.map(v => `<th>${v}</th>`).join('')}<th>F</th></tr>${rs.map((env, k) => `<tr>${ex.vars.map(v => `<td>${env[v]}</td>`).join('')}<td id="c${k}"><select data-k="${k}"><option value="">?</option><option>0</option><option>1</option></select></td></tr>`).join('')}</table><div class="row"><button class="btn" id="chk">Kontrollo</button></div>`;
    $('#chk').onclick = () => {
      const sel = [...inp.querySelectorAll('select')];
      if (sel.some(s => !s.value)) { fb.className = 'fb bad'; fb.textContent = 'Plotëso të gjithë rreshtat.'; return; }
      let ok = true; sel.forEach((s, k) => { const g = +s.value === ex.expected[k]; ok = ok && g; $('#c' + k).className = g ? 'cell-ok' : 'cell-bad'; });
      done(ok, ok ? '✔ Saktë!' : '✘ Disa rreshta janë gabim (me të kuqe).');
    };
  }
  if (ex.type === 'mips') {
    const starter = `.data\nA: .word ${ex.vals.A}\nB: .word ${ex.vals.B}\nC: .word ${ex.vals.C}\nD: .word ${ex.vals.D}\nresult: .word 0\n\n.text\nmain:\n    lw $t0, A\n    \n`;
    inp.innerHTML = `<textarea id="code" spellcheck="false">${esc(starter)}</textarea><div class="row"><button class="btn" id="chk">▶ Ekzekuto & kontrollo</button><button class="btn ghost" id="clr">Fillo nga e para</button></div><div id="dump"></div>`;
    const ta = $('#code');
    ta.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '    ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 4; } };
    $('#clr').onclick = () => ta.value = starter;
    $('#chk').onclick = () => {
      let res;
      try { res = runMips(ta.value); } catch (e) { fb.className = 'fb bad'; fb.textContent = '⚠ ' + e.message; $('#dump').innerHTML = ''; return; }
      const used = REGN.map((n, k) => [n, res.reg[k]]).filter(([n, v], k) => v !== 0 && k !== 0);
      $('#dump').innerHTML = `<div class="hint dump" style="margin-top:10px"><b>Memoria:</b> ${Object.entries(res.mem).map(([k, v]) => `${k} = ${v}`).join(', ')}<br><b>Regjistrat:</b> ${used.map(([n, v]) => `$${n} = ${v}`).join(', ') || '—'} · LO = ${res.LO}, HI = ${res.HI}${res.out.length ? `<br><b>Output:</b> ${res.out.join(' ')}` : ''}</div>`;
      const probs = [];
      for (const k of ['A', 'B', 'C', 'D']) if (res.mem[k] !== ex.vals[k]) probs.push(`${k} duhet të jetë ${ex.vals[k]} në .data`);
      if (!('result' in res.mem)) probs.push('mungon variabla result në .data');
      else if (res.mem.result !== ex.answer) probs.push(`result = ${res.mem.result}, por duhet të jetë ${ex.answer}`);
      if (!res.exited) probs.push('programi nuk mbyllet me li $v0, 10 + syscall');
      if (/\bli\s+\$\w+\s*,\s*-?\d+/.test(ta.value.replace(/li\s+\$v0\s*,\s*\d+/g, ''))) probs.push('mos përdor li për vlerat — lexoji me lw nga .data');
      done(!probs.length, probs.length ? '✘ ' + probs.join('; ') + '.' : `✔ Saktë! result = ${ex.answer}`);
    };
  }
}

function route() {
  const id = location.hash.slice(1); const L = LECTURES.find(l => l.id === id);
  current = L ? L.id : null; renderNav(); $('#nav').classList.remove('open');
  L ? lecture(L) : home(); window.scrollTo(0, 0);
}
$('#menuBtn').onclick = () => $('#nav').classList.toggle('open');
window.addEventListener('hashchange', route);
renderScore(); route();
