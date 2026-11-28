export function plcScan(previous, inputs, elapsed = 100) {
  const sealed = !inputs.stop && (inputs.start || previous.sealed);
  const timer = sealed ? Math.min(inputs.delay, previous.timer + elapsed) : 0;
  const motor = sealed && timer >= inputs.delay;
  const countRung = motor && inputs.sensor;
  const count = inputs.reset ? 0 : previous.count + Number(countRung && !previous.countRung);
  return { sealed, timer, motor, countRung, count, done: count >= inputs.target, scans: previous.scans + 1 };
}

export const newPLC = () => ({
  sealed: false, timer: 0, motor: false, countRung: false, count: 0, done: false, scans: 0,
});

export const newConveyor = () => ({
  run: false, fault: false, phase: "Ready", part: null, position: 0,
  elapsed: 0, passed: 0, rejected: 0,
});

export function loadPart(state, part) {
  if (!state.run || state.fault || state.part) return state;
  return { ...state, part, phase: "Approach", position: 0, elapsed: 0 };
}

export function conveyorStep(previous, inputs, dt) {
  const state = { ...previous };
  if (inputs.jam) {
    state.run = false;
    state.fault = true;
  }
  if (!state.run || state.fault || !state.part) return state;

  const move = (target) => {
    state.position = Math.min(target, state.position + dt * .34);
    return state.position >= target;
  };
  switch (state.phase) {
    case "Approach":
      if (move(.37)) {
        state.phase = "Inspect";
        state.elapsed = 0;
      }
      break;
    case "Inspect":
      state.elapsed += dt;
      if (state.elapsed >= inputs.inspectTime) {
        state.phase = state.part === "defective" ? "Transfer to reject" : "Transfer to exit";
        state.elapsed = 0;
      }
      break;
    case "Transfer to reject":
      if (move(.75)) state.phase = "Reject pulse";
      break;
    case "Reject pulse":
      state.elapsed += dt;
      if (state.elapsed >= inputs.rejectTime) {
        state.rejected += 1;
        state.part = null;
        state.phase = "Ready";
        state.elapsed = 0;
      }
      break;
    case "Transfer to exit":
      if (move(1)) {
        state.passed += 1;
        state.part = null;
        state.phase = "Ready";
      }
      break;
  }
  return state;
}

export const newTank = () => ({
  level: 22, run: false, phase: "Fill", fault: "", cycles: 0, time: 0,
});

export function tankSensors(level, inputs) {
  return {
    low: level >= inputs.low,
    high: inputs.stuck ? false : level >= inputs.high,
    highHigh: level >= 95,
  };
}

export function tankStep(previous, inputs, dt) {
  const state = { ...previous };
  if (!state.run || state.fault) return state;
  const reading = tankSensors(state.level, inputs);
  if (reading.highHigh) {
    state.fault = "HIGH-HIGH";
    state.run = false;
    return state;
  }
  if (state.phase === "Fill" && reading.high) state.phase = "Drain";
  if (state.phase === "Drain" && !reading.low) {
    state.phase = "Fill";
    state.cycles += 1;
  }
  const rate = state.phase === "Fill" ? inputs.fill : -inputs.drain;
  state.level = Math.max(0, Math.min(100, state.level + rate * dt));
  if (state.level >= 95) {
    state.fault = "HIGH-HIGH";
    state.run = false;
  }
  state.time += dt;
  return state;
}
