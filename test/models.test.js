import assert from "node:assert/strict";
import { test } from "node:test";
import { courses } from "../src/catalog.js";
import { divider, motorEstimate, rectifiedSignal, seriesRLC, shelfResponse, transformer } from "../src/shared/electronics.js";
import { conveyorStep, loadPart, newConveyor, newPLC, newTank, plcScan, tankSensors, tankStep } from "../src/shared/control.js";
import { debounceCapture } from "../src/modules/elec-233/index.js";
import { crossingTrace, parseSamples } from "../src/modules/coms-170/index.js";

function approximately(actual, target, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - target) <= tolerance, `Expected ${target} ± ${tolerance}, got ${actual}`);
}

test("all fourteen unique course modules load directly", async () => {
  assert.equal(courses.length, 14);
  assert.equal(new Set(courses.map((course) => course.id)).size, 14);
  for (const course of courses) {
    const module = await course.load();
    assert.equal(typeof module.mount, "function", course.code);
  }
});

test("TL081 shelf matches the nominal cut, center and boost targets", () => {
  for (const [position, target] of [[0, .238], [.5, .500], [1, 1.049]]) {
    approximately(.5 * shelfResponse(100, position).gain, target, .0005);
  }
  approximately(Math.abs(shelfResponse(100, .5).phase), Math.PI);
  approximately(shelfResponse(2000, 0).db, -.058, .004);
  approximately(shelfResponse(2000, 1).db, .058, .004);
});

test("DC divider load decreases voltage and series RLC resonates at the calculated frequency", () => {
  approximately(divider(12, 4000, 4000).output, 6);
  approximately(divider(12, 4000, 4000, 4000).output, 4);
  const model = seriesRLC(1000, 120, .1, 1e-7, 5);
  const resonant = seriesRLC(model.resonance, 120, .1, 1e-7, 5);
  approximately(resonant.phase, 0);
  approximately(resonant.impedance, 120);
});

test("a capacitor reduces ripple for both modeled rectifiers", () => {
  for (const fullWave of [false, true]) {
    const settings = { hz: 60, vpp: 12, fullWave, drop: .67, ohms: 1000 };
    const unfiltered = rectifiedSignal({ ...settings, farads: 0 });
    const filtered = rectifiedSignal({ ...settings, farads: 100e-6 });
    assert.ok(filtered.ripple < unfiltered.ripple);
    assert.ok(filtered.average > unfiltered.average);
    approximately(unfiltered.peak, 6 - .67 * (fullWave ? 2 : 1), .001);
  }
});

test("the seal-in holds, TON starts the motor, and CTU counts rising edges", () => {
  const inputs = { start: false, stop: false, reset: false, sensor: false, delay: 200, target: 2 };
  let state = plcScan(newPLC(), { ...inputs, start: true });
  assert.equal(state.sealed, true);
  assert.equal(state.motor, false);
  state = plcScan(state, { ...inputs, sensor: true });
  assert.equal(state.motor, true);
  assert.equal(state.count, 1);
  state = plcScan(state, { ...inputs, sensor: true });
  assert.equal(state.count, 1);
  state = plcScan(state, inputs);
  state = plcScan(state, { ...inputs, sensor: true });
  assert.equal(state.done, true);
  state = plcScan(state, { ...inputs, stop: true });
  assert.equal(state.motor, false);
  assert.equal(state.timer, 0);
});

test("conveyor classifies and clears each part, with a latched jam", () => {
  const inputs = { jam: false, inspectTime: 1, rejectTime: .8 };
  let state = { ...newConveyor(), run: true };
  for (const part of ["good", "defective"]) {
    state = loadPart(state, part);
    for (let t = 0; t < 10; t += .05) state = conveyorStep(state, inputs, .05);
    assert.equal(state.phase, "Ready");
  }
  assert.deepEqual([state.passed, state.rejected], [1, 1]);
  state = conveyorStep(state, { ...inputs, jam: true }, .05);
  assert.equal(state.fault, true);
  assert.equal(state.run, false);
  assert.equal(conveyorStep(state, inputs, .05).fault, true);
});

test("tank cycles normally and trips on the independent high-high switch", () => {
  const inputs = { low: 25, high: 75, fill: 18, drain: 15, stuck: false };
  let normal = { ...newTank(), run: true };
  let failed = { ...newTank(), run: true };
  for (let t = 0; t < 10; t += .075) {
    normal = tankStep(normal, inputs, .075);
    failed = tankStep(failed, { ...inputs, stuck: true }, .075);
  }
  assert.ok(normal.cycles >= 1);
  assert.equal(normal.fault, "");
  assert.equal(failed.fault, "HIGH-HIGH");
  assert.equal(failed.run, false);
  assert.equal(tankSensors(failed.level, { ...inputs, stuck: true }).high, false);
});

test("transformer preserves ideal VA and a four-pole motor has 1,800 rpm synchronous speed at 60 Hz", () => {
  const tx = transformer({ primaryV: 120, primaryTurns: 200, secondaryTurns: 50, load: 25, rating: 100 });
  approximately(tx.voltage, 30);
  approximately(tx.primaryA * 120, tx.secondaryA * tx.voltage);
  assert.equal(tx.overloaded, false);
  const motor = motorEstimate({
    voltage: 230, hz: 60, poles: 4, shaftWatts: 750, efficiency: .85, powerFactor: .82, threePhase: true, slip: .04,
  });
  assert.equal(motor.synchronous, 1800);
  assert.equal(motor.speed, 1728);
});

test("debounce reduces three raw rising edges to one accepted press", () => {
  const fields = { sampling: 1, duty: 50, pwmHz: 50 };
  assert.equal(debounceCapture({ ...fields, window: 0 }).count, 3);
  const debounced = debounceCapture({ ...fields, window: 12 });
  assert.equal(debounced.count, 1);
  assert.equal(debounced.qualifiedAt, 36);
  assert.ok(debounced.samples.some(({ pwm }) => pwm));
});

test("programming trainer validates tokens and counts threshold crossings", () => {
  const readings = parseSamples("12, 18, 33, 36, 21, 40, 16");
  assert.equal(crossingTrace(readings, 30).at(-1).count, 2);
  assert.throws(() => parseSamples("1,,7"));
  assert.throws(() => parseSamples("1, NaN"));
});
