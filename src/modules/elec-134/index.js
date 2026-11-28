import { bench, bind, button, colors, fixed, graphic, legend, meter, modeSwitch, panel, practice, readings, signed, slider, toggle } from "../../shared/ui.js";
import { capacitor, label, line, plot, resistor, samples, schematic, signalPlot, terminal } from "../../shared/graphics.js";
import { degrees, divider, seriesRLC } from "../../shared/electronics.js";

function mountDivider(root) {
  root.innerHTML = bench({
    main: panel("Loaded voltage divider",
      graphic("divider-diagram", "Voltage divider with a selectable parallel load", { height: 245 })
      + readings(meter("vout", "DMM output", "mint"), meter("total", "Source current"), meter("rlower", "Effective lower leg"))),
    controls: panel("DC supply and resistors", `<div class="control-fields">
      ${slider("dc", "Supply", { min: 1, max: 24, value: 12, unit: "V" })}
      ${slider("r1", "Upper R1", { min: 1, max: 20, value: 4, unit: "kΩ" })}
      ${slider("r2", "Lower R2", { min: 1, max: 20, value: 4, unit: "kΩ" })}
      ${toggle("loaded", "Connect parallel load")}
      ${slider("load", "Load RL", { min: 1, max: 20, value: 4, unit: "kΩ" })}
    </div>`),
    guide: practice([
      "Set both resistors equal and predict the open-load voltage.",
      "Connect a load equal to the lower-leg resistor. Compare its effect on voltage and current.",
    ], [["Why does the load reduce Vout?", "It is in parallel with R2, so the effective lower-leg resistance falls."]]),
  });
  const ui = bind(root, () => {
    const volts = ui.number("dc");
    const upper = ui.number("r1");
    const lower = ui.number("r2");
    const load = ui.number("load");
    const loaded = ui.checked("loaded");
    const result = divider(volts, upper * 1000, lower * 1000, loaded ? load * 1000 : Infinity);
    ui.get("load").disabled = !loaded;
    ui.write("vout", `${fixed(result.output)} V`);
    ui.write("total", `${fixed(1000 * result.current)} mA`);
    ui.write("rlower", `${fixed(result.equivalent / 1000)} kΩ`);
    schematic(ui.get("divider-diagram"), 530, 214, (ctx) => {
      terminal(ctx, 43, 54, "VS", true);
      line(ctx, [[43, 54], [108, 54]], colors.gold);
      resistor(ctx, 108, 235, 54, colors.gold);
      line(ctx, [[235, 54], [369, 54]], colors.mint);
      terminal(ctx, 285, 54, "VOUT", true);
      line(ctx, [[285, 54], [285, 99]], colors.mint);
      line(ctx, [[285, 99], [285, 170]], colors.mint);
      for (let y = 106; y < 161; y += 7) line(ctx, [[280, y], [290, y]], colors.mint, 1);
      line(ctx, [[43, 170], [369, 170]], colors.wire);
      if (loaded) line(ctx, [[369, 54], [369, 170]], colors.blue, 2.5);
      terminal(ctx, 43, 170, "0 V");
      label(ctx, `R1 · ${upper} kΩ`, 174, 88);
      label(ctx, `R2 · ${lower} kΩ`, 251, 120, { align: "right" });
      label(ctx, loaded ? `RL · ${load} kΩ` : "RL open", 387, 119, { align: "left", color: colors.blue });
    });
  });
  ui.draw();
  return ui.cleanup;
}

function mountRC(root) {
  root.innerHTML = bench({
    main: panel("Oscilloscope", graphic("rc-trace", "Capacitor voltage versus time after a step")
      + legend([["Source step", colors.gold], ["Capacitor voltage", colors.mint]])
      + readings(meter("tau", "Time constant τ", "mint"), meter("v-tau", "VC at one τ"), meter("five-tau", "Five time constants"))),
    controls: panel("RC components", `<div class="control-fields">
      ${slider("rc-v", "Step size", { min: 1, max: 15, value: 5, unit: "V" })}
      ${slider("rc-r", "Resistance", { min: 1, max: 20, value: 10, unit: "kΩ" })}
      ${slider("rc-c", "Capacitance", { min: 1, max: 100, value: 10, unit: "µF" })}
      ${toggle("discharge", "Discharge from the step voltage")}
    </div>`),
    guide: practice(["Double the resistance and note how long the same percentage change takes.", "Switch to discharge and compare VC at one τ."],
      [["What fraction has a capacitor charged after one τ?", "About 63.2% of its final change. In discharge, about 36.8% of the starting voltage remains."]]),
  });
  const ui = bind(root, () => {
    const voltage = ui.number("rc-v");
    const tau = ui.number("rc-r") * ui.number("rc-c");
    const discharge = ui.checked("discharge");
    const vc = (ms) => voltage * (discharge ? Math.exp(-ms / tau) : 1 - Math.exp(-ms / tau));
    plot(ui.get("rc-trace"), {
      x: [0, 5 * tau], y: [0, voltage * 1.15], xLabel: "Time (ms)", yLabel: "Voltage (V)",
      xTicks: [0, tau, 2 * tau, 3 * tau, 4 * tau, 5 * tau], cursor: [tau, vc(tau)],
      series: [
        { points: [[0, discharge ? 0 : voltage], [5 * tau, discharge ? 0 : voltage]], color: colors.gold, dash: [5, 4] },
        { points: samples(0, 5 * tau, 260, vc), color: colors.mint },
      ],
    });
    ui.write("tau", `${tau} ms`);
    ui.write("v-tau", `${fixed(vc(tau))} V`);
    ui.write("five-tau", `${5 * tau} ms`);
  });
  ui.draw();
  return ui.cleanup;
}

function mountRLC(root) {
  root.innerHTML = bench({
    main: panel("Oscilloscope · series RLC", graphic("rlc-trace", "Source and resistor voltage show current phase")
      + legend([["Source V", colors.gold], ["Resistor V, in phase with current", colors.mint]])
      + readings(meter("z", "Impedance |Z|", "mint"), meter("rms", "Current RMS"), meter("phase", "Z phase"), meter("f0", "Resonance"))),
    controls: panel("Function generator and components", `<div class="control-fields">
      ${slider("frequency", "Frequency", { min: 50, max: 30000, step: 1, value: 1600, unit: "Hz" })}
      ${slider("vrms", "Source amplitude", { min: 1, max: 12, value: 5, unit: "Vrms" })}
      ${slider("r", "Resistance", { min: 10, max: 1000, step: 10, value: 100, unit: "Ω" })}
      ${slider("l", "Inductance", { min: 10, max: 250, step: 10, value: 100, unit: "mH" })}
      ${slider("c", "Capacitance", { min: 10, max: 500, step: 10, value: 100, unit: "nF" })}
      ${button("resonate", "Tune to resonance")}
    </div>`),
    guide: practice(["Try frequencies below and above resonance and compare the phase.", "Tune to resonance. Confirm that the magnitude of the impedance is close to the resistor value."],
      [["Which trace follows current?", "The resistor voltage is in phase with the branch current. Near resonance it lines up with the generator voltage."]]),
  });
  function parameters() {
    return [ui.number("frequency"), ui.number("r"), ui.number("l") * .001, ui.number("c") * 1e-9, ui.number("vrms")];
  }
  const ui = bind(root, () => {
    const [hz, r, l, c, source] = parameters();
    const result = seriesRLC(hz, r, l, c, source);
    const duration = 2000 / hz;
    const angle = (ms) => 2 * Math.PI * hz * ms / 1000;
    signalPlot(ui.get("rlc-trace"), { duration, amplitude: source * 1.55, series: [
      { points: samples(0, duration, 240, (ms) => Math.SQRT2 * source * Math.sin(angle(ms))), color: colors.gold },
      { points: samples(0, duration, 240, (ms) => Math.SQRT2 * result.current * r * Math.sin(angle(ms) - result.phase)), color: colors.mint },
    ] });
    ui.write("z", `${fixed(result.impedance, 1)} Ω`);
    ui.write("rms", `${fixed(1000 * result.current, 1)} mA`);
    ui.write("phase", `${signed(degrees(result.phase), 1)}°`);
    ui.write("f0", `${fixed(result.resonance, 0)} Hz`);
  });
  ui.press("resonate", () => {
    ui.get("frequency").value = Math.round(seriesRLC(...parameters()).resonance);
    ui.draw();
  });
  ui.draw();
  return ui.cleanup;
}

export function mount(root) {
  return modeSwitch(root, {
    divider: { label: "DC divider", mount: mountDivider },
    rc: { label: "RC step", mount: mountRC },
    rlc: { label: "AC series RLC", mount: mountRLC },
  }, "rc");
}
