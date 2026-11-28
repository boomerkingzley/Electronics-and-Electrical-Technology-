const TAU = 2 * Math.PI;
export const gainDB = (ratio) => 20 * Math.log10(ratio);
export const degrees = (radians) => radians * 180 / Math.PI;

export function shelfResponse(hz, position, { inputR = 4700, feedbackR = 4700, potR = 10000, cap = .2e-6 } = {}) {
  const inputPot = (1 - position) * potR;
  const feedbackPot = position * potR;
  const frequencyTerm = TAU * hz * cap * potR;
  const numerator = [feedbackR + feedbackPot, frequencyTerm * feedbackR];
  const denominator = [inputR + inputPot, frequencyTerm * inputR];
  const gain = Math.hypot(...numerator) / Math.hypot(...denominator);
  const phase = Math.PI + Math.atan2(numerator[1], numerator[0]) - Math.atan2(denominator[1], denominator[0]);
  return { gain, phase: Math.atan2(Math.sin(phase), Math.cos(phase)), db: gainDB(gain) };
}

export function divider(volts, upper, lower, load = Infinity) {
  const equivalent = 1 / (1 / lower + 1 / load);
  const current = volts / (upper + equivalent);
  return { current, output: current * equivalent, equivalent };
}

export function seriesRLC(hz, ohms, henries, farads, voltsRMS) {
  const inductive = TAU * hz * henries;
  const capacitive = 1 / (TAU * hz * farads);
  const phase = Math.atan2(inductive - capacitive, ohms);
  const impedance = Math.hypot(ohms, inductive - capacitive);
  return {
    inductive, capacitive, phase, impedance, current: voltsRMS / impedance,
    resonance: 1 / (TAU * Math.sqrt(henries * farads)),
  };
}

export function rectifiedSignal({ hz, vpp, fullWave, drop, ohms, farads, windowCycles = 2 }) {
  const countPerCycle = 250;
  const samples = countPerCycle * windowCycles;
  const dt = 1 / (hz * countPerCycle);
  const warmup = 8 * countPerCycle;
  const decay = farads > 0 ? Math.exp(-dt / (ohms * farads)) : 0;
  const forwardLoss = drop * (fullWave ? 2 : 1);
  let voltage = 0;
  const input = [];
  const output = [];
  for (let index = -warmup; index <= samples; index++) {
    const time = index * dt;
    const sine = vpp / 2 * Math.sin(TAU * hz * time);
    const drive = Math.max(0, (fullWave ? Math.abs(sine) : sine) - forwardLoss);
    voltage = Math.max(drive, voltage * decay);
    if (index >= 0) {
      input.push([time * 1000, sine]);
      output.push([time * 1000, voltage]);
    }
  }
  const values = output.slice(0, -1).map(([, value]) => value);
  return {
    input, output,
    average: values.reduce((sum, value) => sum + value, 0) / values.length,
    ripple: Math.max(...values) - Math.min(...values),
    peak: Math.max(...values),
  };
}

export function hasConnection(edges, start, end) {
  const pending = [start];
  const visited = new Set();
  while (pending.length > 0) {
    const node = pending.pop();
    if (node === end) return true;
    if (visited.has(node)) continue;
    visited.add(node);
    for (const [a, b] of edges) {
      if (a === node) pending.push(b);
      if (b === node) pending.push(a);
    }
  }
  return false;
}

export function transformer({ primaryV, primaryTurns, secondaryTurns, load, rating }) {
  const ratio = secondaryTurns / primaryTurns;
  const voltage = primaryV * ratio;
  const secondaryA = voltage / load;
  const apparent = voltage * secondaryA;
  return { ratio, voltage, secondaryA, primaryA: apparent / primaryV, apparent, overloaded: apparent > rating };
}

export function motorEstimate({ voltage, hz, poles, shaftWatts, efficiency, powerFactor, threePhase, slip }) {
  const synchronous = 120 * hz / poles;
  const inputWatts = shaftWatts / efficiency;
  const current = inputWatts / (voltage * powerFactor * (threePhase ? Math.sqrt(3) : 1));
  return { synchronous, speed: synchronous * (1 - slip), inputWatts, current };
}
