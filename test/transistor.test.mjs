import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import T from '../lib.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const libSource = readFileSync(path.join(root, 'lib.js'), 'utf8');
const pageSource = readFileSync(path.join(root, 'index.html'), 'utf8');
const near = (got, want, tol) => Math.abs(got - want) <= tol;

test('five volts through a kilo-ohm gives 4.3 mA of base current', () => {
  const s = T.switchState(5, 1000, 100, 12, 220);
  assert.ok(near(s.baseCurrent, 0.0043, 1e-9));
});

test('a strong base drive saturates the transistor and the load sets the current', () => {
  const s = T.switchState(5, 1000, 100, 12, 220);
  assert.equal(s.saturated, true);
  assert.ok(near(s.collectorCurrent, 12 / 220, 1e-12));
  assert.ok(near(s.vce, 0, 1e-12));
  assert.ok(near(s.powerW, 0, 1e-12));
});

test('a weak base drive leaves it in the active region', () => {
  const s = T.switchState(5, 100000, 100, 12, 1000);
  assert.equal(s.saturated, false);
  assert.ok(near(s.collectorCurrent, 0.0043, 1e-9));
  assert.ok(near(s.vce, 12 - 0.0043 * 1000, 1e-9));
  assert.ok(near(s.powerW, s.vce * s.collectorCurrent, 1e-15));
});

test('the collector never exceeds what the load resistor allows', () => {
  [100, 1000, 10000].forEach((rb) => {
    const s = T.switchState(5, rb, 200, 9, 470);
    assert.ok(s.collectorCurrent <= s.collectorMax + 1e-12);
  });
});

test('the base resistor for 10 mA at a gain of 100 is about 4.3 kilo-ohms', () => {
  const r = T.baseResistor(5, 100, 0.01);
  assert.ok(near(r.baseCurrent, 1e-4, 1e-12));
  assert.ok(near(r.resistanceOhm, 43000, 1));
});

test('the load resistor for 20 mA at 12 V is 600 ohms taking 0.24 W', () => {
  const r = T.loadResistor(12, 0.02);
  assert.ok(near(r.resistanceOhm, 600, 1e-9));
  assert.ok(near(r.powerW, 0.24, 1e-9));
});

test('an LED at 20 mA on five volts through a 2 V drop needs 150 ohms', () => {
  const r = T.ledResistor(5, 2, 20);
  assert.ok(near(r.resistanceOhm, 150, 1e-9));
  assert.ok(near(r.resistorPowerW, 0.06, 1e-9));
  assert.ok(near(r.ledPowerW, 0.04, 1e-9));
});

test('an LED whose forward voltage exceeds the supply is refused', () => {
  assert.throws(() => T.ledResistor(5, 5, 20), /جهد تشغيل الليد لازم يكون أقل من جهد التغذية/);
});

test('the heat and the junction rise follow the voltage across the transistor', () => {
  const d = T.dissipation(7.7, 0.0043, 200);
  assert.ok(near(d.powerW, 0.03311, 1e-6));
  assert.ok(near(d.riseC, 6.622, 1e-3));
});

test('every refusal carries its Arabic message', () => {
  assert.throws(() => T.switchState(0.5, 1000, 100, 12, 220), /جهد الدخل لازم يكون أكبر من 0.7 فولت/);
  assert.throws(() => T.switchState(5, 0, 100, 12, 220), /مقاومة القاعدة لازم تكون أكبر من صفر/);
  assert.throws(() => T.switchState(5, 1000, 0, 12, 220), /معامل التكبير لازم يكون أكبر من صفر/);
  assert.throws(() => T.switchState(5, 1000, 100, 0, 220), /جهد التغذية لازم يكون أكبر من صفر/);
  assert.throws(() => T.switchState(5, 1000, 100, 12, 0), /مقاومة الحمل لازم تكون أكبر من صفر/);
  assert.throws(() => T.baseResistor(0.6, 100, 0.01), /جهد الدخل لازم يكون أكبر من 0.7/);
  assert.throws(() => T.loadResistor(12, 0), /تيار المجمع لازم يكون أكبر من صفر/);
  assert.throws(() => T.ledResistor(5, 0, 0), /تيار الليد لازم يكون أكبر من صفر/);
  assert.throws(() => T.dissipation(-1, 0.01), /جهد المجمع-الباعث مش ممكن يكون سالب/);
});

test('the base-emitter drop is the one the course uses', () => {
  assert.equal(T.VBE, 0.7);
});

test('the library works in a bare context with no module object', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(libSource, sandbox);
  assert.ok(sandbox.Transistor);
  assert.ok(near(sandbox.Transistor.switchState(5, 1000, 100, 12, 220).collectorCurrent, 12 / 220, 1e-12));
});

test('the page loads the same library and does no arithmetic of its own', () => {
  const tags = pageSource.match(/<script src="lib\.js[^"]*"><\/script>/g) || [];
  assert.equal(tags.length, 1);
  ['Transistor.switchState', 'Transistor.baseResistor', 'Transistor.loadResistor', 'Transistor.ledResistor', 'Transistor.dissipation'].forEach((call) => {
    assert.ok(pageSource.includes(call), 'the page must call ' + call);
  });
  assert.ok(!/0\.7/.test(pageSource), 'the page must not carry the base-emitter drop itself');
});
