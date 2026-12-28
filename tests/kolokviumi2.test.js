// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
// Load the real helpers from app.js, without the parts that need a browser
const app = read('app.js');
const block = (from, to) => { const a = app.indexOf(from), b = app.indexOf(to, a); assert.ok(a >= 0 && b > a, `markers not found: ${from}`); return app.slice(a, b); };
const code = read('mesimi.js') + read('kolokviumi2.js').replace("'use strict';", '') + block('// ---------- helpers', '// ---------- progress') +
  block('// ---------- answer fields', '// ---------- end answer fields') + app.match(/^const MCQ = .*$/m)[0] +
  '\n;({ hamming7, expandMemory, expansionExercise, decoderExercise, hammingExercise, buildMock, checkField, K2_SECTIONS, SHORT, CHOICE, COURSE_TASKS, LESSONS, lessonFor })';
const k = vm.runInNewContext(code);
const plain = x => JSON.parse(JSON.stringify(x));

test('Hamming matches the examples solved in the slides', () => {
  assert.equal(k.hamming7('1011').code, '0110011');
  assert.equal(k.hamming7('1101').code, '1010101');
});

test('every 4-bit Hamming code has even parity in all three groups', () => {
  for (let n = 0; n < 16; n++) {
    const c = k.hamming7(n.toString(2).padStart(4, '0')).code;
    for (const g of [[1, 3, 5, 7], [2, 3, 6, 7], [4, 5, 6, 7]]) assert.equal(g.filter(b => c[b - 1] === '1').length % 2, 0, c);
  }
});

test('memory expansion matches the examples solved in the slides', () => {
  assert.deepEqual(plain(k.expandMemory(128, 4, 128, 16)), { type: 'Horizontal', chips: 4, ranges: [[0, 3], [4, 7], [8, 11], [12, 15]] });
  assert.deepEqual(plain(k.expandMemory(256, 8, 1024, 8)), { type: 'Vertikal', chips: 4, ranges: [[0, 255], [256, 511], [512, 767], [768, 1023]] });
  assert.deepEqual(plain(k.expandMemory(1024, 8, 2048, 8)), { type: 'Vertikal', chips: 2, ranges: [[0, 1023], [1024, 2047]] });
});

test('the course tasks need the right number of chips', () => {
  const chips = k.COURSE_TASKS.map(([cl, cb, ml, mb]) => { const x = k.expandMemory(cl, cb, ml, mb); return x.type[0] + x.chips; });
  assert.deepEqual(plain(chips), ['H4', 'V4', 'V2', 'H4', 'V4', 'H2', 'V2', 'H2']);
});

test('no theory question appears twice in a topic', () => {
  for (const bank of [...Object.values(k.SHORT), ...Object.values(k.CHOICE)]) assert.equal(new Set(bank.map(q => q[0])).size, bank.length);
});

test('every theory question belongs to a reading part, and every part is used', () => {
  const used = new Set();
  for (const bank of [k.SHORT, k.CHOICE]) for (const [topic, qs] of Object.entries(bank)) for (const [q] of qs) {
    const id = k.lessonFor(topic, q);
    assert.ok(k.LESSONS.some(l => l.id === id), q);
    used.add(id);
  }
  assert.equal(used.size, k.LESSONS.length);
});

test('each reading part explains the terms its questions use', () => {
  const terms = {
    mem: ['128 x 4', 'adresën', 'Dekoderi', 'lokacionin brenda çipit', 'vetëm një'],
    ham: ['1011', 'ECC', 'Pariteti çift', '4 + 2', '1, 3, 5, 7', '2, 3, 6, 7', '4, 5, 6, 7', '0110011'],
    io: ['READY', 'BUSY', 'ERROR', 'buffer', 'Control bus', 'Processor–Memory', 'lw', 'IN', 'busy waiting', 'PC dhe regjistrat', 'DMA', 'driver', 'radhën', 'prekje', 'zbulimi i gabimeve'],
    cache: ['Lokaliteti kohor', 'Lokaliteti hapësinor', 'bllok', 'Miss rate', 'valid bit', 'tag-u', 'conflict miss', 'Set associative', 'algoritëm zëvendësimi', 'regjistrat'],
    vm: ['Adresa virtuale', 'Adresa fizike', 'page frames', 'Page table', 'dy aksesime', 'TLB', 'sistemit operativ', 'Cache miss'],
  };
  for (const l of k.LESSONS) for (const t of terms[l.id]) assert.ok(l.body.includes(t), l.id + ': ' + t);
});

test('address ranges are checked exactly and accept common spellings', () => {
  const f = { range: [1024, 2047] };
  for (const v of ['1024-2047', '1024 – 2047', '1 024 - 2 047']) assert.ok(k.checkField(f, v), v);
  for (const v of ['1023-2047', '1024-2048', '1024', '']) assert.ok(!k.checkField(f, v), v);
});

test('the first mock exam is the preparation PDF', () => {
  const m = k.buildMock(true);
  assert.match(m.exercises[0].q, /256 x 4 → 256 x 16/);
  assert.match(m.exercises[1].q, /512 x 8 → 2K x 8/);
  assert.equal(m.exercises[2].fields[3].answer, '1100110');
  assert.equal(m.theory.length, 8);
});

test('new mock exams have 8 different theory questions and 3 exercises', () => {
  for (let i = 0; i < 100; i++) {
    const m = k.buildMock(false);
    assert.equal(new Set(m.theory.map(t => t[0])).size, 8);
    assert.equal(m.exercises.length, 3);
  }
});

test('every generator gives a complete question', () => {
  for (const s of k.K2_SECTIONS.filter(s => s.gens)) for (const g of s.gens) for (let i = 0; i < 60; i++) {
    const e = g.gen();
    assert.ok(e.q && e.sol && !/undefined|NaN/.test(e.q + e.sol), g.name);
    if (e.type === 'mcq') { assert.equal(new Set(e.options).size, e.options.length, e.q); assert.ok(e.options.includes(e.correct)); }
    if (e.type === 'nums') for (const f of e.fields) assert.ok(k.checkField(f, f.range ? f.range.join('-') : String(f.answer)), f.label);
  }
});
